import {streamRoutes as routes,prepareStreamOptions} from './stream-config.mjs';
import {bindingState} from './binding-state.mjs';
import {createFrameReader,TeslasuitStreamError,fail} from './frame-reader.mjs';
export {TeslasuitStreamError} from './frame-reader.mjs';
const prefixes={mocap:'ts_mocap_',ppg:'ts_ppg_',rawPpg:'ts_ppg_raw_',emg:'ts_emg_',currentFeedback:'ts_current_feedback_',forcePositions:'ts_force_feedback_'};
const leases=new WeakMap(),callbackTypes=new WeakMap(),retained=new Set();
function callbackType(ffi){let type=callbackTypes.get(ffi);if(!type){type=ffi.pointer(ffi.proto('HealthCodecTeslasuitEstimatedStreamCallback','void',['void*','void*','void*']));callbackTypes.set(ffi,type);}return type;}
/** Borrow an initialized/open SDK handle;start selected passive producers and copy their native frames. */
export async function startTeslasuitStreams(sdk,input){
 const state=bindingState(sdk);if(!state)fail('binding');const parsed=prepareStreamOptions(input);
 let consume=parsed.onFrame,diagnose=parsed.onError;
 const {device,streams,selection,groups,limits,initializedOutputStatuses,successfulCommandStatuses,signal}=parsed;
 if(signal?.aborted)fail('aborted');
 let owned=leases.get(sdk);if(!owned){owned=new Set();leases.set(sdk,owned);}if(owned.has(device))fail('ownership');
 const {ffi,asyncApi}=state,reader=createFrameReader(sdk,ffi,{limits,selection,initializedOutputStatuses});owned.add(device);
 let phase='opening',copying=false,draining=false,scheduled=false,diagnosticScheduled=false,diagnosing=false,diagnosticVersion=0,closePromise,sequence=0;
 let queuedBytes=0,inFlightBytes=0,inFlight=false,lastDiagnostic=null;
 const queue=[],registrations=[],commands=[],attempted=new Set();
 const counters={callbacks:0,delivered:0,droppedCapacity:0,droppedReentrant:0,rejectedIdentity:0,copyFailures:0,deliveryFailures:0,lateCallbacks:0,diagnosticFailures:0};
 let finishStartup;const startupSettled=new Promise(resolve=>{finishStartup=resolve;});
 function note(error){
  const details=error instanceof TeslasuitStreamError?Object.getOwnPropertyDescriptors(error):{};
  const getter=details.getter?.value,nativeStatus=details.nativeStatus?.value;
  lastDiagnostic=Object.freeze({code:details.code?.value??'delivery',...(getter===undefined?{}:{getter}),...(nativeStatus===undefined?{}:{nativeStatus})});
  diagnosticVersion++;scheduleDiagnostic();
 }
 function scheduleDiagnostic(){
  if(!diagnose||diagnosticScheduled||diagnosing)return;diagnosticScheduled=true;
  setImmediate(async()=>{
   diagnosticScheduled=false;const fn=diagnose;if(!fn)return;
   const version=diagnosticVersion;diagnosing=true;
   try{await fn(lastDiagnostic);}catch{counters.diagnosticFailures++;}
   finally{diagnosing=false;if(version!==diagnosticVersion)scheduleDiagnostic();}
  });
 }
 function stats(){return Object.freeze({...counters,phase,queuedFrames:queue.length,inFlight,chargedBytes:queuedBytes+inFlightBytes,sequence,lastDiagnostic,retainedCallbacks:registrations.length});}
 async function drain(){
  scheduled=false;if(draining||phase!=='running')return;draining=true;
  try{
   while(phase==='running'&&queue.length){
    const entry=queue.shift();queuedBytes-=entry.chargedBytes;inFlightBytes=entry.chargedBytes;inFlight=true;
    try{await consume(entry.frame);counters.delivered++;}catch(error){counters.deliveryFailures++;note(error);void close().catch(note);}
    finally{inFlight=false;inFlightBytes=0;}
   }
  }finally{draining=false;}
 }
 function enqueue(kind,callbackDevice,container,userData){
  counters.callbacks++;
  if(phase==='closing'||phase==='closed'){counters.lateCallbacks++;return;}
  if(callbackDevice!==device||userData!==null&&userData!==0n||typeof container!=='bigint'||container===0n){counters.rejectedIdentity++;note(new TeslasuitStreamError('identity'));return;}
  if(copying){counters.droppedReentrant++;return;}
  if(queue.length+Number(inFlight)>=limits.maxQueuedFrames||queuedBytes+inFlightBytes>=limits.maxQueuedBytes){counters.droppedCapacity++;return;}
  copying=true;
  try{
   const receivedMonotonicNs=process.hrtime.bigint();
   const result=reader.copy(kind,container);
   if(result.chargedBytes+queuedBytes+inFlightBytes>limits.maxQueuedBytes){counters.droppedCapacity++;return;}
   if(sequence===Number.MAX_SAFE_INTEGER)fail('capacity');
   const frame=Object.freeze({kind,data:result.data,sequence:++sequence,receivedMonotonicNs,nativeCalls:result.nativeCalls});
   queue.push({frame,chargedBytes:result.chargedBytes});queuedBytes+=result.chargedBytes;
   if(!scheduled){scheduled=true;setImmediate(()=>{void drain();});}
  }catch(error){counters.copyFailures++;note(error);}
  finally{copying=false;}
 }
 async function command(group,action){
  const name=prefixes[group]+(group==='forcePositions'?action+'_position_streaming':action+'_streaming');
  try{const status=await asyncApi[name]([device]);const result=Object.freeze({group,action,status,accepted:successfulCommandStatuses.includes(status)});commands.push(result);return result;}
  catch(error){const result=Object.freeze({group,action,status:null,accepted:false});commands.push(result);return result;}
 }
 function close(){
  if(closePromise)return closePromise;
  phase='closing';queue.length=0;queuedBytes=0;consume=undefined;signal?.removeEventListener('abort',abort);
  closePromise=Promise.resolve().then(async()=>{
   // A late asynchronous start must settle before its owned stop can be issued.
   await startupSettled;
   const stops=[];for(const group of [...attempted].reverse())stops.push(await command(group,'stop'));
   reader.free();phase='closed';diagnose=undefined;
   return Object.freeze({vendorValidated:false,callbacksDrained:false,callbacksRetained:registrations.length,deviceHandleClosed:false,sdkReleased:false,deliveryInFlight:inFlight,forced:true,stops:Object.freeze(stops),commands:Object.freeze(commands.slice())});
  });return closePromise;
 }
 const abort=()=>{void close().catch(note);};signal?.addEventListener('abort',abort,{once:true});
 const session=Object.freeze({api:sdk.api,stats,close,get closed(){return phase==='closing'||phase==='closed';}});
 const ensureOpening=()=>{if(phase!=='opening')fail('aborted');};
 try{
  const type=callbackType(ffi);
  for(const kind of Object.keys(streams)){
   ensureOpening();const callback=ffi.register((...args)=>enqueue(kind,...args),type);
   // Published trampolines are process-lifetime. NULL-unregister/drain is not established by the vendor docs.
   registrations.push(callback);retained.add({callback,enqueue});
   const status=await asyncApi[routes[kind][1]]([device,callback,0n]);
   if(!successfulCommandStatuses.includes(status))throw new TeslasuitStreamError('registration',routes[kind][1],status);
  }
  for(const[group,mode]of groups){
   ensureOpening();if(mode==='attached')continue;attempted.add(group);
   const result=await command(group,'start');if(!result.accepted)throw new TeslasuitStreamError('start',prefixes[group]+'start',result.status??undefined);
  }
  ensureOpening();phase='running';if(queue.length&&!scheduled){scheduled=true;setImmediate(()=>{void drain();});}
  return session;
 }catch(error){finishStartup();const closeResult=await close();if(error instanceof Error)Object.defineProperty(error,'closeResult',{value:closeResult});throw error;}
 finally{finishStartup();}
}
