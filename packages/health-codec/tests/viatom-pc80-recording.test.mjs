import test from"node:test";import assert from"node:assert/strict";
import{openViatomPc80Recording,viatomPc80RecordingDevice,viatomPc80ScpCrc16,createViatomPc80,viatomPc80Device,viatomPc80Gatt,ViatomError}from"../dist/local/viatom.js";
import{createHealthApi}from"../dist/api/index.js";
import{scpFile,scpOptions,fixScp,scpCrc,pc80recordnative}from"./fixtures/viatom-pc80-recording.mjs";
import{pc80native,pc80nativeGatt}from"./fixtures/viatom-pc80-native.mjs";
import{pc80transfer}from"./fixtures/viatom-pc80.mjs";
const tick=()=>new Promise(r=>setTimeout(r,0)),code=c=>e=>e instanceof ViatomError&&e.code===c;
const source={targetUserId:"fixture-owner",connectionId:"scp-file",deviceId:"pc80-selected",transport:"file"};
test("PC80 fixed SCP checks whole file and six section CRCs with exact native1-based directory",()=>{
 const b=scpFile(),r=openViatomPc80Recording(b,scpOptions),m=r.metadata();assert.equal(viatomPc80ScpCrc16(new TextEncoder().encode("123456789")),0x29b1);
 assert.equal(m.integrity.verified,true);assert.equal(m.sections.length,6);assert.deepEqual(m.directory.map(d=>d.position),[7,83,115,145,173,9197]);
 assert.equal(m.samples,4500);assert.equal(m.channels,1);assert.equal(m.summary.heartRate,65535);assert.equal(m.summary.filterMode,255);assert.equal(m.summary.gainCode,7);
 assert.deepEqual(r.bytes(),b);assert.equal(r.section(9).at(-1),123);r.close();
});
test("PC80 SCP native words and low12 counts retain sample order across bounded finite blocks",()=>{
 const r=openViatomPc80Recording(scpFile({startWord:32768}),scpOptions),values=[];let raw=0;
 while(values.length<4500){const b=r.readBlock(113);assert.equal(b.start,values.length);values.push(...b.wave.rawWords);raw+=b.wave.raw.length;}
 assert.equal(values[0],32768);assert.equal(values.at(-1),37267);assert.equal(raw,9000);assert.equal(r.readBlock().count,0);assert.equal(r.readBlock().done,true);r.close();
});
test("PC80 SCP scaling is explicit and preserves header interval rather than pretending nominal150Hz is exact",()=>{
 const b=scpFile(),native=openViatomPc80Recording(b,scpOptions),a=native.readBlock(1).wave;assert.equal(a.millivolts,null);assert.equal(a.sampleIntervalMicroseconds,6666);native.close();
 for(const calibration of["documented-centered-1/330","header-centered-nanovolts"]){const r=openViatomPc80Recording(b,{...scpOptions,calibration}),w=r.readBlock(1).wave;
  assert.equal(w.millivolts[0],calibration==="documented-centered-1/330"?-2048/330:-2048*(805/1000000));assert.equal(w.values[0],0);r.close();}
});
test("PC80 SCP corrupted file or section CRC fails by default and explicit preserve reports mismatch",()=>{
 for(const position of[0,200]){const b=scpFile();b[position]^=1;assert.throws(()=>openViatomPc80Recording(b,scpOptions),code("format"));
  const r=openViatomPc80Recording(b,{...scpOptions,checksum:"preserve"});assert.equal(r.metadata().integrity.verified,false);r.close();}
 const b=scpFile();b[172]^=1;new DataView(b.buffer).setUint16(0,scpCrc(b.subarray(2)),true);const r=openViatomPc80Recording(b,{...scpOptions,checksum:"preserve"});
 assert.equal(r.metadata().integrity.file.matches,true);assert.equal(r.metadata().sections[4].crc.matches,false);r.close();
});
test("PC80 SCP structural lengths and directory are checked even when all CRCs are regenerated",()=>{
 for(const p of[2,22,24,28,16,88]){const b=scpFile();b[p]^=1;fixScp(b);assert.throws(()=>openViatomPc80Recording(b,scpOptions),code("format"));}
});
test("PC80 SCP rejects multilead,differenced,bimodal and wrong-length wave profiles without fallback",()=>{
 for(const p of[160,192,193,194]){const b=scpFile();b[p]^=1;fixScp(b);assert.throws(()=>openViatomPc80Recording(b,scpOptions),code("unsupported"));}
 assert.throws(()=>openViatomPc80Recording(scpFile(),{...scpOptions,waveCodec:"auto"}),code("input"));
});
test("PC80 SCP preserves civil calendar and unknown bytes without a fabricated UTC timestamp",()=>{
 const b=scpFile();b[103]=255;fixScp(b);const r=openViatomPc80Recording(b,scpOptions),m=r.metadata();assert.equal(m.calendar.month,255);assert.equal(m.calendar.valid,false);assert.equal(m.clockBasis,"sample-index");
 assert.equal(m.calendar.year,2026);assert.equal(r.section(9).at(-1),123);r.close();
});
test("PC80 SCP input,metadata,section and block ownership survives caller mutations and closes cleanly",()=>{
 const b=scpFile(),r=openViatomPc80Recording(b,scpOptions);b.fill(0);r.bytes().fill(0);r.section(6).fill(0);r.metadata().sections[0].header.fill(0);
 const a=r.readBlock(1);a.wave.rawWords.fill(0);a.wave.raw.fill(0);assert.equal(r.readBlock(1).wave.rawWords[0],1);
 assert.equal(r.metadata().sections[0].header[2],0);for(const n of[0,-1,4097])assert.throws(()=>r.readBlock(n),code("input"));
 r.close();assert.deepEqual(r.close(),{forced:false});assert.throws(()=>r.metadata(),code("closed"));assert.throws(()=>r.bytes(),code("closed"));
 assert.throws(()=>openViatomPc80Recording(new Uint8Array(9797),scpOptions),code("capacity"));
});
test("PC80 SCP common getters provide finite typed ECG/profile without invented sampled HR",async()=>{
 const d=createHealthApi({d:viatomPc80RecordingDevice({ecg:true,profile:true},{...scpOptions,source,open:()=>scpFile(),batchSamples:4096})}).device("d");await d.start({});
 assert.equal((await d.getProfile()).data.profile.integrity.verified,true);assert.equal((await d.getHeartRate()).status,"unsupported");
 const rows=[];for await(const r of d.stream("ecg"))rows.push(r);assert.deepEqual(rows.map(r=>r.raw.block.count),[4096,404]);assert.ok(rows[0].data.ecg.rawWords instanceof Uint16Array);assert.equal(rows.at(-1).raw.block.done,true);await d.disconnect();
});
test("PC80 SCP common acquisition checks cancellation before parsing an app-owned late file",async()=>{
 let finish;const def=viatomPc80RecordingDevice({ecg:true},{...scpOptions,source,open:()=>new Promise(r=>finish=r)}),a=new AbortController(),p=def.setup({}, {source,signal:a.signal});
 await tick();a.abort();finish(scpFile());await assert.rejects(p);
});
test("PC80 native opt-in recording checks integrity before its final transport ACK and returns exact file",async()=>{
 const f=pc80recordnative(),c=createViatomPc80(f.options);await c.ready;const file=await c.readRecording();
 assert.equal(file.transportComplete,true);assert.equal(file.metadata.integrity.verified,true);assert.deepEqual(file.bytes,scpFile());assert.equal(file.chunks,39);
 assert.equal(file.end.payload.length,1);assert.equal(c.nativeMetadata().transferMode,"recording");assert.equal(c.nativeMetadata().recording.phase,"complete");assert.equal(c.nativeStats().dataAcks,40);await c.close();
});
test("PC80 native recording is explicit and disabled sessions retain REJ/access-required behavior",async()=>{
 const f=pc80native(),c=createViatomPc80(f.options);await c.ready;await assert.rejects(c.readRecording(),code("access-required"));await c.close();
 assert.throws(()=>createViatomPc80({...f.options,recording:{...scpOptions,checksum:"preserve"}}),code("input"));
});
test("PC80 native corrupt SCP never receives terminal ACK or a successful recording",async()=>{
 const bytes=scpFile();bytes[200]^=1;const f=pc80recordnative({bytes}),c=createViatomPc80(f.options);await c.ready;
 await assert.rejects(c.readRecording(),code("format"));await c.close();assert.equal(c.nativeStats().dataAcks,39);assert.equal(f.state.commands.filter(r=>r.command===170).length,39);
});
test("PC80 native short and oversized recordings fail without truncation or terminal success",async()=>{
 for(const args of[{bytes:scpFile().slice(0,-1)},{extra:1}]){const f=pc80recordnative(args),c=createViatomPc80(f.options);await c.ready;await assert.rejects(c.readRecording());await c.close();assert.notEqual(c.nativeMetadata().recording.phase,"complete");}
});
test("PC80 native chunk callbacks are awaited before ACK and mutations cannot alter copied file bytes",async()=>{
 let release,observed=false;const f=pc80recordnative(),c=createViatomPc80({...f.options,recording:{...f.options.recording,onChunk:async e=>{
  if(e.index===0){observed=true;e.bytes.fill(0);e.frame.raw.fill(0);await new Promise(r=>release=r);}
 }}});await c.ready;await tick();assert.equal(observed,true);assert.equal(c.nativeStats().dataAcks,0);release();
 const file=await c.readRecording();assert.deepEqual(file.bytes,scpFile());await c.close();
});
test("PC80 native transfer chunk/deadline limits close rather than retain partial success",async()=>{
 for(const config of[{maxChunks:1},{transferTimeoutMs:5}]){const f=pc80recordnative({hold:!!config.transferTimeoutMs}),c=createViatomPc80({...f.options,recording:{...f.options.recording,...config}});
  await assert.rejects(async()=>{await c.ready;await c.readRecording();});await c.close();assert.notEqual(c.nativeMetadata().recording.phase,"complete");}
});
test("PC80 native waiting recording cancellation closes the owned transfer",async()=>{
 const f=pc80recordnative({hold:true}),c=createViatomPc80(f.options);await c.ready;const a=new AbortController(),file=c.readRecording({signal:a.signal});a.abort();await assert.rejects(file,code("aborted"));assert.equal((await c.close()).forced,false);
});
test("PC80 native recording options and byte pins snapshot at common factory definition",async()=>{
 const f=pc80recordnative(),def=viatomPc80Device({profile:true},f.options);f.options.recording.checksum="preserve";f.options.expectedInfoBytes.fill(0);
 const d=createHealthApi({d:def}).device("d");await d.start({});const file=await d.api.connection().readRecording();assert.equal(file.metadata.integrity.verified,true);await d.disconnect();
});
test("PC80 native cached completed file returns independent copies with no raw chunk history",async()=>{
 const f=pc80recordnative(),c=createViatomPc80(f.options);await c.ready;const a=await c.readRecording();a.bytes.fill(0);a.metadata.sections[0].header.fill(0);
 const b=await c.readRecording();assert.deepEqual(b.bytes,scpFile());assert.equal(c.nativeMetadata().recording.pendingChunks,0);await c.close();
});
test("PC80 native rejects a replacement transfer during a partial file",async()=>{
 const f=pc80recordnative({hold:true}),c=createViatomPc80(f.options);await c.ready;await tick();f.emit(85,pc80transfer());await c.close();assert.equal(c.nativeMetadata().failureCode,"busy");
});
test("PC80 native accepts at most one recording per session without merging file boundaries",async()=>{
 const f=pc80recordnative(),c=createViatomPc80(f.options);await c.ready;await c.readRecording();f.emit(85,pc80transfer(1));await c.close();assert.equal(c.nativeMetadata().failureCode,"busy");
});
test("PC80 granted GATT recording transfer reuses selected UUIDs and owned cleanup",async()=>{
 const peer=pc80recordnative(),f=pc80nativeGatt(viatomPc80Gatt,{peer}),c=createViatomPc80(f.options);await c.ready;
 const file=await c.readRecording();assert.equal(file.bytes.length,9796);assert.equal(file.metadata.integrity.verified,true);await c.close();assert.equal(f.device.gatt.connected,false);
});
