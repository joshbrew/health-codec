import {hapticsFields} from '../../local/haptics-request.js';
import {snapshotNativeRecord} from '../../local/native-record.js';
import {parseBoundedJson} from '../../files/json.js';
import {utf8Length} from '../../files/binary.js';
import type {HaplyDecodeOptions,HaplyRawMessage,HaplyJson} from './types.js';

import {HaplyError} from './error.js';
export {HaplyError} from './error.js';
export const fail=(code:'input'|'format'|'capacity'|'unsupported'):never=>{throw new HaplyError(code);};
export const fields=(v:unknown,keys:readonly string[])=>hapticsFields(v,keys,()=>new HaplyError('input'));
const bound=(v:unknown,d:number,max:number)=>{const n=v===undefined?d:v;return typeof n==='number'&&Number.isSafeInteger(n)&&n>=1&&n<=max?n:fail('input');};
export function limits(input:HaplyDecodeOptions={}){
  const o=fields(input,['maxBytes','maxValues','maxDepth','maxValidationSteps']);
  return {maxBytes:bound(o.maxBytes,1048576,16777216),maxValues:bound(o.maxValues,65536,1048576),maxDepth:bound(o.maxDepth,32,128),maxValidationSteps:bound(o.maxValidationSteps,1048576,16777216)};
}
export type Limits=ReturnType<typeof limits>;
const prototype=Object.getPrototypeOf(Uint8Array.prototype),intrinsic=(key:string|symbol)=>Object.getOwnPropertyDescriptor(prototype,key)!.get!;
const tag=intrinsic(Symbol.toStringTag),bufferOf=intrinsic('buffer'),offsetOf=intrinsic('byteOffset'),sizeOf=intrinsic('byteLength');
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
export function readMessage(input:string|Uint8Array,o:Limits):HaplyRawMessage {
  let bytes:Uint8Array,text:string;
  if(typeof input==='string'){
    let size:number;try{size=utf8Length(input);}catch{return fail('format');}
    if(size>o.maxBytes)return fail('capacity');bytes=encoder.encode(input);text=input;
  }else{
    try{
      if(tag.call(input)!=='Uint8Array')return fail('input');const buffer=bufferOf.call(input);
      if(!(buffer instanceof ArrayBuffer))return fail('input');const size=sizeOf.call(input);
      if(size>o.maxBytes)return fail('capacity');bytes=new Uint8Array(new Uint8Array(buffer,offsetOf.call(input),size));text=decoder.decode(bytes);
    }catch(e){if(e instanceof HaplyError)throw e;return fail('format');}
  }
  const packet=parseBoundedJson(text,o.maxValues,o.maxDepth,code=>new HaplyError(code));
  return Object.freeze({bytes,text,packet});
}
/** Defensive own-data snapshot;never executes input getters,toJSON,iterators or constructors. */
export function ownJson(input:unknown,o:Limits):HaplyJson {
  const value=snapshotNativeRecord(input,{maxBytes:o.maxBytes*8,maxValues:o.maxValues,maxDepth:o.maxDepth,maxArray:o.maxValues},fail).value;
  function json(v:unknown):void{
    if(v===null||typeof v==='string'||typeof v==='boolean')return;
    if(typeof v==='number'){if(!Number.isFinite(v)||Number.isInteger(v)&&!Number.isSafeInteger(v))fail('format');return;}
    if(!v||typeof v!=='object'||ArrayBuffer.isView(v))return fail('format');
    for(const item of Object.values(v))json(item);
  }
  json(value);return value as HaplyJson;
}
/** Native JSON spelling preserves negative zero;wire size is checked independently of copied heap estimates. */
export function stringify(value:HaplyJson,o:Limits):string {
  function encode(v:HaplyJson):string{
    if(v===null)return 'null';if(typeof v==='number')return Object.is(v,-0)?'-0':String(v);
    if(typeof v==='string'||typeof v==='boolean')return JSON.stringify(v);
    if(Array.isArray(v))return '['+v.map(encode).join(',')+']';
    return '{'+Object.entries(v).map(([k,x])=>JSON.stringify(k)+':'+encode(x)).join(',')+'}';
  }
  const text=encode(value);if(utf8Length(text)>o.maxBytes)return fail('capacity');return text;
}
export function object(v:unknown):Record<string,unknown>{return v!==null&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:fail('format');}
export function identifier(v:unknown):string {return typeof v==='string'&&v.length>0&&v.length<=1024&&!/[\x00-\x1f\x7f]/.test(v)?v:fail('format');}
