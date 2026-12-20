import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import { createViatomCheckmePro, createViatomCheckmeLe, viatomCheckmeProGatt, viatomCheckmeProLogDevice } from "../dist/local/viatom.js";
import { nativePro, nativeProGatt, proPins, proName } from "./fixtures/viatom-checkme-pro-native.mjs";
import { proKinds, proOptions, proSelection, proLog } from "./fixtures/viatom-checkme-pro.mjs";
const code = value => error => error.code === value;
const compact = f => { const {source,...native}=f.options;return {source,native}; };
const metrics={users:"events",ecg:"events",oximetry:"heartRate",temperature:"temperature",sleep:"sleep","blood-pressure":"bloodPressure","daily-check":"oxygenSaturation",pedometer:"steps",glucose:"glucose"};
for(const kind of proKinds){
  test(`Checkme Pro native ${kind}: exact selected list,reset counters and acknowledged END`,async()=>{
    const f=nativePro(),c=createViatomCheckmePro(f.options);await c.ready;
    assert.deepEqual(f.nativeState.commands.map(q=>q.command),[20]);
    for(const id of [0,255]){
      const before=f.nativeState.commands.length,s=proSelection(kind,id),r=await c.readLog(s);
      assert.equal(r.name,proName(kind,id));assert.deepEqual(r.selection,s);assert.equal(r.metadata.selection.kind,kind);assert.equal(r.metadata.records,3);assert.equal(r.metadata.ownership,"caller-selection-not-verified");assert.deepEqual(r.bytes,proLog(kind));
      assert.equal(r.complete,true);assert.equal(r.integrity,"unverified");assert.equal(r.end.status,0);
      const calls=f.nativeState.commands.slice(before);assert.equal(calls[0].command,3);assert.equal(calls[0].payload.at(-1),0);assert.equal(calls.at(-1).command,5);
      assert.deepEqual(calls.filter(q=>q.command===4).map(q=>q.counter),Array.from({length:r.chunks},(_,i)=>i));
    }
    assert.equal(c.stats().downloads,2);const close=await c.close();assert.equal(close.fileReadClosed,true);assert.equal(close.linkClosed,true);assert.equal(close.nativeAcquisitionStopped,false);
  });
  test(`Checkme Pro compact ${kind}: native acquire/END/close before finite common reader`,async()=>{
    const f=nativePro(),config=compact(f),d=createHealthApi({d:viatomCheckmeProLogDevice({[metrics[kind]]:true,profile:true},{...proOptions(kind),...config,batchRecords:2})}).device("d");
    config.native.expectedInfo.SN="mutated";
    await d.start({source:{targetUserId:"other"},native:{expectedDeviceId:"other"},selection:{kind:"glucose",deviceUserId:99}});
    assert.equal(f.link.closed,true);const c=d.api.connection(),receipt=c.acquisition();
    assert.equal(receipt.metadata.profile,"checkme-pro-classic-v1");assert.equal(receipt.metadata.info.BranchCode,proPins.BranchCode);assert.equal(receipt.download.name,proName(kind));assert.equal("bytes" in receipt.download,false);assert.equal(receipt.close.fileReadClosed,true);assert.equal(receipt.close.forced,false);
    receipt.metadata.info.BranchCode="changed";assert.equal(c.acquisition().metadata.info.BranchCode,proPins.BranchCode);
    assert.equal((await d.getProfile()).data.profile.selection.kind,kind);
    const batches=[];for await(const reading of d.stream(metrics[kind]))batches.push(reading);
    assert.equal(batches.length,2);assert.equal(batches[0].raw.source.targetUserId,f.options.source.targetUserId);assert.equal(batches[0].raw.block.start,0);assert.equal(batches[1].raw.block.done,true);
    await d.disconnect();assert.equal(c.closed,true);
  });
}
for(const key of Object.keys(proPins))test(`Checkme Pro ${key} pin mismatch blocks all file commands`,async()=>{
  const f=nativePro({info:{[key]:"other"}}),c=createViatomCheckmePro(f.options);
  await assert.rejects(c.ready,code("ownership"));await c.close();assert.equal(f.nativeState.starts,0);assert.equal(f.link.closed,true);
});
test("Checkme Pro metadata is snapshotted and unsupported setup fails before I/O",async()=>{
  const f=nativePro(),o={...f.options,expectedInfo:{...proPins}},c=createViatomCheckmePro(o);o.expectedInfo.BranchCode="other";await c.ready;
  const m=c.metadata();assert.equal(m.profile,"checkme-pro-classic-v1");assert.equal(m.startup,"info-only");m.info.json.Future.value=0;m.info.raw.fill(0);assert.equal(c.metadata().info.json.Future.value,42);assert.equal((await c.getInfo()).BranchCode,proPins.BranchCode);await c.close();
  for(const patch of [{profile:"auto"},{expectedInfo:{...proPins,BranchCode:""}},{responseCounter:undefined},{sizeReplyBytes:2},{device:{},openLink:f.options.openLink}])assert.throws(()=>createViatomCheckmePro({...f.options,...patch}),code("input"));
});
test("Checkme Pro readLog snapshots device scope and validates record caps before native reads",async()=>{
  const f=nativePro(),c=createViatomCheckmePro(f.options);await c.ready;
  for(const [selection,options] of [[{kind:"glucose"},{}],[{kind:"users",deviceUserId:1},{}],[{kind:"glucose",deviceUserId:1.5},{}],[{kind:"users"},{maxRecords:-1}]])await assert.rejects(c.readLog(selection,options),code("input"));
  assert.equal(f.nativeState.starts,0);
  const selection={kind:"glucose",deviceUserId:7},options={maxRecords:3},pending=c.readLog(selection,options);selection.deviceUserId=255;options.maxRecords=0;
  const r=await pending;assert.equal(r.selection.deviceUserId,7);assert.equal(r.name,"7glu.dat");
  await assert.rejects(c.readLog({kind:"glucose",deviceUserId:7},{maxRecords:2}),code("capacity"));assert.equal(c.metadata().fileState,"closed");
  assert.equal((await c.close()).fileReadClosed,true);
});
test("Checkme Pro opaque recordings preserve bytes without claiming waveform/sleep decoding",async()=>{
  const f=nativePro(),c=createViatomCheckmePro(f.options);await c.ready;const r=await c.readFile("selected-opaque");assert.deepEqual(r.bytes,Uint8Array.of(0,255,165,90,85));assert.equal(r.integrity,"unverified");assert.equal("data" in r,false);await c.close();
});
test("Checkme Pro passive GATT selection uses reviewed UUIDs and closes its granted device",async()=>{
  const f=nativeProGatt(viatomCheckmeProGatt),c=createViatomCheckmePro(f.options);await c.ready;assert.equal((await c.readLog({kind:"users"})).metadata.records,3);await c.close();assert.equal(f.device.gatt.connected,false);assert.equal(f.nativeState.commands.some(q=>[7,8,9,21,22].includes(q.command)),false);
});
test("Checkme Pro counter correlation is explicit and raw non-echo counters survive preserve mode",async()=>{
  const f=nativePro({replyCounter:65535}),c=createViatomCheckmePro({...f.options,responseCounter:"preserve"});await c.ready;const r=await c.readLog({kind:"users"});assert.equal(r.start.sequence,65535);assert.equal(r.end.sequence,65535);await c.close();
  const g=nativePro({replyCounter:65535}),bad=createViatomCheckmePro(g.options);await assert.rejects(bad.ready,code("ownership"));await bad.close();
});
test("Checkme Pro callbacks backpressure acquisition and receive independent raw chunks",async()=>{
  const f=nativePro(),c=createViatomCheckmePro(f.options);await c.ready;let release,entered;
  const wait=new Promise(r=>release=r),started=new Promise(r=>entered=r);
  const pending=c.readLog({kind:"users"},{onChunk:async chunk=>{chunk.raw.payload.fill(0);if(chunk.index===0){entered();await wait;}}});
  await started;assert.equal(f.nativeState.chunks,1);await assert.rejects(c.getInfo(),code("busy"));release();assert.deepEqual((await pending).bytes,proLog("users"));await c.close();
});
test("Checkme Pro transfer errors cannot manufacture successful file-close receipts",async()=>{
  for(const config of [{badCommand:4},{endStatus:7},{holdCommand:4}]){
    const f=nativePro(config),c=createViatomCheckmePro({...f.options,timeoutMs:15});await c.ready;await assert.rejects(c.readLog({kind:"users"}));const close=await c.close();assert.equal(close.fileReadClosed,false);assert.equal(close.linkClosed,true);
  }
});
test("Checkme Pro compact byte/record caps and END faults do not publish a reader",async()=>{
  for(const [fixture,extra]of [[{}, {maxRecords:2}],[{}, {maxBytes:1}],[{endStatus:3},{}]]){
    const f=nativePro(fixture),d=createHealthApi({d:viatomCheckmeProLogDevice({events:true},{...proOptions("users"),...compact(f),...extra})}).device("d");
    await assert.rejects(d.start());assert.equal(f.link.closed,true);assert.throws(()=>d.api.connection());await d.disconnect();
  }
});
test("Checkme Pro rejects malformed lists only after transfer END,and empty lists still END",async()=>{
  const f=nativePro({files:{"usr.dat":new Uint8Array(28),"ecg.dat":new Uint8Array()}}),c=createViatomCheckmePro(f.options);await c.ready;await assert.rejects(c.readLog({kind:"users"}),code("format"));assert.equal(f.nativeState.ends,1);const r=await c.readLog({kind:"ecg"});assert.equal(r.metadata.records,0);assert.equal(r.chunks,0);assert.equal(f.nativeState.ends,2);await c.close();
});
test("Checkme Pro explicit civil clock is separate from INFO-only startup",async()=>{
  const f=nativePro(),c=createViatomCheckmePro(f.options);await c.ready;const calendar={year:2024,month:2,day:29,hour:23,minute:59,second:58};const r=await c.syncTime(calendar);assert.equal(r.acknowledgement,"status-zero");assert.equal(new TextDecoder().decode(f.nativeState.commands.at(-1).payload),'{"SetTIME":"2024-02-29,23:59:58"}');assert.throws(()=>c.syncTime({...calendar,year:2023}),code("input"));await c.close();
});
test("Checkme Pro and LE share native ownership;unsolicited live frames fail closed",async()=>{
  const f=nativePro(),c=createViatomCheckmePro(f.options);await c.ready;const other=createViatomCheckmeLe({...f.options,profile:"checkme-le-classic-v1"});await assert.rejects(other.ready,code("ownership"));await other.close();assert.equal(f.link.closed,false);
  f.state.notifications(Uint8Array.of(0xa5,0x5a,43,0,0,0,0,0));await new Promise(r=>setImmediate(r));assert.equal(c.closed,true);await c.close();assert.equal(f.link.closed,true);
});
