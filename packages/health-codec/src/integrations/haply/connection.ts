import {HaplyError} from './error.js';
import {object} from './input.js';
import {snapshotHaplyOptions,type HaplyConnectionConfig} from './connection-options.js';
import {decodeHaplyFrame,decodeHaplyEvent,haplyProbe,encodeHaplyCommand} from './ws.js';
import {decodeHaplyHttpResponse} from './http.js';
import {assertHapticsSignal} from '../../local/haptics-request.js';
import type {HaplyErrorCode} from './error.js';
import type {HaplyJson,HaplyFrame,HaplyEvent,HaplyRawMessage,HaplyHttpVersionResponse} from './types.js';
import type {HaplyConnectionLimits,HaplyMonitoringOptions,HaplyEventsOptions,HaplyFamily,HaplySocket,HaplyCloseResult,HaplyObservation,HaplyMonitoringConnection,HaplyEventsConnection} from './connection-types.js';

const ownedSockets=new WeakSet<object>();
const bad=(code:HaplyErrorCode):never=>{throw new HaplyError(code);};
type Config=HaplyConnectionConfig;
function deferred<T>(){let resolve!:(v:T)=>void,reject!:(e:unknown)=>void;const promise=new Promise<T>((r,j)=>{resolve=r;reject=j;});void promise.catch(()=>{});return {promise,resolve,reject};}
function same(a:unknown,b:unknown):boolean {
  if(Object.is(a,b))return true;if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same((a as Record<string,unknown>)[k],(b as Record<string,unknown>)[k]));
}
/** One canonical monitor implementation in browser,Node22 or a host acquisition worker. No actuator writer exists here. */
async function connect(c:Config){
  const fetcher=c.fetch??globalThis.fetch,factory=c.socketFactory??(typeof globalThis.WebSocket==='function'?(url:string)=>new globalThis.WebSocket(url):undefined);
  if(typeof fetcher!=='function'||!factory)return bad('unsupported');if(c.signal?.aborted)return bad('aborted');
  const life=new AbortController(),startup=deferred<void>(),ended=deferred<HaplyCloseResult>(),waiters=new Set<(e:HaplyError)=>void>();
  let socket:HaplySocket|undefined,owned=false,socketClosed=false,closed=false,opened=false,factoryPending=false,factoryFailed=false,busy=false,waiting:ReturnType<typeof deferred<HaplyFrame|HaplyEvent>>|undefined;
  let closing:Promise<HaplyCloseResult>|undefined,cleanup:HaplyCloseResult|null=null,lastFailure:HaplyErrorCode|null=null,closeTimer:ReturnType<typeof setTimeout>|undefined;
  let version:HaplyHttpVersionResponse,versionRaw:HaplyRawMessage,inventory:HaplyFrame<'inventory'>|undefined,configuration:Readonly<Record<string,HaplyJson>>|undefined,sessionId:number|undefined;
  let received=0,delivered=0,probes=0,head=0,size=0,wireBytes=0,fetchBody:ReadableStream<Uint8Array>|null|undefined,reader:ReadableStreamDefaultReader<Uint8Array>|undefined;
  const queue=new Array<HaplyFrame|HaplyEvent|undefined>(c.maxQueuedEvents);
  const receipts=new WeakMap<object,{sequence:number;receivedTimeMs:number}>();
  const encodedProbe=c.selection?encodeHaplyCommand(haplyProbe(c.selection),c.decode):undefined;
  const probe=encodedProbe?new TextDecoder().decode(encodedProbe):undefined,probeBytes=encodedProbe?.byteLength??0;
  function release(){if(owned&&socket&&socketClosed){ownedSockets.delete(socket);owned=false;}}
  function detach(){if(!socket)return;for(const [type,listener]of [['open',onOpen],['message',onMessage],['error',onError],['close',onClose]] as const)socket.removeEventListener(type,listener as EventListener);}
  function finishClose(forced:boolean){
    if(cleanup)return;clearTimeout(closeTimer);cleanup=Object.freeze({forced,transportClosed:!socket||socketClosed,reason:lastFailure??'closed',outputDispatched:false});
    if(socketClosed)detach();release();ended.resolve(cleanup);
  }
  function close(code:HaplyErrorCode='closed'):Promise<HaplyCloseResult>{
    if(closing)return closing;closed=true;lastFailure??=code;closing=ended.promise;
    c.signal?.removeEventListener('abort',onAbort);const error=new HaplyError(lastFailure);for(const reject of [...waiters])reject(error);startup.reject(error);waiting?.reject(error);waiting=undefined;
    queue.fill(undefined);head=size=wireBytes=0;life.abort();
    try{void (reader?reader.cancel():fetchBody?.cancel())?.catch(()=>{});}catch{/* Borrowed transport may already be released. */}
    if((!socket&&!factoryPending)||socketClosed){finishClose(factoryFailed);return closing;}
    socket?.removeEventListener('message',onMessage as EventListener);socket?.removeEventListener('open',onOpen as EventListener);
    closeTimer=setTimeout(()=>finishClose(true),c.closeTimeoutMs);
    if(socket)try{socket.close(1000,'health-codec');}catch{finishClose(true);}return closing;
  }
  function fault(code:HaplyErrorCode){void close(code);}
  const onAbort=()=>fault('aborted');c.signal?.addEventListener('abort',onAbort,{once:true});if(c.signal?.aborted)fault('aborted');
  function bounded<T>(task:Promise<T>,timeout:number|undefined,signal?:AbortSignal):Promise<T>{
    return new Promise((resolve,reject)=>{
      let done=false;const finish=(error?:HaplyError,value?:T)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);waiters.delete(cancel);error?reject(error):resolve(value as T);};
      const cancel=(error:HaplyError)=>finish(error),abort=()=>{finish(new HaplyError('aborted'));fault('aborted');};
      const timer=timeout===undefined?undefined:setTimeout(()=>{finish(new HaplyError('deadline'));fault('deadline');},timeout);waiters.add(cancel);signal?.addEventListener('abort',abort,{once:true});
      void task.then(v=>finish(undefined,v),e=>{const error=e instanceof HaplyError?e:new HaplyError('source');finish(error);fault(error.code);});
      if(closed)finish(new HaplyError(lastFailure??'closed'));else if(signal?.aborted)abort();
    });
  }
  function selected(frame:HaplyFrame){
    const packet=frame.packet as unknown as Record<string,unknown>;if(packet.session_id!==sessionId&&sessionId!==undefined)return bad('identity');
    const rows=packet[c.selection!.family];if(!Array.isArray(rows))return bad('identity');const row=rows.find(v=>v.device_id===c.selection!.deviceId);if(!row)return bad('identity');
    const config=row.config as Readonly<Record<string,HaplyJson>>|undefined;
    if(config){if(configuration&&c.configurationPolicy==='pin'&&!same(configuration,config))return bad('identity');configuration=config;}
    return row;
  }
  function enqueue(value:HaplyFrame|HaplyEvent){
    const bytes=value.raw.bytes.byteLength;if(size===queue.length||wireBytes+bytes>c.maxQueuedEventBytes)return bad('capacity');
    queue[(head+size)%queue.length]=value;size++;wireBytes+=bytes;
  }
  function shift(){const value=queue[head]!;queue[head]=undefined;head=(head+1)%queue.length;size--;wireBytes-=value.raw.bytes.byteLength;return value;}
  function onOpen(){if(closed)return;if(socket!.url!==c.url||socket!.protocol!=='')fault('identity');else {opened=true;if(c.mode==='events')startup.resolve();}}
  function onMessage(event:MessageEvent){
    if(closed)return;const receivedTimeMs=Date.now();try{
      if(!opened||socket!.readyState!==1||socket!.url!==c.url||socket!.protocol!=='')return bad('identity');
      const input=typeof event.data==='string'?event.data:event.data instanceof ArrayBuffer?new Uint8Array(event.data):bad('format');
      if(c.mode==='events'){
        const value=decodeHaplyEvent(input,c.decode);if(received===Number.MAX_SAFE_INTEGER)return bad('capacity');received++;if(waiting){const q=waiting;waiting=undefined;q.resolve(value);}else enqueue(value);return;
      }
      let frame:HaplyFrame=decodeHaplyFrame(input,{...c.decode,kind:inventory?'update':'inventory'});
      if(inventory&&['inverse3','verse_grip','wireless_verse_grip','custom_verse_grip'].some(k=>(frame.packet as unknown as Record<string,unknown[]>)[k]?.some(row=>Object.hasOwn(row as object,'config'))))frame=decodeHaplyFrame(input,{...c.decode,kind:'inventory'});
      selected(frame);if(received===Number.MAX_SAFE_INTEGER)return bad('capacity');received++;receipts.set(frame,{sequence:received,receivedTimeMs});
      if(!inventory){inventory=frame as HaplyFrame<'inventory'>;sessionId=frame.packet.session_id!;startup.resolve();return;}
      if(waiting){const q=waiting;waiting=undefined;q.resolve(frame);}
      else if(frame.kind==='inventory')enqueue(frame);else bad('source');
    }catch(e){fault(e instanceof HaplyError?e.code:'source');}
  }
  function onError(){if(!closed)fault('source');}
  function onClose(){socketClosed=true;release();if(!closed)fault('closed');else finishClose(false);if(cleanup)detach();}
  async function readVersion(){
    const pending=Promise.resolve().then(()=>fetcher(c.versionUrl,{method:'GET',credentials:'omit',cache:'no-store',redirect:'error',signal:life.signal,headers:{Accept:'application/json'}}));
    void pending.then(response=>{if(closed)try{void response.body?.cancel().catch(()=>{});}catch{/* Late owned body. */}},()=>{});
    const response=await pending;if(closed)return bad(lastFailure??'closed');fetchBody=response.body;if(response.status!==200||response.redirected||response.url&&response.url!==c.versionUrl)return bad('source');
    if(!fetchBody)return bad('source');reader=fetchBody.getReader();let data=new Uint8Array(Math.min(1024,c.maxVersionBytes)),length=0,count=0;
    try{for(;;){if(++count>1024)return bad('capacity');const part=await reader.read();if(closed)return bad(lastFailure??'closed');if(part.done)break;
      if(!(part.value instanceof Uint8Array)||length+part.value.byteLength>c.maxVersionBytes)return bad('capacity');
      if(length+part.value.length>data.length){const next=new Uint8Array(Math.min(c.maxVersionBytes,Math.max(length+part.value.length,data.length*2)));next.set(data.subarray(0,length));data=next;}
      data.set(part.value,length);length+=part.value.length;}
    }finally{try{reader.releaseLock();}catch{/* An aborted host stream may retain a pending read. */}reader=undefined;}
    const reply=decodeHaplyHttpResponse('getVersion',200,data.subarray(0,length),{...c.decode,maxBytes:c.maxVersionBytes});if(reply.kind!=='success'||reply.packet.project_version!==c.expectedServiceVersion)return bad('identity');
    version=reply.packet;versionRaw=reply.raw;
  }
  async function start(){
    await readVersion();if(closed)return bad(lastFailure??'closed');
    factoryPending=true;let candidate:HaplySocket;
    try{candidate=factory!(c.url);}catch{factoryFailed=true;factoryPending=false;if(closed)finishClose(true);return bad('source');}
    factoryPending=false;
    if(!candidate||typeof candidate!=='object'||ownedSockets.has(candidate)||candidate.readyState!==0||candidate.url!==c.url||typeof candidate.send!=='function'||typeof candidate.close!=='function'||typeof candidate.addEventListener!=='function'||typeof candidate.removeEventListener!=='function')return bad('input');
    ownedSockets.add(candidate);owned=true;socket=candidate;
    socket.addEventListener('close',onClose);socket.addEventListener('error',onError);socket.addEventListener('open',onOpen);socket.addEventListener('message',onMessage as EventListener);
    socket.binaryType='arraybuffer';
    if(closed){try{socket.close(1000,'health-codec');}catch{finishClose(true);}return bad(lastFailure??'closed');}await startup.promise;
  }
  try{await bounded(start(),c.timeoutMs);if(closed)bad(lastFailure??'closed');}catch(e){const result=await close(e instanceof HaplyError?e.code:'source');const failure=e instanceof HaplyError?e:new HaplyError('source');Object.defineProperty(failure,'closeResult',{value:result,enumerable:false});throw failure;}
  async function read(signal?:AbortSignal){
    assertHapticsSignal(signal,()=>new HaplyError('input'));if(closed)return bad(lastFailure??'closed');if(signal?.aborted)return bad('aborted');if(busy)return bad('busy');busy=true;
    const task=async()=>{
      let value:HaplyFrame|HaplyEvent;
      if(size)value=shift();else{
        const pending=waiting=deferred<HaplyFrame|HaplyEvent>();
        if(c.mode==='state'){
          if(socket!.readyState!==1)return bad('closed');
          if(!Number.isSafeInteger(socket!.bufferedAmount)||socket!.bufferedAmount<0||socket!.bufferedAmount+probeBytes>c.maxSendBytes)return bad('capacity');if(closed)return bad(lastFailure??'closed');
          probes++;socket!.send(probe!);
        }
        value=await pending.promise;
      }
      const receipt=receipts.get(value);
      const reading=c.mode==='events'?value:Object.freeze({family:c.selection!.family,device:selected(value as HaplyFrame),configuration:configuration!,sequence:receipt!.sequence,receivedTimeMs:receipt!.receivedTimeMs,frame:value});
      if(c.observer){const observed=Promise.resolve().then(()=>c.observer!(reading,{signal:life.signal})).catch(()=>bad('callback'));
        await (c.mode==='events'?bounded(observed,c.timeoutMs):observed);}
      if(closed)return bad(lastFailure??'closed');delivered++;return reading;
    };
    try{return await bounded(task(),c.mode==='events'?undefined:c.timeoutMs,signal);}finally{busy=false;}
  }
  const api=Object.freeze({get inventory(){return inventory!;},get versionRaw(){return versionRaw;},get lastCloseResult(){return cleanup;}});
  return Object.freeze({get closed(){return closed;},closedPromise:ended.promise,read,close:()=>close(),api,
    status:()=>Object.freeze({closed,received,delivered,probes,queued:size,queuedWireBytes:wireBytes,busy,lastFailure,cleanup}),
    profile:()=>c.mode==='state'?Object.freeze({protocol:'haply-inverse-3.5' as const,mode:'monitoring' as const,endpoint:c.url,selection:c.selection!,sessionId:sessionId!,service:version,configuration:configuration!,configurationPolicy:c.configurationPolicy,rawScope:'whole-endpoint' as const}):Object.freeze({protocol:'haply-inverse-3.5' as const,mode:'service-events' as const,endpoint:c.url,serviceEndpoint:c.serviceUrl,service:version,rawScope:'service-wide' as const})});
}
export async function connectHaply<const F extends HaplyFamily>(options:HaplyMonitoringOptions<F>):Promise<HaplyMonitoringConnection<F>>{return await connect(snapshotHaplyOptions(options,'state')) as unknown as HaplyMonitoringConnection<F>;}
export async function connectHaplyEvents(options:HaplyEventsOptions):Promise<HaplyEventsConnection>{return await connect(snapshotHaplyOptions(options,'events')) as unknown as HaplyEventsConnection;}
