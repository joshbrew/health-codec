import {isAbsolute} from 'node:path';
import {decodeTeslasuitRecord} from 'health-codec/local/teslasuit';
import {prepareStreamOptions} from './stream-config.mjs';
export class TeslasuitHostError extends Error{
 constructor(code,getter,nativeStatus){super('Teslasuit experimental owner: '+code);this.name='TeslasuitHostError';this.code=code;if(getter!==undefined)this.getter=getter;if(nativeStatus!==undefined)this.nativeStatus=nativeStatus;}
}
export const fail=(...args)=>{throw new TeslasuitHostError(...args);};
export function own(value,keys){
 if(!value||typeof value!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(value)))fail('input');
 const out=Object.create(null);for(const key of Reflect.ownKeys(value)){const d=Object.getOwnPropertyDescriptor(value,key);if(typeof key!=='string'||!keys.includes(key)||!d.enumerable||!('value'in d))fail('input');out[key]=d.value;}return out;
}
export function integer(v,min,max){if(!Number.isSafeInteger(v)||v<min||v>max)fail('input');return v;}
export const token=v=>typeof v==='string'&&v.length>0&&v.length<=256&&!/[\x00-\x1f\x7f]/.test(v)&&Buffer.from(v).toString('utf8')===v;
export const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
export function normalizeHostOptions(input){
 const o=own(input,['exclusiveInitializationStatuses','initializedOutputStatuses','successfulCommandStatuses','dataDirectory','selection','streamLimits','maxDevices','maxStringBytes','maxQueuedDeviceEvents','onDiagnostic']);
 if(o.dataDirectory!==undefined&&(typeof o.dataDirectory!=='string'||!isAbsolute(o.dataDirectory)||o.dataDirectory.includes('\0')||Buffer.byteLength(o.dataDirectory)>4096||Buffer.from(o.dataDirectory).toString('utf8')!==o.dataDirectory))fail('input');
 if(o.onDiagnostic!==undefined&&typeof o.onDiagnostic!=='function')fail('input');
 // Reuse the stream entry's canonical option validation without allocating memory or calling native code.
 let prepared,initialization;
 try{
  prepared=prepareStreamOptions({device:1n,streams:{ppg:'attached'},selection:o.selection,limits:o.streamLimits,initializedOutputStatuses:o.initializedOutputStatuses,successfulCommandStatuses:o.successfulCommandStatuses,onFrame(){}});
  initialization=prepareStreamOptions({device:1n,streams:{ppg:'attached'},initializedOutputStatuses:o.exclusiveInitializationStatuses,successfulCommandStatuses:o.successfulCommandStatuses,onFrame(){}}).initializedOutputStatuses;
 }catch{fail('input');}
 return Object.freeze({...o,selectionKeys:Object.freeze(Object.keys(o.selection??{})),selection:prepared.selection,streamLimits:prepared.limits,initializedOutputStatuses:prepared.initializedOutputStatuses,successfulCommandStatuses:prepared.successfulCommandStatuses,exclusiveInitializationStatuses:initialization,maxDevices:integer(o.maxDevices??64,1,4096),maxStringBytes:integer(o.maxStringBytes??256,1,65536),maxQueuedDeviceEvents:integer(o.maxQueuedDeviceEvents??8,1,256)});
}
export function checkedHostRequest(input,config){
 const r=own(input,['sourceId','selection','expectedSdkVersion','streams']),s=own(r.selection,['device','productType','deviceSide','serial']);
 if(!token(r.sourceId)||![1,2].includes(s.productType)||![0,1,2].includes(s.deviceSide)||(s.serial!==undefined&&!token(s.serial)))fail('input');
 let device,version,prepared;
 try{
  device=decodeTeslasuitRecord('TsDevice',s.device).data;version=decodeTeslasuitRecord('TsVersion',r.expectedSdkVersion).data;
  for(const[k,keys]of Object.entries({mocapSensors:['mocapSensorIndexes'],mocapSkeleton:['skeletonBoneIndexes','biomechanicalIndexes'],forcePositions:['forceJointIndexes'],emg:['emgChannelIndexesByNode']}))if(r.streams&&Object.hasOwn(r.streams,k)&&keys.some(key=>!config.selectionKeys.includes(key)))fail('input');
  prepared=prepareStreamOptions({device:1n,streams:r.streams,selection:config.selection,limits:config.streamLimits,initializedOutputStatuses:config.initializedOutputStatuses,successfulCommandStatuses:config.successfulCommandStatuses,onFrame(){}});
 }catch{fail('input');}
 return Object.freeze({sourceId:r.sourceId,selection:Object.freeze({...s,device}),expectedSdkVersion:version,streams:prepared.streams});
}
