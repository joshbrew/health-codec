import test from"node:test";import assert from"node:assert/strict";
import{createHealthApi}from"../dist/api/index.js";
import{decodeViatomCheckmeProLive,createViatomCheckmeProLiveDecoder,createViatomCheckmeProLive,viatomCheckmeProLiveDevice,viatomCheckmeProLiveGatt,decodeViatomCheckmeMonitor,createViatomCheckmePro}from"../dist/local/viatom.js";
import{proLiveOptions,proLiveFrame,proLiveNative,proLiveGatt}from"./fixtures/viatom-checkme-pro-live.mjs";
import{proPins}from"./fixtures/viatom-checkme-pro-native.mjs";
const code=c=>e=>e.code===c;
test("Pro live exact43-byte counts,analysis words,reserved bytes and documented ECG125Hz",()=>{
 const b=proLiveFrame(),r=decodeViatomCheckmeProLive(b,proLiveOptions);b.fill(0);
 assert.equal(r.profile,"checkme-pro-live-a55a43-v1");assert.equal(r.integrity,"not-established");assert.equal(r.headerByte3,197);
 assert.ok(r.ecg.values instanceof Int16Array);assert.deepEqual([...r.ecg.values],[-32768,-1,0,1,32767]);assert.equal(r.ecg.millivolts,null);assert.equal(r.ecg.sampleRateHz,125);
 assert.ok(r.ppg.values instanceof Uint16Array);assert.deepEqual([...r.ppg.values],[0,1,32767,32768,65535]);assert.equal(r.ppg.sampleRateHz,null);
 assert.equal(r.parameters.heartRate,65535);assert.equal(r.parameters.pulseRate,65534);assert.equal(r.parameters.qrsRaw,65533);assert.equal(r.parameters.stRaw,65532);assert.equal(r.parameters.pvcsRaw,65531);assert.equal(r.parameters.perfusionIndexPercent,25.5);assert.equal(r.parameters.batteryPercent,254);
 assert.deepEqual(r.parameters.reserved,Uint8Array.of(173,181));assert.equal(r.raw[0],165);assert.equal(r.ecg.clockBasis,"sample-index-within-frame");
});
for(const calibration of["native-counts","documented-0.010769600512711","sdk-4033/393204*1.05"])test(`Pro live explicit ${calibration} projection preserves raw signed samples`,()=>{
 const r=decodeViatomCheckmeProLive(proLiveFrame(),{...proLiveOptions,calibration});
 if(calibration==="native-counts")assert.equal(r.ecg.millivolts,null);else{assert.ok(r.ecg.millivolts instanceof Float64Array);r.ecg.values.forEach((n,i)=>assert.equal(r.ecg.millivolts[i],calibration==="documented-0.010769600512711"?n*0.010769600512711:((n*4033)/393204)*1.05));}
 assert.deepEqual([...r.ecg.values],[-32768,-1,0,1,32767]);assert.deepEqual(r.raw,proLiveFrame());
});
test("Pro live all256 header/marker codes remain raw and mark booleans are exact code1",()=>{
 for(let marker=0;marker<256;marker++){const r=decodeViatomCheckmeProLive(proLiveFrame({header:marker,marker}),proLiveOptions);assert.equal(r.headerByte3,marker);assert.equal(r.parameters.rWaveMarkCode,marker);assert.equal(r.parameters.pulseMarkCode,marker);assert.equal(r.parameters.rWaveMark,marker===1);assert.equal(r.parameters.pulseMark,marker===1);}
});
for(const width of[1,7,43,4096])test(`Pro live fragmented/coalesced framing width${width}`,()=>{
 const bytes=new Uint8Array(43*6);for(let i=0;i<6;i++)bytes.set(proLiveFrame({header:i}),43*i);
 const d=createViatomCheckmeProLiveDecoder(proLiveOptions),frames=[];for(let p=0;p<bytes.length;p+=width)frames.push(...d.push(bytes.subarray(p,p+width)));
 assert.equal(d.finish().frames,6);assert.deepEqual(frames.map(b=>b[3]),[0,1,2,3,4,5]);assert.equal(d.stats().pendingBytes,0);
});
test("Pro live invalid profile/scale/header/shape fails without model autodetection",()=>{
 for(const patch of[{profile:"checkme-monitor-a55a43-v1"},{calibration:"documented-0.0097683451362458"},{headerByte3:-1},{headerByte3:256},{headerByte3:1.5}])assert.throws(()=>decodeViatomCheckmeProLive(proLiveFrame(),{...proLiveOptions,...patch}),code("input"));
 assert.throws(()=>decodeViatomCheckmeProLive(proLiveFrame(),{...proLiveOptions,headerByte3:0}),code("format"));
 for(const b of[new Uint8Array(42),new Uint8Array(44)])assert.throws(()=>decodeViatomCheckmeProLive(b,proLiveOptions));
 const b=proLiveFrame();b[2]=44;assert.throws(()=>decodeViatomCheckmeProLive(b,proLiveOptions),code("format"));
 // Payload checksum is not established:structurally valid modified data remains visible.
 const altered=proLiveFrame();altered[4]^=1;assert.equal(decodeViatomCheckmeProLive(altered,proLiveOptions).integrity,"not-established");
});
test("Pro live framing capacity,partial EOF and corruption fail closed",()=>{
 for(const options of[{maxFramesPerPush:1},{maxChunkBytes:42}]){const d=createViatomCheckmeProLiveDecoder({...proLiveOptions,...options});assert.throws(()=>d.push(new Uint8Array([...proLiveFrame(),...proLiveFrame()])));assert.equal(d.stats().failed,true);assert.throws(()=>d.push(proLiveFrame()),code("closed"));}
 const d=createViatomCheckmeProLiveDecoder(proLiveOptions);d.push(proLiveFrame().subarray(0,17));assert.throws(()=>d.finish(),code("format"));assert.equal(d.stats().pendingBytes,17);
});
test("Pro passive native setup/readiness/read/close performs no control writes",async()=>{
 const f=proLiveNative({initialFrames:1}),c=createViatomCheckmeProLive(f.options);await c.ready;
 assert.equal(f.writes.length,0);assert.equal(c.metadata().controls,"not-established");assert.equal(c.metadata().identity,"selected-device-only");assert.equal(c.metadata().documentedSampleRateHz,125);
 const r=await c.read();assert.equal(r.kind,"checkme-pro-live");assert.equal(r.index,0);assert.equal(r.data.ecg.sampleRateHz,125);assert.equal(await c.read(),null);
 assert.equal("requestStream"in c,false);assert.equal("getInfo"in c,false);assert.equal("readFile"in c,false);assert.equal("syncTime"in c,false);
 const close=await c.close();assert.equal(close.nativeAcquisitionStopped,false);assert.equal(close.linkClosed,true);assert.equal(f.writes.length,0);assert.equal(await c.close(),close);
});
test("Pro common getters retain source ownership,native types,125Hz and no PPG rate inference",async()=>{
 const f=proLiveNative({initialFrames:5}),d=createHealthApi({p:viatomCheckmeProLiveDevice({ecg:true,ppg:true,heartRate:true,oxygenSaturation:true,events:true,profile:true},f.options)}).device("p");
 await d.start({source:{targetUserId:"other"},startup:"request-byte01",profile:"checkme-monitor-a55a43-v1"});
 const profile=await d.getProfile();assert.equal(profile.raw.kind,"checkme-pro-live-profile");assert.equal(profile.data.profile.documentedSampleRateHz,125);assert.equal(d.api.connection().stats().bufferedFrames,5);
 const e=await d.getEcg(),p=await d.getPpg(),h=await d.getHeartRate(),s=await d.getOxygenSaturation(),events=await d.getEvents();
 assert.ok(e.data.ecg.values instanceof Int16Array);assert.ok(p.data.ppg.values instanceof Uint16Array);assert.equal(e.data.ecg.sampleRateHz,125);assert.equal(p.data.ppg.sampleRateHz,null);
 assert.equal(h.data.heartRate.values[0],65535);assert.equal(s.data.oxygenSaturation.values[0],255);assert.equal(s.data.oxygenSaturation.validity,"not-specified");assert.equal(e.raw.source.targetUserId,"fixture-owner");assert.equal(events.data.events.raw[0].data.parameters.pulseRate,65534);assert.equal(events.data.events.data.events[0].clock.unit,"host-receipt-ms");assert.equal(f.writes.length,0);await d.disconnect();assert.equal(f.link.closed,true);
});
test("Pro live source and decode policy snapshot before I/O",async()=>{
 const f=proLiveNative({initialFrames:1}),o={...f.options,source:{...f.options.source},calibration:"documented-0.010769600512711"},c=createViatomCheckmeProLive(o);o.source.targetUserId="other";o.calibration="native-counts";await c.ready;const r=await c.read();assert.equal(r.source.targetUserId,"fixture-owner");assert.ok(r.data.ecg.millivolts instanceof Float64Array);await c.close();
});
test("Pro live opts reject unestablished control policies and bad limits before opening",()=>{
 const f=proLiveNative();let calls=0;const base={...f.options,openLink:()=>{calls++;return f.link;}};
 for(const patch of[{startup:"request-byte01"},{startup:undefined},{expectedDeviceId:""},{maxBufferedFrames:65},{maxChunkBytes:65537},{timeoutMs:0},{closeTimeoutMs:30001}])assert.throws(()=>createViatomCheckmeProLive({...base,...patch}),code("input"));
 for(const mapping of[{}, {ecg:false},{eeg:true},{temperature:true}])assert.throws(()=>viatomCheckmeProLiveDevice(mapping,base),code("input"));assert.equal(calls,0);
});
test("Pro native overflow closes without silent frame overwrite",async()=>{
 const f=proLiveNative({initialFrames:3}),c=createViatomCheckmeProLive({...f.options,maxBufferedFrames:2});await assert.rejects(c.ready,code("capacity"));const r=await c.close();assert.equal(r.linkClosed,true);assert.equal(c.stats().discardedFrames,2);assert.equal(f.writes.length,0);
});
test("Pro native partial/bad header faults discard explicitly and preserve failure code",async()=>{
 const f=proLiveNative(),c=createViatomCheckmeProLive(f.options);await c.ready;f.emit(proLiveFrame().subarray(0,17));assert.equal(c.stats().pendingBytes,17);const close=await c.close();assert.equal(close.linkClosed,true);assert.equal(c.stats().discardedPartialBytes,17);
 const g=proLiveNative(),bad=createViatomCheckmeProLive(g.options);await bad.ready;g.emit(Uint8Array.of(85));await new Promise(r=>setImmediate(r));assert.equal(bad.metadata().failureCode,"format");await assert.rejects(bad.read(),code("format"));await bad.close();
});
test("Pro selected granted GATT is passive and releases the device on close",async()=>{
 const f=proLiveGatt(viatomCheckmeProLiveGatt,{initialFrames:1}),c=createViatomCheckmeProLive(f.options);await c.ready;assert.equal((await c.read()).data.parameters.pulseRate,65534);await c.close();assert.equal(f.device.gatt.connected,false);assert.equal(f.writes.length,0);
});
test("Pro live and file control handles cannot share or steal a native link",async()=>{
 const f=proLiveNative(),c=createViatomCheckmeProLive(f.options);await c.ready;const file=createViatomCheckmePro({...f.options,profile:"checkme-pro-classic-v1",expectedInfo:proPins,responseCounter:"preserve",sizeReplyBytes:4});await assert.rejects(file.ready,code("ownership"));await file.close();assert.equal(f.link.closed,false);await c.close();
});
test("Pro and Monitor policies stay explicit over the common43-byte parser",()=>{
 const b=proLiveFrame(),pro=decodeViatomCheckmeProLive(b,proLiveOptions),monitor=decodeViatomCheckmeMonitor(b,{profile:"checkme-monitor-a55a43-v1",headerByte3:"preserve"});assert.equal(pro.ecg.sampleRateHz,125);assert.equal(monitor.ecg.sampleRateHz,25);assert.equal(pro.ppg.sampleRateHz,null);assert.equal(monitor.ppg.sampleRateHz,25);assert.deepEqual(pro.ecg.values,monitor.ecg.values);assert.deepEqual(pro.parameters,monitor.parameters);
});
test("Pro common abort closes the owned passive acquisition with no fake stop ACK",async()=>{
 const f=proLiveNative(),d=createHealthApi({p:viatomCheckmeProLiveDevice({ecg:true},f.options)}).device("p");await d.start();const c=d.api.connection();await d.disconnect();assert.equal(c.closed,true);assert.equal(d.api.lastCloseResult.nativeAcquisitionStopped,false);assert.equal(f.writes.length,0);
});
