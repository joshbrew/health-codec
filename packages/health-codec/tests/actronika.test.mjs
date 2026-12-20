import assert from 'node:assert/strict';
import test from 'node:test';
import {decodeActronikaRecord,ActronikaRecordError,actronikaSdkEnums,actronikaSdkErrors,actronikaSdkSchema,actronikaSdkVersion} from '../dist/local/actronika.js';
import {actronikaSdkFunctions} from '../dist/local/actronika-catalog.js';
import {records} from './fixtures/actronika.mjs';
const fails=(fn,code)=>assert.throws(fn,error=>error instanceof ActronikaRecordError&&error.code===code);
test('all seven copied record shapes use one owned raw/data tree and a contract-version marker',()=>{
  for(const[type,input]of Object.entries(records())){const r=decodeActronikaRecord(type,input);assert.equal(r.type,type);assert.equal(r.raw.contractVersion,'1.6.1');assert.equal(r.data,r.raw.value);assert.notEqual(r.data,input);assert.ok(Object.isFrozen(r.data));}
  assert.equal(actronikaSdkVersion,'1.6.1');
});
test('unknown signed enum values and uint32 serial sentinels remain source values',()=>{
  const input={...records().DeviceInfo,outputType:2147483647,deviceType:-2147483648};
  const r=decodeActronikaRecord('DeviceInfo',input);assert.equal(r.data.serialNumber,4294967295);assert.equal(r.data.deviceType,-2147483648);assert.equal(r.data.outputType,2147483647);
  for(const serialNumber of [-1,4294967296,1.5,'123'])fails(()=>decodeActronikaRecord('DeviceInfo',{...input,serialNumber}),'format');
});
test('discovery list retains order and repeated serials across different output transports',()=>{
  const r=decodeActronikaRecord('DeviceInfoList',records().DeviceInfoList);assert.equal(r.data.length,2);assert.equal(r.data[0].serialNumber,r.data[1].serialNumber);assert.deepEqual(r.data.map(x=>x.outputType),[2,1]);
});
test('interop null strings and source sentinel names are not rewritten or replaced by defaults',()=>{
  assert.equal(decodeActronikaRecord('DeviceInfo',records().DeviceInfo).data.deviceVersion,null);
  const r=decodeActronikaRecord('ExpAudioSettings',{...records().ExpAudioSettings,deviceName:null,audioAPI:'no_API'});assert.equal(r.data.deviceName,null);assert.equal(r.data.audioAPI,'no_API');
});
test('all eighteen effect fields are required and boolean bytes are not coerced',()=>{
  const input=records().EffectProperties;
  assert.equal(Object.keys(actronikaSdkSchema.EffectProperties).length,18);
  for(const key of Object.keys(input)){const bad={...input};delete bad[key];fails(()=>decodeActronikaRecord('EffectProperties',bad),'format');}
  fails(()=>decodeActronikaRecord('EffectProperties',{...input,overridePatternBoost:0}),'format');
});
test('observed IEEE floats,large angles and zero unbounded-duration sentinels survive without command authorization',()=>{
  const r=decodeActronikaRecord('EffectProperties',{...records().EffectProperties,volume:NaN,speed:Infinity});assert.ok(Number.isNaN(r.data.volume));assert.equal(r.data.speed,Infinity);assert.ok(Object.is(r.data.repeatDelay,-0));assert.equal(r.data.heading,720);assert.equal(r.data.repeatCount,0);assert.equal(r.data.maxDuration,0);
});
test('record validation preserves signed managed audio settings while native CAudioSettings remains unsigned',()=>{
  const a={...records().ExpAudioSettings,sampleRate:-1,bufferSize:-2};assert.equal(decodeActronikaRecord('ExpAudioSettings',a).data.sampleRate,-1);fails(()=>decodeActronikaRecord('CAudioSettings',a),'format');
  const n=decodeActronikaRecord('CAudioSettings',{...a,sampleRate:4294967295,bufferSize:4294967295});assert.equal(n.data.bufferSize,4294967295);assert.equal(n.data.nbStreamChannel,-1);
});
test('connection callbacks preserve unknown states/errors without fabricated timestamps or connection receipts',()=>{
  const r=decodeActronikaRecord('ConnectionCallback',{state:-55,error:-500,serialNumber:0});assert.equal(r.data.state,-55);assert.equal(r.data.error,-500);assert.equal(Object.hasOwn(r.data,'timestamp'),false);
});
test('explicit log callback text stays in returned data and never enters parse diagnostics',()=>{
  const message='SOURCE_SECRET_MUST_NOT_ENTER_ERRORS';const r=decodeActronikaRecord('LogCallback',{level:99,scope:null,message});assert.equal(r.data.message,message);
  try{decodeActronikaRecord('LogCallback',{level:'invalid',scope:message,message});assert.fail();}catch(e){assert.equal(e.message,'Actronika record: format');}
});
test('unknown metadata remains owned,including typed-array subviews,bigint and nested values',()=>{
  const backing=new Float32Array([99,NaN,-0,88]),view=backing.subarray(1,3);const input={...records().DeviceInfo,metadata:{view,tick:9007199254740993n}};const r=decodeActronikaRecord('DeviceInfo',input);backing.fill(0);assert.ok(r.data.metadata.view instanceof Float32Array);assert.ok(Number.isNaN(r.data.metadata.view[0]));assert.ok(Object.is(r.data.metadata.view[1],-0));assert.equal(r.data.metadata.view.byteLength,8);assert.equal(r.data.metadata.tick,9007199254740993n);
});
test('getters,symbol fields,unsafe keys,cycles and native class instances reject without getter execution',()=>{
  let calls=0;const bad={...records().DeviceInfo,get extra(){calls++;return 1;}};fails(()=>decodeActronikaRecord('DeviceInfo',bad),'format');assert.equal(calls,0);
  for(const extra of [{[Symbol()]:1},JSON.parse('{"__proto__":1}'),{value:new Date()}])fails(()=>decodeActronikaRecord('DeviceInfo',{...records().DeviceInfo,...extra}),'format');
  const cyclic={...records().DeviceInfo};cyclic.loop=cyclic;fails(()=>decodeActronikaRecord('DeviceInfo',cyclic),'format');
});
test('shared or detached native views and overridden array hooks do not enter the owned snapshot',()=>{
  fails(()=>decodeActronikaRecord('DeviceInfo',{...records().DeviceInfo,extra:new Uint8Array(new SharedArrayBuffer(8))}),'format');
  const bytes=new Uint8Array(8);structuredClone(bytes,{transfer:[bytes.buffer]});fails(()=>decodeActronikaRecord('DeviceInfo',{...records().DeviceInfo,extra:bytes}),'format');
  let calls=0;const v=new Float32Array([1]);Object.defineProperty(v,'constructor',{get(){calls++;return Float32Array;}});fails(()=>decodeActronikaRecord('DeviceInfo',{...records().DeviceInfo,extra:v}),'format');assert.equal(calls,0);
});
test('array sparsity,custom fields and wrong list roots reject',()=>{
  const sparse=new Array(2);sparse[1]=records().DeviceInfo;fails(()=>decodeActronikaRecord('DeviceInfoList',sparse),'format');
  const arr=[records().DeviceInfo];arr.extra=1;fails(()=>decodeActronikaRecord('DeviceInfoList',arr),'format');fails(()=>decodeActronikaRecord('DeviceInfoList',{}),'format');
});
test('logical byte,value,depth and array bounds also cover unknown source fields',()=>{
  const d=records().DeviceInfo;
  for(const options of [{maxBytes:10},{maxValues:2}])fails(()=>decodeActronikaRecord('DeviceInfo',d,options),'capacity');
  fails(()=>decodeActronikaRecord('DeviceInfo',{...d,nested:{a:{b:1}}},{maxDepth:1}),'capacity');
  fails(()=>decodeActronikaRecord('DeviceInfo',{...d,samples:[1,2]},{maxArrayLength:1}),'capacity');
});
test('invalid options,unknown kinds,JSON text and pointer-backed struct kinds reject explicitly',()=>{
  for(const options of [{maxBytes:null},{maxArrayLength:0},{unlisted:1}])fails(()=>decodeActronikaRecord('DeviceInfo',records().DeviceInfo,options),'input');
  fails(()=>decodeActronikaRecord('CDeviceInfo',{}),'input');fails(()=>decodeActronikaRecord('DeviceInfo','{}'),'format');
  let called=0;fails(()=>decodeActronikaRecord('DeviceInfo',records().DeviceInfo,{get maxBytes(){called++;return 1;}}),'input');assert.equal(called,0);
});
test('separate catalog exposes all43 declarations,14 experimental functions and exact native out/status shapes',()=>{
  assert.equal(Object.keys(actronikaSdkFunctions).length,43);assert.equal(Object.values(actronikaSdkFunctions).filter(f=>f.experimental).length,14);
  const f=actronikaSdkFunctions.ski_exp_getOutputDeviceInfo;assert.equal(f.returnType,'int');assert.deepEqual(f.parameters.slice(2).map(p=>p.type),['ref int','ref float','ref float']);
  assert.equal(actronikaSdkFunctions.ski_freeSDKInstance.returnType,'void');assert.equal(actronikaSdkFunctions.ski_exp_enableLegacyBackend.returnType,'int');assert.equal(actronikaSdkFunctions.ski_setLogCallback.parameters.length,1);
});
test('six enum groups,28 known status categories and every declaration parameter are immutable data',()=>{
  assert.equal(Object.keys(actronikaSdkEnums).length,6);assert.equal(Object.keys(actronikaSdkErrors).length,28);assert.equal(actronikaSdkEnums.DeviceType.E_UNKNOWN,-1);assert.equal(actronikaSdkErrors[-50],'jni');
  for(const v of Object.values(actronikaSdkEnums))assert.ok(Object.isFrozen(v));for(const f of Object.values(actronikaSdkFunctions)){assert.ok(Object.isFrozen(f));assert.ok(Object.isFrozen(f.parameters));for(const p of f.parameters)assert.ok(Object.isFrozen(p));}
});
