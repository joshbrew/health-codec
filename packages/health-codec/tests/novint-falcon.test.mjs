import {test} from 'node:test';import assert from 'node:assert/strict';
import {decodeNovintFalconFrame as decode,encodeNovintFalconCommand as encode,decodeNovintFalconUsbPacket,NovintFalconFrameDecoder,novintFalconContract} from '../dist/local/novint-falcon.js';
// Independent arithmetic wire builder,not the production command encoder.
function frame(values=[0,0,0],status=0,q=65){const out=new Uint8Array(16).fill(65);out[0]=60;out[15]=62;for(let axis=0;axis<3;axis++){let n=values[axis]<0?65536+values[axis]:values[axis];for(let j=0;j<4;j++){out[1+axis*4+j]=65+n%16;n=Math.floor(n/16);}}out[13]=65+status;out[14]=q;return out;}
const join=(...parts)=>{const result=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let at=0;for(const p of parts){result.set(p,at);at+=p.length;}return result;};
const code=c=>e=>e.code===c;
test('null packet and native sign/order boundary vectors retain bytes and fixed shapes',()=>{
 const p=decode(new TextEncoder().encode('<AAAAAAAAAAAAAA>'));assert.deepEqual(p.encoders,[0,0,0]);assert.equal(p.homingMask,0);assert.equal(p.gripMask,0);
 for(const values of [[-32768,-1,32767],[1,16,256],[-1447,1447,0]]){const r=decode(frame(values,127,0));assert.deepEqual(r.encoders,values);assert.equal(r.raw.length,16);assert.equal(r.unknownByte14,0);assert.equal(r.status.encodedByte,192);assert.equal(r.allEncodersReportedHomed,true);assert.deepEqual(r.buttons,{plus:true,forward:true,center:true,minus:true});}
});
test('every signed16-bit encoder value independently decodes with no sign inversion or truncation',()=>{
 for(let n=-32768;n<=32767;n++){const r=decode(frame([n,32767-n<32768?32767-n:0,-1]));assert.equal(r.encoders[0],n);assert.equal(r.encoders[2],-1);}
});
test('all128 button/homing combinations preserve native masks and known grip bits',()=>{
 for(let n=0;n<128;n++){const r=decode(frame([1,2,3],n));assert.equal(r.gripMask,n%16);assert.equal(r.homingMask,Math.floor(n/16));assert.equal(r.buttons.plus,!!(n&1));assert.equal(r.buttons.forward,!!(n&2));assert.equal(r.buttons.center,!!(n&4));assert.equal(r.buttons.minus,!!(n&8));assert.equal(r.allEncodersReportedHomed,n>=112);}
});
test('all256 unknown byte14 values remain opaque,including NUL and delimiters',()=>{
 for(let q=0;q<256;q++){const r=decode(frame([0,1,-1],0,q));assert.equal(r.unknownByte14,q);assert.equal(r.raw[14],q);assert.equal(r.raw.length,16);}
});
test('received packet ownership and readonly descriptors do not alias caller memory',()=>{
 const input=frame([1,2,3]),r=decode(input);input.fill(0);assert.equal(r.raw[0],60);r.raw[0]=0;assert.deepEqual(r.encoders,[1,2,3]);assert.ok(Object.isFrozen(r));assert.ok(Object.isFrozen(r.buttons));assert.ok(Object.isFrozen(r.encoders));
});
test('command encoder matches native representations for signed boundaries,LEDs and homing bit0',()=>{
 for(const values of [[0,0,0],[-32768,-1,32767],[1447,-1447,16]])for(let led=0;led<=14;led+=2)for(const homingMode of [false,true]){const out=encode({motorCommands:values,ledMask:led,homingMode});assert.deepEqual(out,frame(values,led+(homingMode?1:0)));}
});
test('command defaults are explicit zero LED/homing data;no unknown byte write convention',()=>{
 assert.equal(new TextDecoder().decode(encode({motorCommands:[0,0,0]})),'<AAAAAAAAAAAAAA>');
 for(const input of [{motorCommands:[0,0]},{motorCommands:[32768,0,0]},{motorCommands:[-32769,0,0]},{motorCommands:[1.5,0,0]},{motorCommands:[NaN,0,0]},{motorCommands:[0,0,0],ledMask:1},{motorCommands:[0,0,0],ledMask:null},{motorCommands:[0,0,0],homingMode:null},{motorCommands:[0,0,0],byte14:3}])assert.throws(()=>encode(input),code('format'));
});
test('invalid markers,nibbles,status layout and frame lengths fail without masking corrupt data',()=>{
 for(const [at,value] of [[0,61],[15,61],[1,64],[12,81],[13,64],[13,193]]){const r=frame();r[at]=value;assert.throws(()=>decode(r),code('format'));}
 assert.throws(()=>decode(frame().subarray(0,15)),code('format'));assert.throws(()=>decode(new Uint8Array(17)),code('capacity'));assert.throws(()=>decode(new DataView(new ArrayBuffer(16))),code('format'));
});
test('typed-array intrinsic boundary does not invoke overridden length,iterator or species',()=>{
 let touched=false;const input=frame([1,2,3]);Object.defineProperty(input,'length',{get(){touched=true;throw Error('length');}});Object.defineProperty(input,'constructor',{get(){touched=true;throw Error('constructor');}});input[Symbol.iterator]=()=>{touched=true;throw Error('iterator');};assert.deepEqual(decode(input).encoders,[1,2,3]);assert.equal(touched,false);
});
test('shared/detached memory and unsafe command/configuration accessors are rejected',()=>{
 assert.throws(()=>decode(new Uint8Array(new SharedArrayBuffer(16))),code('format'));
 const detached=frame();structuredClone(detached,{transfer:[detached.buffer]});assert.throws(()=>decode(detached),code('format'));
 let touched=false;assert.throws(()=>encode({get motorCommands(){touched=true;return [0,0,0];}}),code('format'));assert.throws(()=>new NovintFalconFrameDecoder({get maxChunkBytes(){touched=true;return 16;}}),code('format'));assert.equal(touched,false);
});
test('single64-byte USB transfer keeps modem status and strips only that transport layer',()=>{
 const wire=join(new Uint8Array([17,96]),frame([1,2,3]));const p=decodeNovintFalconUsbPacket(wire);assert.deepEqual(p.modemStatus,[17,96]);assert.deepEqual(decode(p.payload).encoders,[1,2,3]);wire.fill(0);assert.equal(p.raw[0],17);assert.equal(p.payload[0],60);
 const statusOnly=decodeNovintFalconUsbPacket(new Uint8Array([17,0]));assert.equal(statusOnly.payload.length,0);assert.equal(decodeNovintFalconUsbPacket(new Uint8Array(64)).payload.length,62);assert.throws(()=>decodeNovintFalconUsbPacket(new Uint8Array(65)),code('capacity'));assert.throws(()=>decodeNovintFalconUsbPacket(new Uint8Array(1)),code('format'));
});
for(let split=1;split<16;split++)test('fragment boundary '+split+' retains exactly one owned complete frame',()=>{
 const d=new NovintFalconFrameDecoder(),p=frame([-1,0,1],127,60);assert.deepEqual(d.push(p.slice(0,split)),[]);assert.equal(d.stats().retainedBytes,split);const r=d.push(p.slice(split));assert.equal(r.length,1);assert.deepEqual(r[0].raw,p);assert.equal(d.stats().retainedBytes,0);assert.equal(d.stats().frames,1);
});
test('noise,corrupt candidates and nested markers resynchronize while preserving every valid frame',()=>{
 const bad=frame([4,5,6]);bad[5]=60;const a=frame([-1,2,3],127,60),b=frame([4,5,6],0,62),bytes=join(new Uint8Array([0,1,2]),bad,a,b);const d=new NovintFalconFrameDecoder(),out=[];for(let i=0;i<bytes.length;i++)out.push(...d.push(bytes.subarray(i,i+1)));assert.deepEqual(out.map(r=>r.encoders),[[-1,2,3],[4,5,6]]);assert.equal(d.stats().discardedBytes,19);assert.ok(d.stats().malformedFrames>=1);assert.equal(d.stats().retainedBytes,0);
});
test('random chunk boundaries preserve all frames,including opaque marker/NUL bytes',()=>{
 const packets=Array.from({length:200},(_,i)=>frame([i,-i,32767],i%128,i%3===0?60:i%3===1?62:0)),data=join(...packets),d=new NovintFalconFrameDecoder(),out=[];let i=0,state=7;while(i<data.length){state=(Math.imul(state,1664525)+1013904223)>>>0;const n=state%43+1;out.push(...d.push(data.subarray(i,i+n)));i+=n;}assert.equal(out.length,200);assert.deepEqual(out.map(r=>Array.from(r.raw)),packets.map(p=>Array.from(p)));assert.equal(d.stats().discardedBytes,0);
});
test('oversized chunk is rejected atomically;frame-batch overflow poisons until explicit reset',()=>{
 const d=new NovintFalconFrameDecoder({maxChunkBytes:16});d.push(frame().slice(0,3));const before=d.stats();assert.throws(()=>d.push(new Uint8Array(17)),code('capacity'));assert.deepEqual(d.stats(),before);assert.equal(d.push(frame().slice(3)).length,1);
 const bounded=new NovintFalconFrameDecoder({maxFramesPerPush:1});assert.throws(()=>bounded.push(join(frame(),frame())),code('capacity'));assert.equal(bounded.stats().failed,true);assert.equal(bounded.stats().retainedBytes,0);assert.throws(()=>bounded.push(frame()),code('closed'));bounded.reset();assert.equal(bounded.push(frame()).length,1);
});
test('source finish retains incomplete bytes without padding or synthesized sample time',()=>{
 const d=new NovintFalconFrameDecoder(),p=frame().slice(0,9);d.push(p);const end=d.finish();assert.deepEqual(end.tail,p);assert.equal(end.stats.closed,true);assert.equal(end.stats.retainedBytes,0);assert.throws(()=>d.push(frame()),code('closed'));assert.throws(()=>d.finish(),code('closed'));end.tail[0]=0;d.reset();assert.equal(d.stats().frames,0);const r=d.push(frame())[0];assert.equal(Object.hasOwn(r,'timeMs'),false);assert.equal(Object.hasOwn(r,'position'),false);assert.equal(Object.hasOwn(r,'force'),false);
});
test('framer bounds and immutable source facts do not enable drivers,firmware or threads',()=>{
 for(const options of [{maxChunkBytes:0},{maxChunkBytes:null},{maxFramesPerPush:4097}])assert.throws(()=>new NovintFalconFrameDecoder(options),code('capacity'));assert.throws(()=>new NovintFalconFrameDecoder({clock:()=>0}),code('format'));
 assert.equal(novintFalconContract.commit,'f7c727aa24403ea10dc1507d7d396eeb7d55564a');assert.equal(novintFalconContract.usb.productId,0xcb48);assert.equal(novintFalconContract.enums.FalconFirmware.GREEN_LED,2);assert.equal(novintFalconContract.wire.commandHomingBit,1);assert.ok(Object.isFrozen(novintFalconContract.effects));
});
