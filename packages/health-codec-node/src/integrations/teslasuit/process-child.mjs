// Private,stock read-only SDK runner. No provider module,raw SDK command or output controller is accepted over IPC.
import {encodeHealthWire,decodeHealthWire} from 'health-codec/rpc/wire';
import {loadTeslasuitSdk} from './sdk.mjs';
import {createTeslasuitHost} from './host.mjs';
import {checkedProcessConfig,checkedProcessRequest,configLimits,wireLimits} from './process-config.mjs';
let c,r,runId,started=false,opening,connection,nativeReceipt,closing,ready=false,inFlight,pendingBytes=0,terminalSent=false,ownerAttempted=false,closeDeadline;
const lifetime=new AbortController(),queue=[];
function send(type,value){
 if(!process.connected)return;
 const bytes=encodeHealthWire(value,wireLimits(c));
 process.send({type,runId,bytes},error=>{if(error)void close();});
}
function rejectPending(){for(const q of [...queue,...(inFlight?[inFlight]:[])])q.reject(Error('closed'));queue.length=0;inFlight=undefined;pendingBytes=0;}
function pump(){
 if(!ready||closing||inFlight||!queue.length)return;
 inFlight=queue.shift();process.send({type:'event',runId,bytes:inFlight.bytes},error=>{if(error)void close();});
}
function push(event){
 if(closing)return Promise.reject(Error('closed'));
 try{
  if(event.kind==='deviceEvent'&&event.data.event!==1){if(terminalSent)throw Error('duplicate terminal');terminalSent=true;send('terminal',event);return Promise.resolve();}
  const bytes=encodeHealthWire(event,wireLimits(c));
  if(queue.length+Number(Boolean(inFlight))>=c.maxPendingReadings||pendingBytes+bytes.byteLength>c.maxPendingBytes)throw Error('capacity');
  return new Promise((resolve,reject)=>{pendingBytes+=bytes.byteLength;queue.push({sequence:event.sequence,bytes,resolve,reject});pump();});
 }catch{void failure('capacity');return Promise.reject(Error('capacity'));}
}
async function failure(code){if(!closing){try{send('failed',{code});}catch{}await close();}}
function close(){
 if(closing)return closing;
 // Also bound shutdown after the application disappears;no parent remains to enforce its kill deadline.
 closeDeadline=setTimeout(()=>process.exit(1),c?.closeTimeoutMs??5000);closeDeadline.unref();
 ready=false;lifetime.abort();rejectPending();
 closing=Promise.resolve().then(async()=>{
  try{await opening;}catch{}
  if(connection)try{nativeReceipt=await connection.close();}catch{}
  const result={runId,ownerAttempted,native:nativeReceipt??null,stats:connection?.stats()??null};
  if(process.connected){
   try{const bytes=encodeHealthWire(result,wireLimits(c??{maxMessageBytes:65536}));await new Promise(resolve=>process.send({type:'closed',runId,bytes},()=>resolve()));}catch{}
   if(process.connected)process.disconnect();
  }
  clearTimeout(closeDeadline);process.exitCode=0;return result;
 });return closing;
}
process.on('message',message=>{
 try{
  if(!message||typeof message!=='object')throw Error('format');
  if(message.type==='open'){
   if(started||!(message.bytes instanceof Uint8Array)||message.bytes.byteLength>configLimits.maxBytes)throw Error('format');started=true;
   const input=decodeHealthWire(message.bytes,configLimits);if(typeof input.runId!=='string'||input.runId.length!==36)throw Error('format');runId=input.runId;
   const checked=checkedProcessConfig(input.config);c=checked.config;r=checkedProcessRequest(input.request,checked.normalized);
   opening=Promise.resolve().then(async()=>{
    const sdk=await loadTeslasuitSdk(c.sdk);if(closing||lifetime.signal.aborted)return;
    const host=createTeslasuitHost(sdk,c.host);ownerAttempted=true;
    try{connection=await host.open(r,{push,fail:()=>{void failure('source');}},lifetime.signal);}
    catch(error){nativeReceipt=error&&typeof error==='object'?Object.getOwnPropertyDescriptor(error,'closeResult')?.value:undefined;throw error;}
    if(closing||lifetime.signal.aborted)return;
    send('ready',connection.descriptor);ready=true;pump();
   });
   opening.catch(error=>{const code=error?.code==='BACKEND_MISSING'?'backend-missing':['hash','platform','identity','version','capacity','initialization'].includes(error?.code)?error.code:'source';void failure(code);});
  }else if(message.type==='credit'){
   if(closing)return;if(!inFlight||message.runId!==runId||message.sequence!==inFlight.sequence)throw Error('format');
   const q=inFlight;inFlight=undefined;pendingBytes-=q.bytes.byteLength;q.resolve();pump();
  }else if(message.type==='status'){
   if(message.runId!==runId||!Number.isSafeInteger(message.id)||message.id<1)throw Error('format');send('status',{id:message.id,value:connection?.stats()??null});
  }else if(message.type==='close'){if(runId===undefined&&typeof message.runId==='string'&&message.runId.length===36)runId=message.runId;void close();}
  else throw Error('format');
 }catch{if(c)void failure('format');else{process.exitCode=1;if(process.connected)process.disconnect();}}
});
process.once('disconnect',()=>{void close();});
