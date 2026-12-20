import test from 'node:test';import assert from 'node:assert/strict';import {Worker} from 'node:worker_threads';
import {decodeThinkGearPacket,createThinkGearDecoder,createThinkGearJsonDecoder,decodeThinkGearJson,validateThinkGearJson,connectThinkGearSerial,connectThinkGearConnector,encodeThinkGearCommand,neuroskyDevice,neuroSkyBatchToSignalBlock,ThinkGearError} from '../dist/local/neurosky.js';
import {createHealthApi} from '../dist/api/index.js';
import {openSerialBytePort} from '../dist/local/serial-port.js';
import {openBitalinoSerialPort} from '../dist/local/bitalino.js';
import {neuroSource,serialPacket,rawPacket,NeuroPort,connectorFixture,serialNative} from './fixtures/neurosky-fixture.mjs';
const tick=()=>new Promise(r=>setTimeout(r,0)),serialOptions=p=>({source:neuroSource,openPort:()=>p,batchSamples:2,sampleRateHz:512,timeoutMs:1000});

test('official byte example and all65536 signed16-bit words decode exactly',()=>{
  const sample=Uint8Array.of(170,170,8,2,32,1,126,4,18,5,96,227),packet=decodeThinkGearPacket(sample);assert.deepEqual(packet.rows.map(r=>[r.kind,r.value]),[['poorSignal',32],['battery',126],['attention',18],['meditation',96]]);
  for(let value=-32768;value<=32767;value++)assert.equal(decodeThinkGearPacket(rawPacket(value)).rows[0].value,value);
});
test('all single-byte fields,RR interval,powers and native nonfinite float words are retained',()=>{
  for(let code=1;code<=7;code++)for(let n=0;n<256;n++)assert.equal(decodeThinkGearPacket(serialPacket([code,n])).rows[0].value,n);
  assert.equal(decodeThinkGearPacket(serialPacket([134,2,255,255])).rows[0].value,65535);
  const asic=decodeThinkGearPacket(serialPacket([131,24,...Array.from({length:8},(_,i)=>[i,2,3]).flat()])).rows[0];assert.equal(asic.kind,'powerAsic');assert.equal(asic.value.midGamma,459267);
  const bytes=new Uint8Array(32),view=new DataView(bytes.buffer);[1,-2,.25,Infinity,NaN,1e-10,0,100].forEach((v,i)=>view.setFloat32(i*4,v,false));const row=decodeThinkGearPacket(serialPacket([129,32,...bytes])).rows[0];assert.equal(row.value.theta,-2);assert.equal(row.value.highAlpha,Infinity);assert.ok(Number.isNaN(row.value.lowBeta));assert.deepEqual([...row.bytes],[...bytes]);
});
test('extended and undocumented rows stay opaque;order,duplicates,empty and maximum packets survive',()=>{
  const p=decodeThinkGearPacket(serialPacket([85,85,4,99,22,123,144,0,4,1,4,2]));assert.deepEqual(p.rows.map(r=>r.kind),['unknown','unknown','unknown','attention','attention']);assert.equal(p.rows[0].extendedCodeLevel,2);assert.equal(p.rows[1].code,22);assert.deepEqual([...p.rows[1].bytes],[123]);assert.equal(decodeThinkGearPacket(serialPacket([])).rows.length,0);assert.equal(decodeThinkGearPacket(serialPacket([144,167,...new Array(167).fill(9)])).raw.length,173);
});
test('checksum mutations and malformed recognized lengths/reserved codes never become measurements',()=>{
  const raw=rawPacket(-1);for(let i=3;i<raw.length-1;i++)for(let bit=0;bit<8;bit++){const bad=raw.slice();bad[i]^=1<<bit;assert.throws(()=>decodeThinkGearPacket(bad),/checksum/);}
  for(const payload of [[128,1,0],[131,1,0],[129,0],[134,1,0],[85],[170,0],[144,10,0]])assert.throws(()=>decodeThinkGearPacket(serialPacket(payload)),/format/);
  assert.throws(()=>decodeThinkGearPacket(Uint8Array.of(170,170,170,0)),/format/);
});
test('every split boundary and coalesced suffix uses bounded state and owned native frame bytes',()=>{
  const raw=serialPacket([144,167,...new Array(167).fill(5)]);for(let split=0;split<=raw.length;split++){const parser=createThinkGearDecoder(),out=[];parser.feed(raw.subarray(0,split),p=>out.push(p));parser.feed(raw.subarray(split),p=>out.push(p));assert.equal(out.length,1);assert.deepEqual(out[0].raw,raw);assert.equal(parser.stats().pendingBytes,0);}
  const parser=createThinkGearDecoder(),both=Uint8Array.of(0,1,170,...rawPacket(1),...rawPacket(2)),out=[];const consumed=parser.feed(both,p=>{out.push(p);return false;});parser.feed(both.subarray(consumed),p=>out.push(p));both.fill(0);assert.deepEqual(out.map(p=>p.rows[0].value),[1,2]);assert.ok(parser.stats().discardedBytes>=3);
});
test('corruption is fail-fast by default;explicit resync reports faults and enforces sync bounds',()=>{
  const bad=rawPacket(1);bad[4]^=1;const input=Uint8Array.of(...bad,...rawPacket(2));assert.throws(()=>createThinkGearDecoder().feed(input,()=>{}),/checksum/);const parser=createThinkGearDecoder({corruption:'resync'}),out=[];parser.feed(input,p=>out.push(p));assert.equal(out[0].rows[0].value,2);assert.equal(parser.stats().checksumFailures,1);assert.throws(()=>createThinkGearDecoder({maxSyncBytes:173}).feed(new Uint8Array(174),()=>{}),/capacity/);
});
test('JSON CR framing preserves fragmented UTF8,coalesced records,sparse native fields and extensions',()=>{
  const text='{"rawEeg":-12.5,"nativeLabel":"🧠"}\r\n{"eSense":{"attention":0},"eegPower":{"highGamma":2.5}}\r',bytes=new TextEncoder().encode(text);
  for(let split=0;split<=bytes.length;split++){const p=createThinkGearJsonDecoder(),out=[];p.feed(bytes.subarray(0,split),m=>out.push(m));p.feed(bytes.subarray(split),m=>out.push(m));assert.equal(out.length,2);assert.equal(out[0].native.nativeLabel,'🧠');assert.equal(out[1].native.eSense.attention,0);assert.equal(out[1].native.rawEeg,undefined);assert.deepEqual(JSON.parse(out[0].text),out[0].native);assert.equal(out[0].raw.at(-1),13);}
});
test('JSON malformed data,legacy binary,oversize,unsafe numbers and accessors fail visibly',()=>{
  for(const text of ['{"rawEeg":"1"}','{"eSense":null}','{"rawEegMulti":{"ch1":false}}','{"n":9007199254740992}','{"__proto__":{}}','[]'])assert.throws(()=>decodeThinkGearJson(text),/format/);
  assert.throws(()=>createThinkGearJsonDecoder({maxMessageBytes:256}).feed(new Uint8Array(257).fill(65),()=>{}),/capacity/);assert.throws(()=>createThinkGearJsonDecoder().feed(Uint8Array.of(255,13),()=>{}),/format/);
  assert.throws(()=>validateThinkGearJson({get bad(){throw Error('getter ran');}}),/format/);const a=[];Object.defineProperty(a,'0',{get(){throw Error('getter ran');}});assert.throws(()=>validateThinkGearJson(a),/format/);
});
test('serial acquisition batches raw words,flushes native telemetry and preserves every packet',async()=>{
  const p=new NeuroPort();p.push(Uint8Array.of(...rawPacket(-32768),...rawPacket(32767),...serialPacket([2,200,4,0]),...rawPacket(7)));const c=await connectThinkGearSerial(serialOptions(p)),b=await c.read();assert.deepEqual([...b.raw16],[-32768,32767]);assert.equal(b.packets.length,2);assert.equal(b.clock,'received-order-no-device-clock');const events=await c.read();assert.deepEqual(events.packets[0].rows.map(r=>r.value),[200,0]);assert.equal(p.writes.length,0);const report=await c.close();assert.equal(report.nativeAcquisitionStopped,false);assert.equal(report.portClosed,true);assert.equal(report.partialBytes,rawPacket(7).length);
});
test('serial firmware command pages are exact and ASIC rejects module-only commands',()=>{
  const asic={family:'tgam',firmware:'1.7'},tgem={family:'tgem',firmware:'1.7'};assert.deepEqual(encodeThinkGearCommand(asic,{firmware:'1.7',page:'mode',mode:'raw57600'}),{byte:2,baudRate:57600});assert.equal(encodeThinkGearCommand(tgem,{firmware:'1.7',page:'raw',enabled:true,resolution:10,marker:true}).byte,23);assert.equal(encodeThinkGearCommand(tgem,{firmware:'1.7',page:'measurements',poorSignal:true,integerPowers:true,floatPowers:true,battery:true}).byte,47);assert.equal(encodeThinkGearCommand(tgem,{firmware:'1.7',page:'esense',attention:true,meditation:true}).byte,51);assert.equal(encodeThinkGearCommand(tgem,{firmware:'1.7',page:'baud',baudRate:'unchanged'}).byte,96);assert.equal(encodeThinkGearCommand({family:'tgem',firmware:'1.6'},{firmware:'1.6',page:'mode',attention:false,meditation:true,raw:true,baudRate:57600}).byte,14);assert.equal(encodeThinkGearCommand({family:'tgem',firmware:'1.6'},{firmware:'1.6',page:'measurements',powers:true,resolution:10}).byte,19);assert.equal(encodeThinkGearCommand({family:'tgem',firmware:'1.6'},{firmware:'1.6',page:'test',enabled:true}).byte,241);assert.throws(()=>encodeThinkGearCommand(asic,{firmware:'1.7',page:'raw',enabled:true,resolution:10,marker:false}),/input/);
});
test('configuration requires a valid packet and closes before any new baud handshake',async()=>{
  const p=new NeuroPort(),c=await connectThinkGearSerial({...serialOptions(p),hardware:{family:'tgam',firmware:'1.7'}});await assert.rejects(c.configure({firmware:'1.7',page:'mode',mode:'raw57600'}),/unsupported/);p.push(serialPacket([2,0]));await c.read();const sent=await c.configure({firmware:'1.7',page:'mode',mode:'raw57600'});assert.deepEqual(sent,{sent:true,acknowledged:false,requiresReopen:true,baudRate:57600});assert.deepEqual([...p.writes[0]],[2]);assert.equal(c.closed,true);
});
test('one operation owns the port;whole-operation deadlines,abort and late opening clean up',async()=>{
  const p=new NeuroPort(),abort=new AbortController(),c=await connectThinkGearSerial({...serialOptions(p),signal:abort.signal}),pending=c.read(),rejected=assert.rejects(pending,/aborted/);await assert.rejects(c.read(),/busy/);await assert.rejects(connectThinkGearSerial(serialOptions(p)),/ownership/);assert.equal(p.closes,0);abort.abort();await rejected;assert.equal(p.closed,true);
  const q=new NeuroPort(),d=await connectThinkGearSerial({...serialOptions(q),timeoutMs:15});await assert.rejects(d.read(),/deadline/);assert.equal(q.closed,true);
  let release;const late=new NeuroPort();await assert.rejects(connectThinkGearSerial({...serialOptions(late),timeoutMs:10,openPort:()=>new Promise(r=>release=r)}),/deadline/);release(late);await tick();assert.equal(late.closed,true);
});
test('connector authorizes once,configures JSON and keeps credentials out of native batches',async()=>{
  const f=connectorFixture(),c=await connectThinkGearConnector(f.options);assert.equal(f.commands.length,2);assert.deepEqual(f.commands[1],{enableRawOutput:false,format:'Json'});f.port.json({rawEeg:1});f.port.json({rawEeg:2});const batch=await c.read();assert.equal(batch.messages.length,2);assert.equal(batch.messages[0].native.rawEeg,1);assert.ok(!JSON.stringify(batch).includes('appKey'));assert.equal(batch.sampleRateHz,512);await c.close();
});
test('explicit legacy authorization mode skips an unsupported auth step and labels every batch',async()=>{
  const f=connectorFixture(),c=await connectThinkGearConnector({...f.options,authorization:{appName:'legacy-app',mode:'legacy-no-auth'}});assert.equal(c.authorizationMode,'legacy-no-auth');assert.equal(f.commands.length,1);assert.equal(f.commands[0].format,'Json');f.port.json({rawEeg:1});f.port.json({rawEeg:2});assert.equal((await c.read()).authorizationMode,'legacy-no-auth');await c.close();
});
test('connector denied approval,missing authorization,legacy binary and partial input cannot claim readiness',async()=>{
  for(const response of [{isAuthorized:false},{rawEeg:1}]){const f=connectorFixture((c,p)=>{if(c.appKey){p.json(response);return true;}});await assert.rejects(connectThinkGearConnector(f.options),/approval|format/);assert.equal(f.port.closed,true);assert.equal(f.commands.length,1);}
  const f=connectorFixture((c,p)=>{if(c.appKey){p.push(Uint8Array.of(255,13));return true;}});await assert.rejects(connectThinkGearConnector(f.options),/format/);
  const g=connectorFixture((c,p)=>{if(c.appKey){p.json({isAuthorized:false});return true;}}),board=createHealthApi({b:neuroskyDevice('connector',{eeg:'raw'},g.options)}).device('b');const setup=await board.setup({});assert.equal(setup.status,'action-required');assert.equal(setup.action.kind,'native-permission');assert.equal(g.port.closed,true);
});
test('all connector native command families are explicit,scoped and return typed native responses',async()=>{
  const f=connectorFixture(),c=await connectThinkGearConnector(f.options);await assert.rejects(c.call('stopRecording',{}),/ownership/);assert.equal((await c.call('startRecording',{record:{rawEeg:true}})).acknowledged,false);await c.call('recordEvent',{eventType:'question',eventData:{question:'q',answer:'a',userAnswer:'a',result:true},time:123});const stopped=await c.call('stopRecording',{});assert.equal(stopped.reply.native.sessionId,7);assert.equal(stopped.reply.native.filePath,'synthetic-host-path.json');assert.deepEqual((await c.call('getSessionIds',{})).reply.native.availableSessionIds,[{sessionId:7,timeStamp:123.5}]);assert.deepEqual((await c.call('getApplications',{})).reply.native.appNames,['synthetic-app']);assert.equal((await c.call('setUser',{userName:'Consented',userId:3})).reply.native.setUserSuccess.userId,3);assert.equal((await c.call('getUsers',{})).reply.native.users[0].userName,'Synthetic');assert.equal((await c.call('deleteUser',{userName:'Consented',userId:3})).reply.native.deleteUserSuccess.userName,'Consented');await assert.rejects(c.call('getSession',{sessionId:7}),/unsupported/);await c.call('configure',{format:'EventListener',enableRawOutput:true});assert.equal((await c.call('getSession',{sessionId:7})).reply.native.data[0].timeStamp,123.5);await c.call('startRecording',{record:{eSense:true}});assert.equal((await c.call('cancelRecording',{})).reply.native.status,'canceled');await c.close();assert.ok(f.commands.filter(c=>c.applicationName).every(c=>c.applicationName==='synthetic-app'));assert.equal(f.commands.filter(c=>c.appKey).length,1);
});
test('native requests preserve interleaved telemetry rather than pretending atomic snapshots',async()=>{
  const f=connectorFixture((command,p)=>{if(command.getUsers){p.json({rawEeg:5});p.json({users:[]});return true;}}),c=await connectThinkGearConnector(f.options),result=await c.call('getUsers',{});assert.equal(result.interleaved[0].native.rawEeg,5);assert.deepEqual(result.reply.native.users,[]);f.port.json({rawEeg:6});f.port.json({rawEeg:7});assert.equal((await c.read()).firstReceivedRawIndex,1);await c.close();
});
test('command payload snapshots cannot be changed while native writes are queued',async()=>{
  const f=connectorFixture(),c=await connectThinkGearConnector(f.options),record={rawEeg:true},call=c.call('startRecording',{record});record.rawEeg=false;await call;assert.equal(f.commands.at(-1).startRecording.rawEeg,true);await c.close();
});
test('unmatched late replies,reply-shape faults and bounded interleaving close ambiguous requests',async()=>{
  const f=connectorFixture(c=>!!c.getUsers),c=await connectThinkGearConnector({...f.options,timeoutMs:15});await assert.rejects(c.call('getUsers',{}),/deadline/);assert.equal(c.closed,true);assert.equal(f.commands.filter(c=>c.getUsers).length,1);
  const g=connectorFixture((c,p)=>{if(c.getUsers){p.json({users:[{userName:'bad',userId:'not-a-number'}]});return true;}}),d=await connectThinkGearConnector(g.options);await assert.rejects(d.call('getUsers',{}),/format/);assert.equal(d.closed,true);
  const h=connectorFixture((c,p)=>{if(c.getUsers){p.json({rawEeg:1});p.json({rawEeg:2});p.json({users:[]});return true;}}),e=await connectThinkGearConnector({...h.options,maxInterleavedMessages:1});await assert.rejects(e.call('getUsers',{}),/capacity/);assert.equal(e.closed,true);
});
test('native history rows and response identities are checked;unrecorded/foreign writes are rejected',async()=>{
  const f=connectorFixture((c,p)=>{if(c.getSessionId){p.json({sessionId:c.getSessionId,data:[{rawEeg:'bad'}]});return true;}}),c=await connectThinkGearConnector({...f.options,format:'EventListener'});await assert.rejects(c.call('getSession',{sessionId:2}),/format/);assert.equal(c.closed,true);
  const g=connectorFixture((c,p)=>{if(c.setUser){p.json({setUserSuccess:{userName:'other',userId:1}});return true;}}),d=await connectThinkGearConnector(g.options);await assert.rejects(d.call('setUser',{userName:'Selected'}),/ownership/);
  const h=connectorFixture(),e=await connectThinkGearConnector(h.options);await assert.rejects(e.call('getUsers',{applicationName:'other-app'}),/ownership/);await assert.rejects(e.call('recordEvent',{eventType:'generic',eventData:{}}),/ownership/);assert.equal(h.commands.length,2);await e.close();
});
test('close reports possible continuing server recording and never emits a global stop',async()=>{
  const f=connectorFixture(),c=await connectThinkGearConnector(f.options);await c.call('startRecording',{record:{rawEeg:true}});const report=await c.close();assert.equal(report.recordingMayContinue,true);assert.ok(!f.commands.some(c=>c.stopRecording||c.cancelRecording));assert.equal(report.nativeAcquisitionStopped,false);
});
test('common mapped getters retain exact protocol batches and host source/transport pinning',async()=>{
  const p=new NeuroPort();p.push(Uint8Array.of(...rawPacket(1),...rawPacket(2)));const board=createHealthApi({b:neuroskyDevice('serial',{eeg:'raw',events:'telemetry'},serialOptions(p))}).device('b');await board.start({});const r=await board.getEeg();assert.equal(r.status,'ok');assert.deepEqual([...r.data.eeg.raw16],[1,2]);assert.equal(r.raw,r.data.eeg);await board.disconnect();assert.equal(p.closed,true);
  const f=connectorFixture(),bridge=createHealthApi({b:neuroskyDevice('connector',{eeg:'raw'},f.options)}).device('b');f.options.authorization.appName='mutated-host-object';await bridge.start({openPort:()=>{throw Error('request override');}});assert.equal(f.commands[0].appName,'synthetic-app');f.port.json({rawEeg:3});f.port.json({rawEeg:4});assert.equal((await bridge.getEeg()).data.eeg.messages[0].native.rawEeg,3);await bridge.disconnect();
  const q=new NeuroPort(),foreign=createHealthApi({b:neuroskyDevice('serial',{eeg:'raw'},serialOptions(q))}).device('b');assert.equal((await foreign.setup({source:{...neuroSource,targetUserId:'other'}})).status,'source-error');assert.equal(q.closes,0);
});
test('dribbled input has a whole-batch deadline and retained-byte overflow closes before delivery',async()=>{
  const p=new NeuroPort(),c=await connectThinkGearSerial({...serialOptions(p),timeoutMs:20,batchSamples:32});let n=0;const packet=rawPacket(1),timer=setInterval(()=>p.push([packet[n++%packet.length]]),1);try{await assert.rejects(c.read(),/deadline/);}finally{clearInterval(timer);await c.close();}assert.equal(p.closed,true);
  const q=new NeuroPort();q.push(Uint8Array.from(Array.from({length:32},(_,i)=>[...rawPacket(i)]).flat()));const d=await connectThinkGearSerial({...serialOptions(q),batchSamples:32,maxBatchBytes:173});await assert.rejects(d.read(),/capacity/);assert.equal(q.closed,true);
});
test('explicit nominal DSP clock,count units and sparse channel coverage never claim measured timing',async()=>{
  const p=new NeuroPort();p.push(Uint8Array.of(...rawPacket(1),...rawPacket(2)));const c=await connectThinkGearSerial(serialOptions(p)),batch=await c.read(),options={channels:['raw16'],startTimeMs:0,clockId:'nominal-test',allowUnverifiedContinuity:true};const b=neuroSkyBatchToSignalBlock(batch,options);assert.equal(b.channels[0].unit,'counts');assert.deepEqual([...b.channels[0].values],[1,2]);assert.throws(()=>neuroSkyBatchToSignalBlock(batch,{...options,allowUnverifiedContinuity:false}),/input/);assert.throws(()=>neuroSkyBatchToSignalBlock({...batch,diagnostics:{...batch.diagnostics,checksumFailures:1}},options),/clock/);await c.close();
  const f=connectorFixture(),d=await connectThinkGearConnector(f.options);f.port.json({rawEegMulti:{ch1:1,ch2:2}});f.port.json({rawEegMulti:{ch1:3}});const multi=await d.read();assert.throws(()=>neuroSkyBatchToSignalBlock(multi,{...options,channels:['ch1','ch2']}),/format/);assert.deepEqual([...neuroSkyBatchToSignalBlock(multi,{...options,channels:['ch1']}).channels[0].values],[1,3]);await d.close();
});
test('generic Web Serial and BITalino share exclusive ownership through their public ESM imports',async()=>{
  const {native,calls}=serialNative(),port=openSerialBytePort(native,{baudRate:57600});assert.throws(()=>openBitalinoSerialPort(native),/ownership/);await port.ready;assert.equal(calls[0].baudRate,57600);native.enqueue(rawPacket(42));assert.deepEqual((await port.read()).bytes,rawPacket(42));await port.close();const next=openBitalinoSerialPort(native);await next.ready;assert.equal(calls[1].baudRate,115200);await next.close();assert.equal(native.readable,null);
});
test('actual worker owns serial I/O,parsing and DSP then transfers new signal buffers',async t=>{
  const worker=new Worker(new URL('./fixtures/neurosky-worker.mjs',import.meta.url));t.after(()=>worker.terminate());const value=await new Promise((resolve,reject)=>{worker.once('message',resolve);worker.once('error',reject);worker.once('exit',code=>{if(code)reject(Error('worker exited '+code));});});assert.deepEqual([...value.raw],[10,20,30,40]);assert.deepEqual([...value.filtered],[10,15,25,35]);assert.equal(value.report.portClosed,true);assert.equal(value.source.targetUserId,neuroSource.targetUserId);
});
