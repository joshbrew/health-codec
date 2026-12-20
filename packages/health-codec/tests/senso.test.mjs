import assert from 'node:assert/strict';
import test from 'node:test';
import {Worker} from 'node:worker_threads';
import {decodeSensoMessage,encodeSensoCommand,SensoDecoder,SensoError,sensoDk3Effects} from '../dist/local/senso.js';
import {encodeHealthWire,decodeHealthWire} from '../dist/rpc/wire.js';
const utf8=new TextEncoder(),options={protocol:'dk3'},mac='aa:bb:cc:dd:ee:ff';
const position=()=>({type:'position',src:mac,name:'Senso DK3 résumé',version:'3.1',data:{type:'lh',ts:'00018446744073709551615',palm:{pos:[0,0,0],quat:[1,0,0,0],grv:[0,0,0],lia:[0,0,0],delta:0,tilt:0},wrist:{quat:[1,0,0,0]},fingers:Array.from({length:5},()=>({ang:[0,0],quat:[1,0,0,0]})),bones:{bone_0:[1,0,0,0],bone_15:[0,0,0,0]},gests:[0],m1:[0,0,0],h_rssi:0,extra:{nullable:null,space:'keep  spaces',false:false}}});
const read=(p,o=options)=>decodeSensoMessage(typeof p==='string'?p:JSON.stringify(p),o);
const encode=(p,protocol='dk3',transport='udp')=>encodeSensoCommand(p,{protocol,transport});
test('official sample effect names are immutable exact IDs,without inferred stop/duration behavior',()=>{
 assert.equal(Object.keys(sensoDk3Effects).length,34);assert.equal(sensoDk3Effects.VibroNone,0);assert.equal(sensoDk3Effects.VibroClickWeak,20);assert.equal(sensoDk3Effects.Vibro_750_ms_Alert,15);assert.ok(Object.isFrozen(sensoDk3Effects));assert.equal(JSON.parse(encode({type:'vibration',data:{type:'wrist',code:sensoDk3Effects.VibroTickWeak}}).text).data.code,6);
});
test('DK3 pose retains all known fields,exact string clock,zeroes,unknown values and immutable native tree',()=>{
 const f=read(position());assert.equal(f.kind,'position');assert.equal(f.packet.data.ts,'00018446744073709551615');assert.equal(f.packet.data.palm.delta,0);assert.equal(f.packet.data.extra.space,'keep  spaces');assert.equal(f.packet.data.extra.nullable,null);assert.equal(f.packet.data.extra.false,false);assert.equal(f.packet.data.bones.bone_15[0],0);assert.ok(Object.isFrozen(f.packet.data.palm.pos));assert.throws(()=>{f.packet.data.palm.pos[0]=1;});
});
test('raw_data retains all nine observed IMU indexes without inferred units or scalar rearrangement',()=>{
 const p={type:'raw_data',src:mac,version:'3.1',name:'SensoDK3',glove:'rh',data:Object.fromEntries(Array.from({length:9},(_,i)=>['imu_'+i,[0,0,0,0,-1,0,0,0]]))};const f=read(p);assert.equal(f.kind,'raw_data');assert.equal(Object.keys(f.packet.data).length,9);assert.deepEqual([...f.packet.data.imu_8],[0,0,0,0,-1,0,0,0]);
});
test('flat SDK state retains absent fields,original float calibration and hardware metadata',()=>{
 const f=read({type:'state',src:mac,version:'3.1',glove:'lh',calibrated:2.25,battery:0,frames_rx:0,hw_info:'05050316 00000000 ',future:null});assert.equal(f.kind,'state');assert.equal(f.packet.calibrated,2.25);assert.equal(f.packet.battery,0);assert.equal(f.packet.hw_info,'05050316 00000000 ');assert.equal('mode'in f.packet,false);assert.equal(f.packet.future,null);
});
test('driver gestures retain native hand,finger order,extensions and unknown gesture names',()=>{
 const f=read({type:'gesture',src:mac,data:{hand:'rh',name:'pinch_start',fingers:[1,0],extra:0}},{protocol:'driver'});assert.equal(f.kind,'gesture');assert.deepEqual([...f.packet.data.fingers],[1,0]);assert.equal(f.packet.data.extra,0);
 assert.equal(read({type:'gesture',src:mac,data:{hand:'rh',name:'future_gesture',fingers:[]}},{protocol:'driver'}).packet.data.name,'future_gesture');
});
test('driver battery/temperature source scalar and array ambiguity stays unedited',()=>{
 const p=position();delete p.version;delete p.data.ts;p.data.battery=[0];p.data.temperature=0;const f=read(p,{protocol:'driver'});assert.deepEqual([...f.packet.data.battery],[0]);assert.equal(f.packet.data.temperature,0);
});
test('unknown packet types retain bounded JSON without invented discovery/adapter response schemas',()=>{
 const p={type:'adapters',arbitrary:[null,0,false],extension:{text:'a b'}};const f=read(p);assert.equal(f.kind,'unknown');assert.deepEqual([...f.packet.arbitrary],[null,0,false]);assert.equal(f.packet.extension.text,'a b');assert.equal(read({type:'raw_data',something:0},{protocol:'driver'}).kind,'unknown');
});
test('bytes and text stay owned while decoded IEEE negative zero stays exact',()=>{
 const text=JSON.stringify(position()).replace('"delta":0','"delta":-0'),bytes=utf8.encode(text),f=decodeSensoMessage(bytes,options);bytes.fill(0);assert.equal(f.raw.text,text);assert.equal(f.raw.bytes[0],123);assert.equal(Object.is(f.packet.data.palm.delta,-0),true);f.raw.bytes.fill(0);assert.equal(Object.is(f.packet.data.palm.delta,-0),true);
});
test('intrinsic byte view accepts subarrays and Buffer without executing overridden input accessors/constructor',()=>{
 let called=0;const input=Buffer.from(JSON.stringify(position()));Object.defineProperty(input,'constructor',{get(){called++;throw Error('constructor');}});Object.defineProperty(input,'buffer',{get(){called++;throw Error('buffer');}});assert.equal(decodeSensoMessage(input,options).kind,'position');assert.equal(called,0);
 const wrapped=utf8.encode('x'+JSON.stringify(position())+'x');assert.equal(decodeSensoMessage(wrapped.subarray(1,-1),options).kind,'position');
});
test('shared buffers,nonbytes,accessor options and protocol ambiguity reject before processing',()=>{
 for(const input of [{},new Uint16Array(2),new DataView(new ArrayBuffer(2)),new Uint8Array(new SharedArrayBuffer(2))])assert.throws(()=>decodeSensoMessage(input,options),{code:'input'});
 let called=0;assert.throws(()=>read('{}',{get protocol(){called++;return'dk3';}}),{code:'input'});assert.equal(called,0);for(const o of [{},{protocol:'auto'},{protocol:'dk3',maxValues:0},{protocol:'dk3',maxFrameBytes:null},{protocol:'dk3',code:true}])assert.throws(()=>read('{}',o),{code:'input'});
});
test('UTF8,duplicate keys,unsafe lexical integers and malformed JSON never silently change data',()=>{
 for(const p of ['{"type":"state","type":"position"}','{"type":"x","value":9007199254740993}','{"type":"x","value":1e999}','{"type":"x","value":1.000000000000000000001}','{}','[]','null','{"type":""}','{"type":"x"} trailing'])assert.throws(()=>read(p),{code:'format'});
 assert.throws(()=>decodeSensoMessage(new Uint8Array([0xff]),options),{code:'format'});assert.throws(()=>read('\ud800'),{code:'format'});
});
for(const [name,change]of Object.entries({identity:p=>{p.src='wrong';},hand:p=>{p.data.type='left';},palm:p=>{p.data.palm.quat=[0,0,0];},fingerCount:p=>{p.data.fingers.pop();},fingerShape:p=>{p.data.fingers[0].ang=[0];},clock:p=>{p.data.ts=123;},bone:p=>{p.data.bones.bone_0=[0];}}))test('known pose validation:'+name,()=>{const p=position();change(p);assert.throws(()=>read(p),{code:'format'});});
test('known raw/state/gesture shape failures do not masquerade as unknown packets',()=>{
 for(const p of [{type:'raw_data',src:mac,version:'3.1',glove:'lh',name:'x',data:{imu_0:[0]}},{type:'state',src:mac,version:'3.1',glove:'lh',frames_rx:1.5},{type:'gesture',src:mac,data:{hand:'lh',name:'pinch_start',fingers:[5]}}])assert.throws(()=>read(p,{protocol:p.type==='gesture'?'driver':'dk3'}),{code:'format'});
});
test('per-packet byte,value and depth limits reject independently',()=>{
 assert.throws(()=>read(position(),{protocol:'dk3',maxFrameBytes:32}),{code:'capacity'});assert.throws(()=>read(position(),{protocol:'dk3',maxValues:2}),{code:'capacity'});assert.throws(()=>read(position(),{protocol:'dk3',maxDepth:2}),{code:'capacity'});
});
test('TCP handles every byte/UTF8 split and coalesced packets including CRLF and blank lines',()=>{
 const text=JSON.stringify(position()),bytes=utf8.encode(text+'\r\n\n {"type":"future","x":"escaped\\nline"}\n');
 for(let split=0;split<=bytes.length;split++){const d=new SensoDecoder(options),out=[...d.push(bytes.subarray(0,split)),...d.push(bytes.subarray(split))];d.finish();assert.equal(out.length,2);assert.equal(out[0].kind,'position');assert.equal(out[0].raw.text,text+'\r');assert.equal(out[1].packet.x,'escaped\nline');assert.equal(d.stats().emptyFrames,1);}
});
test('partial input is copied and large one-byte feeds grow geometrically within the frame bound',()=>{
 const text='{"type":"x","padding":"'+'a'.repeat(10000)+'"}',d=new SensoDecoder({protocol:'dk3',maxFrameBytes:12000});const first=utf8.encode(text.slice(0,100));d.push(first);first.fill(0);let out;
 for(const byte of utf8.encode(text.slice(100)+'\n')){const r=d.push(Uint8Array.of(byte));if(r.length)out=r[0];}assert.equal(out.raw.text,text);assert.equal(d.stats().bufferedBytes,0);d.finish();
});
test('TCP EOF is strict and close/parse/capacity errors latch',()=>{
 const truncated=new SensoDecoder(options);truncated.push(utf8.encode('{"type":"x"}'));assert.throws(()=>truncated.finish(),{code:'truncated'});assert.throws(()=>truncated.push(Uint8Array.of(10)),{code:'truncated'});
 const good=new SensoDecoder(options);good.push(utf8.encode('{"type":"x"}\n'));good.finish();good.finish();assert.throws(()=>good.push(new Uint8Array()),{code:'closed'});
 for(const [o,bytes]of [[{maxFrameBytes:8},utf8.encode('{"type":"x"}\n')],[{maxChunkBytes:1},utf8.encode('{}')],[{maxFramesPerPush:1},utf8.encode('{"type":"x"}\n{"type":"x"}\n')],[{},utf8.encode('bad\n')]]){const d=new SensoDecoder({...options,...o});let error;assert.throws(()=>d.push(bytes),e=>{error=e;return e instanceof SensoError;});assert.throws(()=>d.finish(),e=>e===error);assert.equal(d.stats().failed,true);}
});
test('driver output target/duration/strength and orientation retain exact native wire fields',()=>{
 const a=encode({type:'vibration',dst:mac,data:{type:0,dur:65536,str:10}},'driver','tcp');assert.equal(a.text,'{"dst":"'+mac+'","type":"vibration","data":{"type":0,"dur":65536,"str":10}}\n');assert.equal(a.scope,'output');assert.equal(encode({type:'vibration',dst:mac,data:{type:'little',dur:0,str:0}},'driver').text.includes('"str":0'),true);
 const zero=encode({type:'orientation',data:{type:'hmd',yaw:-0}},'driver');assert.equal(zero.text,'{"type":"orientation","data":{"type":"hmd","yaw":-0}}');assert.equal(Object.is(JSON.parse(zero.text).data.yaw,-0),true);
});
test('DK3 named/indexed/numeric/sequence effects remain different from driver strength/duration',()=>{
 for(const type of ['thumb','index','middle','third','little','wrist',0,1,2,3,4,5,6]){const f=encode({type:'vibration',data:{type,code:'020  21 22'}});assert.equal(JSON.parse(f.text).data.type,type);assert.equal(JSON.parse(f.text).data.code,'020  21 22');assert.equal(f.text.endsWith('\n'),false);}
 assert.equal(JSON.parse(encode({type:'vibration',data:{type:0,code:20}}).text).data.code,20);
 assert.throws(()=>encode({type:'vibration',dst:mac,data:{type:0,dur:100,str:1}}),{code:'input'});assert.throws(()=>encode({type:'vibration',data:{type:0,code:20}},'driver'),{code:'input'});
});
test('DK3 documented setup/query commands are pure encodings with explicit scope',()=>{
 for(const type of ['adapters','scan','connect','disconnect','ping'])assert.equal(encode({type}).text,JSON.stringify({type}));
 for(const param of ['left','right'])assert.equal(encode({type:'configure',param}).scope,'configuration');assert.equal(JSON.parse(encode({type:'configure',param:'left',value:'1'}).text).value,'1');assert.equal(JSON.parse(encode({type:'configure',param:'mac',value:mac}).text).value,mac);
});
test('commands reject extra fields,getters,unsupported modes,motors,codes and transport before encoding',()=>{
 let called=0;assert.throws(()=>encode({get type(){called++;return'scan';}}),{code:'input'});assert.equal(called,0);
 for(const c of [{type:'scan',data:{}},{type:'configure',param:'calibrate'},{type:'configure',param:'left',value:'0'},{type:'configure',param:'mac',value:'bad'},{type:'vibration',data:{type:7,code:20}},{type:'vibration',data:{type:0,code:-1}},{type:'vibration',data:{type:0,code:'1 2 3 4 5 6 7 8 9'}},{type:'vibration',data:{type:0,code:'20\n21'}},{type:'vibration',data:{type:0,code:NaN}}])assert.throws(()=>encode(c),{code:'input'});
 for(const d of [{type:'wrist',dur:0,str:0},{type:0,dur:65537,str:1},{type:0,dur:1,str:11}])assert.throws(()=>encode({type:'vibration',dst:mac,data:d},'driver'),{code:'input'});
 assert.throws(()=>encode({type:'ping'},'dk3','bluetooth'),{code:'input'});
});
test('canonical wire preserves full packet,original bytes,unknown fields and source negative zero',()=>{
 const f=read(JSON.stringify(position()).replace('"delta":0','"delta":-0')),r=decodeHealthWire(encodeHealthWire(f));assert.equal(r.packet.data.ts,f.packet.data.ts);assert.deepEqual(r.raw.bytes,f.raw.bytes);assert.equal(Object.is(r.packet.data.palm.delta,-0),true);
});
test('actual module worker imports just the pure protocol and returns owned native data',async()=>{
 const url=new URL('../dist/local/senso.js',import.meta.url).href;
 const worker=new Worker(new URL('data:text/javascript,'+encodeURIComponent(`import{parentPort,workerData}from'node:worker_threads';import{decodeSensoMessage}from${JSON.stringify(url)};parentPort.postMessage(decodeSensoMessage(workerData,{protocol:'dk3'}));`)),{workerData:JSON.stringify(position())});
 try{const r=await new Promise((resolve,reject)=>{worker.once('message',resolve);worker.once('error',reject);});assert.equal(r.packet.data.ts,'00018446744073709551615');assert.ok(r.raw.bytes instanceof Uint8Array);}finally{await worker.terminate();}
});
