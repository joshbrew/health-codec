import test from"node:test";import assert from"node:assert/strict";
import{viatomPc80Crc8,encodeViatomPc80Request,createViatomPc80Decoder,decodeViatomPc80Packet,viatomPc80Device,ViatomError}from"../dist/local/viatom.js";
import{createHealthApi}from"../dist/api/index.js";
import{pc80crc,pc80frame,pc80wave,pc80continuous,pc80fast,pc80transfer,pc80fixture}from"./fixtures/viatom-pc80.mjs";
const code=c=>e=>e instanceof ViatomError&&e.code===c;
const packet=(c,b,o)=>decodeViatomPc80Packet(createViatomPc80Decoder().push(pc80frame(c,b))[0],o);
test("PC80 CRC and exact request framing cover all sequence bytes without ER header reuse",()=>{
 for(let seq=0;seq<256;seq++){const b=Uint8Array.of(seq,0);assert.deepEqual(encodeViatomPc80Request(170,b),pc80frame(170,b));assert.equal(viatomPc80Crc8(b),pc80crc(b));}
 assert.deepEqual(encodeViatomPc80Request(17,new Uint8Array(6)),pc80frame(17,new Uint8Array(6)));
 assert.throws(()=>encodeViatomPc80Request(256));assert.throws(()=>encodeViatomPc80Request(0,new Uint8Array(256)));
});
test("PC80 fragmented/coalesced frames preserve exact bytes at every split and last-frame ownership",()=>{
 const wire=pc80frame(170,pc80continuous());
 for(let split=0;split<=wire.length;split++){const d=createViatomPc80Decoder(),a=d.push(wire.slice(0,split)),b=d.push(wire.slice(split));
  assert.equal(a.length+b.length,1);assert.deepEqual([...a,...b][0].raw,wire);assert.equal(d.finish().frames,1);}
 const d=createViatomPc80Decoder(),rows=d.push(Uint8Array.from([...wire,...wire]));rows[0].raw.fill(0);assert.equal(rows[1].raw[0],165);
 assert.equal(d.finish().frames,2);assert.throws(()=>d.push(wire),code("closed"));
});
test("PC80 corrupt/noisy/oversized/incomplete framing fails closed without resync or silent loss",()=>{
 for(const b of [Uint8Array.of(0),Uint8Array.of(165,1,0,0)]){const d=createViatomPc80Decoder();assert.throws(()=>d.push(b));assert.throws(()=>d.push(pc80frame(1)),code("closed"));d.reset();assert.equal(d.push(pc80frame(1)).length,1);}
 const d=createViatomPc80Decoder();d.push(Uint8Array.of(165,17));assert.throws(()=>d.finish(),code("format"));
 assert.throws(()=>createViatomPc80Decoder({maxChunkBytes:1}).push(new Uint8Array(2)),code("capacity"));
 const many=Uint8Array.from(Array.from({length:65},()=>Array.from(pc80frame(1))).flat());assert.throws(()=>createViatomPc80Decoder().push(many),code("capacity"));
});
test("PC80 INFO preserves raw version bytes and never returns the reference SDK's fabricated serial",()=>{
 for(const size of [6,8]){const bytes=Uint8Array.from({length:size},(_,i)=>i+1),p=packet(17,bytes);assert.equal(p.kind,"info");assert.equal(p.serial,null);assert.deepEqual(p.softwareBytes,bytes.slice(0,-2));assert.equal(p.hardwareBcd,size-1);}
 assert.throws(()=>packet(17,new Uint8Array(7)),code("format"));
});
test("PC80 transfer mode and battery quarters retain reserved/unknown codes",()=>{
 const p=packet(85,pc80transfer(1));assert.equal(p.transferMode,"recording");assert.equal(p.filterMode,1);assert.equal(p.deviceType,11);assert.equal(p.serialBytes.length,12);
 for(let level=0;level<5;level++){const b=packet(255,Uint8Array.of(level));assert.deepEqual(b.quarterRange,level<4?[25*level,25*(level+1)]:null);assert.equal(b.levelRaw,level);}
 assert.throws(()=>packet(85,new Uint8Array(13)),code("format"));
});
test("PC80 AA data is never guessed as live waveform before an explicit transfer mode",()=>{
 assert.equal(packet(170,pc80continuous()).kind,"opaque");
 const recording=packet(170,pc80continuous(),{transferMode:"recording"});assert.equal(recording.kind,"record-chunk");assert.equal(recording.sequence,255);assert.equal(recording.bytes.length,53);
 assert.equal(packet(170,Uint8Array.of(3),{transferMode:"continuous"}).kind,"continuous-end");
 assert.throws(()=>packet(170,new Uint8Array(53),{transferMode:"continuous"}),code("format"));
});
test("PC80 continuous ECG retains raw16 words,low12 counts,source flags,unknown gain and voltage",()=>{
 const p=packet(170,pc80continuous(),{transferMode:"continuous"});assert.equal(p.wave.rawWords[0],65535);assert.equal(p.wave.values[0],4095);
 assert.equal(p.wave.rawWords[1],32768);assert.equal(p.wave.values[1],0);assert.equal(p.wave.millivolts,null);assert.equal(p.wave.documentedNominalRateHz,150);
 assert.equal(p.heartRate,65);assert.equal(p.sequence,255);assert.equal(p.leadOff,true);assert.equal(p.gainCode,7);assert.equal(p.displayGain,null);
 assert.equal(p.voltageRaw,0x234);assert.equal(p.voltageVolts,0x234/1000);
});
test("PC80 explicit calibration stays separate from display gain and keeps centered native counts",()=>{
 const p=packet(170,pc80continuous(),{transferMode:"continuous",calibration:"documented-centered-1/330"});
 assert.equal(p.wave.values[2],2048);assert.equal(p.wave.millivolts[2],0);assert.equal(p.wave.millivolts[0],(4095-2048)/330);assert.equal(p.wave.millivolts[1],-2048/330);
});
test("PC80 fast ECG/status/result structure variants retain every header byte and native BCD calendar",()=>{
 const p=packet(221,pc80fast());assert.equal(p.kind,"fast");assert.equal(p.displayGain,4);assert.equal(p.channelCode,2);assert.equal(p.measureMode,2);assert.equal(p.measureStage,2);assert.equal(p.heartRate,70);assert.equal(p.wave.values.length,25);
 const result=packet(221,pc80fast(2));assert.equal(result.wave,null);assert.equal(result.heartRate,70);assert.equal(result.result.heartRate,90);assert.equal(result.result.resultCode,16);assert.deepEqual(result.result.calendarBcd,Uint8Array.of(0x20,0x26,0x10,0x29,0x12,0x34,0x56));
 assert.equal(packet(221,pc80fast(0)).wave,null);const unknown=packet(221,Uint8Array.of(1,2,3,4,5,7,8,9));assert.deepEqual(unknown.data,Uint8Array.of(8,9));
 assert.throws(()=>packet(221,pc80fast().slice(0,-1)),code("format"));
});
test("PC80 host feed handles fragment clocks,transfer state,finite end and common typed waveform getters",async()=>{
 const f=pc80fixture({fragment:7}),d=createHealthApi({d:viatomPc80Device({ecg:true,profile:true},f.options)}).device("d");await d.start({});
 assert.equal(f.state.reads,0);assert.equal((await d.getProfile()).data.profile.info,null);assert.equal(f.state.reads,0);
 const rows=[];for await(const r of d.stream("ecg"))rows.push(r);
 assert.equal(rows.length,2);assert.ok(rows[0].data.ecg.values instanceof Uint16Array);assert.equal(rows[0].raw.packet.kind,"continuous");
 assert.equal(rows[0].raw.clock.kind,"utc-ms");assert.equal(rows[0].raw.clock.timeMs,1000+Math.floor((18+10+58-1)/7)*7);
 const meta=d.api.connection().metadata();assert.equal(meta.transferMode,"continuous");assert.equal(meta.info.serial,null);assert.equal(meta.sampleRateHz,null);assert.equal(meta.nativeAckOwner,"host-provider");
 await d.disconnect();assert.equal(f.state.closes,1);
});
test("PC80 common HR/events preserve source statuses,raw result and host receipt rather than sensor UTC",async()=>{
 const f=pc80fixture(),d=createHealthApi({d:viatomPc80Device({heartRate:true,events:true},f.options)}).device("d");await d.start({});
 const e=(await d.getEvents()).data.events;assert.equal(e.data.events[0].code.value,85);assert.equal(e.data.events[0].clock.timeMs,1000);
 const hr=await d.getHeartRate();assert.equal(hr.data.heartRate.values[0],65);assert.equal(hr.raw.packet.kind,"continuous");
 const rest=[];for await(const r of d.stream("events"))rest.push(r.data.events);assert.equal(rest.at(-1).done,true);await d.disconnect();
});
test("PC80 metadata snapshots survive caller mutation of delivered packets and raw arrays",async()=>{
 const f=pc80fixture(),d=createHealthApi({d:viatomPc80Device({events:true,profile:true},f.options)}).device("d");await d.start({});
 const a=await d.getEvents();a.raw.packet.serialBytes.fill(0);const b=await d.getEvents();b.raw.packet.softwareBytes.fill(0);
 const meta=d.api.connection().metadata();assert.equal(meta.info.softwareBytes[0],1);assert.equal(meta.transfer.serialBytes[0],83);meta.info.raw.fill(0);
 assert.equal(d.api.connection().metadata().info.raw[0],1);await d.disconnect();
});
test("PC80 provider ownership is exclusive and a borrowed feed is never closed",async()=>{
 const f=pc80fixture(),a=createHealthApi({d:viatomPc80Device({events:true},f.options)}).device("d"),b=createHealthApi({d:viatomPc80Device({events:true},f.options)}).device("d");
 await a.start({});await assert.rejects(b.start({}));assert.equal(f.state.closes,0);await a.disconnect();assert.equal(f.state.closes,1);
});
test("PC80 malformed feed data and corrupt frames close the owned source without fallback",async()=>{
 for(const frames of [[pc80frame(17,new Uint8Array(7))],[Uint8Array.of(0)]]){
  const f=pc80fixture({frames}),d=createHealthApi({d:viatomPc80Device({events:true},f.options)}).device("d");await d.start({});
  assert.notEqual((await d.getEvents()).status,"ok");await d.disconnect();assert.equal(f.state.closes,1);
 }
});
test("PC80 fragment loops and provider buffers have explicit bounds",async()=>{
 const f=pc80fixture({frames:[pc80frame(170,pc80continuous())],fragment:1}),d=createHealthApi({d:viatomPc80Device({events:true},{...f.options,maxChunksPerRead:2})}).device("d");await d.start({});assert.notEqual((await d.getEvents()).status,"ok");await d.disconnect();assert.equal(f.state.reads,2);
 for(const patch of [{profile:"er"},{maxChunksPerRead:0},{maxChunkBytes:16385},{calibration:"guess"},{initialTransferMode:"auto"}])assert.throws(()=>viatomPc80Device({events:true},{...f.options,...patch}));
});
test("PC80 bounded close fences a pending native read and reports uncertainty without releasing its owner",async()=>{
 const f=pc80fixture();let settle;f.feed.read=()=>new Promise(resolve=>settle=resolve);
 const d=createHealthApi({d:viatomPc80Device({events:true},{...f.options,closeTimeoutMs:5})}).device("d");await d.start({});
 const c=d.api.connection(),reading=c.read();await new Promise(resolve=>setTimeout(resolve,0));const first=c.close();assert.equal(first,c.close());
 assert.deepEqual(await first,{forced:true});settle(null);await assert.rejects(reading);f.state.closed=false;
 const other=createHealthApi({d:viatomPc80Device({events:true},f.options)}).device("d");await assert.rejects(other.start({}));assert.equal(f.state.closes,1);
});
test("PC80 late host open on cancellation closes its newly owned source",async()=>{
 const f=pc80fixture();let finish;const definition=viatomPc80Device({events:true},{...f.options,open:()=>new Promise(resolve=>finish=resolve)}),a=new AbortController();
 const opening=definition.setup({}, {source:f.options.source,signal:a.signal});await new Promise(resolve=>setTimeout(resolve,0));a.abort();finish(f.feed);await assert.rejects(opening);assert.equal(f.state.closes,1);
});
test("PC80 pure packet options reject unsupported calibration and transfer policy",()=>{
 for(const options of [{calibration:"auto"},{transferMode:"guess"}])assert.throws(()=>packet(1,new Uint8Array(),options),code("input"));
 assert.equal(packet(99,Uint8Array.of(1,2,3)).kind,"opaque");assert.equal(pc80wave().length,50);
});
