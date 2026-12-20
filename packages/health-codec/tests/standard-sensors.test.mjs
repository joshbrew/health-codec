import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeCyclingPower,decodeCyclingSpeedCadence,decodeRunningSpeedCadence,decodeBodyComposition,decodeMedFloat32,decodeTemperature,decodeGlucose,decodeGlucoseContext,decodeCgmFeatures,decodeCgm,decodeCgmSessionStart,decodeCgmStatus,decodeCgmRunTime,bluetoothE2eCrc,encodeRecordAccessQuery,decodeRecordAccessResponse,connectStandardBle,standardSensorProfiles,createBodyCompositionProfile} from '../dist/local/standard/index.js';
import {createHealthApi} from '../dist/api/index.js';
import {standardBleDevice} from '../dist/api/local-sources.js';
const view=(...bytes)=>new DataView(Uint8Array.from(bytes).buffer),tick=()=>new Promise(resolve=>setTimeout(resolve,0));
const crc=bytes=>{const result=new Uint8Array(bytes.length+2);result.set(bytes);new DataView(result.buffer).setUint16(bytes.length,bluetoothE2eCrc(new DataView(result.buffer,0,bytes.length)),true);return new DataView(result.buffer);};
test('cycling revolution counters retain unsigned wrap ranges and source clock resolution',()=>{
  const r=decodeCyclingSpeedCadence(view(3,255,255,255,255,255,255,255,255,0,128),100);assert.equal(r.wheel.cumulativeRevolutions,4294967295);assert.equal(r.wheel.eventTimeTicks,65535);assert.equal(r.wheel.ticksPerSecond,1024);assert.equal(r.crank.cumulativeRevolutions,65535);assert.equal(r.crank.eventTimeTicks,32768);assert.equal(r.receivedTimeMs,100);assert.equal(decodeCyclingSpeedCadence(view(0)).wheel,undefined);
});
test('running speed/cadence preserves declared scales and absent fields',()=>{
  const r=decodeRunningSpeedCadence(view(7,128,1,180,125,0,123,0,0,0));assert.equal(r.speed.value,1.5);assert.equal(r.cadence.value,180);assert.equal(r.strideLength.value,1.25);assert.equal(r.totalDistance.value,12.3);assert.equal(r.running,true);assert.equal(decodeRunningSpeedCadence(view(0,0,0,0)).strideLength,undefined);
});
test('cycling power all optional fields preserve signed power/torque,packed angles and distinct wheel clock',()=>{
  const r=decodeCyclingPower(view(255,31,156,255,101,64,0,255,255,255,255,0,128,255,255,0,64,100,0,156,255,64,0,192,255,188,58,18,90,0,14,1,12,0));
  assert.equal(r.instantaneousPower.value,-100);assert.equal(r.pedalBalance.value,50.5);assert.equal(r.pedalReference,'left');assert.equal(r.accumulatedTorque.value,2);assert.equal(r.torqueSource,'crank');assert.equal(r.wheel.ticksPerSecond,2048);assert.equal(r.crank.ticksPerSecond,1024);assert.equal(r.extremeForce.minimum.value,-100);assert.equal(r.extremeTorque.minimum.value,-2);assert.deepEqual(r.extremeAngles,{raw:0x123abc,maximumDegrees:0xabc,minimumDegrees:0x123});assert.equal(r.bottomDeadSpot.value,270);assert.equal(r.accumulatedEnergy.unit,'kJ');assert.equal(r.offsetCompensation,true);
});
test('body composition retains fragments,unknown user,imperial fields and explicit impedance ambiguity',()=>{
  const r=decodeBodyComposition(view(5,30,255,255,255,100,0,200,0,44,1));assert.equal(r.morePackets,true);assert.equal(r.bodyFat.value,null);assert.equal(r.deviceUserId,255);assert.equal(r.impedance.raw,100);assert.equal(r.impedance.value,null);assert.equal(r.weight.value,2);assert.equal(r.height.value,30);assert.equal(r.imperial,true);
  const calibrated=decodeBodyComposition(view(0,2,250,0,100,0),{impedanceOhmsPerCount:.1});assert.equal(calibrated.impedance.value,10);assert.throws(()=>createBodyCompositionProfile({impedanceOhmsPerCount:1}));
});
test('thermometer decimal32 is not float32 and keeps negative/unknown states',()=>{
  assert.equal(decodeMedFloat32(0xfe000e74).value,37);assert.equal(decodeMedFloat32(0xfffffff1).value,-1.5);assert.equal(decodeMedFloat32(0x007fffff).status,'nan');assert.equal(decodeMedFloat32(0x00800000).status,'not-at-resolution');
  const r=decodeTemperature(view(5,116,14,0,254,2),100);assert.equal(r.unit,'degF');assert.equal(r.temperature.value,37);assert.equal(r.temperatureType,2);assert.equal(r.receivedTimeMs,100);
});
const glucoseBase=[2,7,0,234,7,10,22,9,30,0,100,176,81];
test('glucose base units remain kg/L rather than silently relabelled mg/dL,with future bytes retained',()=>{
  const r=decodeGlucose(view(...glucoseBase));assert.equal(r.sequenceNumber,7);assert.equal(r.concentration.value,.001);assert.equal(r.unit,'kg/L');assert.equal(r.sampleType,1);assert.equal(r.sampleLocation,5);assert.equal(r.baseTime.clock,'device-local-unspecified');
  const input=view(...[...glucoseBase.slice(0,1).map(x=>x|128),...glucoseBase.slice(1),17,18]),future=decodeGlucose(input);assert.deepEqual([...future.extensions],[17,18]);input.setUint8(input.byteLength-1,0);assert.equal(future.extensions[1],18);
});
test('glucose context preserves sequence association,base-unit medication,exercise saturation and extended flags',()=>{
  const r=decodeGlucoseContext(view(255,7,0,128,1,100,0,2,33,255,255,90,3,200,0,55,0));assert.equal(r.extendedFlags,128);assert.equal(r.carbohydrate.unit,'kg');assert.equal(r.medication.unit,'L');assert.equal(r.exercise.seconds,65535);assert.equal(r.tester,1);assert.equal(r.health,2);assert.equal(r.hba1cPercent.value,55);
});
test('CGM E2E CRC matches the independent published Bluetooth test vector',()=>{
  assert.equal(bluetoothE2eCrc(view(0x3e,1,2,3,4,5,6,7,8,9)),0x2f01);
});
test('CGM features and multi-record packets validate negotiated CRC while retaining statuses/trend/quality',()=>{
  const features=decodeCgmFeatures(crc([0,144,1,0x59]));assert.equal(features.crcSupported,true);assert.equal(features.sampleType,9);assert.equal(features.sampleLocation,5);
  const a=crc([15,227,120,0,10,0,1,2,3,254,15,99,0]),b=crc([8,0,100,0,11,0]),data=new Uint8Array(a.byteLength+b.byteLength);data.set(new Uint8Array(a.buffer));data.set(new Uint8Array(b.buffer),a.byteLength);
  const r=decodeCgm(new DataView(data.buffer),features,100);assert.equal(r.records.length,2);assert.equal(r.records[0].concentration.value,120);assert.equal(r.records[0].unit,'mg/dL');assert.equal(r.records[0].timeOffsetMinutes,10);assert.equal(r.records[0].status,1);assert.equal(r.records[0].calibrationTemperatureStatus,2);assert.equal(r.records[0].warningStatus,3);assert.equal(r.records[0].trend.value,-2);assert.equal(r.records[0].qualityPercent.value,99);assert.equal(r.records[1].timeOffsetMinutes,11);
  data[3]^=1;assert.throws(()=>decodeCgm(new DataView(data.buffer),features),/CRC/);assert.throws(()=>decodeCgm(view(6,0,100,0,0,0),features));
});
test('CGM without E2E honors feature policy and retains native session/status clocks',()=>{
  const features=decodeCgmFeatures(view(0,0,0,0x59,255,255));assert.equal(features.crcSupported,false);assert.equal(decodeCgm(view(6,0,100,0,2,0),features).records[0].timeOffsetMinutes,2);
  const start=decodeCgmSessionStart(view(234,7,10,22,9,30,0,128,255),features);assert.equal(start.timezoneQuarterHours,null);assert.equal(start.daylightOffsetRaw,255);assert.deepEqual(decodeCgmStatus(view(10,0,1,2,3),features),{timeOffsetMinutes:10,status:1,calibrationTemperatureStatus:2,warningStatus:3});assert.deepEqual(decodeCgmRunTime(view(60,0),features),{minutes:60});
});
test('new standard formats reject malformed lengths,RFU structural flags and invalid dates without retaining partial records',()=>{
  for(const fn of [decodeCyclingPower,decodeCyclingSpeedCadence,decodeRunningSpeedCadence,decodeTemperature,decodeGlucose,decodeGlucoseContext])assert.throws(()=>fn(view()));
  assert.throws(()=>decodeCyclingPower(view(0,128,0,0)));assert.throws(()=>decodeCyclingSpeedCadence(view(4)));assert.throws(()=>decodeRunningSpeedCadence(view(0,0,0,0,0)));assert.throws(()=>decodeTemperature(view(0,0,0,0,0,0)));
  const features=decodeCgmFeatures(view(0,0,0,0,0,0));assert.throws(()=>decodeCgm(view(6,0,100,0,0,0,7,0,100),features));assert.throws(()=>decodeCgm(view(0),features));
  const padded=new Uint8Array(20);padded.set([0,0,1,0],3);assert.equal(decodeRunningSpeedCadence(new DataView(padded.buffer,3,4)).speed.value,1);
});
test('read-only RACP query encoding preserves range/counts and never exposes delete opcodes',()=>{
  assert.deepEqual([...encodeRecordAccessQuery({mode:'records'})],[1,1]);assert.deepEqual([...encodeRecordAccessQuery({mode:'count',operator:'within',minimum:1,maximum:65535})],[4,4,1,1,0,255,255]);assert.deepEqual(decodeRecordAccessResponse(view(5,0,255,255)),{opcode:5,operator:0,count:65535});assert.deepEqual(decodeRecordAccessResponse(view(6,0,1,6)),{opcode:6,operator:0,requestedOpcode:1,responseCode:6});assert.throws(()=>encodeRecordAccessQuery({mode:'delete'}));assert.throws(()=>encodeRecordAccessQuery({mode:'records',operator:'within',minimum:4,maximum:3}));
});
class Characteristic extends EventTarget {
  value;stops=0;read=()=>view(0,0);write=()=>{};start=async()=>{};
  async readValue(){return this.read();}async startNotifications(){await this.start();}async stopNotifications(){this.stops++;}async writeValueWithResponse(bytes){await this.write(bytes);}emit(value){this.value=value;this.dispatchEvent(new Event('characteristicvaluechanged'));}
}
function harness(profile){
  const measurement=new Characteristic(),feature=new Characteristic(),records=new Characteristic();let closes=0;const device=Object.assign(new EventTarget(),{id:crypto.randomUUID(),gatt:{connected:false,async connect(){this.connected=true;return this;},disconnect(){this.connected=false;closes++;},async getPrimaryService(){return {getCharacteristic:async uuid=>uuid===profile.characteristic?measurement:uuid===profile.feature?.characteristic?feature:uuid===profile.recordAccess?records:(()=>{throw Error('Unexpected attribute');})()};}}});
  return {measurement,feature,records,device,get closes(){return closes;}};
}
test('thermometer acquisition does not invent a mandatory feature characteristic',async()=>{
  const f=harness(standardSensorProfiles.temperature),d=createHealthApi({therm:standardBleDevice({temperature:standardSensorProfiles.temperature})}).device('therm');await d.setup({targetUserId:'owner',connectionId:'therm',device:f.device});const pending=d.getTemperature();await tick();f.measurement.emit(view(0,116,14,0,254));const result=await pending;assert.equal(result.status,'ok');assert.equal(result.raw.measurement.temperature.value,37);assert.equal(d.api.connection().features.temperature,undefined);await d.disconnect();assert.equal(f.closes,1);
});
test('CGM acquisition reads and applies the actual feature before decoding measurements',async()=>{
  const f=harness(standardSensorProfiles.cgm);f.feature.read=()=>crc([0,16,0,0x59]);const readings=[],errors=[];const c=await connectStandardBle({profiles:[standardSensorProfiles.cgm],targetUserId:'owner',connectionId:'cgm',device:f.device,onMeasurement:r=>readings.push(r),onError:e=>errors.push(e)});
  f.measurement.emit(crc([8,0,100,0,2,0]));assert.equal(readings[0].measurement.records[0].concentration.value,100);f.measurement.emit(view(8,0,100,0,2,0,0,0));assert.equal(errors.length,1);assert.equal(readings.length,1);await c.close();
});
test('native record query subscribes before write,retains response/count,and rejects overlapping queries',async()=>{
  const f=harness(standardSensorProfiles.glucose),c=await connectStandardBle({profiles:[standardSensorProfiles.glucose],targetUserId:'owner',connectionId:'glucose',device:f.device,onMeasurement:()=>{}});let reply;
  f.records.write=bytes=>{assert.deepEqual([...bytes],[4,1]);reply=()=>f.records.emit(view(5,0,7,0));};const pending=c.requestRecords('glucose',{mode:'count'});await tick();await assert.rejects(c.requestRecords('glucose',{mode:'count'}),/active/);reply();assert.deepEqual(await pending,{opcode:5,operator:0,count:7});await c.close();assert.equal(f.records.stops,1);assert.equal(f.measurement.stops,1);
});
test('record query timeout closes link so a late response cannot acknowledge another request',async()=>{
  const f=harness(standardSensorProfiles.glucose),c=await connectStandardBle({profiles:[standardSensorProfiles.glucose],targetUserId:'owner',connectionId:'glucose',device:f.device,operationTimeoutMs:10,onMeasurement:()=>{}});await assert.rejects(c.requestRecords('glucose',{mode:'count'}),/timed out/);assert.equal(c.closed,true);await c.close();assert.equal(f.closes,1);
});
test('record subscription failure clears owned reply/deadline without unhandled promises',async()=>{
  const f=harness(standardSensorProfiles.glucose),c=await connectStandardBle({profiles:[standardSensorProfiles.glucose],targetUserId:'owner',connectionId:'glucose',device:f.device,onMeasurement:()=>{}});f.records.start=async()=>{throw Error('subscription denied');};await assert.rejects(c.requestRecords('glucose',{mode:'records'}),/denied/);await c.close();await tick();assert.equal(f.closes,1);
});
