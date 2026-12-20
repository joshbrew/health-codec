import test from"node:test";import assert from"node:assert/strict";
import{openViatomBp2Recording,viatomBp2RecordingDevice,createViatomBp2}from"../dist/local/viatom.js";import{createHealthApi}from"../dist/api/index.js";
import{bp2Stored,bp2Files,bp2StoredOptions}from"./fixtures/viatom-bp2-recordings.mjs";import{source}from"./fixtures/viatom.mjs";
const code=c=>e=>e.code===c,tick=()=>new Promise(r=>setTimeout(r,0)),nativeOptions=f=>{const{source,...native}=f.options;return{source,native:{...native,fileName:f.fileName}};};
test("BP2 ECG stored48-byte header preserves native time/result/reserved fields and125Hz original wave",()=>{
 const r=openViatomBp2Recording(bp2Stored(),bp2StoredOptions("ecg")),m=r.metadata(),s=m.summary;assert.equal(m.measurementTimeRawSeconds,4294967295);assert.equal(m.clockBasis,"device-local-seconds");assert.equal(m.integrity,"unverified");assert.equal(m.sampleRateHz,125);assert.equal(m.header.length,48);assert.equal(m.header[47],165);assert.equal(s.recordingSecondsRaw,4294967295);assert.equal(s.sdkRecordingSeconds,-1);assert.equal(s.resultRaw,0x800001ff);assert.equal(s.heartRate,65535);assert.equal(s.qrsRaw,65534);assert.equal(s.pvcsRaw,65533);assert.equal(s.qtcRaw,65532);assert.equal(s.connectedCable,true);
 const b=r.readBlock();assert.deepEqual([...b.data.values],[-32768,-1,0,1,32767]);assert.equal(b.data.values[4],32767);assert.equal(b.data.validity,"not-specified");assert.equal("invalid"in b.data,false);assert.equal(b.data.millivolts,null);assert.equal(b.data.clockBasis,"sample-index");r.close();
});
test("BP2 stored BP exposes every audited prefix field and retains unparsed extensions",()=>{
 const r=openViatomBp2Recording(bp2Stored("blood-pressure"),bp2StoredOptions("blood-pressure")),m=r.metadata(),p=m.summary;assert.equal(m.fileType,1);assert.equal(m.sampleRateHz,null);assert.equal(m.unparsedBytes,3);assert.equal(p.measureModeRaw,255);assert.equal(p.measureIntervalRaw,65535);assert.equal(p.uploadFlagsRaw,255);assert.equal(p.uploaded,true);assert.equal(p.taskId,127);assert.equal(p.statusCodeRaw,254);assert.deepEqual([p.systolicRaw,p.diastolicRaw,p.meanRaw,p.pulseRate],[65535,65534,65533,255]);assert.equal(p.sdkArrhythmia,true);assert.equal(p.pressureUnit,"native");assert.equal(r.bytes()[21],165);
 for(const n of[0,2,3,255]){const b=bp2Stored("blood-pressure");b[18]=n;assert.equal(openViatomBp2Recording(b,bp2StoredOptions("blood-pressure")).metadata().summary.sdkArrhythmia,false);}r.close();
});
test("BP2 all diagnostic bit combinations and sentinel precedence preserve unknown high bits",()=>{
 for(let n=0;n<512;n++){const r=openViatomBp2Recording(bp2Stored("ecg",{result:n}),bp2StoredOptions("ecg")),d=r.metadata().summary.diagnosis;assert.equal(d.status,n===0?"regular":"flags");for(const[k,bit]of[["fastHeartRate",1],["slowHeartRate",2],["irregular",4],["pvcs",8],["heartPause",16],["fibrillation",32],["wideQrs",64],["prolongedQtc",128],["shortQtc",256]])assert.equal(d[k],!!(n&bit));r.close();}
 for(const n of[0xffffffff,0xfffffffe,0x800001ff]){const d=openViatomBp2Recording(bp2Stored("ecg",{result:n}),bp2StoredOptions("ecg")).metadata().summary.diagnosis;assert.equal(d.raw,n);assert.equal(d.sdkSignedCode,n|0);assert.equal(d.status,n===0xffffffff?"poor-signal":n===0xfffffffe?"lead-off":"flags");assert.equal(d.unknownBits,n===0x800001ff?0x80000000:0);assert.equal(d.fastHeartRate,n===0x800001ff);}
});
test("BP2 all signed stored ECG words preserve32767 and explicit decimal scale in bounded blocks",()=>{
 const words=Array.from({length:65536},(_,i)=>i-32768);for(const size of[1,257,4096]){const r=openViatomBp2Recording(bp2Stored("ecg",{words}),{...bp2StoredOptions("ecg"),calibration:"sdk-0.003098"});let at=0;while(at<words.length){const b=r.readBlock(size);assert.equal(b.start,at);b.data.values.forEach((n,i)=>{assert.equal(n,words[at+i]);assert.equal(b.data.millivolts[i],n*0.003098);});at+=b.count;}assert.equal(r.readBlock().count,0);r.close();}
});
test("BP2 stored reader checks version/type/profile/integrity/size/sample bounds and rejects shared buffers",()=>{
 const o=bp2StoredOptions("ecg");for(const b of[new Uint8Array(47),bp2Stored().slice(0,-1)])assert.throws(()=>openViatomBp2Recording(b,o),code("format"));
 for(const patch of[{profile:"auto"},{kind:"unknown"},{checksum:"crc"},{expectedVersion:256},{calibration:"auto"},{maxBytes:18},{maxSamples:8000001}])assert.throws(()=>openViatomBp2Recording(bp2Stored(),{...o,...patch}),code("input"));
 for(const patch of[{expectedVersion:2},{kind:"blood-pressure"}])assert.throws(()=>openViatomBp2Recording(bp2Stored(),{...o,...patch}),code("format"));for(const patch of[{maxBytes:48},{maxSamples:4}])assert.throws(()=>openViatomBp2Recording(bp2Stored(),{...o,...patch}),code("capacity"));
 assert.throws(()=>openViatomBp2Recording(new Uint8Array(new SharedArrayBuffer(48)),o),code("input"));assert.throws(()=>openViatomBp2Recording([],o),code("input"));
});
test("BP2 stored snapshots,independent summary-HR cursor,EOF and idempotent close",()=>{
 const b=bp2Stored(),o=bp2StoredOptions("ecg"),r=openViatomBp2Recording(b,o);b.fill(0);o.expectedVersion=2;const m=r.metadata();m.header.fill(0);m.summary.heartRate=0;assert.equal(r.metadata().summary.heartRate,65535);assert.equal(r.readBlock(2).count,2);const h=r.readHeartRateBlock();assert.deepEqual([...h.data.values],[65535]);assert.equal(h.data.sampleRateHz,null);assert.equal(r.readHeartRateBlock().count,0);assert.equal(r.readBlock(4096).start,2);assert.equal(r.readBlock().count,0);r.close();r.close();for(const op of[()=>r.metadata(),()=>r.readBlock(),()=>r.readHeartRateBlock(),()=>r.bytes()])assert.throws(op,code("closed"));
});
test("BP2 empty ECG still exposes its summary while BP has one finite record",()=>{
 const e=openViatomBp2Recording(bp2Stored("ecg",{words:[]}),{...bp2StoredOptions("ecg"),maxSamples:0});assert.equal(e.readBlock().count,0);assert.equal(e.readHeartRateBlock().count,1);
 const p=openViatomBp2Recording(bp2Stored("blood-pressure",{extra:0}),bp2StoredOptions("blood-pressure"));assert.equal(p.readHeartRateBlock().count,1);assert.equal(p.readBlock().count,1);assert.equal(p.readBlock().count,0);assert.equal(p.readBlock().done,true);
});
test("BP2 native list preserves raw slots and never implicitly downloads",async()=>{
 const f=bp2Files(),c=createViatomBp2(f.options);await c.ready;const list=await c.listFiles();assert.equal(list.files[0].name,f.fileName);assert.equal(list.files[0].size,null);assert.equal(list.files[0].rawName.length,16);assert.equal(list.raw.command,241);assert.equal(f.fileState.opened,0);assert.equal((await c.close()).fileReadClosed,null);
});
test("BP2 native lists reject unsupported signed counts,partial slots,unsafe names and nonzero padding",async()=>{
 const bad=[new Uint8Array(),Uint8Array.of(128),Uint8Array.of(1),new Uint8Array(18)];for(const name of["../bad","a/b","bad name"]){const b=new Uint8Array(17);b[0]=1;b.set(new TextEncoder().encode(name),1);bad.push(b);}const pad=new Uint8Array(17);pad.set([1,65,0,66]);bad.push(pad);
 for(const b of bad){const f=bp2Files("ecg",{respond:r=>r.command===241?b:undefined}),c=createViatomBp2(f.options);await c.ready;await assert.rejects(c.listFiles());assert.equal(c.closed,true);await c.close();}
});
test("BP2 native F2/F3/F4 uses exact names,size,absolute offsets and acknowledged END",async()=>{
 const f=bp2Files("ecg",{chunkBytes:13}),c=createViatomBp2(f.options);await c.ready;const file=await c.readFile(f.fileName);assert.deepEqual(file.bytes,f.bytes);assert.equal(file.family,"bp2");assert.equal(file.complete,true);assert.equal(file.start.payload.length,4);assert.equal(file.end.command,244);assert.equal(f.fileState.ends,1);assert.deepEqual(f.fileState.commands.filter(r=>r.command===243).map(r=>new DataView(r.payload.buffer).getUint32(0,true)),[0,13,26,39,52]);assert.deepEqual([...(f.fileState.commands.find(r=>r.command===242).payload.slice(16))],[0,0,0,0]);assert.equal((await c.close()).fileReadClosed,true);
});
test("BP2 native awaited observers apply backpressure and cannot mutate the returned file",async()=>{
 const f=bp2Files("ecg",{chunkBytes:13}),c=createViatomBp2(f.options);await c.ready;let release;const reading=c.readFile(f.fileName,{onChunk:async r=>{r.raw.payload.fill(0);if(r.block===0)await new Promise(resolve=>{release=resolve;});}});while(!release)await tick();assert.equal(f.fileState.chunks,1);await assert.rejects(c.getStatus(),code("busy"));await tick();assert.equal(f.fileState.chunks,1);release();assert.deepEqual((await reading).bytes,f.bytes);await c.close();
});
test("BP2 invalid file sizes/chunks/bounds attempt END but never return partial bytes",async()=>{
 for(const patch of[{declaredBytes:0},{declaredBytes:1000000},{zero:true},{overshoot:true},{respond:r=>r.command===242?new Uint8Array(7):undefined}]){const f=bp2Files("ecg",patch),c=createViatomBp2(f.options);await c.ready;await assert.rejects(c.readFile(f.fileName,{maxBytes:1024}));assert.equal((await c.close()).fileReadClosed,true);assert.equal(f.fileState.ends,1);}
});
test("BP2 transfer count/observer/deadline/abort limits are fenced and report unconfirmed END honestly",async()=>{
 const f=bp2Files("ecg",{chunkBytes:1}),c=createViatomBp2(f.options);await c.ready;await assert.rejects(c.readFile(f.fileName,{maxChunks:1}),code("capacity"));assert.equal((await c.close()).fileReadClosed,true);
 const g=bp2Files(),d=createViatomBp2(g.options);await d.ready;const a=new AbortController();await assert.rejects(d.readFile(g.fileName,{signal:a.signal,onChunk:()=>a.abort()}));assert.equal((await d.close()).fileReadClosed,false);
 const h=bp2Files(),e=createViatomBp2({...h.options,timeoutMs:10,closeTimeoutMs:5});await e.ready;await assert.rejects(e.readFile(h.fileName,{timeoutMs:10,onChunk:()=>new Promise(()=>{})}),code("deadline"));assert.equal((await e.close()).forced,true);
});
test("BP2 failed END status and invalid filename never claim file closure",async()=>{
 const f=bp2Files("ecg",{endStatus:9}),c=createViatomBp2(f.options);await c.ready;for(const name of["../bad","a/b","x".repeat(17)])await assert.rejects(c.readFile(name),code("input"));assert.equal(f.fileState.opened,0);await assert.rejects(c.readFile(f.fileName),code("device"));assert.equal((await c.close()).fileReadClosed,false);
});
test("BP2 common stored ECG and HR have independent finite cursors with exact types",async()=>{
 const d=createHealthApi({d:viatomBp2RecordingDevice({ecg:true,heartRate:true,profile:true},{...bp2StoredOptions("ecg"),source,open:()=>bp2Stored(),batchSamples:2})}).device("d");await d.start();const[e,h]=await Promise.all([d.getEcg(),d.getHeartRate()]);assert.deepEqual([...e.data.ecg.values],[-32768,-1]);assert.equal(h.data.heartRate.values[0],65535);assert.equal(h.data.heartRate.origin,"recording-summary");let count=2;for await(const row of d.stream("ecg"))count+=row.raw.block.count;assert.equal(count,5);assert.equal(d.api.connection().acquisition(),null);await d.disconnect();
});
test("BP2 common stored BP exposes one result and independent pulse summary",async()=>{
 const d=createHealthApi({d:viatomBp2RecordingDevice({bloodPressure:true,heartRate:true,profile:true},{...bp2StoredOptions("blood-pressure"),source,open:()=>bp2Stored("blood-pressure")})}).device("d");await d.start();assert.equal((await d.getBloodPressure()).data.bloodPressure.resultCodeRaw,1);assert.equal((await d.getHeartRate()).data.heartRate.values[0],255);let remaining=0;for await(const row of d.stream("bloodPressure"))remaining+=row.raw.block.count;assert.equal(remaining,0);await d.disconnect();
});
for(const kind of["ecg","blood-pressure"])test(`BP2 common ${kind} compact native acquisition finishes END/close before getters`,async()=>{
 const f=bp2Files(kind),config=nativeOptions(f),d=createHealthApi({d:viatomBp2RecordingDevice({[kind==="ecg"?"ecg":"bloodPressure"]:true,heartRate:true,profile:true},{...bp2StoredOptions(kind),...config})}).device("d");config.native.fileName="other";config.native.expectedInfo.serial="OTHER";await d.start({native:{fileName:"other"},source:{targetUserId:"other"}});assert.equal(f.link.closed,true);assert.equal(f.fileState.ends,1);const receipt=d.api.connection().acquisition();assert.equal(receipt.download.name,f.fileName);assert.equal("bytes"in receipt.download,false);assert.equal(receipt.close.fileReadClosed,true);assert.equal((await d.getProfile()).data.profile.kind,kind);assert.equal((await d.getHeartRate()).data.heartRate.origin,"recording-summary");await d.disconnect();
});
test("BP2 compact source snapshots selection and refuses ambiguous/invalid setup before I/O",()=>{
 const f=bp2Files(),o={...bp2StoredOptions("ecg"),...nativeOptions(f)};for(const patch of[{open:()=>bp2Stored()},{native:{...o.native,fileName:"../bad"}},{native:{...o.native,download:{maxBytes:0}}},{batchSamples:0}])assert.throws(()=>viatomBp2RecordingDevice({ecg:true},{...o,...patch}),code("input"));assert.throws(()=>viatomBp2RecordingDevice({bloodPressure:true},o),code("input"));assert.equal(f.fileState.opened,0);
});
test("BP2 stored input/selection limits are checked before any native file allocation",async()=>{
 const f=bp2Files(),d=createHealthApi({d:viatomBp2RecordingDevice({ecg:true},{...bp2StoredOptions("ecg"),...nativeOptions(f),maxBytes:48})}).device("d");await assert.rejects(d.start());assert.equal(f.fileState.chunks,0);assert.equal(f.fileState.ends,1);assert.equal(f.link.closed,true);
});
