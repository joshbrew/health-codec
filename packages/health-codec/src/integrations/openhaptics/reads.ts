import {snapshotNativeRecord} from '../../local/native-record.js';
import type {OpenHapticsProfile} from './native-catalog.js';
type Phase='current'|'last'|'descriptor'|'scheduler';
function real<const L extends readonly number[],const P extends Phase>(lengths:L,phase:P,reportedUnit:string|null,note:string){return {kind:'real',accessors:['hdGetDoublev','hdGetFloatv'],lengths,phase,reportedUnit,note} as const;}
function integer<const L extends readonly number[],const P extends Phase>(lengths:L,phase:P,note:string){return {kind:'int32',accessors:['hdGetIntegerv'],lengths,phase,reportedUnit:null,note} as const;}
function flag<const P extends Phase>(phase:P){return {kind:'boolean-byte',accessors:['hdGetBooleanv'],lengths:[1],phase,reportedUnit:null,note:'Native unsigned-char value;not coerced into a JS boolean.'} as const;}
function longs<const L extends readonly number[],const P extends Phase>(lengths:L,phase:P,note:string){return {kind:'long',accessors:['hdGetLongv'],lengths,phase,reportedUnit:null,note} as const;}
const text={kind:'bytes',accessors:['hdGetString'],lengths:[],phase:'descriptor',reportedUnit:null,note:'Owned native string bytes;no UTF-8 coercion or pointer crosses this boundary.'} as const;
/** Reviewed HDAPI3.4/3.5 parameter table facts. A symbol in the ABI inventory does
 * not imply its buffer length/type is known. This table is the selected decoder set.
 */
export const openHapticsReads={
 HD_CURRENT_BUTTONS:integer([1],'current','Native bit mask. The duplicate force-table label in the3.5 manual does not change its integer shape.'),
 HD_CURRENT_SAFETY_SWITCH:flag('current'),HD_CURRENT_INKWELL_SWITCH:flag('current'),
 HD_CURRENT_ENCODER_VALUES:longs([6],'current','Selected documented six-count layout only. Do not assume seven-channel raw encoders from a marketed7DOF capability.'),
 HD_CURRENT_POSITION:real([3],'current','mm','Native device coordinates;not meters or a world-frame projection.'),
 HD_CURRENT_VELOCITY:real([3],'current','mm/s','SDK-smoothed velocity,not raw accelerometer samples.'),
 HD_CURRENT_TRANSFORM:{...real([16],'current',null,'Flat native4x4 transform;the current table says column-major. No transpose or normalization.'),reportedLayout:'column-major'},
 HD_CURRENT_ANGULAR_VELOCITY:real([3],'current','rad/s','Native gimbal angular velocity.'),
 HD_CURRENT_JOINT_ANGLES:real([3],'current','rad','Native armature joint angles,not generic Euler angles.'),
 HD_CURRENT_GIMBAL_ANGLES:real([3],'current','rad','Native gimbal angles with model-specific axes/signs.'),
 HD_USER_STATUS_LIGHT:integer([1],'descriptor','Native LED mask;no measurement or event is inferred.'),
 HD_CURRENT_PINCH_VALUE:{...real([1],'current',null,'Documented Windows-only normalized pinch encoder;not pressure or calibrated force.'),profiles:['windows-3.5.0-x64']},
 HD_LAST_PINCH_VALUE:{...real([1],'last',null,'Documented Windows-only last-frame normalized pinch encoder.'),profiles:['windows-3.5.0-x64']},
 HD_CURRENT_FORCE:real([3],'current','N','Force commanded in this frame;may be zero before a command. Not measured contact force.'),
 HD_CURRENT_TORQUE:real([3],'current','mNm','Read table says mNm;write table says Nm. Preserve read facts;no managed conversion or torque dispatch.'),
 HD_CURRENT_MOTOR_DAC_VALUES:longs([3,6],'current','Vendor-deprecated native command counts,not physical force. Native identifier retained as ABI data;no wrapper alias.'),
 HD_CURRENT_JOINT_TORQUE:real([3],'current','mNm','Native first-three-joint command values,not measured joint load.'),
 HD_CURRENT_GIMBAL_TORQUE:real([3],'current','mNm','Native gimbal-joint command values,not measured contact load.'),
 HD_VERSION:text,HD_DEVICE_MODEL_TYPE:text,HD_DEVICE_DRIVER_VERSION:text,HD_DEVICE_VENDOR:text,HD_DEVICE_SERIAL_NUMBER:text,
 HD_MAX_WORKSPACE_DIMENSIONS:real([6],'descriptor','mm','Native minX,minY,minZ,maxX,maxY,maxZ order.'),
 HD_USABLE_WORKSPACE_DIMENSIONS:real([6],'descriptor','mm','Native minX,minY,minZ,maxX,maxY,maxZ order;not recentered.'),
 HD_TABLETOP_OFFSET:{kind:'real',accessors:['hdGetFloatv'],lengths:[1],phase:'descriptor',reportedUnit:'mm',note:'Read table misspells the symbol as HD_TABLETOP_OFFSE;use the actual header spelling.'},
 HD_INPUT_DOF:integer([1],'descriptor','Native sensing DOF;does not prove every parameter is available.'),
 HD_OUTPUT_DOF:integer([1],'descriptor','Native actuation DOF,not sensing channel count.'),
 HD_CALIBRATION_STYLE:integer([1],'descriptor','Bit mask of supported styles;does not perform calibration.'),
 HD_LAST_BUTTONS:integer([1],'last','Previous-frame button mask;not a new event timestamp.'),
 HD_LAST_SAFETY_SWITCH:flag('last'),HD_LAST_INKWELL_SWITCH:flag('last'),
 HD_LAST_ENCODER_VALUES:longs([6],'last','Selected documented previous-frame six-count layout.'),
 HD_LAST_POSITION:real([3],'last','mm','Previous-frame native position.'),
 HD_LAST_VELOCITY:real([3],'last','mm/s','Previous-frame SDK velocity.'),
 HD_LAST_TRANSFORM:{...real([16],'last',null,'Last-value table says row-major versus column-major for current transform. Preserve flat values;layout equivalence requires native confirmation.'),reportedLayout:'row-major'},
 HD_LAST_ANGULAR_VELOCITY:real([3],'last','rad','Manual prints rad here versus rad/s for the current variant. Reported text is retained,not treated as a verified physical unit.'),
 HD_LAST_JOINT_ANGLES:real([3],'last','rad','Previous-frame native armature joint angles.'),
 HD_LAST_GIMBAL_ANGLES:real([3],'last','rad/s','Manual prints rad/s here versus rad for current gimbal angles. No derivative or conversion is inferred.'),
 HD_NOMINAL_MAX_STIFFNESS:real([1],'descriptor','0 to 1','Manual reports0..1 rather than a physical stiffness unit. No N/mm interpretation or clamping is invented.'),
 HD_NOMINAL_MAX_DAMPING:real([1],'descriptor','0 to 1','Manual reports0..1;no damping coefficient units inferred.'),
 HD_NOMINAL_MAX_FORCE:real([1],'descriptor','N','Native recommended force characteristic,not a live measurement.'),
 HD_NOMINAL_MAX_CONTINUOUS_FORCE:real([1],'descriptor','N','Native continuous-force characteristic.'),
 HD_MOTOR_TEMPERATURE:real([3,6],'descriptor','0 to 1','SDK-predicted normalized motor state,not degrees Celsius. Values are not clamped.'),
 HD_SOFTWARE_VELOCITY_LIMIT:real([1],'descriptor','mm/s','Configured software limit,not the hardware limit.'),
 HD_SOFTWARE_FORCE_IMPULSE_LIMIT:{kind:'real',accessors:['hdGetFloatv'],lengths:[1],phase:'descriptor',reportedUnit:'N',note:'Read table says N;write table says N/ms. No verified physical unit/conversion is inferred.'},
 HD_FORCE_RAMPING_RATE:real([1],'descriptor','N/s','Native configured rate;not a control setter.'),
 HD_UPDATE_RATE:integer([1],'scheduler','Reported scheduler update rate in Hz,not a guaranteed application sampling rate.'),
 HD_INSTANTANEOUS_UPDATE_RATE:integer([1],'scheduler','Reported instantaneous native update rate in Hz.'),
} as const;
for(const spec of Object.values(openHapticsReads)){Object.freeze(spec.accessors);Object.freeze(spec.lengths);if('profiles'in spec)Object.freeze(spec.profiles);Object.freeze(spec);}
Object.freeze(openHapticsReads);
export type OpenHapticsParameter=keyof typeof openHapticsReads;
export type OpenHapticsAccessor<P extends OpenHapticsParameter>=(typeof openHapticsReads)[P]['accessors'][number];
type Tuple<T,N extends number,A extends readonly T[]=readonly []>=A['length'] extends N?A:Tuple<T,N,readonly [...A,T]>;
type Tuples<T,N extends number>=N extends N?Tuple<T,N>:never;
/** Fixed native buffer shape. HDlong values are normalized losslessly to bigint;
 * strings remain bytes. Transforms retain16 flat values without assuming that
 * the conflicting current/last documented layouts are interchangeable.
 */
export type OpenHapticsValues<P extends OpenHapticsParameter>=P extends OpenHapticsParameter?((typeof openHapticsReads)[P]['kind'] extends 'bytes'?Uint8Array:Tuples<(typeof openHapticsReads)[P]['kind'] extends 'long'?bigint:number,(typeof openHapticsReads)[P]['lengths'][number]>):never;
export interface OpenHapticsErrorInfo {readonly errorCode:number;readonly internalErrorCode:number;readonly hHD:number;}
interface Base<P extends OpenHapticsParameter>{
 readonly parameter:P;readonly profile:OpenHapticsProfile;readonly deviceHandle:number;
 readonly accessor:OpenHapticsAccessor<P>;
 /** Native LIFO error entries,with each original error handle/internal code. */readonly errors:readonly OpenHapticsErrorInfo[];
 /** Host observed HD_SUCCESS when draining this error stack. */readonly errorsComplete:boolean;
 /** Owned bounded original receipt,including unknown fields,source clocks and raw buffers. */readonly raw:Readonly<Record<string,unknown>>;
}
export type OpenHapticsReadReceipt<P extends OpenHapticsParameter=OpenHapticsParameter>=P extends OpenHapticsParameter?Base<P>&({readonly kind:'success';readonly values:OpenHapticsValues<P>}|{readonly kind:'error'|'incomplete';readonly values?:never}):never;
export class OpenHapticsError extends Error{constructor(readonly code:'parameter'|'profile'|'accessor'|'format'|'capacity',message=`Invalid OpenHaptics ${code}`){super(message);this.name='OpenHapticsError';}}
const own=(v:object,k:PropertyKey)=>Object.prototype.hasOwnProperty.call(v,k);
function fail(code:OpenHapticsError['code']):never{throw new OpenHapticsError(code);}
function record(v:unknown):v is Record<string,unknown>{return !!v&&typeof v==='object'&&!Array.isArray(v)&&!ArrayBuffer.isView(v);}
const inRange=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=min&&v<=max;
const vector=(v:unknown):v is (number|bigint)[]|Float32Array|Float64Array|Int32Array|Uint32Array|Uint8Array|BigInt64Array=>Array.isArray(v)||v instanceof Float32Array||v instanceof Float64Array||v instanceof Int32Array||v instanceof Uint32Array||v instanceof Uint8Array||v instanceof BigInt64Array;
/** Validate a host-captured HD getter receipt;does not call HDAPI or assert native frame execution.
 * Input:{profile,deviceHandle,accessor,values,errors,errorsComplete,...}. HD getters return void:
 * only a complete,empty captured error stack promotes values. All nonzero error codes
 * (including warnings) or incomplete drains retain values only as untrusted raw data.
 * Copies at most64KiB/4096values/depth16/1024array elements;maximum64 error entries.
 */
export function decodeOpenHapticsRead<P extends OpenHapticsParameter>(parameter:P,input:unknown):OpenHapticsReadReceipt<P>{
 if(typeof parameter!=='string'||!own(openHapticsReads,parameter))return fail('parameter');
 const {value:raw}=snapshotNativeRecord(input,{maxBytes:65536,maxValues:4096,maxDepth:16,maxArray:1024},fail);
 if(!record(raw))return fail('format');
 if(raw.profile!=='windows-3.5.0-x64'&&raw.profile!=='linux-3.4-0-amd64')return fail('profile');
 const spec=openHapticsReads[parameter];
 if('profiles'in spec&&!(spec.profiles as readonly string[]).includes(raw.profile))return fail('profile');
 if(typeof raw.accessor!=='string'||!(spec.accessors as readonly string[]).includes(raw.accessor))return fail('accessor');
 if(!inRange(raw.deviceHandle,0,4294967294)||typeof raw.errorsComplete!=='boolean'||!Array.isArray(raw.errors))return fail('format');
 if(raw.errors.length>64)return fail('capacity');
 const errors:OpenHapticsErrorInfo[]=[];
 for(const e of raw.errors){if(!record(e)||!inRange(e.errorCode,1,4294967295)||!inRange(e.internalErrorCode,-2147483648,2147483647)||!inRange(e.hHD,0,4294967295))return fail('format');errors.push({errorCode:e.errorCode,internalErrorCode:e.internalErrorCode,hHD:e.hHD});}
 const base:Base<P>={parameter,profile:raw.profile,deviceHandle:raw.deviceHandle,accessor:raw.accessor as OpenHapticsAccessor<P>,errors,errorsComplete:raw.errorsComplete,raw};
 if(!raw.errorsComplete||errors.length)return {...base,kind:raw.errorsComplete?'error':'incomplete'} as OpenHapticsReadReceipt<P>;
 const values=raw.values;
 if(spec.kind==='bytes'){
  if(!(values instanceof Uint8Array))return fail('format');if(values.length>1024)return fail('capacity');
  return {...base,kind:'success',values} as OpenHapticsReadReceipt<P>;
 }
 if(!vector(values)||!(spec.lengths as readonly number[]).includes(values.length))return fail('format');
 const normalized:(number|bigint)[]=[];
 for(let i=0;i<values.length;i++){
  if(!own(values,i))return fail('format');const v=values[i];
  if(spec.kind==='long'){
   if(typeof v!=='bigint'&&!(typeof v==='number'&&Number.isSafeInteger(v)))return fail('format');
   const n=BigInt(v),bits=raw.profile==='windows-3.5.0-x64'?32n:64n;
   if(n<-(1n<<(bits-1n))||n>(1n<<(bits-1n))-1n)return fail('format');normalized.push(n);
  }else{
   if(typeof v!=='number'||!Number.isFinite(v))return fail('format');
   if(spec.kind==='int32'&&!inRange(v,-2147483648,2147483647)||spec.kind==='boolean-byte'&&!inRange(v,0,255)||raw.accessor==='hdGetFloatv'&&!Number.isFinite(Math.fround(v)))return fail('format');
   normalized.push(v);
  }
 }
 return {...base,kind:'success',values:normalized} as unknown as OpenHapticsReadReceipt<P>;
}
