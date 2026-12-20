// Synthetic offline wire examples; no device,network,permission prompt or persisted health records.
import assert from 'node:assert/strict';
import {decodeRunningSpeedCadence,decodeTemperature,decodeGlucose,decodeCgmFeatures,decodeCgm,bluetoothE2eCrc,encodeRecordAccessQuery} from '../dist/local/standard/index.js';
const view=bytes=>new DataView(Uint8Array.from(bytes).buffer);
const running=decodeRunningSpeedCadence(view([0,128,1,180]),100);
const temperature=decodeTemperature(view([0,116,14,0,254]),100);
const glucose=decodeGlucose(view([2,7,0,234,7,10,22,9,30,0,100,176,81]),100);
const features=decodeCgmFeatures(view([0,0,0,0x59,255,255]));
const cgm=decodeCgm(view([6,0,100,0,2,0]),features,100);
assert.equal(running.speed.value,1.5);assert.equal(temperature.temperature.value,37);
assert.equal(glucose.concentration.value,.001);assert.equal(glucose.unit,'kg/L');
assert.equal(cgm.records[0].unit,'mg/dL');assert.equal(cgm.records[0].timeOffsetMinutes,2);
assert.equal(bluetoothE2eCrc(view([0x3e,1,2,3,4,5,6,7,8,9])),0x2f01);
assert.deepEqual([...encodeRecordAccessQuery({mode:'count'})],[4,1]);
console.log(JSON.stringify({mode:'synthetic-offline',formats:['running-speed-cadence','temperature','glucose','cgm'],glucoseBaseUnit:glucose.unit,cgmUnit:cgm.records[0].unit,crcReference:'passed',network:false,hardware:false}));
