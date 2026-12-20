import {fileURLToPath} from 'node:url';
import {decodeNovintFalconFrame,encodeNovintFalconCommand} from 'health-codec/local/novint-falcon';
import {openWireProcess} from '../../transports/process/wire-process.mjs';
import {trackNativeSession,untrackNativeSession} from '../../native/lifecycle.mjs';
import {snapshotNovintFalconOptions,NovintFalconHostError as E} from './options.mjs';
import {usbMetadata,usbReading,usbInfo,usbConfiguration,usbClose} from './libusb-contract.mjs';
export {NovintFalconHostError} from './options.mjs';
const leases=new Set(),ZERO=encodeNovintFalconCommand({motorCommands:[0,0,0]}),DESCRIPTION=new TextEncoder().encode('FALCON HAPTIC');
const u32=n=>Number.isInteger(n)&&n>=0&&n<=4294967295;
const same=(a,b)=>a instanceof Uint8Array&&b instanceof Uint8Array&&a.length===b.length&&a.every((n,i)=>n===b[i]);
function info(value,serial){
 if(!value||value.nativeStatus!==0||!u32(value.type)||value.id!==0x0403cb48||!same(value.serialNumber,serial)||!same(value.description,DESCRIPTION))throw new E('ownership');
 return value;
}
function reading(value,sequence){
 if(!value||value.exchange!==sequence||value.firmwareIdentityVerified!==false||!same(value.command,ZERO)||!Array.isArray(value.frames)||value.frames.length<1||value.frames.length>256||!Array.isArray(value.chunks)||value.chunks.length<1||value.chunks.length>256)throw new E('format');
 const frames=value.frames.map(bytes=>decodeNovintFalconFrame(bytes)),n=value.native;
 if(!n||n.writeStatus!==0||n.writeBytes!==16||n.readStatus!==0||!Number.isInteger(n.readCalls)||n.readCalls<1||n.readCalls>256||!Number.isInteger(n.polls)||n.polls<1||n.polls>100000||n.bytesRead!==frames.length*16)throw new E('format');
 let length=0;for(const chunk of value.chunks){if(!(chunk instanceof Uint8Array)||!chunk.length||chunk.length>4096)throw new E('format');length+=chunk.length;}
 if(length!==n.bytesRead||length>4096)throw new E('format');
 let offset=0;for(const chunk of value.chunks)for(const byte of chunk){if(byte!==frames[Math.floor(offset/16)].raw[offset%16])throw new E('format');offset++;}
 return Object.freeze({exchange:sequence,frames:Object.freeze(frames),raw:value});
}
/** Explicit optional native process. No library/interpreter load at import time. */
export function createNovintFalcon(input){
 const o=snapshotNovintFalconOptions(input);if(o.signal?.aborted)throw new E('aborted');
 const usb=o.backend==='libusb-1.0',key=usb?'usb:'+o.selection.busNumber+':'+Buffer.from(o.selection.portNumbers).toString('hex'):Buffer.from(o.selection.serialNumber).toString('hex');if(leases.has(key))throw new E('ownership');leases.add(key);
 let pipe,metadata,released=false,noProcessStarted=false,resolveExit,sequence=1;
 const exited=new Promise(r=>{resolveExit=r;}),tracked={close};
 try{pipe=openWireProcess({executable:o.pythonExecutable,args:['-I','-u','-B',fileURLToPath(new URL('./bridge.py',import.meta.url))],signal:o.signal,timeoutMs:o.timeoutMs,closeTimeoutMs:o.closeTimeoutMs,maxBytes:262144,Error:E,registerCleanup:false,onExit:result=>{if(released)return;noProcessStarted=result===undefined;released=true;leases.delete(key);untrackNativeSession(tracked);resolveExit();}});}catch{leases.delete(key);throw new E('backend-missing');}
 trackNativeSession(tracked);
 const {pythonExecutable,timeoutMs,signal,...init}=o;
 const ready=pipe.request('init',init).then(value=>{
  if(usb){metadata=structuredClone(usbMetadata(value,o));return structuredClone(metadata);}
  if(!value||value.backend!==o.backend||value.mode!==o.mode||value.firmware!=='preloaded'||value.firmwareIdentityVerified!==false||!u32(value.libraryVersion)||!u32(value.driverVersion)||!Number.isInteger(value.purgedStartupRxBytes)||value.purgedStartupRxBytes<0||value.purgedStartupRxBytes>4096||value.nativeWidths?.pointer!==8||value.nativeWidths?.dword!==4||value.nativeWidths?.status!==4||!same(value.command,ZERO))throw new E('metadata');
  const observed=info(value.openedDevice,o.selection.serialNumber),s=value.selection;
  if(!s||!same(s.serialNumber,o.selection.serialNumber)||!same(s.description,DESCRIPTION)||s.id!==observed.id||s.type!==observed.type||!u32(s.flags)||(s.flags&1)!==0||!u32(s.locationId))throw new E('metadata');
  const startup=reading(value.startup,1);metadata=structuredClone({...value,startup});return structuredClone(metadata);
 }).catch(error=>{void close();throw error;});void ready.catch(()=>{});
 const closedPromise=exited.then(()=>close());
 async function close(){
  const r=await pipe.close();await exited;
  if(usb)return usbClose(r,noProcessStarted);
  const noHandleOpened=noProcessStarted||r.noHandleOpened===true,handleClosed=r.handleClosed===true,zeroCommandRequired=noHandleOpened?false:r.zeroCommandRequired!==false,zeroWriteCompleted=r.zeroWriteCompleted===true;
  return {forced:noProcessStarted?false:r.forced===true||(!noHandleOpened&&(!handleClosed||(zeroCommandRequired&&!zeroWriteCompleted))),processExited:true,noHandleOpened,handleClosed,zeroCommandRequired,zeroWriteCompleted,physicalStopAcknowledged:false,errors:Array.isArray(r.errors)?structuredClone(r.errors):[],...(u32(r.closeStatus)?{closeStatus:r.closeStatus}:{}),...(r.failure?{failure:structuredClone(r.failure)}:{})};
 }
 async function native(method,validate){await ready;const value=await pipe.request(method);try{return validate(value);}catch(error){void close();throw error instanceof E?error:new E('format');}}
 const api=Object.freeze(usb?{libusb_get_device_descriptor:()=>native('libusb_get_device_descriptor',v=>{usbInfo(v,o.selection);if(!same(v.descriptor.raw,metadata.openedDevice.descriptor.raw))throw new E('ownership');return v;}),libusb_get_configuration:()=>native('libusb_get_configuration',v=>{usbConfiguration(v);if(v.configuration!==metadata.configuration)throw new E('ownership');return v;})}:{FT_GetDeviceInfo:()=>native('FT_GetDeviceInfo',value=>{const v=info(value,o.selection.serialNumber);if(v.type!==metadata.openedDevice.type)throw new E('ownership');return v;}),FT_GetModemStatus:()=>native('FT_GetModemStatus',value=>{if(!value||value.nativeStatus!==0||!u32(value.value))throw new E('format');return value;})});
 return Object.freeze({ready,closedPromise,api,async read(){return native('read',value=>{const r=(usb?usbReading:reading)(value,sequence+1);sequence++;return r;});},metadata(){if(!metadata)throw new E('not-ready');if(pipe.closed)throw new E('closed');return structuredClone(metadata);},close,get closed(){return pipe.closed;},stats:()=>Object.freeze({...pipe.stats(),leaseHeld:!released,lastFailure:pipe.lastFailure?.code??null})});
}
