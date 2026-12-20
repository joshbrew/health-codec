import {TeslasuitHostError,fail,same,own,normalizeHostOptions,checkedHostRequest} from './host-config.mjs';
export {TeslasuitHostError} from './host-config.mjs';
import {randomUUID} from 'node:crypto';
import {bindingState} from './binding-state.mjs';
import {streamRoutes} from './stream-config.mjs';
import {startTeslasuitStreams} from './streams.mjs';
import {rememberOwner} from './owner-state.mjs';

let processOwner;
const eventTypes=new WeakMap(),retained=new Set();
function callbackType(ffi){let t=eventTypes.get(ffi);if(!t){t=ffi.pointer(ffi.proto('HealthCodecTeslasuitEstimatedDeviceEvent','void',['void*','int32_t','void*']));eventTypes.set(ffi,t);}return t;}

/** Inert host factory. Each successful open owns one SDK lifetime in its dedicated Node process. */
export function createTeslasuitHost(sdk,input){
 const state=bindingState(sdk);if(!state)fail('binding');const config=normalizeHostOptions(input);
 return Object.freeze({api:sdk.api,async open(input,callbackInput,signal){
  const r=checkedHostRequest(input,config),callbacks=own(callbackInput,['push','fail']);
  if(typeof callbacks.push!=='function'||typeof callbacks.fail!=='function'||!(signal instanceof AbortSignal))fail('input');
  if(signal.aborted)fail('aborted');if(processOwner)fail('ownership');
  const claim={};processOwner=claim;
  const {ffi,asyncApi}=state,{types}=sdk,sessionId=randomUUID();
  const target=Uint8Array.from(r.selection.device.uuid),deviceRecord=()=>({uuid:Uint8Array.from(target)});
  let phase='opening',handle=0n,handleId=null,version,descriptor,source,streamFailureReceipt,outputController,pinnedSerial;
  let initAttempted=false,initOwned=false,initializationStatus=null,callbackPublished=false,closePromise,sequence=0,failureNotified=false;
  let terminal=null,lastDeviceEvent=null,invalidEvent=false,eventCallback,readyResolve,startupResolve;
  const ready=new Promise(resolve=>{readyResolve=resolve;}),startupDone=new Promise(resolve=>{startupResolve=resolve;});
  const eventQueue=[],operations=[];let eventDrain=false,eventScheduled=false,diagnosticBusy=false,diagnosticScheduled=false,lastDiagnostic=null,diagnosticVersion=0;
  const counters={deviceEvents:0,foreignDeviceEvents:0,lateDeviceEvents:0,droppedDeviceEvents:0,forwarded:0,diagnosticFailures:0,identityChecks:0};
  const accepted=status=>config.successfulCommandStatuses.includes(status),output=status=>config.initializedOutputStatuses.includes(status);
  const ensure=()=>{if(!process.connected||signal.aborted||phase==='closing'||phase==='closed')fail('aborted');if(invalidEvent)fail('identity');if(terminal)fail('device-event');};
  function diagnostic(value){lastDiagnostic=Object.freeze({...value});diagnosticVersion++;scheduleDiagnostic();}
  function scheduleDiagnostic(){
   if(!config.onDiagnostic||diagnosticBusy||diagnosticScheduled||phase==='closed')return;diagnosticScheduled=true;
   setImmediate(async()=>{diagnosticScheduled=false;if(phase==='closed')return;diagnosticBusy=true;const v=diagnosticVersion;try{await config.onDiagnostic(lastDiagnostic);}catch{counters.diagnosticFailures++;}finally{diagnosticBusy=false;if(v!==diagnosticVersion)scheduleDiagnostic();}});
  }
  function notifyFailure(){if(failureNotified)return;failureNotified=true;try{callbacks.fail(new TeslasuitHostError('device-event'));}catch{diagnostic({code:'consumer'});}}
  function envelope(kind,data,callbackReceivedMonotonicNs){
   if(sequence===Number.MAX_SAFE_INTEGER)fail('capacity');
   return {sourceId:r.sourceId,sessionId,device:deviceRecord(),sequence:++sequence,receivedMonotonicNs:process.hrtime.bigint(),callbackReceivedMonotonicNs,kind,data};
  }
  async function send(kind,data,clock){if(phase!=='running')return;const event=envelope(kind,data,clock);await callbacks.push(event);counters.forwarded++;}
  async function drainEvents(){
   eventScheduled=false;if(eventDrain||phase!=='running')return;eventDrain=true;
   try{while(phase==='running'&&eventQueue.length){const entry=eventQueue.shift();await send('deviceEvent',entry.data,entry.clock);}}
   catch{diagnostic({code:'consumer'});notifyFailure();void close().catch(()=>{});}finally{eventDrain=false;}
  }
  function scheduleEvents(){if(!eventScheduled&&!eventDrain&&eventQueue.length&&phase==='running'){eventScheduled=true;setImmediate(()=>{void drainEvents();});}}
  function onEvent(pointer,event,userData){
   const clock=process.hrtime.bigint();
   counters.deviceEvents++;
   if(phase==='closing'||phase==='closed'){counters.lateDeviceEvents++;return;}
   try{
    if(typeof pointer!=='bigint'||pointer===0n||(userData!==null&&userData!==0n))fail('identity');
    const id=Uint8Array.from(ffi.decode(pointer,types.TsDevice).uuid);
    if(!same(id,target)){counters.foreignDeviceEvents++;return;}
    lastDeviceEvent=Object.freeze({event});
    if(event!==1){
     terminal=lastDeviceEvent;
     // A terminal event bypasses an awaited sensor/attach consumer. Core caches the original event before faulting.
     if(phase==='running'){
      const value=envelope('deviceEvent',terminal,clock);phase='closing';eventQueue.length=0;readyResolve();
      setImmediate(()=>{try{Promise.resolve(callbacks.push(value)).catch(()=>{});}catch{}notifyFailure();void close().catch(()=>{});});
     }
     return;
    }
    if(eventQueue.length+Number(eventDrain)>=config.maxQueuedDeviceEvents){counters.droppedDeviceEvents++;return;}
    eventQueue.push({data:lastDeviceEvent,clock});scheduleEvents();
   }catch{diagnostic({code:'identity'});invalidEvent=true;if(phase==='running'){phase='closing';readyResolve();setImmediate(()=>{notifyFailure();void close().catch(()=>{});});}}
  }
  async function native(name,args){
   try{const value=await asyncApi[name](args);const isStatus=['ts_initialize','ts_initialize_with_path','ts_get_device_list','ts_set_device_event_callback'].includes(name);operations.push(Object.freeze({name,...(isStatus?{status:value}:{}),completed:true}));return value;}
   catch(error){operations.push(Object.freeze({name,completed:false}));throw error;}
  }
  async function enumerate(record=true){
   const list=ffi.alloc(types.TsDevice,config.maxDevices),size=ffi.alloc('uint32_t',1);
   try{
    ffi.encode(size,'uint32_t',config.maxDevices);const status=await (record?native('ts_get_device_list',[list,size]):asyncApi.ts_get_device_list([list,size]));if(!output(status))fail('enumeration','ts_get_device_list',status);
    const count=ffi.decode(size,'uint32_t');if(count>config.maxDevices)fail('capacity');
    let matches=0;const seen=new Set();for(let i=0;i<count;i++){
     const uuid=Uint8Array.from(ffi.decode(list+BigInt(i*16),types.TsDevice).uuid),key=Buffer.from(uuid).toString('hex');
     if(seen.has(key))fail('identity');seen.add(key);if(same(uuid,target))matches++;
    }
    if(matches!==1)fail('identity');
   }finally{ffi.free(list);ffi.free(size);}
  }
  function string(pointer){
   if(pointer===0n)return null;const bytes=[];
   for(let i=0;i<=config.maxStringBytes;i++){const byte=ffi.decode(pointer+BigInt(i),'uint8_t');if(byte===0){try{return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(bytes));}catch{fail('format');}}if(i===config.maxStringBytes)fail('capacity');bytes.push(byte);}
  }
  function stats(){return Object.freeze({...counters,phase,initializationStatus,lastDeviceEvent,terminalEvent:terminal,stream:source?.stats()??null,output:outputController?.stats()??null,lastDiagnostic,operations:Object.freeze(operations.slice())});}
  async function verify(allowClosing=false){
   const live=()=>{if(phase==='closed'||!initOwned||handle===0n||invalidEvent||terminal||(!allowClosing&&(phase!=='running'||signal.aborted||!process.connected)))fail('identity');};
   live();counters.identityChecks++;
   const id=await asyncApi.ts_device_get_id([handle]);live();if(id===0n||!same(Uint8Array.from(ffi.decode(id,types.TsDevice).uuid),target))fail('identity');
   const product=await asyncApi.ts_device_get_product_type([handle]);live();const side=await asyncApi.ts_device_get_device_side([handle]);live();
   if(product!==r.selection.productType||side!==r.selection.deviceSide)fail('identity');
   const serial=string(await asyncApi.ts_device_get_serial([handle]));live();if(serial!==pinnedSerial)fail('identity');
   await enumerate(false);live();
  }
  function close(){
   if(closePromise)return closePromise;phase='closing';readyResolve();eventQueue.length=0;signal.removeEventListener('abort',abort);process.removeListener('disconnect',abort);
   closePromise=Promise.resolve().then(async()=>{
    await startupDone;let streamReceipt=streamFailureReceipt??null,deviceHandleClosed=false,sdkReleased=false,outputReceipt=null;
    if(outputController)try{outputReceipt=await outputController.close();}catch{diagnostic({code:'output-close'});}
    if(source)try{streamReceipt=await source.close();}catch{diagnostic({code:'stream-close'});}
    // All callbacks now fence before dereferencing native addresses. Keep the trampolines themselves alive.
    if(handle!==0n)try{await native('ts_device_close',[handle]);deviceHandleClosed=true;}catch{diagnostic({code:'handle-close'});}
    if(initOwned)try{await native('ts_uninitialize',[]);sdkReleased=true;}catch{diagnostic({code:'sdk-close'});}
    phase='closed';
    if(!initAttempted&&!callbackPublished&&handle===0n&&processOwner===claim)processOwner=undefined;
    const groups=new Map(Object.entries(r.streams).map(([kind,mode])=>[streamRoutes[kind][0],mode]));
    return Object.freeze({sourceId:r.sourceId,sessionId,device:deviceRecord(),handleId,streams:Object.freeze([...groups].map(([subsystem,mode])=>Object.freeze({subsystem,mode,callbacksDrained:false,ownedStreamingStopped:mode==='attached'?null:streamReceipt?.stops.some(s=>s.group===subsystem&&s.accepted)??false}))),callbacksDrained:false,deviceEventCallbackReleased:false,deviceHandleClosed,sdkReleased,forced:true,owner:Object.freeze({vendorValidated:false,initializationStatus,initializationOwned:initOwned,eventCallbackRetained:callbackPublished,lastDeviceEvent,terminalEvent:terminal,stream:streamReceipt,output:outputReceipt,operations:Object.freeze(operations.slice())})});
   });return closePromise;
  }
  const abort=()=>{void close().catch(()=>{});};signal.addEventListener('abort',abort,{once:true});process.once('disconnect',abort);
  const connection={get closed(){return phase==='closing'||phase==='closed';},get handle(){if(phase!=='running')fail('closed');return handle;},stats,close};
  try{
   version=await native('ts_get_version',[]);ensure();
   if(['major','minor','patch','build'].some(k=>version[k]!==r.expectedSdkVersion[k]))fail('version');
   initAttempted=true;
   if(config.dataDirectory===undefined)initializationStatus=await native('ts_initialize',[]);
   else{
    const bytes=Buffer.from(config.dataDirectory+'\0'),pointer=ffi.alloc('uint8_t',bytes.length);
    // SDK input-pointer retention is unverified. These bounded immutable inputs share the process lifetime.
    retained.add({pointer});ffi.encode(pointer,'uint8_t',bytes,bytes.length);initializationStatus=await native('ts_initialize_with_path',[pointer]);
   }
   initOwned=config.exclusiveInitializationStatuses.includes(initializationStatus);
   if(!initOwned)fail('initialization',config.dataDirectory===undefined?'ts_initialize':'ts_initialize_with_path',initializationStatus);ensure();
   eventCallback=ffi.register(onEvent,callbackType(ffi));retained.add({callback:eventCallback,onEvent});callbackPublished=true;
   const registration=await native('ts_set_device_event_callback',[1,eventCallback,0n]);if(!accepted(registration))fail('registration','ts_set_device_event_callback',registration);ensure();
   await enumerate();ensure();
   const selected=ffi.alloc(types.TsDevice,1);retained.add({pointer:selected});
   ffi.encode(selected,types.TsDevice,deviceRecord());handle=await native('ts_device_open',[selected]);if(handle===0n)fail('identity');handleId=randomUUID();ensure();
   const actualId=await native('ts_device_get_id',[handle]);ensure();if(actualId===0n||!same(Uint8Array.from(ffi.decode(actualId,types.TsDevice).uuid),target))fail('identity');
   const productType=await native('ts_device_get_product_type',[handle]);ensure();const deviceSide=await native('ts_device_get_device_side',[handle]);ensure();
   if(productType!==r.selection.productType||deviceSide!==r.selection.deviceSide)fail('identity');
   const serial=string(await native('ts_device_get_serial',[handle]));ensure();if(r.selection.serial!==undefined&&serial!==r.selection.serial)fail('identity');pinnedSerial=serial;
   const name=string(await native('ts_device_get_name',[handle]));ensure();await enumerate();ensure();
   source=await startTeslasuitStreams(sdk,{device:handle,streams:r.streams,selection:config.selection,limits:config.streamLimits,initializedOutputStatuses:config.initializedOutputStatuses,successfulCommandStatuses:config.successfulCommandStatuses,onFrame:async frame=>{await ready;if(phase==='running')try{await send(frame.kind,frame.data,frame.receivedMonotonicNs);}catch(error){diagnostic({code:'consumer'});notifyFailure();void close().catch(()=>{});throw error;}},onError:diagnostic});ensure();
   descriptor=Object.freeze({sourceId:r.sourceId,sessionId,handleId,sdkVersion:Object.freeze({...version}),device:deviceRecord(),productType,deviceSide,serial,name,streams:r.streams,attached:true,vendorValidated:false});
   Object.defineProperty(connection,'descriptor',{value:descriptor,enumerable:true});phase='running';readyResolve();scheduleEvents();
   rememberOwner(connection,{...state,types,handle,productType:r.selection.productType,verify,active:()=>phase==='running'&&!terminal&&!invalidEvent&&!signal.aborted&&process.connected,initializedOutputStatuses:config.initializedOutputStatuses,successfulCommandStatuses:config.successfulCommandStatuses,registerOutput(controller){if(outputController)fail('ownership');outputController=controller;}});
   return Object.freeze(connection);
  }catch(error){
   const receipt=error&&typeof error==='object'?Object.getOwnPropertyDescriptor(error,'closeResult')?.value:undefined;if(receipt?.stops)streamFailureReceipt=receipt;
   startupResolve();const result=await close();const details=error&&typeof error==='object'?Object.getOwnPropertyDescriptors(error):{};
   const failure=error instanceof TeslasuitHostError?error:new TeslasuitHostError(signal.aborted?'aborted':'source',details.getter?.value,details.nativeStatus?.value);Object.defineProperty(failure,'closeResult',{value:result});throw failure;
  }finally{startupResolve();}
 }});
}
