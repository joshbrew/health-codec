import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decodeOpenHapticsRead as decode,openHapticsReads as reads,openHapticsCatalogs as catalogs,OpenHapticsError} from '../dist/local/openhaptics.js';
import {vectors,receipt} from './fixtures/openhaptics.mjs';
for(const vector of vectors)test(vector.parameter+' validates its independently specified native buffer and retains ownership',()=>{
 const raw=receipt(vector,{sourceClock:'9007199254740999',future:{flags:[2,3]}}),r=decode(vector.parameter,raw);assert.equal(r.kind,'success');assert.deepEqual(r.values,vector.values);assert.equal(r.raw.sourceClock,raw.sourceClock);assert.notEqual(r.raw.future,raw.future);raw.future.flags[0]=99;assert.equal(r.raw.future.flags[0],2);
 const linux=receipt(vector,{profile:'linux-3.4-0-amd64'});if(vector.parameter.includes('PINCH'))assert.throws(()=>decode(vector.parameter,linux),{code:'profile'});else assert.equal(decode(vector.parameter,linux).kind,'success');
});
test('all selected formats have native header symbols;all functions,callbacks and exported HL variables are explicit facts',()=>{
 assert.equal(vectors.length,49);assert.deepEqual(Object.keys(reads).sort(),vectors.map(v=>v.parameter).sort());
 for(const c of Object.values(catalogs)){assert.equal(Object.keys(c.functions).length,122);assert.equal(Object.values(c.functions).filter(v=>v.library==='HD').length,36);assert.equal(Object.values(c.functions).filter(v=>v.library==='HL').length,86);assert.equal(Object.keys(c.macros).length,126);assert.equal(Object.keys(c.variables).length,120);assert.equal(Object.keys(c.callbacks).length,8);for(const p of Object.keys(reads))assert.ok(c.macros[p]);assert.equal(c.functions.hdGetDoublev.returnType,'void');assert.equal(c.functions.hdGetError.returnType,'HDErrorInfo');assert.equal(c.types.HLenum[0],'const char*');assert.deepEqual(c.types.HLboolean,['unsigned char','unsigned int']);assert.equal(c.variables.HL_NO_ERROR.kind,'exported-pointer');assert.equal(c.variables.HL_OBJECT_ANY.kind,'exported-integer');assert.equal(c.macros.HD_DEFAULT_DEVICE.expression,'NULL');assert.equal(c.macros.HD_DEFAULT_DEVICE.literalValue,undefined);assert.equal(c.macros.HD_VERSION_MINOR_NUMBER.literalValue,30);assert.equal(c.macros.HD_DEFINES_H_DEFINE,undefined);}
});
test('native LIFO errors retain original handles/internal codes;failed pointer values never become typed measurements',()=>{
 const error={errorCode:0x0302,internalErrorCode:-2147483648,hHD:99,unknown:'original'},r=decode('HD_CURRENT_POSITION',receipt(vectors.find(v=>v.parameter==='HD_CURRENT_POSITION'),{values:[NaN],errors:[error,{errorCode:0xfffffff0,internalErrorCode:8,hHD:0xffffffff}]}));assert.equal(r.kind,'error');assert.equal(Object.hasOwn(r,'values'),false);assert.equal(r.errors[0].hHD,99);assert.equal(r.errors[1].errorCode,0xfffffff0);assert.equal(r.raw.errors[0].unknown,'original');assert.ok(Number.isNaN(r.raw.values[0]));
});
test('incomplete error drains never promote pointer outputs or silently retry a read',()=>{
 for(const errors of [[],[{errorCode:0x0200,internalErrorCode:0,hHD:7}]]){const r=decode('HD_CURRENT_POSITION',receipt(vectors.find(v=>v.parameter==='HD_CURRENT_POSITION'),{errorsComplete:false,errors,values:null}));assert.equal(r.kind,'incomplete');assert.equal(Object.hasOwn(r,'values'),false);}
});
test('HD_SUCCESS is the drain terminator rather than a queued error;invalid struct/handle widths fail',()=>{
 const v=vectors.find(v=>v.parameter==='HD_CURRENT_POSITION');for(const error of [{errorCode:0,internalErrorCode:0,hHD:7},{errorCode:-1,internalErrorCode:0,hHD:7},{errorCode:1,internalErrorCode:2147483648,hHD:7},{errorCode:1,internalErrorCode:0,hHD:4294967296}])assert.throws(()=>decode(v.parameter,receipt(v,{errors:[error]})),{code:'format'});
 for(const deviceHandle of [-1,0xffffffff,0.1,'7',NaN])assert.throws(()=>decode(v.parameter,receipt(v,{deviceHandle})),{code:'format'});
});
test('HDlong is exact on LLP64 Windows and LP64 Linux;unsafe JS numbers and overflow are rejected',()=>{
 const v=vectors.find(v=>v.parameter==='HD_CURRENT_ENCODER_VALUES');const win=decode(v.parameter,receipt(v,{values:new Int32Array([-2147483648,2147483647,0,1,2,3])}));assert.equal(win.kind,'success');assert.equal(win.values[1],2147483647n);assert.ok(win.raw.values instanceof Int32Array);
 const max=9223372036854775807n,min=-9223372036854775808n,linux=decode(v.parameter,receipt(v,{profile:'linux-3.4-0-amd64',values:new BigInt64Array([max,min,0n,1n,2n,3n])}));assert.equal(linux.kind,'success');assert.equal(linux.values[0],max);assert.equal(linux.values[1],min);
 for(const n of [2147483648n,-2147483649n,0.5,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>decode(v.parameter,receipt(v,{values:[n,0n,0n,0n,0n,0n]})),{code:'format'});
 assert.throws(()=>decode(v.parameter,receipt(v,{profile:'linux-3.4-0-amd64',values:[max+1n,0n,0n,0n,0n,0n]})),{code:'format'});
});
test('flat transforms keep native order and negative zero,without guessing layout equivalence',()=>{
 const values=Float64Array.from({length:16},(_,i)=>i===12?-0:i),r=decode('HD_LAST_TRANSFORM',receipt({accessor:'hdGetDoublev'},{values}));assert.equal(r.kind,'success');assert.ok(Object.is(r.values[12],-0));assert.equal(r.values[1],1);assert.equal(r.values[4],4);assert.equal(reads.HD_CURRENT_TRANSFORM.reportedLayout,'column-major');assert.equal(reads.HD_LAST_TRANSFORM.reportedLayout,'row-major');values[1]=99;assert.equal(r.values[1],1);
});
test('variable3/6 native layouts are explicit and unsupported shapes/accessors cannot overrun a future native buffer',()=>{
 for(const n of [3,6])assert.equal(decode('HD_MOTOR_TEMPERATURE',receipt({accessor:'hdGetFloatv',values:Array(n).fill(1.5)})).kind,'success');for(const n of [0,4,7])assert.throws(()=>decode('HD_MOTOR_TEMPERATURE',receipt({accessor:'hdGetDoublev',values:Array(n).fill(0)})),{code:'format'});
 assert.throws(()=>decode('HD_CURRENT_POSITION',receipt({accessor:'hdGetLongv',values:[1n,2n,3n]})),{code:'accessor'});assert.throws(()=>decode('HD_TABLETOP_OFFSET',receipt({accessor:'hdGetDoublev',values:[1]})),{code:'accessor'});
});
test('numeric safety checks do not quantize values or invent bool/temperature/physical unit conversions',()=>{
 assert.equal(decode('HD_CURRENT_SAFETY_SWITCH',receipt({accessor:'hdGetBooleanv',values:new Uint8Array([255])})).values[0],255);assert.throws(()=>decode('HD_CURRENT_SAFETY_SWITCH',receipt({accessor:'hdGetBooleanv',values:[256]})),{code:'format'});
 for(const n of [NaN,Infinity,-Infinity,'1'])assert.throws(()=>decode('HD_CURRENT_POSITION',receipt({accessor:'hdGetDoublev',values:[n,0,0]})),{code:'format'});
 assert.throws(()=>decode('HD_CURRENT_POSITION',receipt({accessor:'hdGetFloatv',values:[1e40,0,0]})),{code:'format'});assert.throws(()=>decode('HD_CURRENT_BUTTONS',receipt({accessor:'hdGetIntegerv',values:[2147483648]})),{code:'format'});
 assert.equal(reads.HD_CURRENT_TORQUE.reportedUnit,'mNm');assert.equal(reads.HD_CURRENT_POSITION.reportedUnit,'mm');assert.equal(reads.HD_LAST_ANGULAR_VELOCITY.reportedUnit,'rad');assert.equal(reads.HD_LAST_GIMBAL_ANGLES.reportedUnit,'rad/s');
});
test('byte strings are owned opaque data;unreviewed header-only parameter formats are not guessed',()=>{
 const values=new Uint8Array([0xff,0x00,0x41]),r=decode('HD_DEVICE_SERIAL_NUMBER',receipt({accessor:'hdGetString',values}));assert.equal(r.kind,'success');values[0]=2;assert.equal(r.values[0],255);assert.equal(r.values[1],0);
 for(const p of ['HD_CURRENT_JACOBIAN','HD_DEVICE_FIRMWARE_VERSION','HD_FIRMWARE_REVISION','HD_LAST_FORCE','__proto__','toString'])assert.throws(()=>decode(p,{}),{code:'parameter'});
});
test('accessors,cycles and oversized errors/raw data fail without executing application getters',()=>{
 let touched=0;const input=receipt({accessor:'hdGetDoublev',values:[0,0,0]});Object.defineProperty(input,'values',{enumerable:true,get(){touched++;return [0,0,0];}});assert.throws(()=>decode('HD_CURRENT_POSITION',input),OpenHapticsError);assert.equal(touched,0);
 const cycle={};cycle.self=cycle;assert.throws(()=>decode('HD_CURRENT_POSITION',cycle),{code:'format'});
 for(const extra of [{extra:'x'.repeat(70000)},{errors:Array.from({length:65},()=>({errorCode:1,internalErrorCode:0,hHD:7}))},{extra:Array(1025).fill(0)}])assert.throws(()=>decode('HD_CURRENT_POSITION',receipt({accessor:'hdGetDoublev',values:[0,0,0]},extra)),{code:'capacity'});
 assert.throws(()=>decode('HD_VERSION',receipt({accessor:'hdGetString',values:new Uint8Array(1025)})),{code:'capacity'});
});
test('exported read policy is immutable so callers cannot grant an unsafe accessor/shape/profile',()=>{
 assert.ok(Object.isFrozen(reads)&&Object.isFrozen(reads.HD_CURRENT_POSITION)&&Object.isFrozen(reads.HD_CURRENT_POSITION.lengths));assert.throws(()=>{reads.HD_CURRENT_POSITION.lengths[0]=64;},TypeError);assert.throws(()=>{reads.HD_CURRENT_PINCH_VALUE.profiles.push('linux-3.4-0-amd64');},TypeError);
});
