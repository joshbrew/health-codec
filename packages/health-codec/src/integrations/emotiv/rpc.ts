import {cortexMethods} from './methods.js';
import type {CortexMethod,CortexParams,CortexResults} from './contracts.js';
import {CortexError,type CortexJson,type CortexReply,type CortexObject} from './models.js';
export interface CortexSocket extends EventTarget {
  readonly readyState:number;readonly bufferedAmount:number;
  send(text:string):void;close(code?:number,reason?:string):void;
  /** Optional native hard-close hook, used only after graceful close exceeds its bound. */
  terminate?():void;
}
export interface CortexRpcOptions {
  /** Secure Cortex endpoint; remote access requires an explicit allowRemote flag plus host trust/permissions. */
  readonly url?:string;readonly allowRemote?:boolean;
  /** Host owns certificate validation. Browser WebSocket is used by default; Node can inject health-codec-node/emotiv's verified TLS factory. */
  readonly createSocket?:(url:string)=>CortexSocket|Promise<CortexSocket>;
  readonly signal?:AbortSignal;readonly timeoutMs?:number;readonly closeTimeoutMs?:number;readonly maxPendingRequests?:number;readonly maxMessageBytes?:number;readonly maxOutboundBytes?:number;
  readonly onMessage?:(value:CortexObject,text:string)=>void;readonly onError?:(error:CortexError)=>void;
}
export interface CortexRpcClient {
  readonly closed:boolean;readonly endpoint:string;
  /** Full native method names/parameter/result hints; no automatic token substitution, retry or side-effect suppression. */
  call<M extends CortexMethod>(method:M,params:CortexParams[M],options?:{readonly signal?:AbortSignal;readonly timeoutMs?:number}):Promise<CortexReply<CortexResults[M]>>;
  stats():{readonly pendingRequests:number;readonly requests:number};
  close():Promise<{readonly forced:boolean;readonly socketClosed:boolean}>;
}
export const cortexInteger=(n:number,min:number,max:number)=>{if(!Number.isSafeInteger(n)||n<min||n>max)throw new CortexError('input');return n;};
export function cortexEndpoint(input='wss://localhost:6868',allowRemote=false){
  let url:URL;try{url=new URL(input);}catch{throw new CortexError('input');}
  if(url.protocol!=='wss:'||url.username||url.password||url.search||url.hash||url.pathname!=='/'||!allowRemote&&!['localhost','127.0.0.1','[::1]'].includes(url.hostname))throw new CortexError('input');return url.href;
}
/** Bounded finite JSON; rejects cycles/getters/unsafe integral values rather than losing native numeric precision silently. */
export function validateCortexJson(value:unknown,maxNodes=65536):asserts value is CortexJson {
  let nodes=0;const seen=new Set<object>();
  const visit=(v:unknown,depth:number)=>{if(++nodes>maxNodes||depth>24)throw new CortexError('capacity');if(v===null||typeof v==='boolean')return;if(typeof v==='string'){if(v.length>1048576)throw new CortexError('capacity');return;}if(typeof v==='number'){if(!Number.isFinite(v)||Number.isInteger(v)&&!Number.isSafeInteger(v))throw new CortexError('format');return;}if(typeof v!=='object'||!v||seen.has(v))throw new CortexError('format');seen.add(v);
    if(Array.isArray(v)){if(v.length>16384)throw new CortexError('capacity');const descriptors=Object.getOwnPropertyDescriptors(v);for(let i=0;i<v.length;i++){const d=descriptors[String(i)];if(!d||!('value'in d))throw new CortexError('format');visit(d.value,depth+1);}}
    else{if(Object.getPrototypeOf(v)!==Object.prototype&&Object.getPrototypeOf(v)!==null)throw new CortexError('format');const descriptors=Object.getOwnPropertyDescriptors(v);if(Object.keys(descriptors).length>4096)throw new CortexError('capacity');for(const [key,d]of Object.entries(descriptors)){if(['__proto__','prototype','constructor'].includes(key)||!('value'in d))throw new CortexError('format');if(d.value!==undefined)visit(d.value,depth+1);}}
    seen.delete(v);
  };visit(value,0);
}
export const cortexTextBytes=(text:string)=>new TextEncoder().encode(text).byteLength;
const used=new WeakSet<object>();
/** Single message listener, bounded multiplexing and monotonic request IDs. A deadline/abort closes the uncertain socket; mutations are never retried. */
export async function connectCortexRpc(input:CortexRpcOptions={}):Promise<CortexRpcClient>{
  const options={...input},endpoint=cortexEndpoint(options.url,options.allowRemote),timeout=cortexInteger(options.timeoutMs??10000,1,300000),closeTimeout=cortexInteger(options.closeTimeoutMs??2000,1,10000),maxPending=cortexInteger(options.maxPendingRequests??8,1,64),maxMessage=cortexInteger(options.maxMessageBytes??1048576,1024,16777216),maxOutbound=cortexInteger(options.maxOutboundBytes??1048576,1024,16777216);
  const pending=new Map<string,{finish:(error?:CortexError,value?:CortexReply<unknown>)=>void}>();let socket:CortexSocket|undefined,closed=false,closing:Promise<{forced:boolean;socketClosed:boolean}>|undefined,sequence=0;
  let rejectOpening:(e:CortexError)=>void=()=>{};
  const fail=(e:unknown)=>{if(closed)return;const error=e instanceof CortexError?e:new CortexError('transport');rejectOpening(error);for(const p of [...pending.values()])p.finish(error);void close().catch(()=>{});try{options.onError?.(error);}catch{}};
  const error=()=>fail(new CortexError('transport')),ended=()=>fail(new CortexError('closed')),aborted=()=>fail(new CortexError('aborted'));
  const message=(event:Event)=>{
    if(closed)return;try{const text=(event as MessageEvent).data;if(typeof text!=='string'||text.length>maxMessage||cortexTextBytes(text)>maxMessage)throw new CortexError('capacity');const value:unknown=JSON.parse(text);validateCortexJson(value);if(!value||typeof value!=='object'||Array.isArray(value))throw new CortexError('format');const obj=value as CortexObject;
      if(Object.hasOwn(obj,'id')){if(obj.jsonrpc!=='2.0'||typeof obj.id!=='string')throw new CortexError('format');const request=pending.get(obj.id);if(!request)return;
        if(Object.hasOwn(obj,'error')){const native=obj.error as CortexObject;if(Object.hasOwn(obj,'result')||!native||typeof native!=='object'||Array.isArray(native)||typeof native.code!=='number'||typeof native.message!=='string')throw new CortexError('format');request.finish(new CortexError('rpc',native as unknown as import('./models.js').CortexNativeError));}
        else{if(!Object.hasOwn(obj,'result'))throw new CortexError('format');request.finish(undefined,{result:obj.result,raw:obj as unknown as import('./models.js').CortexSuccess<unknown>,text});}
      }else options.onMessage?.(obj,text);
    }catch(e){fail(e instanceof CortexError?e:new CortexError('format'));}
  };
  function close():Promise<{forced:boolean;socketClosed:boolean}>{
    if(closing)return closing;closed=true;options.signal?.removeEventListener('abort',aborted);for(const p of [...pending.values()])p.finish(new CortexError('closed'));rejectOpening(new CortexError('closed'));
    if(!socket){closing=Promise.resolve({forced:false,socketClosed:false});return closing;}
    const current=socket;current.removeEventListener('message',message);current.removeEventListener('error',error);current.removeEventListener('close',ended);
    closing=new Promise(resolve=>{let done=false;const finish=(forced:boolean)=>{if(done)return;done=true;clearTimeout(timer);current.removeEventListener('close',onClose);resolve({forced,socketClosed:current.readyState===3});},onClose=()=>finish(false),timer=setTimeout(()=>{try{current.terminate?.();}catch{}finish(true);},closeTimeout);current.addEventListener('close',onClose);try{if(current.readyState===3)finish(false);else current.close(1000);}catch{finish(true);}});return closing;
  }
  try{
    if(options.signal?.aborted)throw new CortexError('aborted');options.signal?.addEventListener('abort',aborted,{once:true});
    const opening=Promise.resolve().then(()=>options.createSocket?options.createSocket(endpoint):new WebSocket(endpoint) as unknown as CortexSocket).then(candidate=>{if(!candidate||used.has(candidate)||![0,1].includes(candidate.readyState)||typeof candidate.send!=='function'||typeof candidate.close!=='function')throw new CortexError('ownership');used.add(candidate);if(closed){try{candidate.close(1000);}catch{}throw new CortexError('closed');}socket=candidate;candidate.addEventListener('message',message);candidate.addEventListener('error',error);candidate.addEventListener('close',ended);return candidate;});
    await new Promise<void>((resolve,reject)=>{let current:CortexSocket|undefined;const opened=()=>{cleanup();resolve();},cleanup=()=>{clearTimeout(timer);current?.removeEventListener('open',opened);},timer=setTimeout(()=>{cleanup();reject(new CortexError('deadline'));},timeout);rejectOpening=e=>{cleanup();reject(e);};opening.then(s=>{current=s;if(closed){rejectOpening(new CortexError('closed'));return;}if(s.readyState===1)opened();else s.addEventListener('open',opened);},e=>{cleanup();reject(e);});});
    return Object.freeze({endpoint,get closed(){return closed;},close,stats:()=>({pendingRequests:pending.size,requests:sequence}),
      async call<M extends CortexMethod>(method:M,params:CortexParams[M],callOptions:{signal?:AbortSignal;timeoutMs?:number}={}):Promise<CortexReply<CortexResults[M]>>{
        if(closed||socket!.readyState!==1)throw new CortexError('closed');if(callOptions.signal?.aborted)throw new CortexError('aborted');if(!Object.hasOwn(cortexMethods,method))throw new CortexError('unsupported');if(pending.size>=maxPending)throw new CortexError('busy');
        validateCortexJson(params);if(!params||typeof params!=='object'||Array.isArray(params))throw new CortexError('input');const spec=cortexMethods[method];for(const name of spec.required)if(!Object.hasOwn(params,name)||(params as Record<string,unknown>)[name]===undefined)throw new CortexError('input');
        const ms=cortexInteger(callOptions.timeoutMs??timeout,1,300000);if(!Number.isSafeInteger(sequence+1))throw new CortexError('capacity');const id=`health-codec:${++sequence}`,text=JSON.stringify({jsonrpc:'2.0',id,method,...(Object.keys(params).length?{params}:{})}),bytes=cortexTextBytes(text);if(bytes>maxMessage||socket!.bufferedAmount+bytes>maxOutbound)throw new CortexError('capacity');
        return new Promise((resolve,reject)=>{let done=false;const abort=()=>fail(new CortexError('aborted')),timer=setTimeout(()=>fail(new CortexError('deadline')),ms),finish=(error?:CortexError,value?:CortexReply<unknown>)=>{if(done)return;done=true;clearTimeout(timer);callOptions.signal?.removeEventListener('abort',abort);pending.delete(id);error?reject(error):resolve(value as CortexReply<CortexResults[M]>);};pending.set(id,{finish});callOptions.signal?.addEventListener('abort',abort,{once:true});try{socket!.send(text);}catch{fail(new CortexError('transport'));}});
      },
    });
  }catch(e){await close();throw e instanceof CortexError?e:new CortexError('transport');}
}
