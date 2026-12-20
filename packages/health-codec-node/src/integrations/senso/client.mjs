import {Worker} from 'node:worker_threads';
import {randomUUID} from 'node:crypto';
import {snapshotOptions,query,vibration,reserve,freeze,failure,address} from './options.mjs';
import {trackNativeSession,untrackNativeSession} from '../../native/lifecycle.mjs';
/** Explicit selected TCP/UDP worker. Finite driver output requires a pinned host policy;no arbitrary command RPC. */
export async function connectSenso(input){
 const o=snapshotOptions(input);if(o.signal?.aborted)throw failure('aborted');
 const release=reserve(o),lifetime=new Int32Array(new SharedArrayBuffer(4)),{signal,...fixed}=o,runId=randomUUID();
 let worker;
 try{worker=new Worker(new URL('./worker.mjs',import.meta.url),{workerData:{options:fixed,lifetime:lifetime.buffer,runId},resourceLimits:{maxOldGenerationSizeMb:128},stdout:true,stderr:true});}
 catch{release({forced:false});throw failure('transport');}
 worker.stdout.resume();worker.stderr.resume();
 const threadId=worker.threadId,pending=new Map();let ready=false,closing=false,exited=false,terminated=false,terminal,endpoint,observed,lastSnapshot=null,nextId=0,delivered=0,readyTimer,closeTimer,terminateTimer,closedReceipt,statusRequest;
 let resolveReady,rejectReady,resolveClose;
 const readyPromise=new Promise((a,b)=>{resolveReady=a;rejectReady=b;}),closedPromise=new Promise(resolve=>{resolveClose=resolve;});
 const marker={close:()=>close()};trackNativeSession(marker);
 function settle(code){for(const p of pending.values()){clearTimeout(p.timer);try{p.signal?.removeEventListener('abort',p.abort);}catch{}if(p.method==='read'&&code==='eof')p.resolve(null);else p.reject(failure(code));}pending.clear();}
 function finalize(){
  if(closedReceipt)return;
  const outputValid=!o.output||terminal?.output?.enabled===true&&terminal.output.closed===true&&typeof terminal.output.uncertain==='boolean';
  const forced=terminated||!exited||terminal?.socketClosed!==true||terminal?.forced!==false||!outputValid||terminal?.output?.uncertain===true;
  closedReceipt=freeze({reason:terminal?.reason??'transport',forced,socketClosed:terminal?.socketClosed===true,workerExited:exited,workerTerminated:terminated,stats:lastSnapshot,output:terminal?.output??null});
  clearTimeout(readyTimer);clearTimeout(closeTimer);clearTimeout(terminateTimer);try{signal?.removeEventListener('abort',abort);}catch{}
  release(closedReceipt);if(!forced)untrackNativeSession(marker);else marker.close=()=>Promise.resolve(closedReceipt);
  resolveClose(closedReceipt);
 }
 function beginClose(){
  if(closing)return;closing=true;Atomics.store(lifetime,0,1);clearTimeout(readyTimer);try{signal?.removeEventListener('abort',abort);}catch{}
  closeTimer=setTimeout(()=>{
   terminated=true;void worker.terminate().catch(()=>{});terminateTimer=setTimeout(finalize,1000);
  },o.closeTimeoutMs+(o.output?2*o.output.stopTimeoutMs:0));
 }
 function stop(code){
  if(closing)return;terminal={reason:code,socketClosed:false,forced:true};beginClose();rejectReady(failure(code));settle(code);
  try{worker.postMessage({method:'close',id:++nextId,reason:code,runId});}catch{terminated=true;void worker.terminate().catch(()=>{});}
 }
 function close(){stop('closed');return closedPromise;}
 const abort=()=>stop('aborted');signal?.addEventListener('abort',abort,{once:true});
 worker.on('message',m=>{
  if(m?.runId!==runId){stop('transport');return;}
  if(m?.type==='terminal'){
   if(typeof m.socketClosed!=='boolean'||typeof m.forced!=='boolean'||m.reason!=='eof'&&failure(m.reason).code!==m.reason||!m.stats||m.stats.workerThreadId!==threadId||m.stats.closing!==true||typeof m.stats.verified!=='boolean'){stop('transport');return;}
   const reason=terminal?.reason??m.reason;terminal={...m,reason};lastSnapshot=freeze(m.stats);beginClose();rejectReady(failure(reason));settle(reason);return;
  }
  if(closing)return;
  if(m?.type==='ready'&&!ready){
   try{if(m.endpoint?.remote?.address!==o.remote.address||m.endpoint.remote.port!==o.remote.port||!Number.isInteger(m.endpoint.local?.port)||m.endpoint.local.port<1||m.endpoint.local.port>65535||!address(m.endpoint.local.address)||m.observed?.mac?.toLowerCase()!==o.selection.mac||m.observed.hand!==o.selection.hand||o.selection.version!==undefined&&m.observed.version!==o.selection.version)throw failure('identity');}
   catch{stop('identity');return;}
   ready=true;endpoint=freeze(m.endpoint);observed=freeze(m.observed);clearTimeout(readyTimer);resolveReady();return;
  }
  if(m?.type!=='reply'||!pending.has(m.id)){stop('transport');return;}
  const p=pending.get(m.id);pending.delete(m.id);clearTimeout(p.timer);try{p.signal?.removeEventListener('abort',p.abort);}catch{}
  if(m.code){p.reject(failure(m.code));return;}
  if(p.method==='inspect')lastSnapshot=freeze(m.value);
  if(p.method==='read')delivered++;
  p.resolve(freeze(p.method==='read'?{...m.value,source:o.source}:m.value));
 });
 worker.on('error',()=>stop('transport'));
 worker.on('exit',code=>{
  exited=true;if(!closing){terminal={reason:'transport',socketClosed:false,forced:true};beginClose();rejectReady(failure('transport'));settle('transport');}
  if(code!==0)terminated=true;finalize();
 });
 readyTimer=setTimeout(()=>stop('deadline'),o.connectTimeoutMs+o.identityTimeoutMs+1000);
 if(signal?.aborted)abort();
 function request(method,payload,operationSignal){
  if(operationSignal!==undefined&&!(operationSignal instanceof AbortSignal))return Promise.reject(failure('input'));
  if(operationSignal?.aborted)return Promise.reject(failure('aborted'));if(closing||!ready)return Promise.reject(failure('closed'));
  if([...pending.values()].some(p=>p.method===method))return Promise.reject(failure('busy'));
  if(nextId>=Number.MAX_SAFE_INTEGER){stop('capacity');return Promise.reject(failure('capacity'));}
  return new Promise((resolve,reject)=>{
   const id=++nextId,timeout=method==='read'?o.readTimeoutMs:method==='query'||method==='vibrate'?o.writeTimeoutMs:method==='stopVibration'?2*(o.output?.stopTimeoutMs??1000):o.statusTimeoutMs,abort=()=>stop('aborted');
   const timer=setTimeout(()=>stop('deadline'),timeout+(method==='inspect'?0:1000));pending.set(id,{method,resolve,reject,timer,signal:operationSignal,abort});
   operationSignal?.addEventListener('abort',abort,{once:true});if(operationSignal?.aborted){abort();return;}
   try{worker.postMessage({method,id,runId,...(payload?{query:payload}:{})});}catch{stop('transport');}
  });
 }
 try{await readyPromise;}catch(error){const receipt=await closedPromise;Object.defineProperty(error,'closeResult',{value:receipt});throw error;}
 const read=async operationSignal=>{
  if(terminal?.reason==='eof'){await closedPromise;return null;}
  const value=await request('read',undefined,operationSignal);if(value===null)await closedPromise;return value;
 };
 return Object.freeze({protocol:o.protocol,transport:o.transport,source:o.source,selection:o.selection,endpoint,observed,
  get closed(){return closing;},closedPromise,read,
  sendQuery(value,operationSignal){let q;try{q=query(value,o);}catch(error){return Promise.reject(error);}return request('query',q,operationSignal);},
  ...(o.protocol==='driver'?{
   vibrate(value,operationSignal){let r;try{r=vibration(value,o);}catch(error){return Promise.reject(error);}return request('vibrate',r,operationSignal);},
   stopVibration(operationSignal){if(!o.output)return Promise.reject(failure('unsupported'));return request('stopVibration',undefined,operationSignal);},
  }:{}),
  inspect(){if(closing)return Promise.resolve(lastSnapshot);if(!statusRequest)statusRequest=request('inspect').finally(()=>{statusRequest=undefined;});return statusRequest;},
  stats:()=>Object.freeze({workerThreadId:threadId,workerExited:exited,closed:closing,delivered,pendingReads:[...pending.values()].filter(p=>p.method==='read').length,pendingQueries:[...pending.values()].filter(p=>p.method==='query').length,native:lastSnapshot}),
  close,
  [Symbol.asyncIterator](){return{async next(){const value=await read();return value===null?{done:true,value:undefined}:{done:false,value};},async return(){await close();return{done:true,value:undefined};}};},
 });
}
