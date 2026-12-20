import test from 'node:test';import assert from 'node:assert/strict';
import {decodeManusNativeRecord,decodeManusNativeConnection,decodeManusNativeClose,manusDevice} from '../dist/local/manus.js';
import {createHealthApi,consumeHealthStream} from '../dist/api/index.js';
import {fixture,record,selection,connection,closed,copy} from './fixtures/manus-device.mjs';
const tick=()=>new Promise(r=>setImmediate(r));
const context=signal=>({signal:signal??new AbortController().signal});
const code=c=>e=>e.code===c;
async function setup(options={},config={}){const f=fixture(options),d=manusDevice({host:f.host,expectedSdkVersion:'3.2.1',...config}),ready=await d.setup(copy(selection),context());return {...f,d,c:{...context(),session:ready.session}};}
for(const stream of ['connected','disconnected','landscape','ergonomics','rawDevices','rawSkeletons','skeletons','trackers','gestures','log','system'])test('checked native '+stream+' envelope retains full raw',()=>{
 const original=record(stream),f=decodeManusNativeRecord(original);assert.equal(f.data.stream,stream);assert.equal(f.data.receivedMonotonicNs,101n);assert.equal(f.raw.value.sourceExtension.retain,'native');original.sourceExtension.retain='changed';assert.equal(f.raw.value.sourceExtension.retain,'native');
});
test('native log data and raw byte ownership are independent',()=>{const input=record('log'),r=decodeManusNativeRecord(input);input.payload.bytes[0]=5;r.raw.value.payload.bytes[1]=9;assert.deepEqual([...r.data.payload.bytes],[0,120,255,10]);});
test('native reader rejects unknown/unsafe envelope fields without running getters',()=>{
 let ran=false;const input=record('log');Object.defineProperty(input,'trap',{enumerable:true,get(){ran=true;return 0;}});assert.throws(()=>decodeManusNativeRecord(input));assert.equal(ran,false);
 for(const change of [r=>r.sequence=0,r=>r.sequence=9007199254740992,r=>r.receivedMonotonicNs=1,r=>r.stream='ppg',r=>r.payload.bytes=new DataView(new ArrayBuffer(4)),r=>r.payload.length=3]){const r=record('log');change(r);assert.throws(()=>decodeManusNativeRecord(r));}
});
test('native cross-record counts and identities are checked',()=>{
 for(const [stream,change]of [
 ['rawDevices',r=>r.payload.info.rawDeviceDataCount=0],['trackers',r=>r.payload.info.trackerCount=0],['rawSkeletons',r=>r.payload.skeletons[0].info.nodesCount=0],
 ['rawDevices',r=>{r.payload.devices.push(copy(r.payload.devices[0]));r.payload.info.rawDeviceDataCount=2;}],
 ['ergonomics',r=>r.payload.data[1]=copy(r.payload.data[0])],['gestures',r=>r.payload.sets[0].chunks[1].id=6],['gestures',r=>r.payload.sets[0].chunks.pop()],['gestures',r=>r.payload.sets[0].sourceIndex=1],['gestures',r=>r.payload.sets[0].chunks[1].isUserID=true],
 ]){const r=record(stream);change(r);assert.throws(()=>decodeManusNativeRecord(r),stream);}
});
test('envelope snapshot budgets include all chunks and unknown data',()=>{
 const r=record('rawDevices');r.unused='x'.repeat(5000);assert.throws(()=>decodeManusNativeRecord(r,{maxBytes:1024}),code('capacity'));assert.throws(()=>decodeManusNativeRecord(record('gestures'),{maxValues:80}),code('capacity'));
});
test('connection and close receipts require actual typed statuses',()=>{
 assert.equal(decodeManusNativeConnection(connection).sessionId,17);assert.equal(decodeManusNativeClose(closed).physicalConfirmation,'not-reported');
 for(const value of [{...connection,sessionId:0},{...connection,compatible:false},{...connection,sdkVersion:''}])assert.throws(()=>decodeManusNativeConnection(value));
 for(const value of [{...closed,forced:'false'},{...closed,physicalConfirmation:'confirmed'},{...closed,shutdownCode:NaN},{...closed,shutdownCode:9},{...closed,callbacksDrained:false},{...closed,shutdownAttempted:false},{...closed,initializeCode:4}])assert.throws(()=>decodeManusNativeClose(value));
});
test('common start/profile/devices/activity/raw/native API/disconnect workflow',async()=>{
 const f=fixture(),d=manusDevice({host:f.host,expectedSdkVersion:'3.2.1'}),api=createHealthApi({hands:d}),hands=api.device('hands');assert.equal(f.state.opens,0);
 await hands.start(selection);const profile=await hands.getProfile();assert.equal(profile.data.profile.gloves[0].id,42);assert.equal(profile.data.profile.connection.sessionId,17);assert.equal((await hands.getDevices()).data.devices.length,1);
 const reading=await hands.getActivity();assert.equal(reading.status,'ok');assert.equal(reading.data.activity.stream,'ergonomics');assert.equal(reading.data.activity.gloves.length,1);assert.equal(reading.data.activity.gloves[0].sample.data.data.length,40);assert.equal(reading.raw.value.payload.data.length,2);assert.equal(Object.is(reading.data.activity.gloves[0].sample.data.data[0],-0),true);
 assert.equal((await hands.api.native.inspect()).native,true);const native=await hands.api.readNative();assert.equal(native.data.stream,'rawDevices');await api.close();assert.equal(d.api.lastCloseResult.native.forced,false);assert.equal(f.state.closes,1);
});
test('all four glove projections keep native shapes and ignore user identity sets',async()=>{
 for(const stream of ['ergonomics','rawDevices','rawSkeletons','gestures']){const {d,c}=await setup({records:[record(stream,2)]});const f=await d.getActivity({stream},c);assert.equal(f.data.stream,stream);assert.equal(f.data.gloves.length,1);assert.equal(f.data.gloves[0].id,42);if(stream==='gestures'){assert.equal(f.data.gloves[0].sample.set.chunks.length,2);assert.ok(Number.isNaN(f.data.gloves[0].sample.set.chunks[1].gestureData[0].percent));assert.equal(f.raw.value.payload.sets.length,2);}await d.disconnect(c);}
});
test('multiple selected gloves share one native startup/reader',async()=>{
 const f=fixture({records:[record('rawDevices',2)]}),g=copy(f.state.records[0].payload.landscape.gloveDevices.gloves[0]);g.id=43;g.side=2;const l=f.state.records[0].payload.landscape;l.gloveDevices.gloves.push(g);l.gloveDevices.gloveCount=2;
 const raw=f.state.records[1].payload;raw.devices.push({...copy(raw.devices[0]),id:43});raw.info.rawDeviceDataCount=2;
 const d=manusDevice({host:f.host,expectedSdkVersion:'3.2.1'}),ready=await d.setup({gloves:[...selection.gloves,{id:43,familyType:9,side:2}]},context()),c={...context(),session:ready.session};const result=await d.getActivity({gloveId:43},c);assert.deepEqual(result.data.gloves.map(g=>g.id),[43]);assert.equal(result.raw.value.payload.devices.length,2);assert.equal(f.state.opens,1);await d.disconnect(c);
});
test('stream waits for consumer/callback demand with no prefetch',async()=>{
 const {d,c,state}=await setup();const stream=d.streams.activity(undefined,c);await stream.next();await tick();assert.equal(state.reads,2);await stream.return();assert.equal(state.closes,0);
 const result=await consumeHealthStream(d.streams.activity(undefined,c),async reading=>{assert.equal(reading.data.stream,'rawDevices');await tick();assert.equal(state.reads,3);return false;});assert.equal(result.reason,'stopped');await d.disconnect(c);
});
test('clean EOF finishes a stream and records native close exactly once',async()=>{const {d,c,state}=await setup({records:[]}),s=d.streams.activity(undefined,c);assert.equal((await s.next()).done,true);assert.equal(state.closes,1);assert.equal(d.api.lastCloseResult.status,'reported');await d.disconnect(c);assert.equal(state.closes,1);});
test('pending read excludes another consumer and readNative without consuming',async()=>{
 const {d,c,host,state}=await setup();let finish;host.read=()=>new Promise(r=>finish=r);const pending=d.getActivity(undefined,c);await tick();await assert.rejects(d.api.readNative(),code('busy'));await assert.rejects(d.getActivity(undefined,c),code('busy'));finish(record('ergonomics',2));await pending;assert.equal(state.closes,0);await d.disconnect(c);
});
test('sequence gaps/replay and schema failures terminate source ownership',async()=>{
 for(const input of [record('ergonomics',1),record('ergonomics',4),{...record('ergonomics',2),payload:{data:[]}}]){const {d,c,state}=await setup({records:[input]});await assert.rejects(d.getActivity(undefined,c));assert.equal(state.closes,1);await assert.rejects(d.api.readNative(),code('closed'));}
});
test('native stream configuration is checked before any frame delivery',async()=>{
 for(const streams of [['ergonomics'],['landscape'],['landscape','ergonomics','unknown'],['landscape','ergonomics','ergonomics']]){const f=fixture();f.host.open=async()=>({connection,streams});const d=manusDevice({host:f.host,expectedSdkVersion:'3.2.1'});await assert.rejects(d.setup(selection,context()),code('format'));assert.equal(f.state.reads,0);assert.equal(f.state.closes,1);}
});
test('wrong native version or selected glove identity closes failed startup',async()=>{
 const f=fixture(),d=manusDevice({host:f.host,expectedSdkVersion:'different'});await assert.rejects(d.setup(selection,context()),code('version'));assert.equal(f.state.reads,0);assert.equal(f.state.closes,1);
 for(const change of [g=>g.id=7,g=>g.side=2,g=>g.familyType=2,g=>g.excluded=true]){const f=fixture();change(f.state.records[0].payload.landscape.gloveDevices.gloves[0]);const d=manusDevice({host:f.host,expectedSdkVersion:'3.2.1'});await assert.rejects(d.setup(selection,context()),code('identity'));assert.equal(f.state.closes,1);}
});
test('later glove removal/reassignment/firmware drift terminates instead of relabeling',async()=>{
 for(const change of [g=>g.dongleID++,g=>g.netDeviceID++,g=>g.firmwareTimestamp.time--,g=>g.hardwareVersion.label='changed',g=>g.excluded=true]){const frame=record('landscape',2);change(frame.payload.landscape.gloveDevices.gloves[0]);const {d,c,state}=await setup({records:[frame]});await assert.rejects(d.api.readNative(),code('identity'));assert.equal(state.closes,1);await d.disconnect(c);}
});
test('battery updates preserve a cached source profile without polling',async()=>{
 const l=record('landscape',2);l.payload.landscape.gloveDevices.gloves[0].batteryPercentage=20;const {d,c,state}=await setup({records:[l,record('ergonomics',3)]});await d.getActivity(undefined,c);const p=await d.getProfile(undefined,c);assert.equal(p.data.gloves[0].batteryPercentage,20);const reads=state.reads;await d.getDevices(undefined,c);assert.equal(state.reads,reads);await d.disconnect(c);
});
test('bounded skip count is terminal and unsupported requests do not consume data',async()=>{
 const {d,c,state}=await setup({records:[record('system',2),record('system',3)]},{maxSkippedRecords:2});await assert.rejects(d.getActivity({stream:'ppg'},c),code('unsupported'));await assert.rejects(d.getActivity({gloveId:7},c),code('input'));assert.equal(state.reads,1);await assert.rejects(d.getActivity(undefined,c),code('capacity'));assert.equal(state.closes,1);
});
test('cancellation aborts native read,closes source,and rejects late success',async()=>{
 const {d,c,host,state}=await setup(),abort=new AbortController();let finish,signal;host.read=s=>{signal=s;return new Promise(r=>finish=r);};const pending=d.api.readNative(abort.signal);await tick();abort.abort();await assert.rejects(pending,code('aborted'));assert.equal(signal.aborted,true);assert.equal(state.closes,1);finish(record('ergonomics',2));await tick();assert.equal(d.api.lastCloseResult.status,'reported');
});
test('deadline leaves blocked native work unconfirmed but never admits a second lifetime',async()=>{
 const {d,c,host}=await setup({}, {requestTimeoutMs:10,closeTimeoutMs:10});host.read=()=>new Promise(()=>{});host.close=()=>new Promise(()=>{});await assert.rejects(d.getActivity(undefined,c),code('deadline'));assert.deepEqual(d.api.lastCloseResult,{status:'unconfirmed',code:'deadline'});await assert.rejects(d.setup(selection,context()),code('busy'));
});
test('transport loss while idle initiates cleanup and prevents cached readiness',async()=>{
 const f=fixture(),abort=new AbortController();f.host.signal=abort.signal;const d=manusDevice({host:f.host,expectedSdkVersion:'3.2.1'}),ready=await d.setup(selection,context());abort.abort();await tick();assert.equal(f.state.closes,1);await assert.rejects(d.getProfile(undefined,{...context(),session:ready.session}),code('closed'));
});
test('same host cannot be reused by a second definition or after cleanup',async()=>{
 const {d,c,host}=await setup(),other=manusDevice({host,expectedSdkVersion:'3.2.1'});await assert.rejects(other.setup(selection,context()),code('busy'));await d.disconnect(c);await assert.rejects(other.setup(selection,context()),code('busy'));
});
test('invalid/preaborted startup is inert and does not spend the native lifetime',async()=>{
 const f=fixture(),d=manusDevice({host:f.host,expectedSdkVersion:'3.2.1'}),a=new AbortController();a.abort();await assert.rejects(d.setup(selection,context(a.signal)),code('aborted'));await assert.rejects(d.setup({gloves:[...selection.gloves,...selection.gloves]},context()),code('input'));assert.equal(f.state.opens,0);const ready=await d.setup(selection,context());await d.disconnect({...context(),session:ready.session});
});
test('close retains forced SDK codes and rejects fabricated physical receipts',async()=>{
 const {d,c,host}=await setup();host.close=async()=>({...closed,forced:true,shutdownCode:-1});await d.disconnect(c);assert.equal(d.api.lastCloseResult.native.forced,true);assert.equal(d.api.lastCloseResult.native.shutdownCode,-1);
 const f=await setup();f.host.close=async()=>({...closed,physicalConfirmation:'confirmed'});await f.d.disconnect(f.c);assert.deepEqual(f.d.api.lastCloseResult,{status:'unconfirmed',code:'format'});
});
