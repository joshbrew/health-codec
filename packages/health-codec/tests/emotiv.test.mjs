import test from 'node:test';import assert from 'node:assert/strict';
import {createHealthApi} from '../dist/api/index.js';
import {connectCortexRpc,connectCortex,emotivDevice,CortexError,CortexWorkflowError,cortexStreams,cortexBatchToSignalBlock,cortexSampleView,validateCortexJson,cortexEndpoint} from '../dist/local/emotiv.js';
import {FakeCortexSocket,streamColumns,testHeadset} from './fixtures/emotiv-fixture.mjs';
const tick=()=>new Promise(r=>setTimeout(r,0));
const source={targetUserId:'fixture-user',connectionId:'fixture-connection',deviceId:testHeadset.id,transport:'synthetic-cortex'};
const opts=socket=>({source,headsetId:testHeadset.id,expectedUser:'synthetic-user',expectedApplicationId:'fixture-app',credentials:{clientId:'synthetic-app',clientSecret:'SYNTHETIC-PRIVATE'},createSocket:()=>socket,sessionStatus:'active',batchSamples:{eeg:2,mot:2},onBatch:()=>{}});
test('secure endpoint and finite JSON boundary reject insecure/remote/unsafe inputs',()=>{
  assert.equal(cortexEndpoint(),'wss://localhost:6868/');for(const url of ['ws://localhost:6868','wss://outside.invalid','wss://u:p@localhost:6868','wss://localhost:6868/path','wss://localhost:6868?token=x'])assert.throws(()=>cortexEndpoint(url),/input/);assert.equal(cortexEndpoint('wss://emotiv-cortex.remote:6868',true),'wss://emotiv-cortex.remote:6868/');
  assert.throws(()=>validateCortexJson({n:NaN}),/format/);assert.throws(()=>validateCortexJson({n:9007199254740992}),/format/);const cycle={};cycle.x=cycle;assert.throws(()=>validateCortexJson(cycle),/format/);assert.throws(()=>validateCortexJson({get bad(){throw Error('must not run');}}),/format/);const accessor=[];Object.defineProperty(accessor,'0',{get(){throw Error('must not run');}});assert.throws(()=>validateCortexJson(accessor),/format/);assert.throws(()=>validateCortexJson(new Array(1)),/format/);
});
test('RPC multiplexes out-of-order replies through one listener and retains native envelopes/text',async()=>{
  const pending=[],s=new FakeCortexSocket({intercept:(r)=>{pending.push(r);return true;}}),c=await connectCortexRpc({createSocket:()=>s});const a=c.call('getCortexInfo',{}),b=c.call('getUserLogin',{});assert.equal(c.stats().pendingRequests,2);s.emit({jsonrpc:'2.0',id:pending[1].id,result:[]});s.emit({jsonrpc:'2.0',id:pending[0].id,result:{version:'4'}});const [x,y]=await Promise.all([a,b]);assert.equal(x.result.version,'4');assert.deepEqual(y.result,[]);assert.equal(x.result,x.raw.result);assert.deepEqual(JSON.parse(x.text),x.raw);assert.notEqual(pending[0].id,pending[1].id);await c.close();
});
test('RPC errors retain native details without copying them into the generic error message;no retries',async()=>{
  const s=new FakeCortexSocket({intercept:(r,f)=>{f.send({jsonrpc:'2.0',id:r.id,error:{code:-32016,message:'private upstream detail',data:{kind:'license'}}});return true;}}),c=await connectCortexRpc({createSocket:()=>s});await assert.rejects(c.call('getCortexInfo',{}),e=>e.code==='rpc'&&e.native.code===-32016&&!e.message.includes('private'));assert.equal(s.fixture.state.requests.length,1);assert.equal(c.closed,false);await c.close();
});
test('RPC deadlines and abort close uncertain requests without retry;capacity remains bounded',async()=>{
  const s=new FakeCortexSocket({intercept:()=>true}),c=await connectCortexRpc({createSocket:()=>s,timeoutMs:10,maxPendingRequests:1}),p=c.call('getCortexInfo',{});await assert.rejects(c.call('getUserLogin',{}),/busy/);await assert.rejects(p,/deadline/);assert.equal(c.closed,true);await c.close();assert.equal(s.fixture.state.requests.length,1);
  const t=new FakeCortexSocket({intercept:()=>true}),a=new AbortController(),d=await connectCortexRpc({createSocket:()=>t}),q=d.call('getCortexInfo',{}, {signal:a.signal});a.abort();await assert.rejects(q,/aborted/);await d.close();
});
test('late socket opening is fenced and closed after startup timeout',async()=>{
  let release;const s=new FakeCortexSocket(),p=connectCortexRpc({timeoutMs:10,createSocket:()=>new Promise(r=>release=r)});await assert.rejects(p,/deadline/);release(s);await tick();assert.equal(s.closes,1);
});
test('oversized/malformed RPC messages fail closed and native input accessors are not evaluated',async()=>{
  const s=new FakeCortexSocket(),errors=[],c=await connectCortexRpc({createSocket:()=>s,maxMessageBytes:1024,onError:e=>errors.push(e.code)});s.emit('x'.repeat(1025));assert.deepEqual(errors,['capacity']);await c.close();
});
test('setup is passive beyond required Launcher/authorization/session flow and closes only the created session',async()=>{
  const s=new FakeCortexSocket(),c=await connectCortex({...opts(s),sessionStatus:'open'});assert.equal(c.session.status,'opened');assert.ok(!s.fixture.state.requests.some(r=>['subscribe','createRecord','controlDevice'].includes(r.method)));const auth=s.fixture.state.requests.find(r=>r.method==='authorize');assert.equal(auth.params.debit,undefined);const created=s.fixture.state.requests.find(r=>r.method==='createSession');assert.equal(created.params.headset,testHeadset.id);assert.equal(created.params.status,'open');const report=await c.close();assert.equal(report.sessionCloseAcknowledged,true);assert.deepEqual(s.fixture.state.closedSessions,['owned-session']);
});
test('wrong user and wrong OS account fail before authorization;no first-headset fallback',async()=>{
  for(const config of [{user:'another-user'},{otherOs:true}]){const s=new FakeCortexSocket(config);await assert.rejects(connectCortex(opts(s)),/identity/);assert.ok(!s.fixture.state.requests.some(r=>r.method==='authorize'));assert.equal(s.readyState,3);}
  const s=new FakeCortexSocket({headset:{...testHeadset,id:'OTHER'}});await assert.rejects(connectCortex(opts(s)),e=>e instanceof CortexWorkflowError&&e.action==='headset');assert.ok(!s.fixture.state.requests.some(r=>r.method==='createSession'));
});
test('Launcher approval/EULA become explicit generic setup actions with owned cleanup',async()=>{
  for(const [config,kind]of [[{access:false},'native-permission'],[{user:'synthetic-user',intercept:(r,f)=>{if(r.method==='getUserLogin'){f.result(r,[]);return true;}}},'login'],[{eula:true},'native-permission']]){const s=new FakeCortexSocket(config),board=createHealthApi({c:emotivDevice({events:'dev'},opts(s))}).device('c'),setup=await board.setup({});assert.equal(setup.status,'action-required');assert.equal(setup.action.kind,kind);assert.equal(s.readyState,3);assert.ok(!s.fixture.state.requests.some(r=>r.method==='createSession'));}
});
test('all nine stream families preserve descriptor nesting,native null/flags/markers and original wire messages',async()=>{
  const s=new FakeCortexSocket(),readings=[],c=await connectCortex({...opts(s),maxBufferedBatches:16,batchSamples:{eeg:1,mot:1},onBatch:r=>readings.push(r)});await c.subscribe(cortexStreams);for(const kind of cortexStreams)s.fixture.sample(kind);await tick();await tick();assert.equal(readings.length,9);const by=Object.fromEntries(readings.map(r=>[r.kind,r]));assert.equal(by.met.samples[0].met[1],null);assert.equal(by.met.samples[0].met[0],false);assert.deepEqual(by.dev.descriptor.cols[2],['AF3','AF4','OVERALL']);assert.deepEqual(cortexSampleView(by.dev.samples[0],by.dev.descriptor)['group:2'],Object.assign(Object.create(null),{AF3:4,AF4:3,OVERALL:95}));for(const r of readings){assert.deepEqual(JSON.parse(r.frames[0]),r.samples[0]);assert.equal(r.clock,'cortex-utc-seconds');assert.ok(!JSON.stringify(r).includes('SYNTHETIC-PRIVATE'));}await c.close();
});
test('small EEG batches convert selected sensor columns only and preserve interpolation/marker evidence',async()=>{
  const s=new FakeCortexSocket(),batches=[],c=await connectCortex({...opts(s),onBatch:r=>batches.push(r)});await c.subscribe(['eeg']);s.fixture.sample('eeg',0);s.fixture.sample('eeg',1);await tick();const b=batches[0],block=cortexBatchToSignalBlock(b,{channels:['AF4','AF3'],unit:'uV'});assert.deepEqual([...block.channels[0].values],[4300,4301]);assert.equal(block.startTimeMs,1700000000000);assert.equal(b.samples[0].eeg[2],4200);
  assert.throws(()=>cortexBatchToSignalBlock(b,{channels:['COUNTER'],unit:'uV'}),/input/);const bad={...b,samples:[{...b.samples[0],eeg:[0,1,1,2,[]]},b.samples[1]]};assert.throws(()=>cortexBatchToSignalBlock(bad,{channels:['AF3'],unit:'uV'}),/clock/);assert.equal(cortexBatchToSignalBlock(bad,{channels:['AF3'],unit:'uV',allowInterpolated:true}).channels[0].values[0],1);assert.throws(()=>cortexBatchToSignalBlock({...b,samples:[b.samples[0],{...b.samples[1],time:b.samples[1].time+1}]},{channels:['AF3'],unit:'uV'}),/clock/);await c.close();
});
test('unsubscribe returns undelivered tail data rather than pretending every received sample was delivered',async()=>{
  const s=new FakeCortexSocket(),c=await connectCortex(opts(s));await c.subscribe(['eeg']);s.fixture.sample('eeg',0);const stop=await c.unsubscribe();assert.equal(stop.partialBatches.length,1);assert.equal(stop.partialBatches[0].samples.length,1);assert.equal(c.stats().retainedBytes,0);assert.equal(stop.response.result.success[0].streamName,'eeg');await c.close();
});
test('partial subscription failures are rolled back without emitting success-stream samples',async()=>{
  const s=new FakeCortexSocket({failStreams:['eeg']}),batches=[],c=await connectCortex({...opts(s),onBatch:r=>batches.push(r)});await assert.rejects(c.subscribe(['eeg','mot']),e=>e.code==='subscription'&&e.response.result.failure[0].code===-32016);const undo=s.fixture.state.requests.find(r=>r.method==='unsubscribe');assert.deepEqual(undo.params.streams,['mot']);assert.equal(batches.length,0);await c.close();
});
test('account/session warnings close only owned work;unrelated session notices do not retarget it',async()=>{
  const s=new FakeCortexSocket(),c=await connectCortex(opts(s));s.fixture.warning(1,{sessionId:'unrelated'});assert.equal(c.closed,false);s.fixture.warning(3,'logged out');await tick();assert.equal(c.closed,true);await c.close();assert.deepEqual(s.fixture.state.closedSessions,['owned-session']);
});
test('native calls bind token/session/headset and preserve full typed source-specific record results',async()=>{
  const s=new FakeCortexSocket(),c=await connectCortex(opts(s)),r=await c.call('createRecord',{title:'Explicit native record'});assert.equal(r.result.record.uuid,'synthetic-record');const req=s.fixture.state.requests.find(r=>r.method==='createRecord');assert.equal(req.params.session,'owned-session');assert.equal(req.params.cortexToken,'synthetic-private-token');await assert.rejects(c.call('getCurrentProfile',{headset:'OTHER'}),/identity/);assert.ok(!s.fixture.state.requests.some(r=>r.method==='getCurrentProfile'));await c.close();
});
test('explicit activation and token renewal preserve paid opt-in and persistence-before-adoption',async()=>{
  const s=new FakeCortexSocket(),saved=[],c=await connectCortex({...opts(s),sessionStatus:'open',onToken:token=>saved.push(token)});await assert.rejects(c.subscribe(['eeg']),e=>e instanceof CortexWorkflowError&&e.action==='license');await c.activate();await c.refreshToken();assert.deepEqual(saved,['synthetic-private-token','synthetic-renewed-token']);await c.call('getLicenseInfo',{});assert.equal(s.fixture.state.requests.find(r=>r.method==='getLicenseInfo').params.cortexToken,'synthetic-renewed-token');await c.close();
});
test('common EEG getter batches native samples and preserves unsubscribe/report hints',async()=>{
  const s=new FakeCortexSocket(),board=createHealthApi({c:emotivDevice({eeg:'eeg',events:['dev','eq']},opts(s))}).device('c');await board.start({});const p=board.getEeg();await tick();s.fixture.sample('eeg',0);s.fixture.sample('eeg',1);const r=await p;assert.equal(r.status,'ok');assert.equal(r.data.eeg,r.raw);assert.equal(r.data.eeg.samples.length,2);assert.equal(board.api.lastStopResult.response.result.success[0].streamName,'eeg');await board.disconnect();
});
test('host-pinned identity and credentials cannot be replaced through setup',async()=>{
  const s=new FakeCortexSocket(),factory=()=>emotivDevice({events:'dev'},opts(s)),a=createHealthApi({c:factory()}).device('c');await assert.rejects(a.start({expectedUser:'other'}));assert.equal(s.fixture.state.requests.length,0);const b=createHealthApi({c:factory()}).device('c');await b.start({credentials:{clientId:'attacker',clientSecret:'replacement'}});assert.equal(s.fixture.state.requests.find(r=>r.method==='authorize').params.clientId,'synthetic-app');await b.disconnect();
});

test('early data waits for descriptor acknowledgment and malformed frames close without leaking budget',async()=>{
  const s=new FakeCortexSocket({intercept:(r,f)=>{if(r.method==='subscribe'){f.sample('eeg',0);f.sample('eeg',1);f.result(r,{success:[{streamName:'eeg',sid:'owned-session',cols:streamColumns.eeg}],failure:[]});return true;}}}),batches=[],c=await connectCortex({...opts(s),onBatch:b=>batches.push(b)});await c.subscribe(['eeg']);await tick();assert.equal(batches.length,1);assert.equal(batches[0].samples[0].time,1700000000);await c.close();
  const t=new FakeCortexSocket({intercept:(r,f)=>{if(r.method==='subscribe'){f.send({sid:'owned-session',time:1,eeg:[9]});f.result(r,{success:[{streamName:'eeg',sid:'owned-session',cols:streamColumns.eeg}],failure:[]});return true;}}}),d=await connectCortex(opts(t));await assert.rejects(d.subscribe(['eeg']),/format/);await d.close();assert.equal(d.stats().retainedBytes,0);
});
test('backpressure overflow closes the owned session and releases bounded sample queues',async()=>{
  const s=new FakeCortexSocket(),errors=[],c=await connectCortex({...opts(s),batchSamples:{eeg:1},maxBufferedBatches:1,onBatch:()=>new Promise(()=>{}),onError:e=>errors.push(e.code)});await c.subscribe(['eeg']);s.fixture.sample('eeg',0);s.fixture.sample('eeg',1);await tick();const report=await c.close();assert.equal(report.sessionCloseAcknowledged,true);assert.equal(report.forced,true);await tick();assert.equal(c.stats().retainedBytes,0);assert.equal(c.stats().pendingBatches,0);assert.deepEqual(errors,['capacity']);
});
test('failed partial-subscription rollback forces owned session cleanup',async()=>{
  const s=new FakeCortexSocket({failStreams:['eeg'],intercept:(r,f)=>{if(r.method==='unsubscribe'){f.result(r,{success:[],failure:[{streamName:'mot',code:-1,message:'fixture rollback failure'}]});return true;}}}),c=await connectCortex(opts(s));await assert.rejects(c.subscribe(['eeg','mot']),/subscription/);await c.close();assert.deepEqual(s.fixture.state.closedSessions,['owned-session']);assert.equal(c.closed,true);
});
test('metadata snapshots cannot retarget identity/rate and native profile calls omit conflicting optional session fields',async()=>{
  const s=new FakeCortexSocket(),c=await connectCortex(opts(s));assert.throws(()=>{c.session.id='other-app-session';},TypeError);assert.throws(()=>{c.headset.settings.eegRate=1;},TypeError);await c.call('mentalCommandBrainMap',{profile:'selected-profile'});const req=s.fixture.state.requests.find(r=>r.method==='mentalCommandBrainMap');assert.equal(req.params.session,undefined);assert.equal(req.params.profile,'selected-profile');await c.call('controlDevice',{command:'refresh'});assert.equal(s.fixture.state.requests.find(r=>r.method==='controlDevice').params.headset,undefined);await c.close();
});
test('token persistence failure closes instead of using a newly issued unpersisted token',async()=>{
  const s=new FakeCortexSocket(),c=await connectCortex({...opts(s),onToken:token=>{if(token.includes('renewed'))throw Error('host persistence detail');}});await assert.rejects(c.refreshToken(),e=>e.code==='transport'&&!e.message.includes('persistence'));assert.equal(c.closed,true);await c.close();assert.ok(!s.fixture.state.requests.some(r=>r.method==='querySessions'&&r.params.cortexToken==='synthetic-renewed-token'));
});
test('explicit selected-headset connect is opt-in;no scan,global disconnect,record or export is invented',async()=>{
  const s=new FakeCortexSocket({headset:{...testHeadset,status:'discovered'}}),c=await connectCortex({...opts(s),connectHeadset:true});assert.deepEqual(s.fixture.state.requests.filter(r=>r.method==='controlDevice').map(r=>r.params),[{command:'connect',headset:testHeadset.id}]);await c.close();assert.equal(s.fixture.state.requests.filter(r=>r.method==='controlDevice').length,1);
});
