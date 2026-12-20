import {snapshotNativeRecord} from '../../local/native-record.js';

/** SDK3.17.7 selected read contracts. No call is dispatched by this module.
 * Units describe native outputs;no axis,scale,quaternion or clock conversion is applied.
 */
export const forceDimensionReads = {
  dhdGetPosition:{timeguard:true,fields:{px:'double',py:'double',pz:'double'},units:'m',note:'Device Cartesian frame;TIMEGUARD may reuse a previous update.'},
  dhdGetForce:{timeguard:false,fields:{fx:'double',fy:'double',fz:'double'},units:'N',note:'SDK applied force vector;not an independent measured contact force sensor.'},
  dhdGetForceAndTorque:{timeguard:false,fields:{fx:'double',fy:'double',fz:'double',tx:'double',ty:'double',tz:'double'},units:'fx/fy/fz:N;tx/ty/tz:N.m',note:'SDK applied force and torque;not independently measured loads.'},
  dhdGetForceAndTorqueAndGripperForce:{timeguard:false,fields:{fx:'double',fy:'double',fz:'double',tx:'double',ty:'double',tz:'double',f:'double'},units:'fx/fy/fz/f:N;tx/ty/tz:N.m',note:'Native gripper output name is f. Applied force/torque feedback.'},
  dhdGetOrientationRad:{timeguard:true,fields:{oa:'double',ob:'double',og:'double'},units:'rad',note:'Wrist joint angles,not generic Euler angles. OMEGA6 has a rotated internal frame.'},
  dhdGetOrientationDeg:{timeguard:true,fields:{oa:'double',ob:'double',og:'double'},units:'deg',note:'Wrist joint angles,not generic Euler angles. Device coordinates remain native.'},
  dhdGetPositionAndOrientationRad:{timeguard:true,fields:{px:'double',py:'double',pz:'double',oa:'double',ob:'double',og:'double'},units:'px/py/pz:m;oa/ob/og:rad',note:'Native Cartesian position plus wrist joint angles.'},
  dhdGetPositionAndOrientationDeg:{timeguard:true,fields:{px:'double',py:'double',pz:'double',oa:'double',ob:'double',og:'double'},units:'px/py/pz:m;oa/ob/og:deg',note:'Native Cartesian position plus wrist joint angles.'},
  dhdGetOrientationFrame:{timeguard:true,fields:{matrix:'matrix3'},units:'dimensionless',note:'Native row/column matrix. Identity can mean orientation unsupported;query capabilities separately.'},
  dhdGetPositionAndOrientationFrame:{timeguard:true,fields:{px:'double',py:'double',pz:'double',matrix:'matrix3'},units:'px/py/pz:m;matrix:dimensionless',note:'Native Cartesian position plus orientation matrix,without orthonormalization.'},
  dhdGetGripperAngleRad:{timeguard:false,fields:{a:'double'},units:'rad',note:'Device-specific gripper capability required;unlike gap,this read does not document TIMEGUARD success.'},
  dhdGetGripperAngleDeg:{timeguard:true,fields:{a:'double'},units:'deg',note:'Device-specific gripper capability required. The3.17.7 manual documents TIMEGUARD here but not for the radian variant.'},
  dhdGetGripperGap:{timeguard:true,fields:{g:'double'},units:'m',note:'Gripper opening gap;query gripper capability before selecting this read.'},
  dhdGetLinearVelocity:{timeguard:false,fields:{vx:'double',vy:'double',vz:'double'},units:'m/s',note:'SDK estimate;requires at least two position updates within its configured estimator window.'},
  dhdGetAngularVelocityRad:{timeguard:false,fields:{wx:'double',wy:'double',wz:'double'},units:'rad/s',note:'SDK estimate with update/window requirements;an unavailable estimate is an error,not zero.'},
  dhdGetAngularVelocityDeg:{timeguard:false,fields:{wx:'double',wy:'double',wz:'double'},units:'deg/s',note:'SDK estimate with update/window requirements.'},
  dhdGetGripperLinearVelocity:{timeguard:false,fields:{vg:'double'},units:'m/s',note:'SDK windowed gripper estimate;requires sufficient recent position updates.'},
  dhdGetGripperAngularVelocityRad:{timeguard:false,fields:{wg:'double'},units:'rad/s',note:'SDK windowed gripper estimate;requires sufficient recent position updates.'},
  dhdGetGripperAngularVelocityDeg:{timeguard:false,fields:{wg:'double'},units:'deg/s',note:'SDK windowed gripper estimate;requires sufficient recent position updates.'},
  dhdGetStatus:{timeguard:false,fields:{status:'status17'},units:'native integer status slots',note:'Keep all17 slots,including FORCE_OFF_CAUSE. Status entries are not uniformly booleans.'},
  dhdGetSerialNumber:{timeguard:false,fields:{sn:'ushort'},units:'native serial number',note:'Header ABI is ushort*,despite the manual prose referring to unsigned char. Header takes precedence.'},
  drdGetPositionAndOrientation:{timeguard:false,fields:{px:'double',py:'double',pz:'double',oa:'double',ob:'double',og:'double',pg:'double',matrix:'matrix3'},units:'px/py/pz/pg:m;oa/ob/og:rad;matrix:dimensionless',note:'Synchronized robotic-loop snapshot. Native wrist angles and matrix remain distinct.'},
  drdGetVelocity:{timeguard:false,fields:{vx:'double',vy:'double',vz:'double',wx:'double',wy:'double',wz:'double',vg:'double'},units:'vx/vy/vz/vg:m/s;wx/wy/wz:rad/s',note:'Synchronized robotic-loop velocity snapshot;does not start that loop.'},
} as const;
for(const spec of Object.values(forceDimensionReads)){Object.freeze(spec.fields);Object.freeze(spec);}
Object.freeze(forceDimensionReads);
export type ForceDimensionRead = keyof typeof forceDimensionReads;
/** Row/column native3x3 matrix. Not flattened,transposed,normalized or converted. */
export type ForceDimensionMatrix3 = readonly [readonly [number,number,number],readonly [number,number,number],readonly [number,number,number]];
export type ForceDimensionStatus17 = readonly [number,number,number,number,number,number,number,number,number,number,number,number,number,number,number,number,number];
type Field<T> = T extends 'matrix3'?ForceDimensionMatrix3:T extends 'status17'?ForceDimensionStatus17:number;
/** Exact native output parameter names for the selected operation. */
export type ForceDimensionReadOutputs<O extends ForceDimensionRead> = {readonly [K in keyof (typeof forceDimensionReads)[O]['fields']]:Field<(typeof forceDimensionReads)[O]['fields'][K]>};
interface Receipt<O extends ForceDimensionRead> {
  readonly operation:O;
  /** Explicit opened SDK device ID,0..127;never the mutable default-device sentinel -1. */
  readonly deviceId:number;
  /** Exact signed native return value. No generic truthiness interpretation. */
  readonly result:number;
  /** Owned bounded copy of the whole host receipt,including unknown fields and source clocks.
   * Pointer outputs on errors/unrecognized returns remain untrusted raw data only.
   */
  readonly raw:Readonly<Record<string,unknown>>;
}
export type ForceDimensionReadReceipt<O extends ForceDimensionRead=ForceDimensionRead> = O extends ForceDimensionRead ? Receipt<O>&(
  |{readonly kind:'success';readonly cached:boolean;readonly outputs:ForceDimensionReadOutputs<O>}
  |{readonly kind:'error'|'unrecognized';readonly cached?:never;readonly outputs?:never}
) : never;
export class ForceDimensionError extends Error {
  constructor(readonly code:'operation'|'format'|'capacity',message:string){super(message);this.name='ForceDimensionError';}
}
const own=(v:object,k:PropertyKey)=>Object.prototype.hasOwnProperty.call(v,k);
function fail(code:'operation'|'format'|'capacity'):never{throw new ForceDimensionError(code,`Invalid Force Dimension ${code}`);}
function record(v:unknown):v is Record<string,unknown>{return v!==null&&typeof v==='object'&&!Array.isArray(v)&&!ArrayBuffer.isView(v);}
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
const int32=(v:unknown)=>finite(v)&&Number.isInteger(v)&&v>=-2147483648&&v<=2147483647;
function vector(v:unknown,n:number,integer=false):boolean{
  if(!Array.isArray(v)&&!(v instanceof Float64Array)&&!(v instanceof Int32Array))return false;
  if(v.length!==n)return false;
  for(let i=0;i<n;i++)if(!own(v,i)||!(integer?int32(v[i]):finite(v[i])))return false;
  return true;
}
/** Decode an independently captured SDK3.17.7 read receipt `{deviceId,result,outputs,...}`.
 * This is not a vendor wire protocol or native-call executor. The host must serialize C
 * output parameters into named fields (3x3 matrices into rows),capture SDK errors in the
 * same native thread,and verify its runtime version. Does not generate acquisition times.
 *
 * Native0 succeeds. Native1 succeeds only where this specific read documents TIMEGUARD,
 * and is marked cached. Native-1 is an error;all other returns remain unrecognized/raw.
 * Invalid/undefined pointer values are never promoted on a failed read.
 * Copies at most64KiB/4096values/depth16/1024array elements without invoking getters.
 */
export function decodeForceDimensionRead<O extends ForceDimensionRead>(operation:O,input:unknown):ForceDimensionReadReceipt<O>{
  if(typeof operation!=='string'||!own(forceDimensionReads,operation))return fail('operation');
  const {value:raw}=snapshotNativeRecord(input,{maxBytes:65536,maxValues:4096,maxDepth:16,maxArray:1024},fail);
  if(!record(raw)||!own(raw,'deviceId')||!own(raw,'result')||!int32(raw.result)||!int32(raw.deviceId)||(raw.deviceId as number)<0||(raw.deviceId as number)>127)return fail('format');
  const spec=forceDimensionReads[operation],result=raw.result as number;
  const receipt={operation,deviceId:raw.deviceId as number,result,raw};
  if(result!==0&&!(result===1&&spec.timeguard))return {...receipt,kind:result===-1?'error':'unrecognized'} as ForceDimensionReadReceipt<O>;
  if(!own(raw,'outputs')||!record(raw.outputs))return fail('format');
  const outputs:Record<string,unknown>={};
  for(const [key,type] of Object.entries(spec.fields)){
    const v=raw.outputs[key];if(!own(raw.outputs,key))return fail('format');
    const valid=type==='matrix3'?Array.isArray(v)&&v.length===3&&[0,1,2].every(i=>own(v,i)&&vector(v[i],3))
      :type==='status17'?vector(v,17,true):type==='ushort'?finite(v)&&Number.isInteger(v)&&v>=0&&v<=65535:finite(v);
    if(!valid)return fail('format');
    outputs[key]=type==='matrix3'?(v as (number[]|Float64Array|Int32Array)[]).map(row=>Array.from(row))
      :type==='status17'?Array.from(v as number[]|Int32Array):v;
  }
  return {...receipt,kind:'success',cached:result===1,outputs} as ForceDimensionReadReceipt<O>;
}
