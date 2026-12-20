import {fork} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {encodeHealthWire,decodeHealthWire} from 'health-codec/rpc/wire';
import {decodeTeslasuitRecord} from 'health-codec/local/teslasuit';
import {trackNativeSession,untrackNativeSession} from '../../native/lifecycle.mjs';
import {same,token} from './host-config.mjs';
import {streamRoutes} from './stream-config.mjs';
import {checkedProcessConfig,checkedProcessRequest,configLimits,wireLimits,TeslasuitProcessError,fail} from './process-config.mjs';
export {TeslasuitProcessError} from './process-config.mjs';
const runner=new URL('./process-child.mjs',import.meta.url);
/** Inert launcher usable from application main threads or server workers;only open forks/loads the selected SDK. */
export function createTeslasuitProcessHost(input){
 const {config:c,normalized}=checkedProcessConfig(input);let owner,lastCloseResult,lastFailure,latestNativeStats=null,inspectCurrent;
 const totals={opened:0,delivered:0,terminalEvents:0,stdoutBytes:0,stderrBytes:0};
 const stats=()=>Object.freeze({...totals,owned:Boolean(owner),lastFailure:lastFailure??null});
 return Object.freeze({api:Object.freeze({transport:'forked-sdk',stats,inspect:()=>inspectCurrent?inspectCurrent():Promise.resolve(latestNativeStats),get lastCloseResult(){return lastCloseResult;}}),async open(value,callbacks,signal){
  const r=checkedProcessRequest(value,normalized);
  if(!callbacks||typeof callbacks.push!=='function'||typeof callbacks.fail!=='function'||!(signal instanceof AbortSignal))fail('input');
  if(signal.aborted)fail('aborted');if(owner)fail('ownership');const claim={};owner=claim;lastFailure=undefined;latestNativeStats=null;
  const runId=randomUUID(),groups=new Map(Object.entries(r.streams).map(([kind,mode])=>[streamRoutes[kind][0],mode]));
  let child,closing,exited=false,exitCode=null,exitSignal=null,descriptor,childReceipt,inFlight=false,startSettled=false,startTimer,fault,terminal=false,lastSequence=0,statusPending,statusId=0;
  let resolveStart,rejectStart,resolveExit;
  const ready=new Promise((a,b)=>{resolveStart=a;rejectStart=b;}),exit=new Promise(resolve=>{resolveExit=resolve;});
  function settleError(code){if(!startSettled){startSettled=true;clearTimeout(startTimer);rejectStart(new TeslasuitProcessError(code));}}
  function send(message){if(!child?.connected)fail('source');child.send(message,error=>{if(error&&!closing)sourceFailure('source');});}
  function inspect(){
   if(closing||exited)return Promise.resolve(latestNativeStats);if(statusPending)return statusPending.promise;
   if(!descriptor)return Promise.reject(new TeslasuitProcessError('closed'));
   let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;}),id=++statusId;
   statusPending={promise,id,resolve,reject,timer:setTimeout(()=>sourceFailure('deadline'),c.statusTimeoutMs)};
   try{send({type:'status',runId,id});}catch{sourceFailure('source');}return promise;
  }
  inspectCurrent=inspect;
  function checkedDescriptor(d){
   if(!d||d.sourceId!==r.sourceId||!token(d.sessionId)||!token(d.handleId)||d.attached!==true||d.productType!==r.selection.productType||d.deviceSide!==r.selection.deviceSide||!(d.serial===null||typeof d.serial==='string')||!(d.name===null||typeof d.name==='string')||(r.selection.serial!==undefined&&d.serial!==r.selection.serial))fail('identity');
   const id=decodeTeslasuitRecord('TsDevice',d.device).data.uuid,v=decodeTeslasuitRecord('TsVersion',d.sdkVersion).data;
   if(!same(id,r.selection.device.uuid)||['major','minor','patch','build'].some(k=>v[k]!==r.expectedSdkVersion[k])||Object.keys(d.streams??{}).length!==Object.keys(r.streams).length||Object.keys(r.streams).some(k=>d.streams[k]!==r.streams[k]))fail('identity');return d;
  }
  function receipt(){
   const native=childReceipt?.native;let matches=false,clean=false;
   try{
    matches=childReceipt.runId===runId&&native.sourceId===r.sourceId&&token(native.sessionId)&&(!descriptor||native.sessionId===descriptor.sessionId)&&same(decodeTeslasuitRecord('TsDevice',native.device).data.uuid,r.selection.device.uuid)&&(native.handleId===null||token(native.handleId))&&(!descriptor||native.handleId===descriptor.handleId)&&typeof native.forced==='boolean'&&['callbacksDrained','deviceEventCallbackReleased','deviceHandleClosed','sdkReleased'].every(k=>typeof native[k]==='boolean')&&native.owner?.output===null&&Array.isArray(native.streams)&&native.streams.length===groups.size;
    const seen=new Set();for(const s of native.streams){if(seen.has(s.subsystem)||groups.get(s.subsystem)!==s.mode||typeof s.callbacksDrained!=='boolean'||(s.mode==='attached'?s.ownedStreamingStopped!==null:typeof s.ownedStreamingStopped!=='boolean'))matches=false;seen.add(s.subsystem);}
    clean=matches&&exited&&exitCode===0&&!exitSignal&&(native.handleId===null||native.deviceHandleClosed===true)&&native.sdkReleased===true&&(native.owner.stream===null||native.streams.every(s=>s.mode==='attached'||s.ownedStreamingStopped===true));
   }catch{}
   // No SDK owner was even attempted:process exit proves there is no child acquisition lifetime to release.
   const empty=childReceipt?.runId===runId&&childReceipt.ownerAttempted===false&&childReceipt.native===null&&exited&&exitCode===0&&!exitSignal;
   clean=clean||empty;
   const result={sourceId:r.sourceId,sessionId:matches?native.sessionId:descriptor?.sessionId??runId,device:{uuid:Uint8Array.from(r.selection.device.uuid)},handleId:matches?native.handleId:descriptor?.handleId??null,
    streams:[...groups].map(([subsystem,mode])=>({subsystem,mode,callbacksDrained:exited,ownedStreamingStopped:mode==='attached'?null:clean?true:matches?native.streams.find(s=>s.subsystem===subsystem).ownedStreamingStopped:false})),
    callbacksDrained:exited,deviceEventCallbackReleased:exited,deviceHandleClosed:clean||matches&&native.deviceHandleClosed===true,sdkReleased:clean||matches&&native.sdkReleased===true,forced:!clean,
    process:{runId,exited,exitCode,exitSignal,softwareCallbacksClosedByProcessExit:exited,vendorValidated:false,native:matches?native:null,stats:latestNativeStats}};
   return Object.freeze(result);
  }
  function close(){
   if(closing)return closing;settleError('closed');try{signal.removeEventListener('abort',abort);}catch{}
   if(statusPending){clearTimeout(statusPending.timer);statusPending.reject(new TeslasuitProcessError(fault??'closed'));statusPending=undefined;}
   closing=Promise.resolve().then(async()=>{
    let timer;try{if(!exited)send({type:'close',runId});}catch{}
    await Promise.race([exit,new Promise(resolve=>{timer=setTimeout(()=>{child?.kill('SIGKILL');resolve();},c.closeTimeoutMs);})]);clearTimeout(timer);
    lastCloseResult=receipt();if(!lastCloseResult.forced&&owner===claim)owner=undefined;
    if(!lastCloseResult.forced)untrackNativeSession(tracked);return lastCloseResult;
   });return closing;
  }
  function sourceFailure(code){if(fault||closing)return;fault=code;lastFailure=code;settleError(code);try{callbacks.fail(new TeslasuitProcessError(code));}catch{}void close();}
  const abort=()=>sourceFailure('aborted'),tracked={close};trackNativeSession(tracked);
  try{
   child=fork(runner,[],{stdio:['ignore','pipe','pipe','ipc'],serialization:'advanced',execArgv:[],windowsHide:true});totals.opened++;
   child.stdout.on('data',bytes=>{totals.stdoutBytes=Math.min(Number.MAX_SAFE_INTEGER,totals.stdoutBytes+bytes.length);});child.stderr.on('data',bytes=>{totals.stderrBytes=Math.min(Number.MAX_SAFE_INTEGER,totals.stderrBytes+bytes.length);});
   child.stdout.on('error',()=>{});child.stderr.on('error',()=>{});
   child.on('error',()=>{if(!child.pid){exited=true;resolveExit();}sourceFailure('source');});
   child.on('close',(code,sig)=>{exited=true;exitCode=code;exitSignal=sig;resolveExit();if(!closing)sourceFailure('source');});
   child.on('message',message=>{
    try{
     if(!message||message.runId!==runId||!(message.bytes instanceof Uint8Array)||!message.bytes.byteLength||message.bytes.byteLength>c.maxMessageBytes)fail('format');
     const data=decodeHealthWire(message.bytes,wireLimits(c));
     if(message.type==='closed'){if(childReceipt||data.runId!==runId)fail('format');childReceipt=data;latestNativeStats=data.stats??latestNativeStats;return;}
     if(closing)return;
     if(message.type==='status'){
      if(!statusPending||data.id!==statusPending.id)fail('format');const p=statusPending;statusPending=undefined;clearTimeout(p.timer);latestNativeStats=data.value;p.resolve(data.value);
     }else if(message.type==='ready'&&!startSettled){descriptor=checkedDescriptor(data);startSettled=true;clearTimeout(startTimer);resolveStart(descriptor);}
     else if(message.type==='event'||message.type==='terminal'){
      if(!descriptor||!Number.isSafeInteger(data.sequence)||data.sequence<=lastSequence||data.sourceId!==r.sourceId||data.sessionId!==descriptor.sessionId||!same(decodeTeslasuitRecord('TsDevice',data.device).data.uuid,r.selection.device.uuid))fail('identity');lastSequence=data.sequence;
      if(message.type==='terminal'){
       if(terminal||data.kind!=='deviceEvent'||data.data.event===1)fail('format');terminal=true;totals.terminalEvents++;
       // Start the core terminal validation now,without waiting for an ordinary data credit.
       try{Promise.resolve(callbacks.push(data)).catch(()=>{});}catch{}return;
      }
      if(inFlight||terminal)fail('capacity');inFlight=true;
      Promise.resolve().then(()=>callbacks.push(data)).then(()=>{totals.delivered++;inFlight=false;if(!closing)send({type:'credit',runId,sequence:data.sequence});}).catch(()=>sourceFailure('source'));
     }else if(message.type==='failed')sourceFailure(['backend-missing','hash','platform','identity','version','capacity','initialization'].includes(data.code)?data.code:'source');
     else fail('format');
    }catch(error){sourceFailure(error instanceof TeslasuitProcessError?error.code:'format');}
   });
   signal.addEventListener('abort',abort,{once:true});if(signal.aborted){abort();fail('aborted');}startTimer=setTimeout(()=>sourceFailure('deadline'),c.startupTimeoutMs);
   send({type:'open',bytes:encodeHealthWire({runId,config:c,request:r},configLimits)});
   await ready;if(fault||signal.aborted)fail('aborted');
   return Object.freeze({descriptor,get closed(){return Boolean(closing||exited);},stats,inspect,close});
  }catch(error){
   if(!child){exited=true;resolveExit();}
   const result=await close(),failure=error instanceof TeslasuitProcessError?error:new TeslasuitProcessError('source');Object.defineProperty(failure,'closeResult',{value:result});throw failure;
  }
 }});
}
