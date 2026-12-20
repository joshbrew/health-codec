import test from 'node:test';import assert from 'node:assert/strict';
import {decodeManusStruct,manusEnums,manusLimits,manusFingerPowers,ManusDataError} from '../dist/local/manus.js';
import {manusSdkFunctions,manusSdkCallbacks} from '../dist/local/manus-catalog.js';
import {landscape,ergonomics,rawDevice,glove,tracker,transform,timestamp} from './fixtures/manus.mjs';
const code=c=>e=>e instanceof ManusDataError&&e.code===c;
test('full landscape retains identities,license seats,network devices,firmware,IMU fields and unknown data',()=>{
 const r=decodeManusStruct('Landscape',landscape);assert.equal(r.data.gloveDevices.gloves[0].id,42);assert.equal(r.data.gloveDevices.gloves[0].iMUCalibrationInfo[2].gyr,1);
 assert.equal(r.data.settings.license.netSeats,2);assert.equal(r.data.gloveDevices.dongles[0].licenseName,'Robotics');assert.equal(r.data.netDevices.netDevices[0].netSeatsUsed,1);assert.equal(r.data.time.ltcChannel,-1);assert.equal(r.data.extension.site,'synthetic');assert.equal(r.raw.value.gloveDevices.gloves[0].extension.rawKeep,true);
});
test('uint64 native clocks stay exact bigint,with safe numeric input canonicalized without a Date assumption',()=>{
 assert.equal(decodeManusStruct('ManusTimestamp',timestamp).data.time,18446744073709551615n);assert.equal(decodeManusStruct('ManusTimestamp',{time:2}).data.time,2n);
 for(const time of[-1,Number.MAX_SAFE_INTEGER+1,-1n,18446744073709551616n,'123'])assert.throws(()=>decodeManusStruct('ManusTimestamp',{time}),code('format'));
});
test('lossless JSON parses full-width integer clocks and keeps original text,bytes and signed zero',()=>{
 const text=' {"time":18446744073709551615,"extra":-0} ',bytes=new TextEncoder().encode(text),r=decodeManusStruct('ManusTimestamp',bytes);bytes.fill(0);
 assert.equal(r.data.time,18446744073709551615n);assert.equal(r.raw.text,text);assert.equal(new TextDecoder().decode(r.raw.bytes),text);assert.equal(Object.is(r.raw.value.extra,-0),true);
});
test('40 ergonomics positions keep both hands and user/glove identity without angle normalization',()=>{
 const r=decodeManusStruct('ErgonomicsStream',ergonomics);assert.equal(r.data.data[0].data.length,40);assert.equal(Object.is(r.data.data[0].data[0],-0),true);assert.equal(r.data.data[0].data[39],19);assert.equal(r.data.data[1].isUserID,true);assert.equal(manusEnums.ErgonomicsDataType.ErgonomicsDataType_RightFingerThumbCMCSpread,20);
});
test('active prefixes and full native padding yield one canonical active data shape,with full raw padding preserved',()=>{
 const input={...rawDevice,sensorData:[...rawDevice.sensorData,null,null,{notASensor:true}]},r=decodeManusStruct('RawDeviceData',input);
 assert.equal(r.data.sensorData.length,2);assert.equal(r.raw.value.sensorData.length,5);assert.equal(r.raw.value.sensorData[4].notASensor,true);assert.equal(r.data.sensorData[1].position.x,9);
});
test('native raw device rotation and sensor transforms retain quaternion order,scale and signed zero',()=>{
 const r=decodeManusStruct('RawDeviceData',rawDevice);assert.equal(r.data.rotation.w,0.5);assert.equal(r.data.sensorData[0].scale.y,1);assert.equal(Object.is(r.data.sensorData[0].position.x,-0),true);
});
test('named skeleton and node fields are exact,with no implicit coordinate transform',()=>{
 assert.equal(decodeManusStruct('SkeletonNode',{id:2,transform}).data.transform.rotation.w,1);
 assert.equal(decodeManusStruct('NodeInfo',{nodeId:2,parentId:0,chainType:4,side:2,fingerJointType:3}).data.nodeId,2);
 assert.equal(decodeManusStruct('RawSkeletonInfo',{gloveId:42,nodesCount:25,publishTime:timestamp}).data.publishTime.time,timestamp.time);
});
test('trackers preserve stable string IDs,quality and native clock',()=>{const r=decodeManusStruct('TrackerData',tracker);assert.equal(r.data.trackerId.id,'tracker-1');assert.equal(r.data.quality,0);assert.equal(r.data.lastUpdateTime.time,timestamp.time);});
test('chunked gesture counts retain total count and do not rescale probability',()=>{
 const r=decodeManusStruct('GestureProbabilities',{id:42,isUserID:false,totalGestureCount:130,gestureData:[{id:1,percent:0.42},{id:2,percent:93}],gestureCount:2});assert.equal(r.data.totalGestureCount,130);assert.equal(r.data.gestureData[1].percent,93);
});
test('calibration duration and timecode-specific fraction semantics remain raw',()=>{
 assert.equal(decodeManusStruct('GloveCalibrationStepData',{index:1,title:'Hold',description:'Synthetic step',time:-3}).data.time,-3);
 const r=decodeManusStruct('ManusTimestampInfo',{fraction:29,second:1,minute:2,hour:3,day:0,month:0,year:0,timecode:true});assert.equal(r.data.fraction,29);assert.equal(r.data.year,0);
});
test('unknown numeric enums and combined settings flags survive without capability inference',()=>{
 const r=decodeManusStruct('GloveLandscapeData',{...glove,familyType:1001,side:12});assert.equal(r.data.familyType,1001);assert.equal(r.data.side,12);assert.equal(r.data.isHaptics,true);assert.equal(manusEnums.NodeSettingsFlag.NodeSettingsFlag_Leaf,8);
});
test('SDK family constants include precision,haptic,Air and top-module identifiers without promising runtime model support',()=>{
 assert.equal(Object.keys(manusEnums.DeviceFamilyType).length,14);assert.equal(manusEnums.DeviceFamilyType.DeviceFamilyType_MetagloveAirHaptic,12);assert.equal(manusLimits.MAX_RAW_DEVICE_DATA_SENSOR_SIZE,5);
});
test('input snapshots have no aliases and retain extensions without invoking user getters',()=>{
 const input=structuredClone(rawDevice),r=decodeManusStruct('RawDeviceData',input);input.sensorData[0].position.x=999;assert.equal(Object.is(r.raw.value.sensorData[0].position.x,-0),true);assert.ok(Object.isFrozen(r.data.sensorData[0]));
 let called=false;const bad={...timestamp};Object.defineProperty(bad,'secret',{enumerable:true,get(){called=true;throw Error('sensitive');}});assert.throws(()=>decodeManusStruct('ManusTimestamp',bad),code('format'));assert.equal(called,false);
});
test('native float payloads preserve IEEE754 NaN/infinity,signed zero and typed-array ownership',()=>{
 const input={id:42,isUserID:false,data:new Float32Array(40)};input.data[0]=NaN;input.data[1]=Infinity;input.data[2]=-0;const r=decodeManusStruct('ErgonomicsData',input);input.data.fill(3);
 assert.ok(Number.isNaN(r.data.data[0]));assert.equal(r.data.data[1],Infinity);assert.equal(Object.is(r.data.data[2],-0),true);assert.ok(r.raw.value.data instanceof Float32Array);r.raw.value.data[2]=9;assert.equal(Object.is(r.data.data[2],-0),true);
});
test('full float fields keep native values even when JSON lexically encodes a large integer',()=>{const r=decodeManusStruct('ManusVec3','{"x":9007199254740993,"y":0,"z":0}');assert.equal(r.raw.value.x,9007199254740993n);assert.equal(r.data.x,9007199254740992);});
test('counts,capacities,fixed vectors and required fields reject inconsistent native snapshots',()=>{
 for(const input of[{...rawDevice,sensorCount:6},{...rawDevice,sensorCount:3},{...rawDevice,sensorCount:-1},{...rawDevice,sensorData:[...rawDevice.sensorData,null]},{...rawDevice,rotation:{w:1,x:0,y:0}},{...rawDevice,id:4294967296}])assert.throws(()=>decodeManusStruct('RawDeviceData',input),code('format'));
 assert.throws(()=>decodeManusStruct('ErgonomicsData',{...ergonomics.data[0],data:new Array(39).fill(0)}),code('format'));
});
test('string fields enforce UTF8 byte capacities,embedded NUL and valid Unicode',()=>{
 assert.equal(decodeManusStruct('ManusVersion',{versionInfo:'é'.repeat(7)}).data.versionInfo.length,7);
 for(const versionInfo of['é'.repeat(8),'a\0b','\ud800'])assert.throws(()=>decodeManusStruct('ManusVersion',{versionInfo}),code('format'));
});
test('malformed/duplicate JSON and invalid UTF8 never produce a partially usable record',()=>{
 for(const input of['{"time":1,"time":2}','{"time":1} trailing',new Uint8Array([0xff]),'[]','{"time":1e20}'])assert.throws(()=>decodeManusStruct('ManusTimestamp',input),code('format'));
});
test('logical bytes,nodes,depth and option budgets fail visibly without leaking input',()=>{
 for(const [input,options] of[[{time:0,extra:'a'.repeat(100)},{maxBytes:30}],[{time:0,extra:[1,2,3]},{maxValues:3}],[{time:0,extra:{x:{y:1}}},{maxDepth:1}],['{"time":1}',{maxBytes:2}]])assert.throws(()=>decodeManusStruct('ManusTimestamp',input,options),code('capacity'));
 assert.throws(()=>decodeManusStruct('ManusTimestamp',timestamp,{maxDepth:65}),code('input'));assert.throws(()=>decodeManusStruct('toString',{}),code('input'));
});
test('cycles,sparse arrays,symbols,hidden fields,objects with prototypes and scalar coercion reject',()=>{
 const cycle={time:1};cycle.self=cycle;const hidden={time:1};Object.defineProperty(hidden,'hidden',{value:1});
 for(const input of[cycle,hidden,{time:1,[Symbol('x')]:1},{time:1,extra:new Date()},{time:true},{time:1,extra:new Array(2)},{time:1,extra:()=>{}}])assert.throws(()=>decodeManusStruct('ManusTimestamp',input),code('format'));
});
test('shared mutable typed memory is rejected rather than claiming an atomic native snapshot',()=>{
 const values=new Float32Array(new SharedArrayBuffer(160));assert.throws(()=>decodeManusStruct('ErgonomicsData',{id:42,isUserID:false,data:values}),code('input'));
});
test('typed-array metadata cannot invoke getters or replace the owned binary copy',()=>{
 let called=false;const input=new Float32Array(40);Object.defineProperty(input,'buffer',{get(){called=true;throw Error('sensitive');}});
 assert.throws(()=>decodeManusStruct('ErgonomicsData',{id:42,isUserID:false,data:input}),code('format'));assert.equal(called,false);
 const bytes=new TextEncoder().encode('{"time":1}');Object.defineProperty(bytes,Symbol.iterator,{get(){called=true;throw Error('sensitive');}});
 assert.equal(decodeManusStruct('ManusTimestamp',bytes).data.time,1n);assert.equal(called,false);
});
test('SDK declaration catalog keeps all callable names and callback signatures,without a native executor',()=>{
 assert.equal(Object.keys(manusSdkFunctions).length,135);assert.equal(manusSdkCallbacks.length,11);assert.equal(manusSdkFunctions.CoreSdk_VibrateFingersForGlove.parameters,'uint32_t p_GloveId, const float* p_Powers');assert.equal(typeof manusSdkFunctions.CoreSdk_InitializeIntegrated,'object');
});
test('five-finger powers are explicit bounded native-order data,not a duration or automatic output',()=>{
 assert.deepEqual(manusFingerPowers(new Float64Array([-0,.1,.2,.3,1])),[-0,.1,.2,.3,1]);
 for(const v of[[0,0,0,0],[0,0,0,0,2],[0,0,NaN,0,0],[0,0,Infinity,0,0],new Array(5),{thumb:1}])assert.throws(()=>manusFingerPowers(v),code('input'));
 let called=false;const v=[0,0,0,0,0];Object.defineProperty(v,'0',{enumerable:true,get(){called=true;return 1;}});assert.throws(()=>manusFingerPowers(v),code('input'));assert.equal(called,false);
});
