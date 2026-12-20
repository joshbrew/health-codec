import test from 'node:test';
import assert from 'node:assert/strict';
import {teslasuitDevice} from '../dist/local/teslasuit.js';
import {createHealthApi} from '../dist/api/index.js';
import {teslasuitHostFixture,selected,sdkVersion,allStreams,streamFixture,good,unavailable} from './fixtures/teslasuit-device.mjs';
const tick=()=>new Promise(r=>setImmediate(r));
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return{promise,resolve};};
async function setup(extra={},native={}){const f=teslasuitHostFixture(native),definition=teslasuitDevice({host:f.host,sourceId:'host-A',selection:selected,expectedSdkVersion:sdkVersion,streams:allStreams,...extra}),api=createHealthApi({suit:definition}),device=await api.start('suit');return{...f,definition,api,device};}
test('factory is inert,identity bytes private,profile cached and native tools exact',async()=>{
 const f=teslasuitHostFixture(),chosen=structuredClone(selected),version={...sdkVersion},definition=teslasuitDevice({host:f.host,sourceId:'host-A',selection:chosen,expectedSdkVersion:version,streams:{ppg:'owned',hrv:'owned'}});
 chosen.device.uuid.fill(255);version.build=999;assert.equal(f.state.opens,0);
 const api=createHealthApi({suit:definition}),d=await api.start('suit');assert.equal(f.state.request.selection.device.uuid[0],0);assert.equal(f.state.request.expectedSdkVersion.build,7);
 assert.equal(d.api.native,f.host.api);assert.equal(d.api.connection(),f.state.connection);assert.equal(d.api.connection().nativeMethod().exact,true);
 const p=await d.getProfile();assert.equal(p.raw,p.data.profile);assert.equal((await d.getProfile()).raw,p.raw);assert.equal(p.data.profile.sdkVersion.build,7);
 assert.deepEqual(d.capabilities().read.slice().sort(),['events','heartRate','hrv','ppg','profile']);assert.deepEqual(d.capabilities().commands,['status']);
 await api.close();assert.equal(d.api.lastCloseResult.forced,false);assert.equal(d.api.lastFailure,undefined);assert.equal(f.state.closes,1);
});
for(const [kind,getter]of [['mocapSensors','getAccelerometer'],['mocapSkeleton','getActivity'],['ppg','getHeartRate'],['rawPpg','getPpg'],['hrv','getHrv'],['emg','getEmg'],['bia','getBodyComposition'],['currentFeedback','getEvents'],['forcePositions','getActivity']])test('complete owned '+kind+' native data through '+getter,async()=>{
 const f=await setup();try{const source=f.envelope(kind,{extra:{bytes:new Uint8Array([7,9]),tick:99n}}),sent=f.state.callbacks.push(source);source.extra.bytes[0]=0;
  if(kind==='rawPpg')source.data.nodes[0].infrared_data.value[1]=0n;
  if(kind==='emg')source.data.nodes[0].channels[0].channel_data.value[0]=0n;
  const r=await f.device[getter]();await sent;assert.equal(r.status,'ok');assert.equal(r.raw.kind,kind);assert.equal(r.raw,Object.values(r.data)[0]);assert.equal(r.raw.extra.bytes[0],7);assert.equal(r.raw.extra.tick,99n);
  if(kind==='emg')assert.equal(r.raw.data.nodes[0].channels[0].channel_data.value[0],-9223372036854775808n);
  if(kind==='rawPpg'){assert.equal(r.raw.data.nodes[0].infrared_data.value[1],18446744073709551615n);assert.equal(r.raw.data.nodes[0].blue_data.available,false);}
  if(kind==='ppg')assert.equal(r.raw.data.nodes[0].is_heart_rate_valid.value,false);
 }finally{await f.api.close();}
});
test('shared producer receipts coalesce motion and PPG/HRV and never stop attached BIA',async()=>{
 const f=await setup();await f.api.close();const r=f.device.api.lastCloseResult.native;
 assert.equal(r.streams.length,7);assert.equal(r.streams.filter(s=>s.subsystem==='ppg').length,1);assert.equal(r.streams.filter(s=>s.subsystem==='mocap').length,1);
 assert.equal(r.streams.find(s=>s.subsystem==='bia').ownedStreamingStopped,null);
});
test('unavailable good-family values remain null without fabricated outputs',async()=>{
 const f=await setup();const data=streamFixture('ppg');data.nodes[0].heart_rate=unavailable(1);
 const sent=f.emit('ppg',{data}),r=await f.device.getHeartRate();await sent;assert.equal(r.raw.data.nodes[0].heart_rate.available,false);assert.equal(r.raw.data.nodes[0].heart_rate.value,null);await f.api.close();
});
for(const [name,mutate]of [
 ['bad-status-output',d=>{d.nodes[0].heart_rate={status:-1,available:true,value:72};}],
 ['unavailable-buffer',d=>{d.nodes[0].heart_rate={status:0,available:false,value:0};}],
 ['missing-output',d=>{delete d.nodes[0].timestamp;}],
 ['count-mismatch',d=>{d.number_of_nodes=good(2);}],
 ['duplicate-node',d=>{d.node_indexes=good(new Uint8Array([3,3]));d.number_of_nodes=good(2);d.nodes.push(d.nodes[0]);}],
 ['wrong-validity',d=>{d.nodes[0].is_heart_rate_valid=good(1);}],
 ['number-timestamp',d=>{d.nodes[0].timestamp=good(99);}],
])test('reject '+name+' before delivery',async()=>{
 const f=await setup();const data=streamFixture('ppg');mutate(data);await assert.rejects(f.emit('ppg',{data}),{code:'format'});assert.equal(f.device.api.lastFailure,'format');await f.api.close();
});
test('64-bit raw arrays,size mismatches and independent EMG timestamp sizes are checked',async()=>{
 for(const change of [d=>{d.nodes[0].infrared_data=good(new Float64Array([1,2]));},d=>{d.nodes[0].data_size=good(1n);},d=>{d.nodes[0].data_size=unavailable();}]){
  const f=await setup(),data=streamFixture('rawPpg');change(data);await assert.rejects(f.emit('rawPpg',{data}),{code:'format'});await f.api.close();
 }
 const f=await setup(),sent=f.emit('emg'),r=await f.device.getEmg();await sent;assert.equal(r.raw.data.nodes[0].timestamps.value.length,1);assert.equal(r.raw.data.nodes[0].channels[0].channel_data.value.length,2);await f.api.close();
});
test('BIA repeated frequencies preserve source order without normalizing measurements',async()=>{
 const f=await setup(),data=streamFixture('bia'),c=data.channels[0];c.number_of_frequencies=good(2n);c.frequencies=good(new Uint32Array([1000,1000]));c.measurements.push(structuredClone(c.measurements[0]));
 const sent=f.emit('bia',{data}),r=await f.device.getBodyComposition();await sent;assert.equal(r.raw.data.channels[0].measurements.length,2);await f.api.close();
});
test('only selected callbacks are admitted;metric filtering exposes ignored counters',async()=>{
 const f=await setup({streams:{ppg:'owned',hrv:'owned'}});
 const read=f.device.getHeartRate(),hrv=f.emit('hrv');await hrv;const sent=f.emit('ppg');await read;await sent;assert.equal(f.device.api.stats().ignored,1);
 await assert.rejects(f.emit('rawPpg'),{code:'identity'});await f.api.close();
});
for(const field of ['sourceId','sessionId','device','sequence','receivedMonotonicNs'])test('reject source identity/order drift:'+field,async()=>{
 const f=await setup(),event=f.envelope('ppg');if(field==='device')event.device={uuid:new Uint8Array(16).fill(255)};else if(field==='sequence')event.sequence=0;else if(field==='receivedMonotonicNs')event.receivedMonotonicNs=-1n;else event[field]='wrong';
 await assert.rejects(f.state.callbacks.push(event),{code:'identity'});await f.api.close();
});
test('detach and unknown events close immediately with exact terminal status preserved',async()=>{
 for(const event of [2,99]){const f=await setup(),read=f.device.getEvents();await assert.rejects(f.emit('deviceEvent',{data:{event},nativeTick:99n}),{code:'source'});await read;await tick();
  const s=await f.device.command('status');assert.equal(s.status,'ok');assert.equal(s.data.closed,true);assert.equal(s.data.lastDeviceEvent.data.event,event);assert.equal(s.data.lastDeviceEvent.nativeTick,99n);assert.equal(f.state.closes,1);await f.api.close();}
});
test('SDK,product,side,stream and serial mismatches reject readiness;request UUID mutation cannot retarget private identity',async()=>{
 for(const describe of [d=>{d.sdkVersion={...d.sdkVersion,build:8};},d=>{d.productType=2;},d=>{d.deviceSide=1;},d=>{d.streams={ppg:'attached'};},d=>{d.serial='other';},d=>{d.device.uuid[0]=255;}]){
  const f=teslasuitHostFixture({describe}),definition=teslasuitDevice({host:f.host,sourceId:'host-A',selection:{...selected,serial:'selected-serial'},expectedSdkVersion:sdkVersion,streams:{ppg:'owned'}}),api=createHealthApi({suit:definition});await assert.rejects(api.start('suit'));assert.equal(definition.api.lastFailure,'identity');await api.close();
 }
});
test('one reader holds credit until advance/return;overflow closes without silent loss',async()=>{
 const f=await setup({maxBufferedReadings:1}),stream=f.device.stream('events');let released=false;const sent=f.emit('ppg').then(()=>released=true);await stream.next();assert.equal(released,false);
 assert.equal((await f.device.getPpg()).code,'busy');await stream.return();await sent;assert.equal(released,true);await f.api.close();
 const g=await setup({maxBufferedReadings:1}),first=g.emit('ppg').catch(()=>{});await assert.rejects(g.emit('hrv'),{code:'capacity'});await first;assert.equal(g.device.api.lastFailure,'capacity');await g.api.close();
});
test('read cancellation closes native lifetime;native failure text remains private',async()=>{
 const f=await setup(),abort=new AbortController(),read=f.device.getEvents({signal:abort.signal});await tick();abort.abort();assert.notEqual((await read).status,'ok');await f.api.close();assert.equal(f.state.closes,1);
 const g=await setup(),pending=g.device.getEvents();g.state.callbacks.fail(Error('private native text'));const r=await pending;assert.notEqual(r.status,'ok');assert.equal(JSON.stringify(r).includes('private'),false);await g.api.close();
});
test('same-host reuse needs a clean exact receipt;forced cleanup stays quarantined',async()=>{
 const f=await setup();await f.device.disconnect();await f.device.start();assert.equal(f.state.opens,2);await f.api.close();
 const options={},g=await setup({},options),close=g.state.connection.close;g.state.connection.close=async()=>({...await close(),forced:true,sdkReleased:false});
 // Native close method was captured at readiness;late replacement is not a cleanup override.
 await g.api.close();assert.equal(g.device.api.lastCloseResult.forced,false);
 const h=await setup({}, {native:n=>{const close=n.close;n.close=async()=>({...await close(),forced:true,sdkReleased:false});}});await h.api.close();assert.equal(h.device.api.lastCloseResult.forced,true);await assert.rejects(h.device.start());
});
test('attached receipts cannot claim stopping foreign producers and owned receipts require all stops',async()=>{
 for(const patch of [r=>{r.streams.find(s=>s.subsystem==='bia').ownedStreamingStopped=true;},r=>{r.streams.find(s=>s.subsystem==='ppg').ownedStreamingStopped=false;},r=>{r.streams.pop();},r=>{r.device.uuid=new Uint8Array(16).fill(99);}]){
  const f=await setup({}, {native:n=>{const close=n.close;n.close=async()=>{const r=await close();patch(r);return r;};}});await f.api.close();assert.equal(f.device.api.lastCloseResult.forced,true);await assert.rejects(f.device.start());
 }
});
test('timed-out close updates only on a genuinely late checked receipt',async()=>{
 const wait=deferred(),f=await setup({closeTimeoutMs:10},{closeWait:wait.promise});await f.device.disconnect();assert.equal(f.device.api.lastCloseResult.forced,true);await assert.rejects(f.device.start());
 wait.resolve();await tick();assert.equal(f.device.api.lastCloseResult.forced,false);await f.device.start();await f.api.close();
});
test('late open after abort cleans even a malformed returned descriptor',async()=>{
 const wait=deferred(),f=teslasuitHostFixture({beforeOpen:()=>wait.promise,native:n=>Object.defineProperty(n,'descriptor',{get(){throw Error('should not invoke');}})}),definition=teslasuitDevice({host:f.host,sourceId:'host-A',selection:selected,expectedSdkVersion:sdkVersion,streams:{ppg:'owned'}}),api=createHealthApi({suit:definition}),abort=new AbortController(),starting=api.start('suit',{signal:abort.signal});await tick();abort.abort();await assert.rejects(starting);wait.resolve();await tick();await tick();assert.equal(f.state.closes,1);assert.equal(definition.api.lastCloseResult.forced,false);await api.close();
});
test('query/startup retargeting and mutually inconsistent or active BIA requests reject',async()=>{
 const f=teslasuitHostFixture();for(const streams of [{},{ppg:'owned',hrv:'attached'},{mocapSensors:'owned',mocapSkeleton:'attached'},{bia:'owned'},{unknown:'owned'}])assert.throws(()=>teslasuitDevice({host:f.host,sourceId:'host-A',selection:selected,expectedSdkVersion:sdkVersion,streams}));assert.equal(f.state.opens,0);
 const g=await setup();assert.notEqual((await g.device.getPpg({node:3})).status,'ok');assert.notEqual((await g.device.command('status',{selection:selected})).status,'ok');await g.api.close();
 const h=teslasuitHostFixture(),api=createHealthApi({suit:teslasuitDevice({host:h.host,sourceId:'host-A',selection:selected,expectedSdkVersion:sdkVersion,streams:{ppg:'owned'}})});await assert.rejects(api.start('suit',{selection:selected}));assert.equal(h.state.opens,0);await api.close();
});
test('host API/open getters are not invoked;prototype methods keep receiver',async()=>{
 let getters=0;const bad=Object.defineProperty({open(){}},'api',{get(){getters++;return{};}});assert.throws(()=>teslasuitDevice({host:bad,sourceId:'host-A',selection:selected,expectedSdkVersion:sdkVersion,streams:{ppg:'owned'}}));assert.equal(getters,0);
 const f=teslasuitHostFixture(),open=f.host.open;delete f.host.open;Object.setPrototypeOf(f.host,{open(...args){assert.equal(this,f.host);return open.apply(this,args);}});const api=createHealthApi({suit:teslasuitDevice({host:f.host,sourceId:'host-A',selection:selected,expectedSdkVersion:sdkVersion,streams:{ppg:'owned'}})});await api.start('suit');await api.close();
});
for(const [kind,patch]of [
 ['mocapSensors',d=>{d.sensors[0].sensor.value.timestamp=1;}],
 ['mocapSkeleton',d=>{d.foot_contacts=good({left_foot:true,right_foot:0});}],
 ['hrv',d=>{delete d.hrv.value.sdnn;}],
 ['emg',d=>{d.nodes[0].channels[0].channel_data=good(new Float64Array([1,2]));}],
 ['bia',d=>{d.channels[0].number_of_frequencies=good(1);}],
 ['currentFeedback',d=>{d.nodes[0].channels[0].channel_value=good(4294967296);}],
 ['forcePositions',d=>{d.joints[0].flexion_angle=good(true);}],
])test(kind+' native field/schema rejection',async()=>{
 const f=await setup(),data=streamFixture(kind);patch(data);await assert.rejects(f.emit(kind,{data}),{code:'format'});await f.api.close();
});
test('startup timeout holds ownership until late native open actually cleans up',async()=>{
 const wait=deferred(),f=teslasuitHostFixture({beforeOpen:()=>wait.promise}),definition=teslasuitDevice({host:f.host,sourceId:'host-A',selection:selected,expectedSdkVersion:sdkVersion,streams:{ppg:'owned'}}),api=createHealthApi({suit:definition},{setupTimeoutMs:10});
 await assert.rejects(api.start('suit'));assert.equal(definition.api.lastCloseResult.forced,true);await assert.rejects(api.start('suit'));
 wait.resolve();await tick();await tick();assert.equal(f.state.closes,1);assert.equal(definition.api.lastCloseResult.forced,false);await api.start('suit');await api.close();
});
test('early copied callbacks wait for readiness and agree with the eventual native session',async()=>{
 let sent;const f=await setup({}, {beforeOpen:s=>{sent=s.callbacks.push({sourceId:s.request.sourceId,sessionId:s.connection.descriptor.sessionId,device:s.request.selection.device,sequence:1,receivedMonotonicNs:0n,kind:'ppg',data:streamFixture('ppg')});}});
 const r=await f.device.getPpg();await sent;assert.equal(r.status,'ok');await f.api.close();
});
test('completed startup signal detaches while the acquisition lifetime stays live',async()=>{
 const f=teslasuitHostFixture(),definition=teslasuitDevice({host:f.host,sourceId:'host-A',selection:selected,expectedSdkVersion:sdkVersion,streams:{ppg:'owned'}}),api=createHealthApi({suit:definition}),abort=new AbortController(),d=await api.start('suit',{signal:abort.signal});
 abort.abort();assert.equal(f.state.signal.aborted,false);const sent=f.emit('ppg');assert.equal((await d.getPpg()).status,'ok');await sent;await api.close();
});
test('full logical byte budget and descriptor/receipt accessors stay bounded and getter-safe',async()=>{
 const f=await setup({maxBufferedBytes:16});await assert.rejects(f.emit('emg'),{code:'capacity'});assert.equal(f.device.api.lastFailure,'capacity');await f.api.close();
 let getters=0;const g=teslasuitHostFixture({native:n=>Object.defineProperty(n,'descriptor',{get(){getters++;return{};}})}),api=createHealthApi({suit:teslasuitDevice({host:g.host,sourceId:'host-A',selection:selected,expectedSdkVersion:sdkVersion,streams:{ppg:'owned'}})});await assert.rejects(api.start('suit'));assert.equal(getters,0);await api.close();
});
