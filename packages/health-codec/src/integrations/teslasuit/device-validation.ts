import {hapticsFields} from '../../local/haptics-request.js';
import {snapshotNativeRecord} from '../../local/native-record.js';
import {checkedTeslasuitValue,teslasuitStatusBits} from './reader.js';
import {utf8Length} from '../../files/binary.js';
import type {TeslasuitSelection,TeslasuitStreams,TeslasuitStream,TeslasuitSubsystem,TeslasuitStreamMode} from './device-types.js';
export class TeslasuitDeviceError extends Error {
  constructor(readonly code:'input'|'identity'|'format'|'capacity'|'source'|'closed'|'aborted'|'busy'|'ownership'){super(`Teslasuit device: ${code}`);this.name='TeslasuitDeviceError';}
}
export const fail=(code:TeslasuitDeviceError['code']):never=>{throw new TeslasuitDeviceError(code);};
export const fields=(v:unknown,keys:readonly string[])=>hapticsFields(v,keys,()=>new TeslasuitDeviceError('input'));
export function text(v:unknown):v is string{if(typeof v!=='string'||!v.length||v.length>256||/[\x00-\x1f\x7f]/.test(v))return false;try{utf8Length(v);return true;}catch{return false;}}
/** Capture data methods,including class prototype methods,without evaluating accessors. */
export function method(input:unknown,key:string):Function|undefined{
  for(let p=input,depth=0;p&&typeof p==='object'&&depth<8;p=Object.getPrototypeOf(p),depth++){const d=Object.getOwnPropertyDescriptor(p,key);if(d)return'value'in d&&typeof d.value==='function'?d.value:undefined;}
  return undefined;
}
export function object(v:unknown){if(!v||typeof v!=='object'||Array.isArray(v)||ArrayBuffer.isView(v))return fail('format');return v as Record<string,unknown>;}
export const small=(v:unknown)=>snapshotNativeRecord(v,{maxBytes:65536,maxValues:4096,maxDepth:12,maxArray:256},fail).value;
export function integer(v:unknown,min:number,max:number):number{if(!Number.isInteger(v)||(v as number)<min||(v as number)>max)return fail('format');return v as number;}
const u8=(v:unknown)=>integer(v,0,255),u32=(v:unknown)=>integer(v,0,4294967295),i32=(v:unknown)=>integer(v,-2147483648,2147483647);
const f32=(v:unknown)=>{if(typeof v!=='number')return fail('format');return v;};
const bool=(v:unknown)=>{if(typeof v!=='boolean')return fail('format');return v;};
const u64=(v:unknown)=>{if(typeof v!=='bigint'||v<0n||v>18446744073709551615n)return fail('format');return v;};
const typed=<T>(Type:{new(...args:never[]):T})=>(v:unknown):T=>{if(!(v instanceof Type))return fail('format');return v;};
const group={mocapSensors:'mocap',mocapSkeleton:'mocap',ppg:'ppg',hrv:'ppg',rawPpg:'rawPpg',emg:'emg',bia:'bia',currentFeedback:'currentFeedback',forcePositions:'forcePositions'} as const;
export const streamNames=Object.keys(group) as TeslasuitStream[];
export function streams(input:unknown):TeslasuitStreams{
  const r=fields(input,streamNames);if(!Object.keys(r).length)return fail('input');
  for(const[k,v]of Object.entries(r))if((v!=='owned'&&v!=='attached')||(k==='bia'&&v!=='attached'))return fail('input');
  for(const[a,b]of [['mocapSensors','mocapSkeleton'],['ppg','hrv']])if(r[a]!==undefined&&r[b]!==undefined&&r[a]!==r[b])return fail('input');
  return Object.freeze(r) as TeslasuitStreams;
}
export function subsystemModes(s:TeslasuitStreams){return new Map(Object.entries(s).map(([k,v])=>[group[k as TeslasuitStream],v])) as Map<TeslasuitSubsystem,TeslasuitStreamMode>;}
export function sameStreams(a:unknown,b:TeslasuitStreams){let o:TeslasuitStreams;try{o=streams(a);}catch{return fail('identity');}if(Object.keys(o).length!==Object.keys(b).length||Object.keys(b).some(k=>o[k as TeslasuitStream]!==b[k as TeslasuitStream]))return fail('identity');}
export function sameDevice(a:unknown,b:TeslasuitSelection['device']){
  const d=checkedTeslasuitValue('TsDevice',a);if(d.uuid.some((v,i)=>v!==b.uuid[i]))return fail('identity');
}
export function selection(input:unknown):TeslasuitSelection{
  const s=fields(small(input),['device','productType','deviceSide','serial']);checkedTeslasuitValue('TsDevice',s.device);
  if(![1,2].includes(s.productType as number)||![0,1,2].includes(s.deviceSide as number)||(s.serial!==undefined&&!text(s.serial)))return fail('input');
  return Object.freeze(s) as unknown as TeslasuitSelection;
}
export function sameVersion(a:unknown,b:unknown){const x=checkedTeslasuitValue('TsVersion',a),y=checkedTeslasuitValue('TsVersion',b);if(['major','minor','patch','build'].some(k=>x[k as keyof typeof x]!==y[k as keyof typeof y]))return fail('identity');}
/** Native output availability is explicit;good-family codes do not alone validate output memory. */
function result<T>(input:unknown,validate:(v:unknown)=>T):T|undefined{
  const r=object(input);if(!Object.hasOwn(r,'value')||typeof r.status!=='number'||typeof r.available!=='boolean')return fail('format');
  const bits=teslasuitStatusBits(r.status);
  if(!r.available){if(r.value!==null)return fail('format');return;}
  if(bits>=2147483648)return fail('format');return validate(r.value);
}
function rows(v:unknown,key:string,index:(v:unknown)=>number,unique=true):Record<string,unknown>[] {
  if(!Array.isArray(v))return fail('format');const seen=new Set<number>();
  for(const value of v){const r=object(value),id=index(r[key]);if(unique&&seen.has(id))return fail('format');seen.add(id);}
  return v as Record<string,unknown>[];
}
function ids<T extends Uint8Array|Uint32Array>(Type:{new(...args:never[]):T}){return(v:unknown)=>{const a=typed(Type)(v);if(new Set(a).size!==a.length)return fail('format');return a;};}
const ids8=ids(Uint8Array),ids32=ids(Uint32Array);
function count(n:number|bigint|undefined,length:number){if(n!==undefined&&BigInt(n)!==BigInt(length))fail('format');}
function enumeration<T extends Uint8Array|Uint32Array>(n:number|bigint|undefined,indexes:T|undefined,list:Record<string,unknown>[],key:string){
  if(indexes===undefined){if(list.length)fail('format');return;}
  count(n,indexes.length);if(list.length!==indexes.length||list.some((r,i)=>r[key]!==indexes[i]))fail('format');
}
function arrayResult<T extends BigInt64Array|BigUint64Array>(input:unknown,Type:{new(...args:never[]):T},size:bigint|undefined){
  const a=result(input,typed(Type));if(a!==undefined){if(size===undefined)return fail('format');count(size,a.length);}
}
/** Validate an already-owned complete callback envelope subtree. No allocation/copy of sample buffers here. */
export function streamData(kind:TeslasuitStream,input:unknown):void{
  const d=object(input);
  if(kind==='mocapSensors'){
    for(const r of rows(d.sensors,'index',i32))result(r.sensor,v=>checkedTeslasuitValue('TsMocapSensor',v));
  }else if(kind==='mocapSkeleton'){
    for(const r of rows(d.bones,'index',i32))result(r.bone,v=>checkedTeslasuitValue('TsMocapBone',v));
    for(const r of rows(d.biomechanical_angles,'index',i32))result(r.angle,f32);
    result(d.foot_contacts,v=>{const f=object(v);i32(f.left_foot);i32(f.right_foot);return f;});
  }else if(kind==='ppg'||kind==='rawPpg'||kind==='emg'){
    const n=result(d.number_of_nodes,u8),indexes=result(d.node_indexes,ids8),list=rows(d.nodes,'node_index',u8);enumeration(n,indexes,list,'node_index');
    if(kind==='emg')result(d.options,v=>checkedTeslasuitValue('TsEmgOptions',v));
    for(const r of list){
      if(kind==='ppg'){result(r.heart_rate,u32);result(r.is_heart_rate_valid,bool);result(r.timestamp,u64);}
      else if(kind==='rawPpg'){
        const size=result(r.data_size,u64);for(const key of ['infrared_data','red_data','blue_data','green_data'])arrayResult(r[key],BigUint64Array,size);result(r.timestamp,u64);
      }else{
        const channels=rows(r.channels,'channel_index',u32),num=result(r.number_of_channels,u64);if(num===undefined&&channels.length)return fail('format');count(num,channels.length);
        const size=result(r.channel_data_size,u64);for(const c of channels)arrayResult(c.channel_data,BigInt64Array,size);
        arrayResult(r.timestamps,BigUint64Array,result(r.number_of_timestamps,u64));
      }
    }
  }else if(kind==='hrv')result(d.hrv,v=>checkedTeslasuitValue('TsHrv',v));
  else if(kind==='bia'){
    const channels=rows(d.channels,'channel_index',u32);enumeration(result(d.number_of_channels,u64),result(d.channels_indexes,ids32),channels,'channel_index');
    for(const c of channels){
      const values=rows(c.measurements,'frequency_value',u32,false);enumeration(result(c.number_of_frequencies,u64),result(c.frequencies,typed(Uint32Array)),values,'frequency_value');
      for(const v of values)result(v.complex_value,x=>checkedTeslasuitValue('TsComplex',x));
    }
  }else if(kind==='currentFeedback'){
    const nodes=rows(d.nodes,'node_index',u8);enumeration(result(d.number_of_nodes,u64),result(d.nodes_indexes,ids8),nodes,'node_index');
    for(const n of nodes){const channels=rows(n.channels,'channel_index',u32);enumeration(result(n.number_of_channels,u64),result(n.channels_indexes,ids32),channels,'channel_index');for(const c of channels)result(c.channel_value,u32);}
  }else if(kind==='forcePositions')for(const r of rows(d.joints,'index',i32)){result(r.flexion_angle,f32);result(r.abduction_angle,f32);}
  else fail('format');
}
