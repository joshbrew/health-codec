import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeTeslasuitRecord,classifyTeslasuitStatus,TeslasuitRecordError,teslasuitRecordSchema,teslasuitEnums,teslasuitDocumentationSnapshot} from '../dist/local/teslasuit.js';
import {teslasuitNativeFunctions} from '../dist/local/teslasuit-catalog.js';
import {teslasuitRecords} from './fixtures/teslasuit.mjs';
const error=code=>e=>e instanceof TeslasuitRecordError&&e.code===code;
for(const name of Object.keys(teslasuitRecords()))test('owned '+name+' native named fields and unknown metadata',()=>{
 const record=teslasuitRecords()[name];record.extension={nativeTick:99n,view:new Int16Array([7,9])};
 const r=decodeTeslasuitRecord(name,record);assert.equal(r.type,name);assert.equal(r.data,r.raw.value);assert.equal(r.raw.documentationSnapshot,'2026-11-03');assert.ok(Object.isFrozen(r.data));
 record.extension.view[0]=0;assert.equal(r.data.extension.view[0],7);assert.equal(r.data.extension.nativeTick,99n);assert.deepEqual(Object.keys(teslasuitRecordSchema[name]).sort(),Object.keys(record).filter(k=>k!=='extension').sort());
});
test('uint64 timestamps and haptic values stay exact bigint',()=>{
 const records=teslasuitRecords();assert.equal(decodeTeslasuitRecord('TsMocapSensor',records.TsMocapSensor).data.timestamp,18446744073709551615n);
 for(const timestamp of [1,Number.MAX_SAFE_INTEGER,0.5,-1n,18446744073709551616n])assert.throws(()=>decodeTeslasuitRecord('TsMocapSensor',{...records.TsMocapSensor,timestamp}),error('format'));
 for(const value of [0,Number.MAX_SAFE_INTEGER,-1n,18446744073709551616n])assert.throws(()=>decodeTeslasuitRecord('TsHapticParam',{type:2,value}),error('format'));
});
test('UUID copies exactly16 source bytes from a view without inventing a UUID string',()=>{
 const backing=new Uint8Array(40);backing.set(Array.from({length:16},(_,i)=>i+1),8);const uuid=backing.subarray(8,24),r=decodeTeslasuitRecord('TsDevice',{uuid});backing.fill(0);
 assert.equal(r.data.uuid.byteLength,16);assert.equal(r.data.uuid[15],16);assert.notEqual(r.data.uuid.buffer,backing.buffer);
 for(const uuid of [new Uint8Array(15),Array(16).fill(0),'00000000-0000-0000-0000-000000000000'])assert.throws(()=>decodeTeslasuitRecord('TsDevice',{uuid}),error('format'));
});
test('BIA pointer replacement is a complete copied channel array with exact count',()=>{
 const r=teslasuitRecords().TsBiaConfig;
 for(const channels of [[0,4294967295],new Uint32Array([0,4294967295])])assert.equal(decodeTeslasuitRecord('TsBiaConfig',{...r,channels}).data.channels.length,2);
 for(const patch of [{channels:123n},{number_of_channels:1},{channels:[-1,2]},{channels:[1,4294967296]},{channels:new Int32Array([0,1])}])assert.throws(()=>decodeTeslasuitRecord('TsBiaConfig',{...r,...patch}),error('format'));
 assert.equal(decodeTeslasuitRecord('TsBiaConfig',{...r,channels:[],number_of_channels:0}).data.channels.length,0);
});
test('raw quaternions,IEEE values and source enums are not normalized,clamped or calibrated',()=>{
 const r=teslasuitRecords();assert.ok(Object.is(decodeTeslasuitRecord('TsHrv',r.TsHrv).data.sdnn,-0));assert.ok(Number.isNaN(decodeTeslasuitRecord('TsHrv',r.TsHrv).data.mean_rr));
 assert.equal(decodeTeslasuitRecord('TsForceFeedbackConfig',r.TsForceFeedbackConfig).data.bone,999);assert.equal(decodeTeslasuitRecord('TsMocapSensor',r.TsMocapSensor).data.gyro.z,Infinity);
 assert.equal(decodeTeslasuitRecord('TsQuat',{w:9,x:2,y:3,z:4}).data.w,9);
});
test('signed/unsigned status classification uses the high bit and preserves the original return',()=>{
 for(const n of [0,1,2147483647])assert.equal(classifyTeslasuitStatus(n).succeeded,true);
 for(const n of [-2147483648,-1,2147483648,4294967295]){const r=classifyTeslasuitStatus(n);assert.equal(r.raw,n);assert.equal(r.succeeded,false);}
 assert.equal(classifyTeslasuitStatus(-1).bits,4294967295);assert.ok(Object.is(classifyTeslasuitStatus(-0).raw,-0));
 for(const n of [NaN,Infinity,0.5,-2147483649,4294967296,'0',0n])assert.throws(()=>classifyTeslasuitStatus(n),error('input'));
});
test('getters,executable data,unsafe keys,class values,cycles and pointer-like inputs reject',()=>{
 let getters=0;const cycle={};cycle.loop=cycle;
 const values=[Object.defineProperty({},'x',{enumerable:true,get(){getters++;return 1;}}),new Date(),cycle,JSON.parse('{"__proto__":{}}'),{x:1,y:2,fn(){}}];
 for(const value of values)assert.throws(()=>decodeTeslasuitRecord('TsVec2f',value));assert.equal(getters,0);
 for(const value of [22n,new Uint8Array(32),'raw frame'])assert.throws(()=>decodeTeslasuitRecord('TsMocapSensor',value),error('format'));
 assert.throws(()=>decodeTeslasuitRecord('TsMocapSkeleton',{}),error('input'));
});
test('missing fields and scalar widths reject without returning fabricated defaults',()=>{
 const r=teslasuitRecords();delete r.TsHrv.lf_hf;assert.throws(()=>decodeTeslasuitRecord('TsHrv',r.TsHrv),error('format'));
 for(const n of [-1,256,NaN])assert.throws(()=>decodeTeslasuitRecord('TsEmgOptions',{...r.TsEmgOptions,sample_size:n}),error('format'));
 for(const n of [-2147483649,2147483648])assert.throws(()=>decodeTeslasuitRecord('TsComplex',{real_value:n,im_value:0}),error('format'));
});
test('logical value,byte,depth and array budgets include unknown metadata',()=>{
 const r=teslasuitRecords().TsVec2f;
 for(const options of [{maxBytes:16},{maxValues:2},{maxDepth:1},{maxArrayLength:1}])assert.throws(()=>decodeTeslasuitRecord('TsVec2f',{...r,extra:{data:new Uint8Array([1,2,3])}},options),error('capacity'));
 for(const options of [{maxBytes:0},{maxValues:1000001},{maxDepth:65},{maxArrayLength:65537},{unknown:1}])assert.throws(()=>decodeTeslasuitRecord('TsVec2f',r,options),error('input'));
});
test('shared and detached native views are rejected',()=>{
 const shared=new Uint8Array(new SharedArrayBuffer(16));assert.throws(()=>decodeTeslasuitRecord('TsDevice',{uuid:shared}),error('format'));
 const uuid=new Uint8Array(16);structuredClone(uuid.buffer,{transfer:[uuid.buffer]});assert.throws(()=>decodeTeslasuitRecord('TsDevice',{uuid}),error('format'));
});
test('catalog and schema are separate inert frozen contracts across all documented families',()=>{
 assert.equal(Object.keys(teslasuitNativeFunctions).length,138);assert.equal(Object.keys(teslasuitEnums).length,13);assert.equal(Object.keys(teslasuitRecordSchema).length,14);assert.equal(teslasuitDocumentationSnapshot,'2026-11-03');
 assert.equal(teslasuitNativeFunctions.ts_emg_get_channel_data.parameters.find(p=>p.name==='channel_data').type,'int64_t*');
 assert.equal(teslasuitNativeFunctions.ts_ppg_get_heart_rate.parameters.at(-1).direction,'out');assert.equal(teslasuitNativeFunctions.ts_device_open.returnType,'TsDeviceHandle*');
 assert.equal(teslasuitNativeFunctions.ts_bia_get_channel_frequency_complex_value.parameters.at(-1).type,'TsComplex*');
 assert.equal(teslasuitNativeFunctions.ts_haptic_create_touch.parameters.at(-1).type,'uint64_t*');
 assert.ok(Object.isFrozen(teslasuitNativeFunctions));assert.ok(Object.isFrozen(teslasuitNativeFunctions.ts_mocap_start_streaming.parameters));
 assert.throws(()=>teslasuitRecordSchema.TsVersion.major='int32',TypeError);
});
