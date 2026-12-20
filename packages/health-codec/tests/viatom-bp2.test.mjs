import test from "node:test";
import assert from "node:assert/strict";
import {decodeViatomBp2Live, decodeViatomBp2Status, createViatomDecoder, encodeViatomRequest, viatomCrc8} from "../dist/local/viatom.js";
import {bp2Payload, bp2Options as o} from "./fixtures/viatom-bp2.mjs";
const code = c => e => e.code === c;

test("BP2 exact9-byte status preserves unknown bytes,battery words and native flags", () => {
  const s = decodeViatomBp2Status(bp2Payload().slice(0, 9), o);
  assert.equal(s.state, "ecg-measuring"); assert.equal(s.battery.state, "charging"); assert.equal(s.battery.percentRaw, 255);
  assert.equal(s.battery.millivoltsRaw, 3700); assert.equal(s.battery.volts, 3.7); assert.equal(s.averageCount, 2);
  assert.equal(s.averageWaitTick, 3); assert.equal(s.sdkFlag, true); assert.equal(s.reserved, 254);
  for (let n = 0; n < 256; n++) { const b = Uint8Array.of(n, n, n, 255, 255, n, n, n, n), r = decodeViatomBp2Status(b, o);
    assert.equal(r.deviceStatusRaw, n); assert.equal(r.sdkDeviceStatus, n > 127 ? n - 256 : n);
    assert.equal(r.battery.statusRaw, n); assert.equal(r.battery.state, ["normal", "charging", "charged", "low"][n] ?? null);
    assert.equal(r.sdkFlag, n === 1); assert.equal(r.battery.millivoltsRaw, 65535); assert.equal(r.reserved, n); }
});
test("BP2 statuses include documented ECG-end and VEN;unknown states remain null", () => {
  for (const [n, expected] of [[7,"ecg-end"],[15,"bp-average-measuring"],[16,"bp-average-wait"],[17,"bp-average-end"],[20,"ven"],[254,null]]) {
    const b = new Uint8Array(9); b[0] = n; assert.equal(decodeViatomBp2Status(b,o).state, expected); }
});
test("BP2 measuring ECG retains unsigned32 duration and flags without inventing time units", () => {
  const p = decodeViatomBp2Live(bp2Payload(), o).parameter;
  assert.equal(p.kind,"ecg-measuring"); assert.equal(p.durationRaw,4294967295); assert.equal(p.sdkDuration,-1);
  assert.equal(p.flagsRaw,0x80000003); assert.equal(p.unknownFlags,0x80000000); assert.equal(p.poorSignal,true); assert.equal(p.leadOff,true); assert.equal(p.heartRate,65535);
});
test("BP2 measuring pressure is unsigned and pulse uses selected1.3.9 semantics", () => {
  for (const pulseCode of [0,1,2,255]) { const b = bp2Payload({type:0}), p = b.subarray(10,30); p.fill(0xa5);
    p.set([2,255,255,pulseCode,255,255,1]); const r = decodeViatomBp2Live(b,o).parameter;
    assert.equal(r.kind,"bp-measuring"); assert.equal(r.pressureRaw,65535); assert.equal(r.sdkPressure,655); assert.equal(r.pressureUnit,"native");
    assert.equal(r.pulse,pulseCode===1); assert.equal(r.pulseCode,pulseCode); assert.equal(r.deflate,true); assert.equal(r.byte0,2); assert.equal(r.pulseRate,65535); assert.equal(r.raw[19],0xa5); }
});
test("BP2 result pressure does not inherit measuring scale;full result code is retained", () => {
  const b=bp2Payload({type:1}), d=new DataView(b.buffer); b[10]=1; for(const [at,n] of [[11,65535],[13,65534],[15,65533],[17,65532],[19,65531]])d.setUint16(at,n,true); b[21]=255;
  const p=decodeViatomBp2Live(b,o).parameter; assert.equal(p.kind,"bp-result"); assert.equal(p.sdkPressure,65535); assert.equal(p.pressureRaw,65535);
  assert.equal(p.systolicRaw,65534); assert.equal(p.diastolicRaw,65533); assert.equal(p.meanRaw,65532); assert.equal(p.pulseRate,65531); assert.equal(p.sdkResultCode,-1); assert.equal(p.resultCodeRaw,255); assert.equal(p.deflate,true);
});
test("BP2 ECG result retains all summary words and signed/unsigned result views", () => {
  const b=bp2Payload({type:3}),d=new DataView(b.buffer); for(const [at,n]of[[14,65535],[16,65534],[18,65533],[20,65532]])d.setUint16(at,n,true);
  const p=decodeViatomBp2Live(b,o).parameter; assert.equal(p.kind,"ecg-result"); assert.equal(p.resultRaw,4294967295); assert.equal(p.sdkResultCode,-1);
  assert.deepEqual([p.heartRate,p.qrsRaw,p.pvcsRaw,p.qtcRaw],[65535,65534,65533,65532]);
});
test("BP2 unknown parameter types remain opaque with signed waveform words and no inferred ECG rate", () => {
  for(const type of [4,127,128,255]) {const r=decodeViatomBp2Live(bp2Payload({type}),{...o,calibration:"sdk-0.003098"});
    assert.equal(r.parameter.kind,"opaque"); assert.equal(r.parameter.type,type); assert.equal(r.parameter.raw.length,20);
    assert.equal(r.wave.documentedSampleRateHz,null); assert.equal(r.wave.millivolts,null); assert.deepEqual([...r.wave.values],[-32768,-1,0,1,32767]); }
});
test("BP2 raw words and32767 marker survive optional decimal calibration without SDK filtering", () => {
  for(const type of [0,1,2,3]) { const r=decodeViatomBp2Live(bp2Payload({type}),{...o,calibration:"sdk-0.003098"});
    assert.equal(r.wave.values[4],32767); assert.deepEqual([...r.wave.sdkZeroMarker],[0,0,0,0,1]);
    assert.equal(r.wave.documentedSampleRateHz,type<2?null:250); assert.equal(r.wave.sampleCount,5); assert.equal(r.wave.declaredSizeRaw,65535);
    if(type<2)assert.equal(r.wave.millivolts,null);else assert.equal(r.wave.millivolts[4],32767*0.003098); }
  assert.equal(decodeViatomBp2Live(bp2Payload(),o).wave.millivolts,null);
});
test("BP2 owned snapshots and projections never alias caller input or each other", () => {
  const b=bp2Payload(),r=decodeViatomBp2Live(b,o);b.fill(0);assert.equal(r.raw[0],6);r.raw.fill(0);
  assert.equal(r.status.raw[0],6);assert.equal(r.parameter.raw[0],255);assert.equal(r.wave.raw[0],0);assert.equal(r.wave.raw[1],128);
  r.wave.raw.fill(0);assert.equal(r.wave.values[0],-32768);r.status.raw.fill(0);assert.equal(r.status.battery.raw[0],1);
});
test("BP2 strict sizes/options/capacity and SharedArrayBuffer rejection", () => {
  for(const n of [0,8,10,31,33,65535,65536])assert.throws(()=>decodeViatomBp2Live(new Uint8Array(n),o),code("format"));
  for(const n of [0,8,10])assert.throws(()=>decodeViatomBp2Status(new Uint8Array(n),o),code("format"));
  for(const options of [undefined,{}, {...o,profile:"bp2w"},{...o,calibration:"auto"},{...o,maxWaveSamples:-1},{...o,maxWaveSamples:32752},{...o,maxWaveSamples:1.5}])assert.throws(()=>decodeViatomBp2Live(bp2Payload(),options),code("input"));
  assert.throws(()=>decodeViatomBp2Live(bp2Payload(),{...o,maxWaveSamples:4}),code("capacity"));
  assert.throws(()=>decodeViatomBp2Live(new Uint8Array(new SharedArrayBuffer(32)),o),code("input"));
  assert.throws(()=>decodeViatomBp2Status(new Uint8Array(new SharedArrayBuffer(9)),o),code("input"));
  assert.throws(()=>decodeViatomBp2Live([],o),code("input"));
});
test("BP2 empty waveform is valid without treating declaredSize as an invented count", () => {
  for(const declared of [0,1,65535]) {const r=decodeViatomBp2Live(bp2Payload({words:[],declared}),{...o,maxWaveSamples:0});assert.equal(r.wave.sampleCount,0);assert.equal(r.wave.declaredSizeRaw,declared);assert.equal(r.wave.values.length,0);}
});
test("BP2 full signed16 domain survives bounded payloads and explicit scaling", () => {
  for(let base=-32768;base<=32767;base+=2048){const words=Array.from({length:2048},(_,i)=>base+i),r=decodeViatomBp2Live(bp2Payload({words}),{...o,calibration:"sdk-0.003098"});
    words.forEach((n,i)=>{assert.equal(r.wave.values[i],n);assert.equal(r.wave.sdkZeroMarker[i],n===32767?1:0);assert.equal(r.wave.millivolts[i],n*0.003098);});}
});
test("BP2 reuses canonical A5 complement/length/sequence/CRC framing at every split", () => {
  const b=bp2Payload(),wire=encodeViatomRequest("bp2",8,255,b);assert.equal(wire[0],0xa5);assert.equal(wire[1]^wire[2],255);
  for(let i=1;i<wire.length;i++){const d=createViatomDecoder("bp2",512);assert.equal(d.push(wire.slice(0,i)).length,0);const[f]=d.push(wire.slice(i));
    assert.equal(f.family,"bp2");assert.equal(f.sequence,255);assert.equal(f.command,8);assert.equal(f.status,0);assert.equal(decodeViatomBp2Live(f.payload,o).wave.values[0],-32768);assert.equal(d.bufferedBytes,0);}
  const large=encodeViatomRequest("bp2",8,0,new Uint8Array(300));assert.deepEqual([...large.slice(5,7)],[44,1]);
});
test("BP2 corrupt envelope fails closed and nonzero reply status stays available to session policy", () => {
  const wire=encodeViatomRequest("bp2",8,254,bp2Payload());wire[3]=255;wire[wire.length-1]=viatomCrc8(wire.subarray(0,-1));
  const[f]=createViatomDecoder("bp2").push(wire);assert.equal(f.status,255);
  for(const at of [0,2,7,wire.length-1]){const bad=wire.slice();bad[at]^=1;const d=createViatomDecoder("bp2");assert.throws(()=>d.push(bad),code("format"));assert.throws(()=>d.push(wire),code("closed"));d.reset();assert.equal(d.push(wire).length,1);}
});
