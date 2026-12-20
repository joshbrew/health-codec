import {openHapticsReads} from 'health-codec/local/openhaptics';
import {nativeObject,nativeList,nativePath,nativeInteger} from '../../transports/process/native-validation.mjs';
export class OpenHapticsHostError extends Error{constructor(code){super(`OpenHaptics host: ${code}`);this.name='OpenHapticsHostError';this.code=code;}}
const E=OpenHapticsHostError;
export function snapshotOpenHapticsOptions(input){
 const o=nativeObject(input,['pythonExecutable','bridgeLibraryPath','libraryPath','profile','selection','mode','reads','timeoutMs','closeTimeoutMs','leaseMs','signal'],E,true);
 if(o.mode!=='stopped-scheduler-monitor'||!['windows-3.5.0-x64','linux-3.4-0-amd64'].includes(o.profile)||(o.signal!==undefined&&!(o.signal instanceof AbortSignal)))throw new E('input');
 const s=nativeObject(o.selection,['configName','serialNumber'],E);
 if(s.serialNumber instanceof Uint8Array&&Reflect.ownKeys(s.serialNumber).some(k=>typeof k!=='string'||!/^(0|[1-9]\d*)$/.test(k)))throw new E('input');
 if(typeof s.configName!=='string'||!s.configName.length||Buffer.byteLength(s.configName)>1024||/[\x00-\x1f\x7f]/.test(s.configName)||!(s.serialNumber instanceof Uint8Array)||Object.getPrototypeOf(s.serialNumber)!==Uint8Array.prototype||s.serialNumber.length<1||s.serialNumber.length>1024)throw new E('input');
 const reads=nativeList(o.reads??[{parameter:'HD_CURRENT_POSITION',accessor:'hdGetDoublev',count:3}],1,49,E).map(value=>{
  const row=nativeObject(value,['parameter','accessor','count'],E);if(typeof row.parameter!=='string'||typeof row.accessor!=='string')throw new E('input');
  const spec=Object.hasOwn(openHapticsReads,row.parameter)?openHapticsReads[row.parameter]:undefined;
  if(!spec||!spec.accessors.includes(row.accessor)||spec.profiles&&!spec.profiles.includes(o.profile)||!Number.isInteger(row.count)||(spec.kind==='bytes'?row.count!==0:!spec.lengths.includes(row.count)))throw new E('input');
  return Object.freeze({...row});
 });
 if(new Set(reads.map(r=>r.parameter)).size!==reads.length)throw new E('input');
 return Object.freeze({pythonExecutable:nativePath(o.pythonExecutable,E),bridgeLibraryPath:nativePath(o.bridgeLibraryPath,E),libraryPath:nativePath(o.libraryPath,E),profile:o.profile,mode:o.mode,selection:Object.freeze({configName:s.configName,serialNumber:new Uint8Array(s.serialNumber)}),reads:Object.freeze(reads),timeoutMs:nativeInteger(o.timeoutMs??10000,100,300000,E),closeTimeoutMs:nativeInteger(o.closeTimeoutMs??2000,1,30000,E),leaseMs:nativeInteger(o.leaseMs??60000,1000,300000,E),signal:o.signal});
}
export function readParameters(value,selected){
 const list=nativeList(value,1,49,E);
 if(new Set(list).size!==list.length||list.some(p=>typeof p!=='string'||!Object.hasOwn(openHapticsReads,p)))throw new E('input');
 if(list.some(p=>!selected.includes(p)))throw new E('unsupported');
 return list;
}
