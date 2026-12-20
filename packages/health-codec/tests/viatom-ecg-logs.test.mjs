import test from "node:test";import assert from "node:assert/strict";
import {openViatomEcgLog,viatomEcgLogDevice,ViatomError}from"../dist/local/viatom.js";
import{createHealthApi}from"../dist/api/index.js";
import{logProfiles,logOptions,ecgLog}from"./fixtures/viatom-ecg-logs.mjs";
import{source}from"./fixtures/viatom.mjs";
const code=c=>e=>e instanceof ViatomError&&e.code===c;
for(const profile of logProfiles){const hr=profile===logProfiles[0];
  test(`${profile} exact header/trailer,row alignment and raw unsigned duration`,()=>{
    const bytes=ecgLog(profile),r=openViatomEcgLog(bytes,logOptions(profile)),m=r.metadata();
    assert.equal(m.records,3);assert.equal(m.family,hr?"er1":"er2");assert.equal(m.stride,hr?3:32);
    assert.equal(m.recordingTimeSeconds,0xf2345678);assert.equal(m.magic,hr?0xf1234567:null);
    assert.equal(m.integrity,"unverified");assert.equal(m.sampleRateHz,null);assert.equal(m.clockBasis,"record-index");
    assert.deepEqual(m.header,bytes.slice(0,hr?10:80));assert.deepEqual(m.trailer,hr?bytes.slice(-20):new Uint8Array());
    assert.deepEqual(r.bytes(),bytes);assert.equal(r.readBlock(3).done,true);assert.equal(r.readBlock().count,0);r.close();
  });
  test(`${profile} sequential bounded rows retain source words,flags,reserved bytes and order`,()=>{
    const r=openViatomEcgLog(ecgLog(profile),logOptions(profile)),a=r.readBlock(1),b=r.readBlock(2);
    assert.equal(a.start,0);assert.equal(b.start,1);assert.equal(b.done,true);
    if(hr){assert.equal(a.records[0].heartRate,0);assert.equal(a.records[0].motion,255);assert.equal(a.records[0].vibration,false);
      assert.equal(b.records[0].heartRate,255);assert.equal(b.records[0].vibration,true);assert.equal(b.records[1].flagsRaw,255);
    }else{assert.equal(a.records[0].result,0xffffffff);assert.equal(a.records[0].stRaw,-32768);
      assert.equal(a.records[0].qrsRaw,65534);assert.equal(a.records[0].pvcsRaw,65533);assert.equal(a.records[0].qtcRaw,65532);
      assert.equal(b.records[0].stRaw,32767);assert.equal(b.records[0].result,0x80000401);assert.equal(b.records[0].raw[31],32);
    }r.close();
  });
  test(`${profile} owned input and block views cannot corrupt future rows or metadata`,()=>{
    const bytes=ecgLog(profile),r=openViatomEcgLog(bytes,logOptions(profile));bytes.fill(0);
    r.bytes().fill(0);r.metadata().header.fill(0);r.metadata().trailer.fill(0);
    const a=r.readBlock(1);assert.equal(a.records[0].raw.buffer,a.raw.buffer);a.raw.fill(0);
    const b=r.readBlock(1);assert.equal(b.records[0].heartRate,hr?255:65535);assert.equal(r.metadata().header[1],71);
    r.close();assert.deepEqual(r.close(),{forced:false});assert.equal(r.closed,true);
    for(const fn of [()=>r.metadata(),()=>r.bytes(),()=>r.readBlock()])assert.throws(fn,code("closed"));
  });
  test(`${profile} canonical event batches retain record-index clock and every native result`,async()=>{
    const d=createHealthApi({d:viatomEcgLogDevice({events:true,profile:true},{...logOptions(profile),source,
      open:()=>ecgLog(profile),batchRecords:2})}).device("d");await d.start({});
    assert.equal((await d.getProfile()).data.profile.records,3);
    const blocks=[];for await(const r of d.stream("events"))blocks.push(r);
    assert.equal(blocks.length,2);const first=blocks[0].data.events,last=blocks[1].data.events;
    assert.equal(first.data.events[0].clock.kind,"device");assert.equal(first.data.events[0].clock.unit,"record-index");
    assert.equal(first.data.events[0].clock.value,0);assert.equal(last.data.events[0].clock.value,2);
    assert.equal(first.data.events[0].code.value,hr?127:0xffffffff);assert.equal(last.done,true);
    assert.equal(last.raw[0].block.done,true);await d.disconnect();
  });
  test(`${profile} familiar heart-rate getter keeps native byte/word type without invented validity`,async()=>{
    const d=createHealthApi({d:viatomEcgLogDevice({heartRate:true,profile:true},{...logOptions(profile),source,
      open:()=>ecgLog(profile),batchRecords:2})}).device("d");await d.start({});
    const r=await d.getHeartRate(),v=r.data.heartRate;
    assert.ok(v.values instanceof(hr?Uint8Array:Uint16Array));assert.equal(v.values[0],0);assert.equal(v.values[1],hr?255:65535);
    assert.equal(v.validity,"not-specified");assert.deepEqual(v.recordIndices,Uint32Array.of(0,1));
    assert.equal((await d.getEcg()).status,"unsupported");assert.equal(r.raw.source.targetUserId,source.targetUserId);
    await d.disconnect();assert.equal(d.api.lastCloseResult.forced,false);
  });
}
test("ER2 diagnostic special words override ordinary bits and unknown high bits survive",()=>{
  const results=[0,0xffffffff,0xfffffffe,0xfffffffd,0x800007ff],r=openViatomEcgLog(ecgLog(logProfiles[1],{results}),logOptions(logProfiles[1])),rows=r.readBlock().records;
  assert.deepEqual(rows.map(r=>r.diagnosis.status),["regular","poor-signal","short-recording","moving","flags"]);
  for(const row of rows.slice(0,4))assert.equal(row.diagnosis.isFastHr,false);
  assert.equal(rows[1].diagnosis.isPoorSignal,true);assert.equal(rows[2].diagnosis.isLessThan30s,true);assert.equal(rows[3].diagnosis.isMoving,true);
  const flags=rows[4].diagnosis;assert.equal(flags.unknownBits,0x80000000);
  for(const k of ["isFastHr","isSlowHr","isIrregular","isPvcs","isHeartPause","isFibrillation","isWideQrs","isProlongedQtc","isShortQtc","isStElevation","isStDepression"])assert.equal(flags[k],true);
  r.close();
});
test("explicit log profile,family,pins and checksum policy reject mismatches without guessing",()=>{
  for(const profile of logProfiles){const options=logOptions(profile),bytes=ecgLog(profile);
    for(const patch of [{profile:"auto"},{family:"lepod"},{family:options.family==="er1"?"er2":"er1"},{expectedVersion:undefined},
      {expectedVersion:8},{checksum:undefined},{checksum:"require"},{expectedMagic:profile===logProfiles[0]?undefined:0}])
      assert.throws(()=>openViatomEcgLog(bytes,{...options,...patch}));
  }
});
test("logs require complete fixed rows and enforce input,row and demand block caps",()=>{
  for(const profile of logProfiles){const bytes=ecgLog(profile),options=logOptions(profile);
    assert.throws(()=>openViatomEcgLog(ecgLog(profile,{extra:1}),options),code("format"));
    assert.throws(()=>openViatomEcgLog(bytes,{...options,maxBytes:bytes.length-1}),code("capacity"));
    assert.throws(()=>openViatomEcgLog(bytes,{...options,maxRecords:2}),code("capacity"));
    const r=openViatomEcgLog(bytes,options);for(const n of [0,-1,4097,NaN,1.5])assert.throws(()=>r.readBlock(n),code("input"));
    assert.equal(r.readBlock(1).start,0);r.close();
  }
});
test("empty logs have a checked finite EOF and do not fabricate measurements",async()=>{
  for(const profile of logProfiles){const bytes=ecgLog(profile,{hrRows:[],results:[]}),r=openViatomEcgLog(bytes,logOptions(profile));
    assert.equal(r.metadata().records,0);assert.equal(r.readBlock().done,true);assert.equal(r.readBlock().count,0);r.close();
    const d=createHealthApi({d:viatomEcgLogDevice({events:true},{...logOptions(profile),source,open:()=>bytes})}).device("d");
    await d.start({});const r2=await d.getEvents();assert.equal(r2.data.events.data.events.length,0);assert.equal(r2.data.events.done,true);await d.disconnect();
  }
});
test("ER1 activity getter exposes motion/vibration rows without inventing accelerometer units",async()=>{
  const d=createHealthApi({d:viatomEcgLogDevice({activity:true},{...logOptions(logProfiles[0]),source,
    open:()=>ecgLog(logProfiles[0])})}).device("d");await d.start({});
  const r=await d.getActivity();assert.equal(r.data.activity.records[0].motion,255);assert.equal(r.data.activity.records[1].vibration,true);await d.disconnect();
  assert.throws(()=>viatomEcgLogDevice({activity:true},{...logOptions(logProfiles[1]),source,open:()=>new Uint8Array()}),code("input"));
});
test("app-owned log acquisition respects abort before parsing a late file",async()=>{
  let finish;const definition=viatomEcgLogDevice({heartRate:true},{...logOptions(logProfiles[0]),source,
    open:()=>new Promise(resolve=>finish=resolve)}),abort=new AbortController();
  const opening=definition.setup({}, {source,signal:abort.signal});
  await new Promise(resolve=>setTimeout(resolve,0));abort.abort();finish(ecgLog(logProfiles[0]));await assert.rejects(opening);
});
