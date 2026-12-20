import test from 'node:test';
import assert from 'node:assert/strict';
import {createActronikaEffectController,ActronikaEffectError} from '../dist/local/actronika.js';
import {effectFixture,effectProperties} from './fixtures/actronika-effects.mjs';
const bad=code=>e=>e instanceof ActronikaEffectError&&e.code===code;
const request=(extra={})=>({patternId:12,properties:effectProperties(),...extra});
const setup=options=>{const f=effectFixture(options);return{...f,c:createActronikaEffectController(f.options)};};

test('inert construction,exact tools and original copied command fields',async()=>{
 const f=setup();assert.equal(f.calls.length,0);assert.equal(f.c.api,f.sdk);assert.equal(f.c.connection,f.connection);
 const r=request(),e=f.c.play(r);r.properties.volume=250;
 assert.equal(e.effectId,1);assert.equal(e.properties.volume,100);assert.equal(e.properties.heading,720);assert.ok(Object.isFrozen(e.properties));
 assert.deepEqual(f.calls.map(c=>c[0]),['serial','model','connection','play']);assert.equal(f.calls[3][3],e.properties);
 const receipt=e.stop();assert.equal(receipt,await e.done);assert.equal(receipt.status,'sdk-reported-stopped');assert.equal(receipt.physicalStopConfirmed,false);
 assert.deepEqual(receipt.native,{stopStatus:0,state:-1});assert.equal(f.c.activeEffects,0);assert.equal(f.c.close().forced,false);
});
test('full strict command shape/ranges reject before SDK calls',()=>{
 const f=setup(),invalid=[{maxDuration:0},{maxDuration:Infinity},{maxDuration:NaN},{maxDuration:31},{maxDuration:1e-50},{playAtTime:1},{playAtTime:-1},{repeatCount:-1},{repeatCount:0.2},{priority:0},{volume:251},{speed:0.001},{repeatDelay:-1},{heading:1e100},{effectBoost:101},{height:2},{frontBackAddition:1},{extra:true}];
 for(const p of invalid)assert.throws(()=>f.c.play(request({properties:effectProperties(p)})),bad('input'));
 assert.throws(()=>f.c.play(request({patternId:0})),bad('input'));
 assert.throws(()=>f.c.play(request({serialNumber:88})),bad('input'));
 const p=effectProperties();delete p.tilting;assert.throws(()=>f.c.play(request({properties:p})),bad('input'));
 assert.equal(f.calls.length,0);f.c.close();
});
test('float32 duration rounding cannot exceed configured policy',()=>{
 const f=setup({controller:{maxDurationSeconds:0.1}});
 assert.throws(()=>f.c.play(request({properties:effectProperties({maxDuration:0.1})})),bad('input'));
 assert.equal(f.calls.length,0);f.c.close();
});
test('request,properties,descriptor and SDK method accessors never execute',()=>{
 let getters=0;const f=setup();
 for(const input of [Object.defineProperty(request(),'properties',{get(){getters++;return effectProperties();}}),request({properties:Object.defineProperty(effectProperties(),'volume',{get(){getters++;return 100;}})})])assert.throws(()=>f.c.play(input),bad('input'));
 f.c.close();
 const g=effectFixture();Object.defineProperty(g.sdk,'ski_playEffect',{get(){getters++;return()=>1;}});assert.throws(()=>createActronikaEffectController(g.options),bad('input'));
 const h=effectFixture();Object.defineProperty(h.connection,'descriptor',{get(){getters++;return{};}});assert.throws(()=>createActronikaEffectController(h.options),bad('input'));
 assert.equal(getters,0);
});
test('prototype native methods retain their receiver',()=>{
 const f=effectFixture();const proto={};for(const k of Object.keys(f.sdk).filter(k=>k.startsWith('ski_'))){const original=f.sdk[k];proto[k]=function(...args){assert.equal(this,f.sdk);return original(...args);};delete f.sdk[k];}Object.setPrototypeOf(f.sdk,proto);
 const c=createActronikaEffectController(f.options);c.play(request()).stop();assert.equal(c.close().forced,false);
});
test('finite deadline requests zero fade without polling/history',async()=>{
 const f=setup(),e=f.c.play(request({properties:effectProperties({maxDuration:0.008})}));
 const receipt=await e.done;assert.equal(receipt.reason,'deadline');assert.equal(receipt.forced,false);
 assert.equal(f.calls.filter(c=>c[0]==='state').length,1);assert.deepEqual(f.calls.find(c=>c[0]==='stop'),['stop',7,1,0]);
 assert.deepEqual(f.c.close().effects,[]);
});
test('request cancellation stops only its owned effect',async()=>{
 const f=setup(),abort=new AbortController(),a=f.c.play(request({signal:abort.signal})),b=f.c.play(request());abort.abort();
 assert.equal((await a.done).reason,'aborted');assert.equal(f.c.activeEffects,1);assert.equal(f.c.closed,false);b.stop();f.c.close();
});
test('pre-aborted requests do no I/O',()=>{
 const f=setup(),abort=new AbortController();abort.abort();assert.throws(()=>f.c.play(request({signal:abort.signal})),bad('aborted'));assert.equal(f.calls.length,0);f.c.close();
});
test('native lifetime abort closes and stops all owned effects',async()=>{
 const f=setup(),a=f.c.play(request()),b=f.c.play(request());f.lifetime.abort();
 assert.equal(f.c.closed,true);assert.equal((await a.done).reason,'close');assert.equal((await b.done).forced,false);assert.equal(f.c.lastCloseResult.effects.length,2);
 assert.equal(f.c.lastCloseResult.forced,false);assert.throws(()=>f.c.play(request()),bad('closed'));
});
test('capacity refuses excess effects without extra I/O',()=>{
 const f=setup({controller:{maxEffects:1}});f.c.play(request());const count=f.calls.length;assert.throws(()=>f.c.play(request()),bad('busy'));assert.equal(f.calls.length,count);f.c.close();
});
test('same API/native instance ownership survives alternate connection wrappers',()=>{
 const f=setup(),other=createActronikaEffectController({...f.options,connection:{...f.connection}});f.c.play(request());
 assert.throws(()=>other.play(request()),bad('busy'));f.c.close();other.play(request()).stop();other.close();
});
test('a stale stopped effect handle never stops a reused native effect ID',()=>{
 const f=setup({play:()=>10}),a=f.c.play(request());a.stop();const b=f.c.play(request());const calls=f.calls.length;a.stop();assert.equal(f.calls.length,calls);assert.equal(f.c.activeEffects,1);b.stop();f.c.close();
});
for(const [name,change] of [['serial',f=>{f.state.serial=88;}],['model',f=>{f.state.model=42;}],['descriptor',f=>{f.connection.descriptor.sessionId='replaced';}],['connection',f=>{f.state.connectionState=3;}]])test('source '+name+' drift prevents playback',()=>{
 const f=setup();change(f);assert.throws(()=>f.c.play(request()),bad(name==='connection'?'source':'identity'));assert.equal(f.calls.some(c=>c[0]==='play'),false);assert.equal(f.c.closed,true);
});
test('identity drift on stop never sends effect control to another serial',async()=>{
 const f=setup(),e=f.c.play(request());f.state.serial=99;const r=e.stop();assert.equal(r.forced,true);assert.equal(f.calls.some(c=>c[0]==='stop'),false);assert.equal((await e.done).native.stopStatus,null);
 assert.equal(f.c.lastCloseResult.forced,true);
});
test('SDK negative play status is retained without inventing an owned effect',()=>{
 const f=setup({play:()=>-99});assert.throws(()=>f.c.play(request()),e=>bad('sdk')(e)&&e.nativeStatus===-99);assert.equal(f.c.activeEffects,0);assert.equal(f.c.close().forced,false);
});
test('unknown play result/exception quarantines ownership until scoped native cleanup',()=>{
 for(const play of [()=>0,()=>{throw Error('private SDK text');}]){
  const f=setup({play});assert.throws(()=>f.c.play(request()),e=>e instanceof ActronikaEffectError&&!e.message.includes('private'));
  assert.equal(f.c.lastCloseResult.forced,true);const other=createActronikaEffectController(f.options);assert.throws(()=>other.play(request()),bad('busy'));
  assert.throws(()=>f.c.releaseAfterNativeClose(f.receipt({sessionId:'wrong'})),bad('ownership'));
  f.c.releaseAfterNativeClose(f.receipt());assert.throws(()=>other.play(request()),e=>e.code!=='busy');other.releaseAfterNativeClose(f.receipt());
 }
});
test('duplicate active native IDs stop known ownership and remain quarantined',()=>{
 const f=setup({play:()=>10}),a=f.c.play(request());assert.throws(()=>f.c.play(request()),bad('ownership'));assert.equal(f.c.activeEffects,0);assert.equal(f.c.lastCloseResult.forced,true);assert.equal(a.stop().effectId,10);
});
test('one failed stop still attempts remaining effects and preserves signed statuses',async()=>{
 const f=setup({stop:({effect})=>effect===1?-94:0}),a=f.c.play(request()),b=f.c.play(request());const r=f.c.close();
 assert.equal(r.forced,true);assert.deepEqual(f.calls.filter(c=>c[0]==='stop').map(c=>c[2]),[1,2]);assert.equal((await a.done).native.stopStatus,-94);assert.equal((await b.done).forced,false);
});
test('unknown or non-stopped native state remains unconfirmed',()=>{
 for(const effectState of [2,0,1,77,NaN]){const f=setup({effectState});assert.equal(f.c.play(request()).stop().forced,true);assert.equal(f.c.lastCloseResult.forced,true);}
});
test('reentrant abort during play retains ownership until returned ID is stopped',async()=>{
 let c,other,provisional;
 const f=effectFixture({play:()=>{f.lifetime.abort();provisional=c.lastCloseResult;assert.equal(provisional.forced,true);assert.throws(()=>other.play(request()),bad('busy'));return 4;}});
 c=createActronikaEffectController(f.options);const anotherLifetime=new AbortController();other=createActronikaEffectController({...f.options,signal:anotherLifetime.signal});
 const e=c.play(request());assert.equal((await e.done).forced,false);assert.equal(c.lastCloseResult.forced,false);assert.equal(c.lastCloseResult.effects[0].effectId,4);other.close();
});
test('reentrant close during stop is bounded and updates the final receipt',()=>{
 let c;const f=effectFixture({stop:()=>{assert.equal(c.close().forced,true);return 0;}});c=createActronikaEffectController(f.options);const e=c.play(request());assert.equal(e.stop().forced,false);assert.equal(c.lastCloseResult.forced,false);assert.equal(c.lastCloseResult.effects.length,1);
});
test('cleanup release is scoped,getter-safe and unavailable before close',()=>{
 const f=setup();assert.throws(()=>f.c.releaseAfterNativeClose(f.receipt()),bad('ownership'));f.c.close();let getters=0;
 assert.throws(()=>f.c.releaseAfterNativeClose(Object.defineProperty(f.receipt(),'sdkReleased',{get(){getters++;return true;}})),bad('input'));assert.equal(getters,0);
 for(const extra of [{forced:true},{sdkReleased:false},{instanceId:8},{outputType:1}])assert.throws(()=>f.c.releaseAfterNativeClose(f.receipt(extra)),bad('ownership'));
 f.c.releaseAfterNativeClose(f.receipt());
});
test('invalid configuration and source descriptors reject without SDK I/O',()=>{
 for(const change of [{maxEffects:0},{maxEffects:33},{maxDurationSeconds:0},{maxDurationSeconds:301},{maxDurationSeconds:1e-100},{signal:null},{extra:true}]){
  const f=effectFixture();assert.throws(()=>createActronikaEffectController({...f.options,...change}),bad('input'));assert.equal(f.calls.length,0);
 }
 for(const change of [d=>d.instanceId=-1,d=>d.sdkVersion='1.6.0',d=>d.device.serialNumber=0,d=>d.device.outputType=0,d=>d.device.deviceType=-1]){
  const f=effectFixture();change(f.connection.descriptor);assert.throws(()=>createActronikaEffectController(f.options),bad('input'));assert.equal(f.calls.length,0);
 }
});
test('stop exceptions are sanitized and cancellation listeners detach after stop',()=>{
 const f=setup({stop:()=>{throw Error('private native log');}}),abort=new AbortController(),e=f.c.play(request({signal:abort.signal}));
 const receipt=e.stop();assert.equal(receipt.forced,true);assert.equal(receipt.native.stopStatus,null);assert.equal(f.c.lastFailure,'source');
 const count=f.calls.length;abort.abort();f.lifetime.abort();e.stop();assert.equal(f.calls.length,count);assert.equal(JSON.stringify(receipt).includes('private'),false);
});
test('source cancellation reentering an identity check never reaches play',()=>{
 const f=effectFixture(),original=f.sdk.ski_getSkineticSerialNumber;f.sdk.ski_getSkineticSerialNumber=function(...args){f.lifetime.abort();return original(...args);};
 const c=createActronikaEffectController(f.options);assert.throws(()=>c.play(request()),bad('closed'));assert.equal(f.calls.some(c=>c[0]==='play'),false);assert.equal(c.lastCloseResult.forced,false);
});
