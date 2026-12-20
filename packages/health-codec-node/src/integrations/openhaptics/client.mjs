import {fileURLToPath} from 'node:url';
import {decodeOpenHapticsRead} from 'health-codec/local/openhaptics';
import {openWireProcess} from '../../transports/process/wire-process.mjs';
import {trackNativeSession,untrackNativeSession} from '../../native/lifecycle.mjs';
import {snapshotOpenHapticsOptions,readParameters,OpenHapticsHostError as E} from './options.mjs';
export {OpenHapticsHostError} from './options.mjs';
const leases=new Set();
/** Explicit process creation. Imports never load a native library or start work. */
export function createOpenHaptics(input){
 const o=snapshotOpenHapticsOptions(input);if(o.signal?.aborted)throw new E('aborted');
 const key=Buffer.from(o.selection.serialNumber).toString('hex');
 if(leases.has(key))throw new E('ownership');leases.add(key);
 let pipe,metadata,released=false,noProcessStarted=false,resolveExit;
 const exited=new Promise(r=>{resolveExit=r;}),tracked={close};
 try{
  pipe=openWireProcess({executable:o.pythonExecutable,args:['-I','-u','-B',fileURLToPath(new URL('./bridge.py',import.meta.url))],signal:o.signal,timeoutMs:o.timeoutMs,closeTimeoutMs:o.closeTimeoutMs,maxBytes:262144,Error:E,registerCleanup:false,onExit:info=>{if(released)return;noProcessStarted=info===undefined;released=true;leases.delete(key);untrackNativeSession(tracked);resolveExit();}});
 }catch{leases.delete(key);throw new E('backend-missing');}
 trackNativeSession(tracked);
 const {pythonExecutable,signal,timeoutMs,...init}=o;
 const ready=pipe.request('init',init).then(m=>{
  if(!m||m.profile!==o.profile||m.mode!==o.mode||m.longBytes!==(o.profile.startsWith('windows')?4:8)||!Number.isInteger(m.deviceHandle)||m.deviceHandle<0||m.deviceHandle>=4294967295||!(m.serialNumber instanceof Uint8Array)||!Buffer.from(m.serialNumber).equals(Buffer.from(o.selection.serialNumber))||!(m.sdkVersionString instanceof Uint8Array)||!m.sdkVersionString.length||m.sdkVersionString.length>1024||!Number.isInteger(m.calibrationStatus)||m.calibrationStatus<0||m.calibrationStatus>4294967295||m.forceOffAcknowledged!==true||m.schedulerStarted!==false||JSON.stringify(m.reads)!==JSON.stringify(o.reads))throw new E('metadata');
  metadata=structuredClone(m);return structuredClone(metadata);
 }).catch(e=>{void close();throw e;});void ready.catch(()=>{});
 const closedPromise=exited.then(()=>close());
 async function close(){
  const r=await pipe.close();await exited;
  const noHandleOpened=noProcessStarted||r.noHandleOpened===true;
  const forceOffAcknowledged=r.forceOffAcknowledged===true,handleClosed=r.handleClosed===true;
  const errors=Array.isArray(r.errors)&&r.errors.length<=64?r.errors:[];
  const errorsComplete=r.errorsComplete===true;
  return {forced:noProcessStarted?false:r.forced===true||(!noHandleOpened&&(!forceOffAcknowledged||!handleClosed||!errorsComplete||errors.length>0)),processExited:true,noHandleOpened,forceOffAcknowledged,handleClosed,errors,errorsComplete,...(r.frameFailure?{frameFailure:structuredClone(r.frameFailure)}:{})};
 }
 async function readBatch(parameters){
  const list=readParameters(parameters,o.reads.map(r=>r.parameter));await ready;
  const rows=await pipe.request('read',{parameters:list});
  try{
   if(!Array.isArray(rows)||rows.length!==list.length)throw new E('format');
   return rows.map((raw,i)=>{
    const row=decodeOpenHapticsRead(list[i],raw),chosen=o.reads.find(r=>r.parameter===list[i]);
    if(row.deviceHandle!==metadata.deviceHandle||row.profile!==o.profile||row.accessor!==chosen.accessor)throw new E('ownership');
    if(row.kind==='success'&&row.values.length!==(chosen.accessor==='hdGetString'?row.values.length:chosen.count))throw new E('format');
    if(raw.nativeFrame?.callbackCount!==1||raw.nativeFrame?.frameEntered!==true||raw.nativeFrame?.frameEnded!==true||raw.nativeFrame?.schedulerStarted!==false)throw new E('format');
    return row;
   });
  }catch(e){void close();throw e instanceof E?e:new E('format');}
 }
 const read=async parameter=>(await readBatch([parameter]))[0],api=Object.create(null);
 for(const accessor of new Set(o.reads.map(r=>r.accessor)))api[accessor]=async parameter=>{if(!o.reads.some(r=>r.parameter===parameter&&r.accessor===accessor))throw new E('unsupported');return read(parameter);};
 Object.freeze(api);
 return Object.freeze({ready,closedPromise,api,read,readBatch,metadata(){if(!metadata)throw new E('not-ready');if(pipe.closed)throw new E('closed');return structuredClone(metadata);},close,get closed(){return pipe.closed;},stats:()=>Object.freeze({...pipe.stats(),leaseHeld:!released,lastFailure:pipe.lastFailure?.code??null})});
}
