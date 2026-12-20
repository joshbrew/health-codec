import test from"node:test";import assert from"node:assert/strict";
import{createViatomBp2,viatomBp2Device,viatomBp2Gatt,decodeViatomBp2Info,createViatomEcg}from"../dist/local/viatom.js";
import{createHealthApi}from"../dist/api/index.js";
import{bp2Native,bp2Gatt}from"./fixtures/viatom-bp2-native.mjs";
import{bp2Payload}from"./fixtures/viatom-bp2.mjs";
import{info,reply}from"./fixtures/viatom.mjs";
const code=c=>e=>e.code===c,tick=()=>new Promise(r=>setTimeout(r,0));
const commands=f=>f.calls.filter(b=>b[0]===0xa5).map(b=>b[1]);

test("BP2 INFO uses modern four-byte versions and preserves reserved/calendar/trailing bytes",()=>{
 const b=info(),r=decodeViatomBp2Info(b);assert.equal(r.family,"bp2");assert.equal(r.headerProfile,"bp2-sdk139-info38");assert.deepEqual(r.firmware,[1,0,5,0]);
 assert.equal(r.deviceType,4);assert.equal(r.serial,"SYNTHETIC");assert.equal(r.calendar.month,1);assert.equal(r.raw.length,60);assert.deepEqual([...r.reserved17To19],[1,4,0]);
 assert.equal("projectId"in r,false);assert.equal("fileVersion"in r,false);b.fill(0);assert.equal(r.raw[0],65);
 for(const n of[0,37])assert.throws(()=>decodeViatomBp2Info(new Uint8Array(n)));
 const invalid=info();invalid[37]=19;assert.throws(()=>decodeViatomBp2Info(invalid),code("format"));invalid[37]=9;invalid[38]=0;assert.throws(()=>decodeViatomBp2Info(invalid),code("format"));
});
test("BP2 startup is pinned INFO only;idle causes no native polls or controls",async()=>{
 const f=bp2Native(),c=createViatomBp2(f.options);f.options.expectedInfo.firmware[0]=255;f.options.expectedInfo.serial="changed";await c.ready;
 assert.deepEqual(commands(f),[0xe1]);await tick();assert.deepEqual(commands(f),[0xe1]);const m=c.metadata();assert.equal(m.automaticPolling,false);assert.equal(m.info.serial,"SYNTHETIC");m.info.raw.fill(0);assert.equal(c.metadata().info.raw[0],65);
 assert.deepEqual(await c.close(),{forced:false,linkClosed:true,nativeAcquisitionStopped:false,fileReadClosed:null});assert.equal(c.metadata().mode,"readonly-demand");
});
test("BP2 read/status/config/INFO are explicit serial native requests with raw receipt clocks",async()=>{
 const f=bp2Native(),c=createViatomBp2(f.options);await c.ready;const r=await c.read(),s=await c.getStatus(),cfg=await c.getConfig(),i=await c.getInfo();
 assert.equal(r.index,0);assert.equal(r.data.wave.values[4],32767);assert.equal(r.frame.command,8);assert.equal(r.frame.status,1);assert.equal(r.clock.timeMs,r.frame.receivedTimeMs);assert.equal(r.source.targetUserId,f.options.source.targetUserId);assert.equal(r.source.deviceId,"selected");
 assert.equal(s.frame.command,6);assert.equal(s.data.battery.percentRaw,255);assert.equal(cfg.command,0);assert.equal(cfg.payload.length,40);assert.equal(i.serial,"SYNTHETIC");assert.deepEqual(commands(f),[225,8,6,0,225]);assert.deepEqual(c.stats(),{frames:5,polls:1,statusReads:1});await c.close();
});
test("BP2 every identity pin fails closed before any live request",async()=>{
 for(const patch of[{serial:"OTHER"},{branch:"OTHER001"},{firmware:[1,0,5,1]},{deviceType:5}]){const f=bp2Native(),c=createViatomBp2({...f.options,expectedInfo:{...f.options.expectedInfo,...patch}});await assert.rejects(c.ready,code("ownership"));assert.deepEqual(commands(f),[225]);assert.equal((await c.close()).forced,false);assert.equal(f.link.closed,true);}
});
test("BP2 refreshed INFO is pinned again and a changed serial terminates the session",async()=>{
 let infos=0;const f=bp2Native({respond:r=>{if(r.command===225&&++infos===2){const b=info();b[38]=88;return b;}}}),c=createViatomBp2(f.options);await c.ready;await assert.rejects(c.getInfo(),code("ownership"));assert.equal(c.closed,true);await c.close();
});
test("BP2 caller-selected response status and device-owned counters are explicit",async()=>{
 const f=bp2Native({status:0}),subscribe=f.link.subscribe;f.link.subscribe=async receive=>subscribe(bytes=>receive(bytes));
 const c=createViatomBp2({...f.options,responseStatus:0,responseCounter:"preserve"});await c.ready;
 f.link.write=async b=>f.state.notifications(reply("bp2",b[1],255,bp2Payload(),0));const r=await c.read();assert.equal(r.frame.sequence,255);assert.equal(r.frame.status,0);assert.equal(c.metadata().responseCounter,"preserve");await c.close();
});
test("BP2 wrong command,echo counter or reply status cannot satisfy an outstanding request",async()=>{
 for(const variant of["command","counter","status"]){const f=bp2Native(),c=createViatomBp2(f.options);await c.ready;
  f.link.write=async b=>f.state.notifications(reply("bp2",variant==="command"?6:b[1],variant==="counter"?255:b[4],bp2Payload(),variant==="status"?9:1));
  await assert.rejects(c.read(),code(variant==="status"?"device":"ownership"));assert.equal(c.closed,true);await c.close();}
});
test("BP2 malformed native payloads and configured sample cap close without delivering samples",async()=>{
 for(const payload of[new Uint8Array(31),new Uint8Array(33),bp2Payload()]){const f=bp2Native({payload}),c=createViatomBp2({...f.options,maxWaveSamples:4});await c.ready;await assert.rejects(c.read(),code(payload.length===42?"capacity":"format"));assert.equal(c.stats().polls,0);await c.close();}
});
test("BP2 corrupted,unsolicited,duplicate or partial extra replies fail closed",async()=>{
 for(const variant of["crc","unsolicited","duplicate","partial"]){const f=bp2Native(),c=createViatomBp2(f.options);await c.ready;
  if(variant==="unsolicited"){f.state.notifications(reply("bp2",8,1,bp2Payload()));assert.equal(c.closed,true);}
  else{f.link.write=async b=>{const a=reply("bp2",8,b[4],bp2Payload());if(variant==="crc")a[a.length-1]^=1;const bytes=variant==="duplicate"?new Uint8Array([...a,...a]):variant==="partial"?new Uint8Array([...a,0xa5]):a;f.state.notifications(bytes);};await assert.rejects(c.read());assert.equal(c.stats().polls,0);}
  await c.close();}
});
test("BP2 SDK counter rolls0..254 and one-byte native writes/notifications stay bounded",async()=>{
 const f=bp2Native({fragment:1});f.link.maxWriteBytes=1;const c=createViatomBp2(f.options);await c.ready;for(let i=0;i<256;i++)await c.read();
 const all=f.calls.flat(),seq=[];for(let at=0;at<all.length;at+=8)seq.push(all[at+4]);assert.equal(seq.length,257);assert.deepEqual(seq.slice(253),[253,254,0,1]);assert.equal(f.calls.every(b=>b.length===1),true);assert.equal(c.stats().polls,256);await c.close();
});
test("BP2 selected browser/Capacitor facade uses exact GATT pointers and closes cleanly",async()=>{
 const f=bp2Gatt(viatomBp2Gatt),c=createViatomBp2(f.options);await c.ready;await c.read();assert.deepEqual(f.requested,[viatomBp2Gatt.service,viatomBp2Gatt.command,viatomBp2Gatt.response]);assert.equal(f.device.gatt.connected,true);assert.equal((await c.close()).forced,false);assert.equal(f.device.gatt.connected,false);
});
test("BP2 common selected getters preserve native ECG/HR/profile and ignore runtime retargeting",async()=>{
 const f=bp2Native(),definition=viatomBp2Device({ecg:true,heartRate:true,profile:true},f.options),d=createHealthApi({d:definition}).device("d");f.options.expectedInfo.serial="changed";
 await d.start({source:{targetUserId:"other"},expectedInfo:{serial:"other"},responseStatus:255});assert.equal((await d.getProfile()).data.profile.info.serial,"SYNTHETIC");assert.deepEqual(commands(f),[225]);
 const e=await d.getEcg(),h=await d.getHeartRate();assert.equal(e.data.ecg.values[4],32767);assert.equal(e.raw.frame.command,8);assert.equal(e.raw.source.targetUserId,f.options.source.targetUserId);assert.equal(h.data.heartRate.values[0],65535);assert.equal(h.data.heartRate.origin,"ecg");assert.equal(h.data.heartRate.validity,"not-specified");assert.equal("invalid"in h.data.heartRate,false);
 await d.api.connection().getStatus();await d.disconnect();assert.equal(d.api.lastCloseResult.forced,false);
});
test("BP2 blood-pressure getter skips measuring/ECG packets and yields original result fields",async()=>{
 let reads=0;const f=bp2Native({respond:r=>r.command===8?bp2Payload({type:[0,2,1][Math.min(reads++,2)]}):undefined}),d=createHealthApi({d:viatomBp2Device({bloodPressure:true},f.options)}).device("d");await d.start();
 const r=await d.getBloodPressure();assert.equal(reads,3);assert.equal(r.data.bloodPressure.kind,"bp-result");assert.equal(r.data.bloodPressure.pressureUnit,"native");assert.equal(d.api.stats().ignored,2);await d.disconnect();
});
test("BP2 common HR chooses ECG or pulse origin per actual parameter branch",async()=>{
 for(const type of[0,1,2,3]){const f=bp2Native({payload:bp2Payload({type})}),d=createHealthApi({d:viatomBp2Device({heartRate:true,events:true},f.options)}).device("d");await d.start();assert.equal((await d.getHeartRate()).data.heartRate.origin,type<2?"pulse":"ecg");const e=await d.getEvents();assert.equal(e.data.events.data.events[0].code.value,type);await d.disconnect();}
});
test("BP2 live getters/native methods share the native busy lease while cached native metadata remains readable",async()=>{
 const f=bp2Native(),d=createHealthApi({d:viatomBp2Device({ecg:true,profile:true},f.options)}).device("d");await d.start();f.link.write=async()=>{};
 const read=d.getEcg();await tick();await assert.rejects(d.api.connection().getStatus(),code("busy"));assert.equal(d.api.connection().metadata().profile,"bp2-sdk139-rt");await d.disconnect();assert.notEqual((await read).status,"ok");
});
test("BP2 native reader ownership is shared across BP2 and existing ECG families",async()=>{
 const f=bp2Native(),c=createViatomBp2(f.options);await c.ready;const other=createViatomEcg({family:"er1",source:f.options.source,expectedDeviceId:"selected",openLink:()=>f.link});await assert.rejects(other.ready,code("ownership"));await other.close();assert.equal(f.link.closed,false);assert.equal(f.state.closeCalls,0);await c.read();await c.close();
});
test("BP2 request deadline closes and forced cleanup keeps ownership when a write remains unresolved",async()=>{
 const f=bp2Native(),c=createViatomBp2({...f.options,timeoutMs:10,closeTimeoutMs:5});await c.ready;let release;f.link.write=()=>new Promise(r=>{release=r;});await assert.rejects(c.read(),code("deadline"));const result=await c.close();assert.equal(result.forced,true);assert.equal(result.linkClosed,false);release();await tick();
 assert.equal(c.closed,true);assert.equal(c.stats().polls,0);
 const calls=f.state.closeCalls;Object.defineProperty(f.link,"closed",{get:()=>false});const retry=createViatomBp2(f.options);await assert.rejects(retry.ready,code("ownership"));await retry.close();assert.equal(f.state.closeCalls,calls);
});
test("BP2 abort during late provider creation fences the provider and closes it once returned",async()=>{
 const f=bp2Native(),a=new AbortController();let release;const c=createViatomBp2({...f.options,signal:a.signal,closeTimeoutMs:5,openLink:()=>new Promise(r=>{release=r;})});while(!release)await tick();a.abort();await assert.rejects(c.ready);assert.equal((await c.close()).forced,true);release(f.link);await tick();assert.equal(f.state.closeCalls,1);
});
test("BP2 close is idempotent even if native abort callback reenters close",async()=>{
 const f=bp2Native();let reentered,c;const openLink=signal=>{signal.addEventListener("abort",()=>{reentered=c.close();},{once:true});return f.link;};c=createViatomBp2({...f.options,openLink});await c.ready;const closing=c.close();assert.equal(closing,c.close());await closing;assert.equal(reentered,closing);assert.equal(f.state.closeCalls,1);
});
test("BP2 invalid setup/mapping is rejected before opening a native provider",()=>{
 const f=bp2Native();let opens=0;const options={...f.options,openLink:()=>{opens++;return f.link;}};
 for(const patch of[{expectedInfo:undefined},{expectedInfo:{...options.expectedInfo,deviceType:-1}},{expectedInfo:{...options.expectedInfo,serial:""}},{expectedInfo:{...options.expectedInfo,firmware:[1,2,3]}},{responseCounter:"auto"},{responseStatus:256},{timeoutMs:0},{maxPayloadBytes:0},{maxWaveSamples:32752}])assert.throws(()=>createViatomBp2({...options,...patch}),code("input"));
 for(const mapping of[{}, {ppg:true},{ecg:false}])assert.throws(()=>viatomBp2Device(mapping,options),code("input"));assert.equal(opens,0);
});
test("BP2 malformed newly owned host link is closed;borrowed links are never closed",async()=>{
 const f=bp2Native();f.link.write=undefined;const c=createViatomBp2(f.options);await assert.rejects(c.ready,code("input"));assert.equal((await c.close()).forced,false);assert.equal(f.state.closeCalls,1);
});
