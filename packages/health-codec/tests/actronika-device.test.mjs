import test from 'node:test';
import assert from 'node:assert/strict';
import {actronikaDevice} from '../dist/local/actronika.js';
import {createHealthApi} from '../dist/api/index.js';
import {hostFixture,selection} from './fixtures/actronika-device.mjs';
const tick=()=>new Promise(r=>setImmediate(r));
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return{promise,resolve};};
test('status preserves terminal source data and cleanup after acquisition failure without native access',async()=>{
 const f=await setup();const failed=f.device.getEvents();
 await assert.rejects(f.emit('connection',{record:{state:3,error:-17,serialNumber:1234},nativeTick:99n}),{code:'source'});await failed;await tick();
 const r=await f.device.command('status');assert.equal(r.status,'ok');assert.equal(r.data.closed,true);assert.equal(r.data.lastConnectionEvent.record.error,-17);assert.equal(r.data.lastConnectionEvent.nativeTick,99n);assert.equal(r.data.cleanup.forced,false);
 assert.equal(r.data.descriptor.device.serialNumber,1234);assert.equal(f.state.opens,1);assert.equal(f.state.closes,1);await f.api.close();
});
test('reserved status remains available while a normal event read holds the ordinary lane',async()=>{
 const f=hostFixture(),definition=actronikaDevice({host:f.host,sourceId:'host-A',selection}),api=createHealthApi({vest:definition},{maxConcurrent:1});const d=await api.start('vest');
 const reading=d.getEvents();await tick();const status=await d.command('status');assert.equal(status.status,'ok');assert.equal(status.data.closed,false);assert.equal(status.data.lastConnectionEvent,null);
 const sent=f.emit('connection');await reading;await sent;await api.close();
});
test('status excludes global log text and rejects arbitrary request fields',async()=>{
 const f=await setup({logs:true});const sent=f.emit('log');await f.device.getEvents();await sent;
 const status=await f.device.command('status');assert.equal(status.data.lastConnectionEvent,null);assert.equal(JSON.stringify(status,(_,v)=>typeof v==='bigint'?String(v):v).includes('native source log'),false);
 assert.notEqual((await f.device.command('status',{sourceId:'other'})).status,'ok');await f.api.close();
});
test('status cannot use an old generation context or run after common disconnect',async()=>{
 const f=await setup(),old=f.definition.api.connection();await f.device.disconnect();assert.equal((await f.device.command('status')).status,'setup-required');await f.device.start();
 assert.throws(()=>f.definition.commands.status(undefined,{session:old,signal:new AbortController().signal}),{code:'closed'});await f.api.close();
});
async function setup(options={},native={}){const f=hostFixture(native),definition=actronikaDevice({host:f.host,sourceId:'host-A',selection,...options}),api=createHealthApi({vest:definition}),device=await api.start('vest');return{...f,definition,api,device};}
test('inert construction,pinned selection,cached profile,exact native tools and clean owned release',async()=>{
 const f=hostFixture(),chosen={...selection},definition=actronikaDevice({host:f.host,sourceId:'host-A',selection:chosen});chosen.serialNumber=99;assert.equal(f.state.opens,0);
 const api=createHealthApi({vest:definition}),d=await api.start('vest');assert.equal(f.state.request.selection.serialNumber,1234);assert.equal(f.state.request.logs,false);assert.equal(f.state.request.expectedSdkVersion,'1.6.1');assert.equal(d.api.native,f.host.api);assert.equal(d.api.connection(),f.state.connection);assert.equal(d.api.connection().nativeMethod().exact,true);
 const r=await d.getProfile();f.state.connection.descriptor.device.deviceVersion='mutated';assert.equal(r.data.profile.device.deviceVersion,'1.3.0');assert.equal((await d.getProfile()).raw,r.raw);assert.equal(f.state.sequence,0);assert.deepEqual(d.capabilities().read.slice().sort(),['events','profile']);assert.deepEqual(d.capabilities().commands,['status']);assert.deepEqual(d.capabilities().reservedCommands,['status']);
 await api.close();assert.equal(d.api.lastCloseResult.forced,false);assert.equal(d.api.lastCloseResult.native.extra.native,true);assert.equal(d.api.lastFailure,undefined);assert.equal(f.state.closes,1);
});
test('connection events keep full identity,raw alias and owned native metadata',async()=>{
 const f=await setup();try{const source=f.envelope('connection',{extension:new Uint8Array([1,2])}),sent=f.state.callbacks.push(source);source.record.error=-99;source.extension[0]=9;const r=await f.device.getEvents();await sent;assert.equal(r.raw,r.data.events);assert.equal(r.data.events.record.error,0);assert.equal(r.raw.extension[0],1);assert.equal(r.raw.scope,'device');assert.equal(f.device.api.lastConnectionEvent,r.raw);}finally{await f.api.close();}
});
test('SDK-global logs are opt-in,explicitly scoped and do not become per-device connection data',async()=>{
 const f=await setup({logs:true});try{const sent=f.emit('log'),r=await f.device.getEvents();await sent;assert.equal(r.data.events.scope,'sdk-global');assert.equal(r.raw.record.message,'native source log');assert.equal(Object.hasOwn(r.raw.record,'serialNumber'),false);assert.equal(f.device.api.lastConnectionEvent,undefined);}finally{await f.api.close();}
 const disabled=await setup();await assert.rejects(disabled.emit('log'),{code:'identity'});assert.equal(disabled.device.api.lastFailure,'identity');await disabled.api.close();
});
for(const[state,error]of [[-1,0],[1,0],[3,0],[99,0],[0,-17]])test(`terminal native state${state}/error${error} closes immediately and retains the final connection record`,async()=>{
 const f=await setup();const read=f.device.getEvents();await assert.rejects(f.emit('connection',{record:{state,error,serialNumber:1234}}),{code:'source'});assert.notEqual((await read).status,'ok');assert.equal(f.device.api.lastConnectionEvent.record.state,state);assert.equal(f.device.api.lastConnectionEvent.record.error,error);await f.api.close();assert.equal(f.state.closes,1);
});
for(const field of ['sourceId','sessionId','serialNumber','scope'])test(`source identity drift:${field}`,async()=>{
 const f=await setup();const event=f.envelope();if(field==='serialNumber')event.record.serialNumber=999;else event[field]='wrong';await assert.rejects(f.state.callbacks.push(event),{code:'identity'});assert.equal(f.device.api.lastConnectionEvent,undefined);await f.api.close();
});
test('logs cannot claim device scope or leak into connection-only delivery',async()=>{
 const f=await setup({logs:true});await assert.rejects(f.emit('log',{scope:'device'}),{code:'identity'});await f.api.close();
});
test('sequence/receipt-clock regressions reject while unknown callback fields remain allowed',async()=>{
 for(const bad of [{sequence:0},{receivedMonotonicNs:-1n},{receivedMonotonicNs:18446744073709551616n},{sequence:1.5}]){const f=await setup();await assert.rejects(f.emit('connection',bad),{code:'identity'});await f.api.close();}
 const f=await setup();const sent=f.emit('connection',{receivedMonotonicNs:100n});await f.device.getEvents();await sent;await assert.rejects(f.emit('connection',{receivedMonotonicNs:99n}),{code:'identity'});await f.api.close();
});
test('descriptor SDK/model/serial/output/firmware/log drift rejects before common readiness',async()=>{
 for(const mutate of [d=>d.sdkVersion='other',d=>d.device.serialNumber=2,d=>d.device.outputType=1,d=>d.device.deviceType=123,d=>d.device.deviceVersion='other',d=>d.logs=true]){
  const f=hostFixture({describe:mutate}),definition=actronikaDevice({host:f.host,sourceId:'host-A',selection:{...selection,deviceVersion:'1.3.0'}}),api=createHealthApi({vest:definition});await assert.rejects(api.start('vest'));await api.close();assert.equal(f.state.closes,1);assert.equal(definition.api.lastFailure,'identity');
 }
});
test('factory inspects no host getters and class prototype open retains its receiver',async()=>{
 let calls=0;for(const key of ['api','open']){const host={api:{},open(){}};Object.defineProperty(host,key,{get(){calls++;return {};}});assert.throws(()=>actronikaDevice({host,sourceId:'a',selection}));}assert.equal(calls,0);
 const f=hostFixture();class Host{api=f.host.api;async open(...args){assert.equal(this.api,f.host.api);return f.host.open(...args);}}const api=createHealthApi({vest:actronikaDevice({host:new Host(),sourceId:'host-A',selection})});await api.start('vest');await api.close();
});
test('native descriptor/close accessors reject without invoking SDK getters',async()=>{
 for(const key of ['descriptor','close']){let calls=0;const f=hostFixture({native(n){Object.defineProperty(n,key,{get(){calls++;return {};}});}}),api=createHealthApi({vest:actronikaDevice({host:f.host,sourceId:'host-A',selection})});await assert.rejects(api.start('vest'));await api.close();assert.equal(calls,0);}
});
test('one common consumer holds callback credit until it advances or returns',async()=>{
 const f=await setup();try{const stream=f.device.stream('events');let released=false;const pushed=f.emit().then(()=>released=true);await stream.next();await tick();assert.equal(released,false);assert.equal((await f.device.getEvents()).code,'busy');assert.equal(f.device.api.stats().retainedReadings,1);await stream.return();await pushed;assert.equal(released,true);}finally{await f.api.close();}
});
test('unpausable count and byte overflow end the source visibly',async()=>{
 const f=await setup({maxBufferedReadings:1});const first=f.emit();await assert.rejects(f.emit(),{code:'capacity'});await first;assert.equal(f.device.api.lastFailure,'capacity');await f.api.close();
 const bytes=await setup({maxBufferedBytes:1});await assert.rejects(bytes.emit(),{code:'capacity'});await bytes.api.close();
});
test('native faults and read cancellation wake pending consumers without exposing native text',async()=>{
 const f=await setup();const reading=f.device.getEvents();f.state.callbacks.fail(Error('SDK_SECRET'));const r=await reading;assert.equal(r.status,'source-error');assert.equal(JSON.stringify(r).includes('SDK_SECRET'),false);await f.api.close();
 const cancelled=await setup(),controller=new AbortController(),pending=cancelled.device.getEvents({signal:controller.signal});controller.abort();assert.equal((await pending).status,'aborted');await cancelled.api.close();assert.equal(cancelled.state.closes,1);
});
test('host ownership excludes parallel definitions and clean cleanup permits a new lifetime',async()=>{
 const f=await setup(),second=actronikaDevice({host:f.host,sourceId:'host-A',selection}),api=createHealthApi({vest:second});await assert.rejects(api.start('vest'));assert.equal(f.state.opens,1);await f.api.close();const d=await api.start('vest');assert.notEqual(d.api.connection().descriptor.sessionId,'sdk-session-1');await api.close();assert.equal(f.state.opens,2);
});
test('forced,missing,wrong-scope and partially released cleanup cannot erase ownership',async()=>{
 for(const extra of [{forced:true},{callbacksDrained:false},{ownedLogCallbackReleased:false},{sourceId:'other'},{sessionId:'wrong'},{instanceId:99}]){
  const options={},f=hostFixture(options),definition=actronikaDevice({host:f.host,sourceId:'host-A',selection}),api=createHealthApi({vest:definition});await api.start('vest');options.closeReceipt={sourceId:'host-A',sessionId:'sdk-session-1',serialNumber:1234,outputType:2,instanceId:0,callbacksDrained:true,disconnected:true,sdkReleased:true,ownedLogCallbackReleased:true,forced:false,...extra};await api.close();const receipt=definition.api.lastCloseResult;assert.equal(receipt.forced,true);const next=createHealthApi({vest:actronikaDevice({host:f.host,sourceId:'host-A',selection})});await assert.rejects(next.start('vest'));await next.close();assert.equal(definition.api.lastCloseResult,receipt);
 }
});
test('a timed-out close remains uncertain until its actual late clean receipt',async()=>{
 const wait=deferred(),f=await setup({closeTimeoutMs:5},{closeWait:wait.promise});await f.api.close();assert.equal(f.device.api.lastCloseResult.forced,true);wait.resolve();await tick();assert.equal(f.device.api.lastCloseResult.forced,false);const api=createHealthApi({vest:actronikaDevice({host:f.host,sourceId:'host-A',selection})});await api.start('vest');await api.close();
});
test('a late open after startup abort closes even a malformed descriptor',async()=>{
 for(const bad of [false,true]){const wait=deferred(),f=hostFixture({beforeOpen:()=>wait.promise,...(bad?{describe:d=>d.sdkVersion='bad'}:{})}),definition=actronikaDevice({host:f.host,sourceId:'host-A',selection}),api=createHealthApi({vest:definition}),controller=new AbortController(),pending=api.start('vest',{signal:controller.signal});await tick();controller.abort();await assert.rejects(pending);assert.equal(f.state.signal.aborted,true);wait.resolve();await tick();await tick();assert.equal(f.state.closes,1);assert.equal(definition.api.lastCloseResult.forced,false);await api.close();}
});
test('startup timeout retains pending ownership until late native cleanup',async()=>{
 const wait=deferred(),f=hostFixture({beforeOpen:()=>wait.promise}),definition=actronikaDevice({host:f.host,sourceId:'host-A',selection}),api=createHealthApi({vest:definition},{setupTimeoutMs:5});await assert.rejects(api.start('vest'));assert.equal(definition.api.lastCloseResult.forced,true);const other=createHealthApi({vest:actronikaDevice({host:f.host,sourceId:'host-A',selection})});await assert.rejects(other.start('vest'));wait.resolve();await tick();await tick();assert.equal(definition.api.lastCloseResult.forced,false);await api.close();await other.close();
});
test('failed open accepts only own checked cleanup receipts;getters never certify release',async()=>{
 for(const valid of [true,false]){let getters=0;const error=Error('SECRET'),options={openError:error},f=hostFixture(options);if(valid)error.closeResult={sourceId:'host-A',sessionId:'failed',serialNumber:1234,outputType:2,instanceId:null,callbacksDrained:true,disconnected:true,sdkReleased:true,ownedLogCallbackReleased:true,forced:false};else Object.defineProperty(error,'closeResult',{get(){getters++;return {};}});const definition=actronikaDevice({host:f.host,sourceId:'host-A',selection}),api=createHealthApi({vest:definition});await assert.rejects(api.start('vest'));assert.equal(getters,0);assert.equal(definition.api.lastCloseResult.forced,!valid);options.openError=undefined;if(valid)await api.start('vest');else await assert.rejects(api.start('vest'));await api.close();}
});
test('early callbacks wait for verified readiness and match the eventual descriptor session',async()=>{
 let sent;const f=await setup({}, {beforeOpen:state=>{sent=state.callbacks.push({sourceId:'host-A',sessionId:state.connection.descriptor.sessionId,sequence:1,receivedMonotonicNs:0n,recordType:'ConnectionCallback',scope:'device',record:{state:0,error:0,serialNumber:1234}});}});const r=await f.device.getEvents();await sent;assert.equal(r.status,'ok');await f.api.close();
});
test('old callbacks and source contexts cannot affect a reopened generation',async()=>{
 const f=await setup(),callback=f.state.callbacks,event=f.envelope(),oldSession=f.definition.api.connection();await f.device.disconnect();await f.device.start();await assert.rejects(callback.push(event),{code:'closed'});assert.equal(f.device.api.stats().validated,0);await assert.rejects(async()=>f.definition.getProfile(undefined,{session:oldSession,signal:new AbortController().signal}),{code:'closed'});await f.api.close();
});
test('setup rejects autodetection,serial sentinels,bad selection/bounds and retargeting input before native open',async()=>{
 const f=hostFixture();for(const s of [{...selection,serialNumber:0},{...selection,serialNumber:4294967295},{...selection,outputType:0},{...selection,deviceType:-1}])assert.throws(()=>actronikaDevice({host:f.host,sourceId:'host-A',selection:s}));assert.throws(()=>actronikaDevice({host:f.host,sourceId:'host-A',selection,maxBufferedReadings:0}));assert.equal(f.state.opens,0);
 const api=createHealthApi({vest:actronikaDevice({host:f.host,sourceId:'host-A',selection})});await assert.rejects(api.start('vest',{selection:{serialNumber:9}}));assert.equal(f.state.opens,0);await api.close();
});
