import {NeonError,type NeonStatusEntry,type NeonJson,type NeonNativeResponse} from './models.js';
import {parseNeonJson,neonObject} from './json.js';
import {neonInteger} from './codec.js';
import {validateNeonStatusEntry} from './http.js';
export interface NeonStatusSocket {readonly readyState:number;close(code?:number,reason?:string):void;addEventListener(type:string,listener:EventListener):void;removeEventListener(type:string,listener:EventListener):void;}
export interface NeonStatusWatchOptions {
  readonly signal?:AbortSignal;readonly socketFactory?:(url:string)=>NeonStatusSocket;
  readonly maxQueuedMessages?:number;readonly maxQueuedBytes?:number;readonly maxMessageBytes?:number;readonly connectTimeoutMs?:number;
}
export interface NeonStatusUpdate {readonly entries:readonly NeonStatusEntry[];readonly native:NeonJson;}
/** Private implementation of the client's canonical watchStatus method. Status messages may be one component or a status envelope. */
export async function* watchStatus(options:NeonStatusWatchOptions,context:{readonly origin:string;readonly expectedDeviceId:string;readonly lifetime:AbortSignal;readonly setup:(signal:AbortSignal)=>Promise<void>;readonly authorize:(signal:AbortSignal)=>Promise<void>}):AsyncGenerator<NeonNativeResponse<NeonStatusUpdate>> {
  const o={...options},controller=new AbortController(),maxMessages=neonInteger(o.maxQueuedMessages??32,1,1024),maxBytes=neonInteger(o.maxQueuedBytes??1024**2,1024,16*1024**2),maxMessage=neonInteger(o.maxMessageBytes??262144,1,1024**2),timeout=neonInteger(o.connectTimeoutMs??10000,1,300000);
  let terminal:NeonError|undefined,queuedBytes=0,wake:(()=>void)|undefined,socket:NeonStatusSocket|undefined,timer:ReturnType<typeof setTimeout>|undefined;
  const queue:{reading:NeonNativeResponse<NeonStatusUpdate>;bytes:number}[]=[];
  const stop=(e:NeonError)=>{if(terminal)return;terminal=e;controller.abort();try{socket?.close(1000,'health-codec');}catch{}wake?.();};
  const abort=()=>stop(new NeonError('aborted')),closed=()=>stop(new NeonError('closed'));
  o.signal?.addEventListener('abort',abort,{once:true});context.lifetime.addEventListener('abort',closed,{once:true});
  const message:EventListener=event=>{if(terminal)return;try{const text=(event as MessageEvent).data;if(typeof text!=='string')throw new NeonError('format');if(text.length>maxMessage)throw new NeonError('capacity');const rawBytes=new TextEncoder().encode(text);if(rawBytes.length>maxMessage)throw new NeonError('capacity');const native=parseNeonJson(text);let entries:readonly NeonStatusEntry[];
      if(Array.isArray(native))entries=native.map(validateNeonStatusEntry);else{neonObject(native);entries=Array.isArray(native.result)?native.result.map(validateNeonStatusEntry):[validateNeonStatusEntry(native)];}
      if(entries.some(e=>e.model==='Phone'&&e.data.device_id!==context.expectedDeviceId))throw new NeonError('ownership');
      const bytes=rawBytes.length+text.length*2+1024;if(queue.length>=maxMessages||queuedBytes+bytes>maxBytes)throw new NeonError('capacity');queue.push({reading:{data:{entries,native},rawBytes,sourceText:text,receivedTimeMs:Date.now()},bytes});queuedBytes+=bytes;wake?.();
    }catch(e){stop(e instanceof NeonError?e:new NeonError('format'));}};
  const failed:EventListener=()=>stop(new NeonError('transport')),ended:EventListener=()=>stop(new NeonError('closed')),opened:EventListener=()=>{clearTimeout(timer);};
  try {
    if(o.signal?.aborted)abort();if(context.lifetime.aborted)closed();if(terminal)throw terminal;
    await context.setup(controller.signal);if(terminal)throw terminal;
    const url=new URL('/api/status',context.origin);url.protocol=url.protocol==='https:'?'wss:':'ws:';
    socket=o.socketFactory?o.socketFactory(url.href):new WebSocket(url.href);if(!socket||typeof socket.close!=='function'||typeof socket.addEventListener!=='function')throw new NeonError('input');
    socket.addEventListener('message',message);socket.addEventListener('error',failed);socket.addEventListener('close',ended);socket.addEventListener('open',opened);timer=setTimeout(()=>stop(new NeonError('deadline')),timeout);if(socket.readyState===1)opened(new Event('open'));else if(socket.readyState!==0)stop(new NeonError('closed'));
    for(;;){if(terminal)throw terminal;const next=queue.shift();if(!next){await new Promise<void>(resolve=>{wake=resolve;});wake=undefined;continue;}queuedBytes-=next.bytes;await context.authorize(controller.signal);if(terminal)throw terminal;yield next.reading;}
  }catch(e){throw e instanceof NeonError?e:new NeonError('transport');}
  finally {clearTimeout(timer);o.signal?.removeEventListener('abort',abort);context.lifetime.removeEventListener('abort',closed);controller.abort();queue.length=0;queuedBytes=0;if(socket){socket.removeEventListener('message',message);socket.removeEventListener('error',failed);socket.removeEventListener('close',ended);socket.removeEventListener('open',opened);try{socket.close(1000,'health-codec');}catch{}}}
}
