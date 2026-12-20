import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decodeForceDimensionRead as decode,forceDimensionReads as reads,forceDimensionFunctions as functions,forceDimensionConstants as constants,forceDimensionErrors as errors,ForceDimensionError} from '../dist/local/force-dimension.js';
const matrix=[[1,-0,0],[0,1,0],[0,0,1]],status=Array.from({length:17},(_,i)=>i===14?6:0);
function outputs(name){return Object.fromEntries(Object.entries(reads[name].fields).map(([k,t])=>[k,t==='matrix3'?matrix.map(r=>r.slice()):t==='status17'?status.slice():t==='ushort'?65535:-0]));}
function input(name,result=0){return {deviceId:7,result,outputs:outputs(name),sourceClock:'9007199254740999',future:{flags:[3,4]}};}
for(const name of Object.keys(reads))test(name+' preserves native fields and specific success semantics',()=>{
 const src=input(name),r=decode(name,src);assert.equal(r.kind,'success');assert.equal(r.operation,name);assert.equal(r.deviceId,7);assert.equal(r.cached,false);assert.deepEqual(r.outputs,src.outputs);assert.equal(r.raw.sourceClock,src.sourceClock);assert.notEqual(r.raw.future,src.future);src.future.flags[0]=99;assert.equal(r.raw.future.flags[0],3);
 const cached=decode(name,input(name,1));assert.equal(cached.kind,reads[name].timeguard?'success':'unrecognized');if(cached.kind==='success')assert.equal(cached.cached,true);else assert.equal(Object.hasOwn(cached,'outputs'),false);
 const failed=decode(name,{deviceId:7,result:-1,outputs:{uninitialized:NaN},error:{code:7,message:'native timeout'}});assert.equal(failed.kind,'error');assert.equal(Object.hasOwn(failed,'outputs'),false);assert.equal(failed.raw.error.code,7);assert.ok(Number.isNaN(failed.raw.outputs.uninitialized));
 const key=Object.keys(reads[name].fields)[0],bad=input(name);delete bad.outputs[key];assert.throws(()=>decode(name,bad),{code:'format'});
});
test('full ABI inventory retains native width/default/callback syntax without a binder',()=>{
 assert.equal(Object.keys(functions).length,233);assert.equal(Object.values(functions).filter(f=>f.library==='dhd').length,166);assert.equal(Object.values(functions).filter(f=>f.library==='drd').length,67);
 assert.deepEqual(functions.dhdGetSerialNumber.parameters,['ushort *sn','char ID = -1']);assert.deepEqual(functions.dhdStartThread.parameters,['void *func(void *)','void *arg','int priority']);
 assert.equal(functions.dhdGetSystemCounter.returnType,'ulong');assert.equal(functions.dhdDeltaGravityJointTorques.section,'deprecated');assert.equal(functions.dhdSetMotor.section,'expert');assert.deepEqual(functions.drdStop.parameters,['bool frc = false','char ID = -1']);assert.equal(constants.DHD_MAX_STATUS,17);assert.equal(constants.DHD_MOTOR_SATURATED,2);assert.equal(errors.DHD_ERROR_NO_REGULATION,22);
});
test('negative zero,unknown fields and independent owned numeric buffers survive',()=>{
 const src=input('dhdGetPositionAndOrientationFrame');src.outputs.matrix=[new Float64Array([1,-0,0]),[0,1,0],[0,0,1]];const r=decode('dhdGetPositionAndOrientationFrame',src);assert.ok(Object.is(r.outputs.px,-0));assert.ok(Object.is(r.outputs.matrix[0][1],-0));assert.ok(Array.isArray(r.outputs.matrix[0]));assert.ok(r.raw.outputs.matrix[0] instanceof Float64Array);src.outputs.matrix[0][0]=12;assert.equal(r.outputs.matrix[0][0],1);assert.equal(r.raw.outputs.matrix[0][0],1);
 const s=decode('dhdGetStatus',{deviceId:0,result:0,outputs:{status:new Int32Array(status)}});assert.ok(Array.isArray(s.outputs.status));assert.equal(s.outputs.status[14],6);
});
test('native errors and unexpected return values never expose typed stale outputs',()=>{
 for(const result of [-2147483648,-2,-1,2,99,2147483647]){const r=decode('dhdGetPosition',{deviceId:0,result});assert.equal(r.kind,result===-1?'error':'unrecognized');assert.equal(Object.hasOwn(r,'outputs'),false);}
 assert.equal(decode('dhdGetGripperAngleDeg',input('dhdGetGripperAngleDeg',1)).kind,'success');assert.equal(decode('dhdGetGripperAngleRad',input('dhdGetGripperAngleRad',1)).kind,'unrecognized');
});
test('fixed arrays,matrix layout and finite/native integer ranges are enforced',()=>{
 for(const v of [NaN,Infinity,-Infinity,'1',null,undefined])assert.throws(()=>decode('dhdGetPosition',{deviceId:0,result:0,outputs:{px:v,py:0,pz:0}}),{code:'format'});
 for(const matrix of [[],[1,2,3,4,5,6,7,8,9],[[1,0,0],[0,1,0]],[[1,0,0],[0,1,0],[0,0,1,0]],[[1,0,0],[0,1,0],[0,NaN,1]]])assert.throws(()=>decode('dhdGetOrientationFrame',{deviceId:0,result:0,outputs:{matrix}}),{code:'format'});
 for(const bad of [Array(17),Array(16).fill(0),[...Array(16).fill(0),0.5],[...Array(16).fill(0),2147483648]])assert.throws(()=>decode('dhdGetStatus',{deviceId:0,result:0,outputs:{status:bad}}),{code:'format'});
 for(const sn of [-1,65536,0.1,NaN])assert.throws(()=>decode('dhdGetSerialNumber',{deviceId:0,result:0,outputs:{sn}}),{code:'format'});
});
test('explicit handles and signed integer results reject invalid defaults and coercion',()=>{
 for(const deviceId of [-1,128,0.1,'0',undefined,NaN])assert.throws(()=>decode('dhdGetPosition',{...input('dhdGetPosition'),deviceId}),{code:'format'});
 for(const result of [null,undefined,'0',0.5,2147483648,NaN])assert.throws(()=>decode('dhdGetPosition',{...input('dhdGetPosition'),result}),{code:'format'});
 assert.equal(decode('dhdGetPosition',{...input('dhdGetPosition'),deviceId:127}).kind,'success');
});
test('accessors and exotic/cyclic objects fail without calling user getters',()=>{
 let called=0;const src=input('dhdGetPosition');Object.defineProperty(src.outputs,'px',{enumerable:true,get(){called++;return 0;}});assert.throws(()=>decode('dhdGetPosition',src),ForceDimensionError);assert.equal(called,0);
 const cycle=input('dhdGetPosition');cycle.future=cycle;assert.throws(()=>decode('dhdGetPosition',cycle),{code:'format'});assert.throws(()=>decode('dhdGetPosition',new Date()),{code:'format'});
 for(const name of ['__proto__','toString','dhdSetForce','missing',null])assert.throws(()=>decode(name,{}),{code:'operation'});
});
test('bounded raw receipts reject oversized strings,array count,depth and value work',()=>{
 for(const value of ['x'.repeat(70000),Array(1025).fill(0),Array.from({length:1000},()=>[0,0,0,0])])assert.throws(()=>decode('dhdGetPosition',{...input('dhdGetPosition'),extra:value}),{code:'capacity'});
 let deep={};for(let i=0;i<18;i++)deep={next:deep};assert.throws(()=>decode('dhdGetPosition',{...input('dhdGetPosition'),extra:deep}),{code:'capacity'});
});
test('public read policy cannot be modified to permit output or alter success codes',()=>{
 assert.ok(Object.isFrozen(reads)&&Object.isFrozen(reads.dhdGetForce)&&Object.isFrozen(reads.dhdGetForce.fields));assert.throws(()=>{reads.dhdGetForce.timeguard=true;},TypeError);
});
