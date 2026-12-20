import test from 'node:test';
import assert from 'node:assert/strict';
import {HaplyError} from '../dist/local/haply.js';
import {connectHaply,connectHaplyEvents} from '../dist/local/haply-connection.js';
import {haplyDevice,haplyEventsDevice} from '../dist/local/haply-device.js';
import {createHealthApi} from '../dist/api/index.js';
import {inventory,update,version,event} from './fixtures/haply.mjs';
import {rig,Socket,tick} from './fixtures/haply-monitor.mjs';
const code=n=>e=>e instanceof HaplyError&&e.code===n;
test('common registration is inert and snapshots exact host configuration',async()=>{
 const r=rig(),options={...r.options},definition=haplyDevice(options);options.expectedServiceVersion='3.5.9';options.selection={family:'inverse3',deviceId:'other'};
 assert.equal(r.state.fetchCalls,0);assert.equal(r.state.sockets.length,0);
 const api=createHealthApi({arm:definition});try{const arm=await api.device('arm').start();assert.equal((await arm.getActivity()).data.activity.device_id,'fixture-arm');assert.equal(r.state.fetchCalls,1);}finally{await api.close();}
});
test('startup pins actual service version before any socket and sends no output',async()=>{
 const r=rig(),c=await connectHaply(r.options);assert.equal(r.state.fetchCalls,1);assert.equal(r.state.sockets[0].sent.length,0);assert.equal(c.profile().service.project_version,'3.5.0');assert.equal(c.api.inventory.kind,'inventory');
 assert.equal((await c.close()).outputDispatched,false);assert.equal(r.state.sockets[0].closeCalls,1);
 const wrong=rig({version:{project_version:'3.4.9'}});await assert.rejects(connectHaply(wrong.options),code('identity'));assert.equal(wrong.state.sockets.length,0);
});
test('invalid inputs,permissions and endpoint forms perform no network calls',async()=>{
 const r=rig();for(const patch of [{endpointAccess:false},{selection:{family:'inverse3',deviceId:'*'}},{url:'ws://user:password@localhost/'},{url:'ws://localhost/?retarget=1'},{expectedServiceVersion:'3.4.0'},{timeoutMs:0},{other:true}])await assert.rejects(connectHaply({...r.options,...patch}));
 assert.equal(r.state.fetchCalls,0);
 const e=rig({mode:'events'});await assert.rejects(connectHaplyEvents({...e.options,serviceWideAccess:false}));await assert.rejects(connectHaplyEvents({...e.options,serviceUrl:'http://other:10001/'}));assert.equal(e.state.fetchCalls,0);
});
test('late fetch after startup timeout is cancelled and never constructs a socket',async()=>{
 let finish,cancelled=0;const r=rig({fetch:()=>new Promise(resolve=>{finish=resolve;})});
 await assert.rejects(connectHaply({...r.options,timeoutMs:5}),code('deadline'));
 finish(new Response(new ReadableStream({cancel(){cancelled++;}})));await tick();assert.equal(r.state.sockets.length,0);assert.equal(cancelled,1);
});
test('version body byte/chunk limits and non200 cancellation are bounded',async()=>{
 const tooLarge=rig({fetch:()=>new Response(JSON.stringify({...version(),extra:'x'.repeat(1024)}))});await assert.rejects(connectHaply({...tooLarge.options,maxVersionBytes:256}),code('capacity'));
 const chunks=rig({fetch:()=>new Response(new ReadableStream({pull(controller){controller.enqueue(new Uint8Array());}}))});await assert.rejects(connectHaply(chunks.options),code('capacity'));
 let cancelled=0;const status=rig({fetch:()=>new Response(new ReadableStream({cancel(){cancelled++;}}),{status:503})});await assert.rejects(connectHaply(status.options),code('source'));assert.equal(cancelled,1);
});
test('one consumer read sends exactly one monitoring probe and preserves whole native response',async()=>{
 const r=rig(),c=await connectHaply(r.options);try{const value=await c.read();assert.equal(value.device.device_id,'fixture-arm');assert.equal(value.frame.raw.packet.future.unicode,'sensor α');assert.equal(value.sequence,2);assert.ok(Number.isFinite(value.receivedTimeMs));
  assert.deepEqual(r.state.sockets[0].sent,[{inverse3:[{device_id:'fixture-arm',commands:{probe_position:{}}}]}]);await tick();assert.equal(c.status().probes,1);
 }finally{await c.close();}
});
test('native false status and unknown source clock fields are not converted',async()=>{
 const r=rig({onSend(socket){const p=update();p.inverse3[0].status.ready=false;socket.message(p);}}),c=await connectHaply(r.options);try{const v=await c.read();assert.equal(v.device.status.ready,false);assert.equal(v.device.state.unknown_clock,'18446744073709551615');assert.equal(v.configuration.type,'inverse3');}finally{await c.close();}
});
test('wired and wireless grips use their native orientation probes without Inverse force commands',async()=>{
 for(const family of ['verse_grip','wireless_verse_grip']){
  const full={session_id:7,inverse3:[],verse_grip:[],wireless_verse_grip:[],custom_verse_grip:[]};full[family]=[{device_id:'fixture-grip',config:{type:family},state:{orientation:{w:0.9,x:0.1,y:0.2,z:0.3}},status:{ready:true}}];
  const r=rig({initialPacket:full,onSend(socket){const packet=structuredClone(full);delete packet[family][0].config;socket.message(packet);}}),c=await connectHaply({...r.options,selection:{family,deviceId:'fixture-grip'}});
  try{const value=await c.read();assert.equal(value.family,family);assert.equal(value.device.state.orientation.w,0.9);assert.deepEqual(r.state.sockets[0].sent,[{[family]:[{device_id:'fixture-grip',commands:{probe_orientation:{}}}]}]);}finally{await c.close();}
 }
});
test('parallel native reads are busy without an extra probe or loss of healthy session',async()=>{
 const r=rig({onSend(){}}),c=await connectHaply(r.options),first=c.read();await assert.rejects(c.read(),code('busy'));r.state.sockets[0].message(update());await first;assert.equal(c.closed,false);assert.equal(c.status().probes,1);await c.close();
});
test('preaborted read does not consume native credit;postsend abort closes the generation',async()=>{
 const r=rig({onSend(){}}),c=await connectHaply(r.options),before=new AbortController();before.abort();await assert.rejects(c.read(before.signal),code('aborted'));assert.equal(c.closed,false);assert.equal(c.status().probes,0);
 const abort=new AbortController(),read=c.read(abort.signal);abort.abort();await assert.rejects(read,code('aborted'));assert.equal(c.closed,true);assert.equal((await c.close()).transportClosed,true);
});
test('read deadline closes before a late reply can become another read',async()=>{
 const r=rig({onSend(){}}),c=await connectHaply({...r.options,timeoutMs:10});await assert.rejects(c.read(),code('deadline'));r.state.sockets[0].message(update());await assert.rejects(c.read(),code('deadline'));assert.equal(c.status().delivered,0);
});
test('awaited observer keeps native credit and status remains synchronous',async()=>{
 let finish,entered;const ready=new Promise(r=>entered=r),r=rig(),c=await connectHaply({...r.options,onObservation:async()=>{entered();await new Promise(resolve=>finish=resolve);}}),read=c.read();await ready;
 assert.equal(c.status().busy,true);await assert.rejects(c.read(),code('busy'));assert.equal(c.status().probes,1);finish();await read;await c.close();
});
test('observer failure is sanitized and terminates acquisition without retries',async()=>{
 const r=rig(),c=await connectHaply({...r.options,onObservation(){throw Error('private source text');}});await assert.rejects(c.read(),e=>code('callback')(e)&&!e.message.includes('private'));assert.equal(c.closed,true);assert.equal(c.status().probes,1);await c.close();
});
test('lifetime abort interrupts an uncooperative observer and clears its signal',async()=>{
 let entered,signal;const ready=new Promise(r=>entered=r),abort=new AbortController(),r=rig(),c=await connectHaply({...r.options,signal:abort.signal,onObservation:async(_value,context)=>{signal=context.signal;entered();await new Promise(()=>{});}}),read=c.read();await ready;abort.abort();await assert.rejects(read,code('aborted'));assert.equal(signal.aborted,true);assert.equal((await c.close()).forced,false);
});
test('send budget fails before writing a probe',async()=>{
 const r=rig(),c=await connectHaply({...r.options,maxSendBytes:128});r.state.sockets[0].bufferedAmount=128;await assert.rejects(c.read(),code('capacity'));assert.equal(r.state.sockets[0].sent.length,0);await c.close();
});
test('selected ID and service session remain pinned on every response',async()=>{
 for(const mutate of [p=>{p.inverse3=[];},p=>{p.session_id=8;},p=>{p.inverse3[0].device_id='other';}]){const r=rig({onSend(socket){const p=update();mutate(p);socket.message(p);}}),c=await connectHaply(r.options);await assert.rejects(c.read(),code('identity'));await c.close();}
 const r=rig();await assert.rejects(connectHaply({...r.options,selection:{family:'inverse3',deviceId:'missing'}}),code('identity'));assert.equal(r.state.sockets[0].closeCalls,1);
});
test('pinned configuration drift fails;explicit follow associates the new config with its reading',async()=>{
 for(const policy of ['pin','follow']){const r=rig({onSend(socket){const p=inventory();p.inverse3[0].config.basis.permutation='ZXY';socket.message(p);}}),c=await connectHaply({...r.options,configurationPolicy:policy});
  if(policy==='pin')await assert.rejects(c.read(),code('identity'));else{const v=await c.read();assert.equal(v.configuration.basis.permutation,'ZXY');assert.equal(v.frame.kind,'inventory');}await c.close();}
});
test('a full configuration notification has one bounded slot;receipt sequence stays on the original frame',async()=>{
 const r=rig({onSend(socket){socket.message(update());socket.message(inventory());}}),c=await connectHaply(r.options);try{const first=await c.read();assert.equal(first.sequence,2);assert.equal(c.status().queued,1);const second=await c.read();assert.equal(second.sequence,3);assert.equal(c.status().probes,1);}finally{await c.close();}
});
test('unsolicited ordinary state and excess full notifications fail visibly',async()=>{
 for(const packets of [[update()],[inventory(),inventory()]]){const r=rig(),c=await connectHaply(r.options);for(const p of packets)r.state.sockets[0].message(p);assert.equal(c.closed,true);assert.ok(['source','capacity'].includes(c.status().lastFailure));await c.close();}
});
test('malformed packets and nonJSON transport data terminate the source',async()=>{
 for(const data of ['{"session_id":7,"session_id":8}',new Uint8Array([0xff]).buffer,new Blob(['{}'])]){const r=rig(),c=await connectHaply(r.options);if(data instanceof Blob)r.state.sockets[0].dispatchEvent(new MessageEvent('message',{data}));else r.state.sockets[0].message(data);assert.equal(c.closed,true);await c.close();}
});
test('socket close is idempotent,finite,and retains a historical forced receipt after late closure',async()=>{
 const r=rig({holdClose:true}),c=await connectHaply({...r.options,closeTimeoutMs:5});const a=c.close(),b=c.close();assert.equal(a,b);const result=await a;assert.equal(result.forced,true);assert.equal(result.transportClosed,false);r.state.sockets[0].finishClose();assert.equal(c.api.lastCloseResult,result);assert.equal(r.state.sockets[0].closeCalls,1);
});
test('lifetime abort inside synchronous socket factory still closes the returned socket',async()=>{
 const abort=new AbortController(),r=rig({onCreate(){abort.abort();}});await assert.rejects(connectHaply({...r.options,signal:abort.signal}),e=>code('aborted')(e)&&e.closeResult.transportClosed);assert.equal(r.state.sockets[0].closeCalls,1);
});
test('a throwing socket factory reports uncertain acquisition instead of a fabricated release',async()=>{
 const r=rig();await assert.rejects(connectHaply({...r.options,socketFactory(){throw Error('native factory');}}),e=>code('source')(e)&&e.closeResult.forced);
});
test('direct and common imports share socket ownership before open',async()=>{
 const r=rig({autoOpen:false}),opening=connectHaply(r.options),socket=await r.socket();void opening.catch(()=>{});
 const definition=haplyDevice({...r.options,socketFactory:()=>socket}),api=createHealthApi({arm:definition});
 try{await assert.rejects(api.device('arm').start(),{code:'source-error'});assert.equal(socket.closeCalls,0);socket.open();const c=await opening;await c.close();}finally{socket.finishClose();await opening.catch(()=>{});await api.close();}
});
test('events have a separate service-wide opt-in and never send native messages',async()=>{
 const r=rig({mode:'events'}),c=await connectHaplyEvents(r.options);r.state.sockets[0].message(event());const value=await c.read();assert.equal(value.packet.data.original_counter,'18446744073709551615');assert.equal(c.profile().rawScope,'service-wide');assert.equal(r.state.sockets[0].sent.length,0);await c.close();
});
test('events retain FIFO with fixed count/wire budgets and no silent overwrite',async()=>{
 const r=rig({mode:'events'}),c=await connectHaplyEvents({...r.options,maxQueuedEvents:2});const socket=r.state.sockets[0];socket.message({...event(),name:'first'});socket.message({...event(),name:'second'});
 assert.equal((await c.read()).packet.name,'first');assert.equal((await c.read()).packet.name,'second');socket.message(event());socket.message(event());socket.message(event());assert.equal(c.status().lastFailure,'capacity');await c.close();
 const bytes=rig({mode:'events'}),small=await connectHaplyEvents({...bytes.options,maxQueuedEventBytes:32});bytes.state.sockets[0].message(event());assert.equal(small.status().lastFailure,'capacity');await small.close();
});
test('a quiet event channel has no idle-read timeout and does no background polling',async()=>{
 const r=rig({mode:'events'}),c=await connectHaplyEvents({...r.options,timeoutMs:10}),read=c.read();await new Promise(resolve=>setTimeout(resolve,30));assert.equal(c.closed,false);assert.equal(c.status().probes,0);r.state.sockets[0].message(event());await read;await c.close();
});
test('event observer timeout remains finite even though the native idle wait has no timer',async()=>{
 const r=rig({mode:'events'}),c=await connectHaplyEvents({...r.options,timeoutMs:10,onObservation:()=>new Promise(()=>{})});r.state.sockets[0].message(event());await assert.rejects(c.read(),code('deadline'));assert.equal(c.closed,true);await c.close();
});
test('common selected activity/profile/status/native API and demand-driven stream share one connection',async()=>{
 const r=rig(),definition=haplyDevice(r.options),api=createHealthApi({arm:definition});try{const arm=await api.device('arm').start();const read=await arm.getActivity();assert.equal(read.data.activity.device_id,'fixture-arm');assert.equal(read.raw.frame.raw.packet.session_id,7);assert.equal((await arm.getProfile()).data.profile.rawScope,'whole-endpoint');
 const stream=arm.stream('activity');await stream.next();const probes=definition.api.connection().status().probes;await tick();assert.equal(definition.api.connection().status().probes,probes);await stream.return();assert.equal((await arm.command('status')).data.closed,false);
 }finally{await api.close();}assert.equal(definition.api.lastCloseResult.forced,false);
});
test('common status remains available while the selected observer holds the ordinary read',async()=>{
 let entered,finish;const ready=new Promise(resolve=>entered=resolve),r=rig(),definition=haplyDevice({...r.options,onObservation:async()=>{entered();await new Promise(resolve=>finish=resolve);}}),api=createHealthApi({arm:definition});
 try{const arm=await api.device('arm').start(),read=arm.getActivity();await ready;const status=await arm.command('status');assert.equal(status.data.busy,true);assert.equal(status.data.probes,1);finish();await read;}finally{finish?.();await api.close();}
});
test('common startup rejects endpoint/control retargeting and global event envelope has no invented clock',async()=>{
 const r=rig(),api=createHealthApi({arm:haplyDevice(r.options)});try{await assert.rejects(api.device('arm').start({url:'ws://other/',output:true}),{code:'source-error'});assert.equal(r.state.fetchCalls,0);}finally{await api.close();}
 const e=rig({mode:'events'}),definition=haplyEventsDevice(e.options),events=createHealthApi({log:definition});try{const log=await events.device('log').start(),read=log.getEvents();(await e.socket()).message(event());const v=await read;assert.equal(v.data.events.name,'device-safety-triggered');assert.equal(Object.hasOwn(v.data.events,'clock'),false);}finally{await events.close();}
});
