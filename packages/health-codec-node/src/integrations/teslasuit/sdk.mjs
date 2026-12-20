import {isMainThread} from 'node:worker_threads';
import {isAbsolute} from 'node:path';
import {realpath,stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {importNodeBackend} from '../../backends/load.mjs';
import {teslasuitNativeFunctions} from 'health-codec/local/teslasuit/catalog';
import {teslasuitEstimatedAbi} from './abi.mjs';
import {rememberBinding} from './binding-state.mjs';
export {teslasuitEstimatedAbi} from './abi.mjs';
export class TeslasuitSdkError extends Error{
 constructor(code){super('Teslasuit experimental SDK: '+code);this.name='TeslasuitSdkError';this.code=code;}
}
const fail=code=>{throw new TeslasuitSdkError(code);};
// Deliberately retained until process exit. Unloading with outstanding native handles/callbacks is not a cleanup guarantee.
const loaded=new Map(),definitions=new WeakMap();
const opaque=new Set(['TsMapping2dBoneContent','TsMapping2dBone','TsMapping2d','TsLayout2d','TsMocapSkeleton','TsMocapSensorSkeleton','TsForceFeedbackPositionContainer','TsEmgData','TsHrvData','TsPpgData','TsRawPpgData','TsBiaData','TsCurrentFeedbackData']);
const primitive={void:'void',bool:'bool',int:'int32_t',float:'float',uint8_t:'uint8_t',uint32_t:'uint32_t',uint64_t:'uint64_t',int64_t:'int64_t',TsStatusCode:'int32_t',TsAssetType:'uint32_t',TsMapping2dVersion:'uint8_t',TsLayout2dType:'uint8_t',TsLayout2dElementType:'uint8_t',TsBone2dSide:'uint8_t',TsHapticParamType:'uint32_t',TsHapticParamValue:'uint64_t',TsBoneIndex:'int32_t',TsBiomechanicalIndex:'int32_t',TsProductType:'int32_t',TsDeviceSide:'int32_t',TsDeviceEvent:'int32_t',TsDeviceEventPolicy:'int32_t',TsForceFeedbackLockDirection:'int32_t'};
function fields(input){
 if(!input||typeof input!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(input)))fail('input');
 const out=Object.create(null);for(const key of Reflect.ownKeys(input)){const d=Object.getOwnPropertyDescriptor(input,key);if(typeof key!=='string'||!['libraryPath','librarySha256','abiProfile'].includes(key)||!d.enumerable||!('value'in d))fail('input');out[key]=d.value;}return out;
}
function cType(type,names){
 const t=type.replace(/\bconst\b/g,'').replace(/\s+/g,' ').trim();
 // Pointers stay addresses:never let the FFI implicitly decode a native char* or marshal an unowned JS callback.
 if(t.includes('*')||opaque.has(t)||t.endsWith('Callback'))return'void*';
 if(names[t])return names[t];if(primitive[t])return primitive[t];return fail('declaration');
}
function nativeTypes(ffi){
 if(definitions.has(ffi))return definitions.get(ffi);
 const names=Object.create(null);
 for(const[name,layout]of Object.entries(teslasuitEstimatedAbi.layouts)){
  const fields=Object.create(null);for(const[key,member]of Object.entries(layout.fields))fields[key]=member.cType==='uint8_t[16]'?ffi.array('uint8_t',16):cType(member.cType,names);
  const nativeName='HealthCodecTeslasuitEstimated_'+name;
  ffi.struct(nativeName,fields);names[name]=nativeName;
  if(ffi.sizeof(nativeName)!==layout.size||ffi.alignof(nativeName)!==layout.alignment)fail('layout');
  for(const[key,member]of Object.entries(layout.fields))if(ffi.offsetof(nativeName,key)!==member.offset)fail('layout');
 }
 const value=Object.freeze(names);definitions.set(ffi,value);return value;
}
function argument(type,value,names){
 const record=teslasuitEstimatedAbi.layouts[type.replace(/\bconst\b/g,'').trim()];
 if(record){
  if(!value||typeof value!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(value)))fail('input');
  const keys=Reflect.ownKeys(value),expected=Object.keys(record.fields);if(keys.length!==expected.length||keys.some(k=>typeof k!=='string'||!Object.hasOwn(record.fields,k)))fail('input');
  const copy=Object.create(null);
  for(const[key,field]of Object.entries(record.fields)){
   const d=Object.getOwnPropertyDescriptor(value,key);if(!d?.enumerable||!('value'in d))fail('input');
   if(field.cType==='uint8_t[16]'){
    if(!(d.value instanceof Uint8Array)||d.value.length!==16)fail('input');copy[key]=Uint8Array.from(d.value);
   }else copy[key]=argument(field.cType,d.value,names);
  }
  return copy;
 }
 const t=cType(type,names);
 if(t==='void*'){if(typeof value!=='bigint'||value<0n||value>18446744073709551615n)fail('input');}
 else if(t==='uint64_t'||t==='int64_t'){
  if(typeof value!=='bigint'||value<(t==='uint64_t'?0n:-9223372036854775808n)||value>(t==='uint64_t'?18446744073709551615n:9223372036854775807n))fail('input');
 }else if(t==='bool'){if(typeof value!=='boolean')fail('input');}
 else if(t==='float'){if(typeof value!=='number'||!Number.isFinite(value)||!Number.isFinite(Math.fround(value)))fail('input');}
 else if(['uint8_t','uint32_t','int32_t'].includes(t)){
  if(!Number.isInteger(value)||value<(t==='int32_t'?-2147483648:0)||value>(t==='uint8_t'?255:t==='uint32_t'?4294967295:2147483647))fail('input');
 }else fail('declaration');
 return value;
}
/** Explicit experimental loader for a dedicated forked Node process. No native/optional dependency loads on import.
 * The selected ABI is an estimate;host-owned native memory,callbacks,SDK lifecycle and calibrated output remain caller responsibilities.
 */
export async function loadTeslasuitSdk(options){
 const o=fields(options);
 if(o.abiProfile!=='estimated-windows-x64'||typeof o.libraryPath!=='string'||!isAbsolute(o.libraryPath)||o.libraryPath.includes('\0')||typeof o.librarySha256!=='string'||!/^([a-f0-9]{64})$/i.test(o.librarySha256))fail('input');
 if(process.platform!=='win32'||process.arch!=='x64')fail('platform');
 if(!isMainThread||typeof process.send!=='function'||!process.connected)fail('isolation');
 let path;try{path=await realpath(o.libraryPath);const info=await stat(path);if(!info.isFile()||info.size<1||info.size>268435456)fail('input');}catch(error){if(error instanceof TeslasuitSdkError)throw error;fail('library');}
 const hash=createHash('sha256');try{for await(const chunk of createReadStream(path))hash.update(chunk);}catch{fail('library');}
 const digest=hash.digest('hex');if(digest!==o.librarySha256.toLowerCase())fail('hash');
 const key=path.toLowerCase()+'\0'+digest;if(loaded.has(key))return loaded.get(key);
 // Reserve before optional import/load so parallel calls cannot instantiate a second SDK library binding.
 let nativeLoaded=false;
 const pending=Promise.resolve().then(async()=>{
  const module=await importNodeBackend('native-ffi'),ffi=module.default??module,names=nativeTypes(ffi);
  let library;try{library=ffi.load(path);nativeLoaded=true;}catch{fail('load');}
  const api=Object.create(null),asyncApi=Object.create(null);
  // Retain even a partially bound library. DllMain or future callback ownership is not safely reversed by an automatic unload.
  const retained={library};retainedLibraries.add(retained);
  try{
   for(const[name,declaration]of Object.entries(teslasuitNativeFunctions)){
    const fn=library.func(name,cType(declaration.returnType,names),declaration.parameters.map(p=>cType(p.type,names)));
    const argsFor=args=>{
     if(args.length!==declaration.parameters.length)fail('input');
     return args.map((v,i)=>argument(declaration.parameters[i].type,v,names));
    };
    const result=value=>cType(declaration.returnType,names)==='void*'?(value===null?0n:value):value;
    api[name]=(...args)=>{
     return result(fn(...argsFor(args)));
    };
    // SDK registration/start/stop may wait for a callback thread. Keep the JS event loop available.
    asyncApi[name]=args=>{const nativeArgs=argsFor(args);return new Promise((resolve,reject)=>fn.async(...nativeArgs,(error,value)=>error?reject(error):resolve(result(value))));};
   }
  }catch(error){if(error instanceof TeslasuitSdkError)throw error;fail('symbols');}
  return rememberBinding(Object.freeze({api:Object.freeze(api),types:names,abi:teslasuitEstimatedAbi,librarySha256:digest,vendorValidated:false,nativeFunctionCount:Object.keys(api).length}),ffi,Object.freeze(asyncApi));
 });
 // A partially bound DLL stays retained;cache that failure too so retries cannot accumulate native loads.
 loaded.set(key,pending);try{return await pending;}catch(error){if(!nativeLoaded)loaded.delete(key);throw error;}
}
const retainedLibraries=new Set();
