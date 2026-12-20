import test from"node:test";import assert from"node:assert/strict";
import{createHealthApi}from"../dist/api/index.js";
import{openViatomCheckmeProRecording,openViatomCheckmeProSleep,viatomCheckmeProRecordingDevice,viatomCheckmeProSleepDevice}from"../dist/local/viatom.js";
import{proRecordingOptions,proSleepOptions,proRecording,proSleep,proRecordingNames,nativeProRecordings}from"./fixtures/viatom-checkme-pro-recordings.mjs";
import{source}from"./fixtures/viatom.mjs";
const code=c=>e=>e.code===c;
const nativeConfig=(f,kind)=>{const{source,...native}=f.options;return{source,native:{...native,fileName:proRecordingNames[kind]}};};
test("Pro ECG strict21-byte layout preserves native summary,raw header and independent stored samples",()=>{
 const b=proRecording(),r=openViatomCheckmeProRecording(b,proRecordingOptions);b.fill(0);const m=r.metadata();
 assert.equal(m.profile,"checkme-pro-ecg-21-v1");assert.equal(m.samples,7);assert.equal(m.heartRateSamples,3);assert.equal(m.sdkRecordingTime,3);assert.equal(m.documentedSampleRateHz,500);assert.equal(m.heartRateSampleRateHz,null);assert.equal(m.integrity,"unverified");
 assert.equal(m.summary.heartRate,65535);assert.equal(m.summary.stRaw,-32768);assert.equal(m.summary.stScaled,-327.68);assert.equal(m.summary.qrsRaw,65534);assert.equal(m.summary.pvcsRaw,65533);assert.equal(m.summary.qtcRaw,65532);assert.equal(m.summary.qtRaw,65531);assert.equal(m.summary.filterMode,253);assert.equal(m.summary.measureMode,254);
 m.header.fill(0);m.summary.heartRate=0;assert.equal(r.metadata().summary.heartRate,65535);assert.notEqual(r.metadata().header[0],0);
 const first=r.readBlock(2),hr=r.readHeartRateBlock(1),last=r.readBlock(4096);assert.deepEqual([...first.data.values],[-32768,-1]);assert.equal(first.data.millivolts,null);assert.equal(first.data.sampleRateHz,500);assert.equal(last.start,2);assert.equal(last.count,5);assert.equal(last.done,true);assert.deepEqual([...hr.data.values],[0]);assert.equal(hr.data.sampleRateHz,null);assert.equal(hr.data.validity,"not-specified");assert.equal("invalid"in hr.data,false);assert.deepEqual([...r.readHeartRateBlock().data.values],[65535,65]);assert.equal(r.readBlock().count,0);
 assert.equal(r.bytes().length,proRecording().length);r.close();r.close();assert.equal(r.closed,true);for(const op of[()=>r.metadata(),()=>r.bytes(),()=>r.readBlock(),()=>r.readHeartRateBlock()])assert.throws(op,code("closed"));
});
for(const calibration of["native-counts","documented-0.0012820952991323","sdk-4033/3145632"])test(`Pro stored ECG ${calibration} preserves stored500Hz values without interpolation`,()=>{
 const r=openViatomCheckmeProRecording(proRecording(),{...proRecordingOptions,calibration}),block=r.readBlock();assert.equal(block.count,7);assert.equal(block.data.values.length,7);assert.equal(block.data.raw.length,14);
 if(calibration==="native-counts")assert.equal(block.data.millivolts,null);else{assert.ok(block.data.millivolts instanceof Float64Array);block.data.values.forEach((v,i)=>assert.equal(block.data.millivolts[i],calibration.startsWith("documented")?v*0.0012820952991323:(v*4033)/3145632));}r.close();
});
test("Pro all256 manufacturer diagnostic codes retain FF precedence and unknown flag bits",()=>{
 for(let result=0;result<256;result++){const r=openViatomCheckmeProRecording(proRecording({result}),proRecordingOptions),d=r.metadata().summary.diagnosis;assert.equal(d.raw,result);assert.equal(d.status,result===0?"regular":result===255?"poor-signal":"flags");assert.equal(d.unknownBits,result===255?0:result&128);assert.equal(d.highHeartRate,result!==255&&!!(result&1));assert.equal(d.lowHeartRate,result!==255&&!!(result&2));assert.equal(d.highQrs,result!==255&&!!(result&4));assert.equal(d.highSt,result!==255&&!!(result&8));assert.equal(d.lowSt,result!==255&&!!(result&16));assert.equal(d.irregular,result!==255&&!!(result&32));assert.equal(d.prematureBeat,result!==255&&!!(result&64));r.close();}
});
test("Pro ECG rejects partial/mismatched/extra bytes instead of reproducing SDK clipping",()=>{
 for(const b of[new Uint8Array(20),proRecording().slice(0,-1),new Uint8Array([...proRecording(),0])])assert.throws(()=>openViatomCheckmeProRecording(b,proRecordingOptions));
 for(const [offset,size]of[[0,3],[2,3],[2,0xffffffff]]){const b=proRecording(),d=new DataView(b.buffer);if(offset===0)d.setUint16(offset,size,true);else d.setUint32(offset,size,true);assert.throws(()=>openViatomCheckmeProRecording(b,proRecordingOptions),code("format"));}
});
test("Pro ECG profile/checksum/calibration/byte/sample/batch caps validate explicitly",()=>{
 for(const patch of[{profile:"checkme-le-ecg-21-v1"},{checksum:"crc"},{calibration:"documented-4033/3145632"},{maxBytes:20},{maxSamples:6},{maxSamples:8000001}])assert.throws(()=>openViatomCheckmeProRecording(proRecording(),{...proRecordingOptions,...patch}));
 const r=openViatomCheckmeProRecording(proRecording(),proRecordingOptions);for(const n of[0,-1,4097,1.5,NaN]){assert.throws(()=>r.readBlock(n),code("input"));assert.throws(()=>r.readHeartRateBlock(n),code("input"));}assert.equal(r.readBlock(1).start,0);
});
test("Pro empty ECG and HR sections finish independently without fabricated data",()=>{
 for(const [samples,hrs]of[[[],[]],[[],[0]],[[-32768],[]]]){const r=openViatomCheckmeProRecording(proRecording({samples,hrs}),{...proRecordingOptions,maxSamples:samples.length});assert.equal(r.readBlock().count,samples.length);assert.equal(r.readHeartRateBlock().count,hrs.length);assert.equal(r.readBlock().done,true);assert.equal(r.readHeartRateBlock().done,true);r.close();}
});
test("Pro sleep exact headerless2-byte points preserve unknown/sentinel values and relative cadence",()=>{
 const b=proSleep(),options={...proSleepOptions},r=openViatomCheckmeProSleep(b,options);b.fill(0);options.profile="changed";const m=r.metadata();assert.equal(m.profile,proSleepOptions.profile);assert.equal(m.points,6);assert.equal(m.sampleRateHz,0.5);assert.equal(m.pointIntervalSeconds,2);assert.equal(m.integrity,"unverified");assert.equal("timestamp"in m,false);
 const a=r.readBlock(2),b2=r.readBlock(4096);assert.deepEqual([...a.data.oxygenSaturation],[0,255]);assert.deepEqual([...a.data.pulseRate],[0,255]);assert.equal(a.data.validity,"not-specified");assert.equal(a.data.startPoint,0);assert.equal(b2.start,2);assert.equal(b2.data.startPoint,2);assert.equal(b2.count,4);assert.equal(b2.done,true);assert.equal("stages"in a.data,false);assert.equal("invalid"in a.data,false);a.data.raw.fill(0);assert.deepEqual(r.bytes(),proSleep());assert.equal(r.readBlock().count,0);r.close();assert.throws(()=>r.metadata(),code("closed"));assert.throws(()=>r.readBlock(),code("closed"));
});
test("Pro sleep rejects odd bytes/unsupported policy and enforces finite point/byte bounds",()=>{
 assert.throws(()=>openViatomCheckmeProSleep(proSleep().slice(1),proSleepOptions),code("format"));for(const patch of[{profile:"auto"},{checksum:"crc"},{maxPoints:5},{maxBytes:11},{maxPoints:8000001}])assert.throws(()=>openViatomCheckmeProSleep(proSleep(),{...proSleepOptions,...patch}));
 const empty=openViatomCheckmeProSleep(new Uint8Array(),{...proSleepOptions,maxPoints:0,maxBytes:0});assert.equal(empty.readBlock().count,0);assert.equal(empty.readBlock().done,true);const r=openViatomCheckmeProSleep(proSleep(),proSleepOptions);for(const n of[0,-1,4097,1.5])assert.throws(()=>r.readBlock(n),code("input"));assert.equal(r.readBlock(1).start,0);
});
test("Pro common ECG/HR routes have independent finite cursors and retain exact native types",async()=>{
 const d=createHealthApi({d:viatomCheckmeProRecordingDevice({ecg:true,heartRate:true,profile:true},{...proRecordingOptions,source,open:()=>proRecording(),batchSamples:2})}).device("d");await d.start({source:{targetUserId:"other"},calibration:"sdk-4033/3145632"});assert.equal((await d.getProfile()).data.profile.samples,7);assert.equal(d.api.connection().acquisition(),null);
 const[e,h]=await Promise.all([d.getEcg(),d.getHeartRate()]);assert.deepEqual([...e.data.ecg.values],[-32768,-1]);assert.deepEqual([...h.data.heartRate.values],[0,65535]);assert.equal(h.data.heartRate.sampleRateHz,null);assert.equal(e.raw.source.targetUserId,source.targetUserId);assert.equal(e.data.ecg.millivolts,null);
 let count=2;for await(const r of d.stream("ecg"))count+=r.raw.block.count;assert.equal(count,7);assert.deepEqual([...(await d.getHeartRate()).data.heartRate.values],[65]);const c=d.api.connection();await d.disconnect();assert.equal(c.closed,true);
});
for(const metric of["sleep","heartRate","oxygenSaturation"])test(`Pro common sleep ${metric} returns typed native paired data and finite EOF`,async()=>{
 const d=createHealthApi({d:viatomCheckmeProSleepDevice({[metric]:true,profile:true},{...proSleepOptions,source,open:()=>proSleep(),batchPoints:2})}).device("d");await d.start();assert.equal((await d.getProfile()).data.profile.points,6);let count=0;for await(const r of d.stream(metric)){count+=r.raw.block.count;assert.equal(r.raw.block.data.pointIntervalSeconds,2);assert.ok(r.raw.block.data.oxygenSaturation instanceof Uint8Array);assert.equal(r.raw.source.targetUserId,source.targetUserId);if(metric!=="sleep"){assert.ok(r.data[metric].values instanceof Uint8Array);assert.equal(r.data[metric].sampleRateHz,0.5);}else assert.ok(r.data.sleep.pulseRate instanceof Uint8Array);}assert.equal(count,6);await d.disconnect();
});
test("Pro sleep getter selections share one native point cursor rather than re-reading samples",async()=>{
 const d=createHealthApi({d:viatomCheckmeProSleepDevice({sleep:true,heartRate:true,oxygenSaturation:true},{...proSleepOptions,source,open:()=>proSleep(),batchPoints:2})}).device("d");await d.start();assert.equal((await d.getSleep()).data.sleep.startPoint,0);assert.equal((await d.getHeartRate()).data.heartRate.startPoint,2);assert.equal((await d.getOxygenSaturation()).data.oxygenSaturation.startPoint,4);await d.disconnect();
});
for(const kind of["ecg","sleep"])test(`Pro compact ${kind} recording downloads known name,ACKs END and closes before getters`,async()=>{
 const f=nativeProRecordings(),config=nativeConfig(f,kind),def=kind==="ecg"?viatomCheckmeProRecordingDevice({ecg:true,heartRate:true,profile:true},{...proRecordingOptions,...config}):viatomCheckmeProSleepDevice({sleep:true,profile:true},{...proSleepOptions,...config});config.native.fileName="changed";config.native.expectedInfo.SN="changed";
 const d=createHealthApi({d:def}).device("d");await d.start({native:{fileName:"other"},source:{targetUserId:"other"}});assert.equal(f.link.closed,true);const receipt=d.api.connection().acquisition();assert.equal(receipt.download.name,proRecordingNames[kind]);assert.equal(receipt.close.fileReadClosed,true);assert.equal(receipt.close.forced,false);assert.equal(receipt.metadata.profile,"checkme-pro-classic-v1");assert.equal("bytes"in receipt.download,false);
 const r=kind==="ecg"?await d.getEcg():await d.getSleep();assert.equal(r.raw.source.targetUserId,"fixture-owner");assert.equal(r.status,"ok");await d.disconnect();
});
test("Pro recording native byte/point/sample limits and END faults block reader publication",async()=>{
 for(const [kind,fixture,limit]of[["ecg",{},{maxSamples:1}],["sleep",{},{maxPoints:1}],["ecg",{endStatus:2},{}],["sleep",{},{maxBytes:2}]]){const f=nativeProRecordings(fixture),config=nativeConfig(f,kind),d=createHealthApi({d:kind==="ecg"?viatomCheckmeProRecordingDevice({ecg:true},{...proRecordingOptions,...config,...limit}):viatomCheckmeProSleepDevice({sleep:true},{...proSleepOptions,...config,...limit})}).device("d");await assert.rejects(d.start());assert.equal(f.link.closed,true);assert.throws(()=>d.api.connection());await d.disconnect();}
});
test("Pro unsupported getters,invalid policy and missing native recording name reject before I/O",()=>{
 let calls=0;const open=()=>{calls++;return proRecording();};for(const selected of[{}, {sleep:true},{ecg:false},{ppg:true}])assert.throws(()=>viatomCheckmeProRecordingDevice(selected,{...proRecordingOptions,source,open}));for(const selected of[{}, {ecg:true},{sleep:false},{temperature:true}])assert.throws(()=>viatomCheckmeProSleepDevice(selected,{...proSleepOptions,source,open}));
 for(const extra of[{checksum:"crc"},{batchSamples:4097},{maxSamples:-1}])assert.throws(()=>viatomCheckmeProRecordingDevice({ecg:true},{...proRecordingOptions,source,open,...extra}));const f=nativeProRecordings(),{source:owned,...native}=f.options;assert.throws(()=>viatomCheckmeProRecordingDevice({ecg:true},{...proRecordingOptions,source:owned,native}),code("input"));assert.equal(calls,0);
});
test("Pro aborted recording loader cannot publish a late finite reader",async()=>{
 let resolve,signal;const d=createHealthApi({d:viatomCheckmeProSleepDevice({sleep:true},{...proSleepOptions,source,open:s=>{signal=s;return new Promise(r=>resolve=r);}})}).device("d");const start=d.start();await new Promise(r=>setImmediate(r));const closed=d.disconnect();assert.equal(signal.aborted,true);resolve(proSleep());await Promise.allSettled([start,closed]);assert.throws(()=>d.api.connection());
});
