import {fileURLToPath} from 'node:url';
import {decodeForceDimensionRead} from 'health-codec/local/force-dimension';
import {openWireProcess} from '../../transports/process/wire-process.mjs';
import {nativeObject} from '../../transports/process/native-validation.mjs';
import {trackNativeSession,untrackNativeSession} from '../../native/lifecycle.mjs';
import {snapshotForceDimensionOptions,readOperations,ForceDimensionHostError as E} from './options.mjs';
export {ForceDimensionHostError} from './options.mjs';
const leases=new Set();
/** Explicit optional native SDK host. Registration/import does not spawn it. */
export function createForceDimension(input){
 const o=snapshotForceDimensionOptions(input);
 if(o.signal?.aborted)throw new E('aborted');
 const key=o.selection.serialNumber;
 if(leases.has(key))throw new E('ownership');
 leases.add(key);
 let pipe,metadata,released=false,resolveExit,noProcessStarted=false;
 const exited=new Promise(r=>{resolveExit=r;});
 const tracked={close};
 try{
  pipe=openWireProcess({executable:o.pythonExecutable,args:['-I','-u','-B',o.bridgePath??fileURLToPath(new URL('./bridge.py',import.meta.url))],signal:o.signal,timeoutMs:o.timeoutMs,closeTimeoutMs:o.closeTimeoutMs,maxBytes:262144,Error:E,registerCleanup:false,onExit:info=>{if(released)return;noProcessStarted=info===undefined;released=true;leases.delete(key);untrackNativeSession(tracked);resolveExit();}});
 }catch{leases.delete(key);throw new E('backend-missing');}
 trackNativeSession(tracked);
 const ready=pipe.request('init',{libraryPath:o.libraryPath,selection:o.selection,mode:o.mode,operations:o.operations,leaseMs:o.leaseMs,closeTimeoutMs:o.closeTimeoutMs}).then(value=>{
  metadata=validateMetadata(value,o);
  return structuredClone(metadata);
 }).catch(error=>{void close();throw error;});
 void ready.catch(()=>{});
 const closedPromise=exited.then(()=>close());
 async function close(){
  const r=await pipe.close();await exited;
  const noHandleOpened=noProcessStarted||r.noHandleOpened===true,stopped=r.stopResult===0,handleClosed=noHandleOpened||r.closeResult===0;
  return {forced:noProcessStarted?false:r.forced||(!noHandleOpened&&(!stopped||!handleClosed)),processExited:true,noHandleOpened,stopAcknowledged:stopped,handleClosed,...(Number.isInteger(r.stopResult)?{stopResult:r.stopResult}:{}),...(Number.isInteger(r.closeResult)?{closeResult:r.closeResult}:{}),...(r.stopError?{stopError:r.stopError}:{}),...(r.closeError?{closeError:r.closeError}:{})};
 }
 function selected(list){const ops=readOperations(list);if(ops.some(op=>!o.operations.includes(op)))throw new E('unsupported');return ops;}
 async function readBatch(list){
  const ops=selected(list);await ready;
  const value=await pipe.request('read',{operations:ops});
  try{
   if(!Array.isArray(value)||value.length!==ops.length)throw new E('format');
   return value.map((raw,i)=>{const r=decodeForceDimensionRead(ops[i],raw);if(r.deviceId!==metadata.deviceId)throw new E('ownership');return r;});
  }catch(error){void close();throw error instanceof E?error:new E('format');}
 }
 const api=Object.create(null);
 for(const op of o.operations)api[op]=async()=> (await readBatch([op]))[0];
 Object.freeze(api);
 return Object.freeze({ready,closedPromise,api,read:async op=>(await readBatch([op]))[0],readBatch,metadata(){if(!metadata)throw new E('not-ready');if(pipe.closed)throw new E('closed');return structuredClone(metadata);},close,get closed(){return pipe.closed;},stats:()=>Object.freeze({...pipe.stats(),leaseHeld:!released,lastFailure:pipe.lastFailure?.code??null})});
}
function validateMetadata(input,o){
 // Canonical wire already owns the received tree;validate before accepting selection.
 const m=nativeObject(input,['sdkVersion','sdkVersionString','deviceId','deviceCount','availableCount','serialNumber','systemType','systemName','capabilities','status','startupStopResult','operations','mode'],E);
 if(!Array.isArray(m.sdkVersion)||m.sdkVersion.length!==4||m.sdkVersion.some(n=>!Number.isInteger(n)||n<0)||m.sdkVersion.slice(0,3).join('.')!=='3.17.7'||!Number.isInteger(m.deviceId)||m.deviceId<0||m.deviceId>127||m.serialNumber!==o.selection.serialNumber||(o.selection.systemType!==undefined&&m.systemType!==o.selection.systemType)||!Number.isInteger(m.systemType)||m.systemType<0||!Number.isInteger(m.deviceCount)||m.deviceCount<1||m.deviceCount>128||!Number.isInteger(m.availableCount)||m.availableCount<1||m.availableCount>m.deviceCount||m.mode!=='brake-monitor'||m.startupStopResult!==0)throw new E('metadata');
 for(const k of ['sdkVersionString','systemName'])if(!(m[k] instanceof Uint8Array)||!m[k].length||m[k].length>4096)throw new E('metadata');
 const caps=nativeObject(m.capabilities,['base','wrist','activeWrist','gripper','activeGripper','leftHanded'],E);
 if(Object.keys(caps).length!==6||Object.values(caps).some(v=>typeof v!=='boolean'))throw new E('metadata');
 if(JSON.stringify(m.operations)!==JSON.stringify(o.operations))throw new E('metadata');
 const status=decodeForceDimensionRead('dhdGetStatus',{deviceId:m.deviceId,result:0,outputs:{status:m.status}});
 if(status.kind!=='success'||status.outputs.status[5]!==0||status.outputs.status[6]!==1)throw new E('metadata');
 return structuredClone(m);
}
