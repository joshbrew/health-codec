import {fields,mac,protocol} from './options.js';
import {SensoError} from './error.js';
import type {SensoCommand,SensoCommandOptions,SensoEncodedCommand,SensoProtocol} from './types.js';
const bad=():never=>{throw new SensoError('input');},encoder=new TextEncoder(),fingers=['thumb','index','middle','third','little'];
function integer(v:unknown,min:number,max:number){if(typeof v!=='number'||!Number.isSafeInteger(v)||v<min||v>max)return bad();return v;}
function motor(v:unknown,dk3:boolean){if(typeof v==='number'){integer(v,0,dk3?6:4);return v;}if(typeof v!=='string'||![...fingers,...(dk3?['wrist']:[])].includes(v))return bad();return v;}
function effect(v:unknown){if(typeof v==='number')return integer(v,0,Number.MAX_SAFE_INTEGER);if(typeof v!=='string'||v.length>256||!/^\d+(?: +\d+){0,7}$/.test(v))return bad();return v;}
// All objects passed here were rebuilt from own-data fields. Original numeric negative zero survives JSON encoding.
function json(v:unknown):string{
 if(typeof v==='number')return Object.is(v,-0)?'-0':String(v);
 if(typeof v==='string')return JSON.stringify(v);
 return '{'+Object.entries(v as Record<string,unknown>).map(([k,x])=>JSON.stringify(k)+':'+json(x)).join(',')+'}';
}
/** Encode only the selected source command set. This is a pure toolbox,not permission to actuate or change a connection.
 * TCP gets one trailing LF;UDP gets exactly one JSON object. No automatic ping,setup,calibration or stop code is invented.
 */
export function encodeSensoCommand<const P extends SensoProtocol>(request:SensoCommand<P>,options:SensoCommandOptions<P>):SensoEncodedCommand<P>{
 const o=fields(options,['protocol','transport']),p=protocol(o.protocol);if(o.transport!=='tcp'&&o.transport!=='udp')return bad();
 const first=fields(request,['type','dst','data','param','value']),type=first.type;let value:Record<string,unknown>,scope:SensoEncodedCommand['scope'];
 if(p==='driver'){
  if(type==='vibration'){
   const r=fields(request,['type','dst','data']);if(!mac(r.dst))return bad();const d=fields(r.data,['type','dur','str']);
   value={dst:r.dst,type,data:{type:motor(d.type,false),dur:integer(d.dur,0,65536),str:integer(d.str,0,10)}};scope='output';
  }else if(type==='orientation'){
   const r=fields(request,['type','data']),d=fields(r.data,['type','yaw']);if(d.type!=='hmd'||typeof d.yaw!=='number'||!Number.isFinite(d.yaw))return bad();value={type,data:{type:'hmd',yaw:d.yaw}};scope='orientation';
  }else return bad();
 }else{
  if(['adapters','scan','connect','disconnect','ping'].includes(type as string)){
   fields(request,['type']);value={type};scope=type==='scan'||type==='adapters'||type==='ping'?'query':'connection';
  }else if(type==='configure'){
   const r=fields(request,['type','param','value']);if(r.param==='mac'){if(!mac(r.value))return bad();value={type,param:r.param,value:r.value};}
   else if(r.param==='left'||r.param==='right'){if(Object.hasOwn(r,'value')&&r.value!=='1')return bad();value={type,param:r.param,...(Object.hasOwn(r,'value')?{value:r.value}:{})};}
   else return bad();scope='configuration';
  }else if(type==='vibration'){
   const r=fields(request,['type','data']),d=fields(r.data,['type','code']);value={type,data:{type:motor(d.type,true),code:effect(d.code)}};scope='output';
  }else return bad();
 }
 const text=json(value)+(o.transport==='tcp'?'\n':'');return Object.freeze({protocol:p as P,transport:o.transport,text,bytes:encoder.encode(text),scope});
}
