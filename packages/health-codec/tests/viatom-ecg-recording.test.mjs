import test from "node:test";
import assert from "node:assert/strict";
import {openViatomEcgRecording,viatomEcgRecordingDevice,ViatomError} from "../dist/local/viatom.js";
import {createHealthApi} from "../dist/api/index.js";
import {ecgRecording,fileSamples,fileOptions} from "./fixtures/viatom-ecg-recording.mjs";
import {source} from "./fixtures/viatom.mjs";
const code=c=>e=>e instanceof ViatomError&&e.code===c;
for(const family of ["er1","er2"]){
  test(`${family} explicit native recording keeps full unsigned trailer,raw envelope and signed sentinel counts`,()=>{
    const b=ecgRecording(),r=openViatomEcgRecording(b,fileOptions(family)),h=r.metadata();
    assert.equal(h.family,family);assert.equal(h.recordingTimeSeconds,0xf2345678);
    assert.equal(h.dataCrc,0xabcd);assert.equal(h.magic,0xf1234567);assert.equal(h.integrity,"unverified");
    assert.equal(h.samples,fileSamples.length);assert.equal(h.clockBasis,"sample-index");assert.equal(h.sampleRateHz,125);
    assert.deepEqual(h.header,b.slice(0,10));assert.deepEqual(h.trailer,b.slice(-20));assert.deepEqual(r.bytes(),b);
    const a=r.readBlock(65536);
    assert.deepEqual(a.wave.values,fileSamples);assert.equal(a.wave.values[1],-32768);
    assert.equal(a.wave.invalid[1],0);assert.equal(a.wave.invalid[2],1);assert.equal(a.wave.values[2],32767);
    assert.equal(a.wave.millivolts,null);assert.equal(a.done,true);
    assert.equal(r.readBlock().count,0);assert.equal(r.readBlock().done,true);assert.equal(r.metadata().samples,fileSamples.length);
    assert.deepEqual(r.close(),{forced:false});assert.deepEqual(r.close(),{forced:false});
    assert.throws(()=>r.metadata(),code("closed"));assert.throws(()=>r.readBlock(),code("closed"));assert.throws(()=>r.bytes(),code("closed"));
  });
  test(`${family} sequential blocks snapshot input/header/blocks and retain compressed offsets and raw bytes`,()=>{
    const b=ecgRecording(),copy=b.slice(),r=openViatomEcgRecording(b,fileOptions(family));b.fill(0);
    r.metadata().header.fill(0);r.metadata().trailer.fill(0);r.bytes().fill(0);
    const values=[],compressed=[];
    while(values.length<fileSamples.length){
      const a=r.readBlock(1);assert.equal(a.start,values.length);assert.equal(a.count,1);
      assert.equal(a.compressedOffset,values.length*3);assert.equal(a.nextCompressedOffset,(values.length+1)*3);
      values.push(...a.wave.values);compressed.push(...a.wave.raw);a.wave.values.fill(1);a.wave.raw.fill(1);
    }
    assert.deepEqual(values,Array.from(fileSamples));assert.deepEqual(compressed,Array.from(copy.slice(10,-20)));
    assert.equal(r.metadata().header[1],71);assert.equal(r.metadata().trailer[6],11);r.close();
  });
  test(`${family} finite common getters/streams expose only ECG/profile and preserve source/raw clock provenance`,async()=>{
    const d=createHealthApi({d:viatomEcgRecordingDevice({ecg:true,profile:true},{...fileOptions(family),source,
      open:()=>ecgRecording(),batchSamples:3,calibration:"documented-0.002467"})}).device("d");
    await d.start({});assert.equal((await d.getProfile()).data.profile.samples,8);
    assert.equal(d.api.stats().pulls,1);assert.equal((await d.getHeartRate()).status,"unsupported");
    const a=await d.getEcg();assert.equal(a.raw.block.start,0);assert.equal(a.raw.source.targetUserId,source.targetUserId);
    assert.equal(a.raw.metadata.clockBasis,"sample-index");assert.equal(a.data.ecg.values[1],-32768);
    assert.equal(a.data.ecg.millivolts[1],-32768*0.002467);assert.ok(Number.isNaN(a.data.ecg.millivolts[2]));
    const blocks=[];for await(const r of d.stream("ecg"))blocks.push(r);
    assert.deepEqual(blocks.map(r=>r.raw.block.count),[3,2]);assert.equal(blocks.at(-1).raw.block.done,true);
    await d.disconnect();assert.equal(d.api.lastCloseResult.forced,false);
  });
}
test("recording profile/version/magic/checksum declarations are mandatory and exact",()=>{
  for(const patch of [{family:"er3"},{profile:undefined},{expectedVersion:undefined},{expectedMagic:undefined},
    {expectedVersion:256},{expectedMagic:-1},{checksum:undefined},{checksum:"require"},{expectedVersion:8},{expectedMagic:0},
    {calibration:"guess"}])assert.throws(()=>openViatomEcgRecording(ecgRecording(),{...fileOptions("er1"),...patch}));
  assert.throws(()=>openViatomEcgRecording(ecgRecording(),null),code("input"));
});
test("recording preflight rejects every incomplete scalar escape without padding or partial success",()=>{
  for(const compressed of [Uint8Array.of(128),Uint8Array.of(128,1),Uint8Array.of(127),Uint8Array.of(129),Uint8Array.of(0,128,1)])
    assert.throws(()=>openViatomEcgRecording(ecgRecording({compressed}),fileOptions("er2")),code("format"));
});
test("recording scalar grammar spans absolute and extended deltas with signed wrap,without SDK display loss",()=>{
  const compressed=Uint8Array.of(128,0,128,127,255,129,255,126,130,128,255,127,1);
  const expected=[-32768,-32386,-32768,-32642,-32768,32767,-32768];
  for(const count of [1,2,3,7,256,4096]){
    const r=openViatomEcgRecording(ecgRecording({compressed}),fileOptions("er1")),values=[];
    while(values.length<expected.length)values.push(...r.readBlock(count).wave.values);
    assert.deepEqual(values,expected);r.close();
  }
});
test("recording input/sample/block caps apply before unbounded allocation or output",()=>{
  const b=ecgRecording();
  for(const size of [0,10,29,30])assert.throws(()=>openViatomEcgRecording(b.slice(0,size),fileOptions("er1")));
  assert.throws(()=>openViatomEcgRecording(b,{...fileOptions("er1"),maxBytes:b.length-1}),code("capacity"));
  assert.throws(()=>openViatomEcgRecording(b,{...fileOptions("er1"),maxSamples:7}),code("capacity"));
  const r=openViatomEcgRecording(b,fileOptions("er1"));
  for(const n of [0,-1,65537,NaN,1.5])assert.throws(()=>r.readBlock(n),code("input"));
  assert.equal(r.readBlock(1).start,0);r.close();
});
test("large recording preflight and reads have bounded chunks and no predictor resets between blocks",()=>{
  const values=Int16Array.from({length:10000},(_,i)=>(i*101)&65535),
    r=openViatomEcgRecording(ecgRecording({values}),fileOptions("er2")),out=[];
  while(out.length<values.length)out.push(...r.readBlock(113).wave.values);
  assert.deepEqual(out,Array.from(values));r.close();
});
test("recording scale provenance is shared with live ECG and remains opt-in",()=>{
  const r=openViatomEcgRecording(ecgRecording(),{...fileOptions("er1"),calibration:"sdk-analog-ratio"}),w=r.readBlock().wave;
  assert.equal(w.scaleMillivoltsPerCount,1.0035*1800/(4096*178.74));assert.equal(w.millivolts[3],-w.scaleMillivoltsPerCount);
  assert.ok(Number.isNaN(w.millivolts[2]));assert.equal(w.calibration,"sdk-analog-ratio");r.close();
});
test("common recording acquisition respects cancellation before parsing a late app-owned file",async()=>{
  let finish;const definition=viatomEcgRecordingDevice({ecg:true},{...fileOptions("er2"),source,
    open:()=>new Promise(resolve=>finish=resolve)});
  const a=new AbortController(),starting=definition.setup({}, {source,signal:a.signal});
  await new Promise(resolve=>setTimeout(resolve,0));a.abort();finish(ecgRecording());
  await assert.rejects(starting);
});
