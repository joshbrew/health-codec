import {NeonError,type NeonNativeMethods,type NeonNativeResponse,type NeonStatusEntry,type NeonConnectedSensor,type NeonSensorName,type NeonEnvelope,type NeonObject} from './models.js';
import {parseNeonJson,stringifyNeonJson,neonObject} from './json.js';
import {neonInteger} from './codec.js';
import {watchStatus,type NeonStatusWatchOptions,type NeonStatusUpdate} from './watch-status.js';
export interface NeonClient {
  readonly origin:string;readonly expectedDeviceId:string;
  call<K extends keyof NeonNativeMethods>(method:K,input:NeonNativeMethods[K]['input'],request?:{readonly signal?:AbortSignal}):Promise<NeonNativeResponse<NeonNativeMethods[K]['output']>>;
  getStatus(request?:{readonly signal?:AbortSignal}):Promise<NeonNativeResponse<NeonNativeMethods['status']['output']>>;
  /** One verified-origin websocket, bounded queue, no automatic reconnect; unknown components and native lexical JSON survive. */
  watchStatus(options?:NeonStatusWatchOptions):AsyncGenerator<NeonNativeResponse<NeonStatusUpdate>>;
  close():void;
}
export interface NeonClientOptions {
  /** Explicit Companion HTTP origin. No credentials, arbitrary path/query, redirects or guessed device selection. */readonly origin:string;
  readonly expectedDeviceId:string;
  readonly fetch?:typeof globalThis.fetch;
  readonly authorize?:()=>void|Promise<void>;
  readonly timeoutMs?:number;readonly maxResponseBytes?:number;
}
const routes={status:['GET','/api/status'],startRecording:['POST','/api/recording:start'],stopRecording:['POST','/api/recording:stop_and_save'],cancelRecording:['POST','/api/recording:cancel'],sendEvent:['POST','/api/event'],getTemplate:['GET','/api/template_def'],getTemplateData:['GET','/api/template_data'],setTemplateData:['POST','/api/template_data'],getCameraControl:['GET','/api/camera_control'],setCameraControl:['POST','/api/camera_control'],getCalibration:['GET','/calibration.bin']} as const;
const text=(v:unknown,max=512)=>typeof v==='string'&&v.length>0&&v.length<=max&&!/[\x00-\x1f\x7f]/.test(v);
const integer=(v:unknown)=>typeof v==='bigint'||typeof v==='number'&&Number.isSafeInteger(v);
export function validateNeonStatusEntry(value:unknown):NeonStatusEntry {
  neonObject(value);if(!text(value.model))throw new NeonError('format');neonObject(value.data);const d=value.data as NeonObject;
  if(value.model==='Phone'&&!text(d.device_id))throw new NeonError('format');
  if(value.model==='Sensor'&&(!text(d.sensor)||!text(d.conn_type)||typeof d.connected!=='boolean'||d.connected&&(!text(d.protocol)||!text(d.ip)||typeof d.port!=='number'||!Number.isSafeInteger(d.port)||d.port<1||d.port>65535||typeof d.params!=='string'||d.params.length>4096||/[\r\n\0]/.test(d.params))))throw new NeonError('format');
  if(value.model==='Event'&&!integer(d.timestamp)||value.model==='Recording'&&d.rec_duration_ns!==undefined&&!integer(d.rec_duration_ns))throw new NeonError('format');return value as unknown as NeonStatusEntry;
}
/** Exact device-origin HTTP API; no retry/replay of recording/cancel/event writes. Every call is owner-authorized and identity-pinned. */
export function createNeonClient(input:NeonClientOptions):NeonClient {
  const o={...input};let url:URL;try{url=new URL(o.origin);}catch{throw new NeonError('input');}
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.pathname!=='/'||url.search||url.hash||!text(o.expectedDeviceId)||o.authorize!==undefined&&typeof o.authorize!=='function')throw new NeonError('input');
  const origin=url.origin,expectedDeviceId=o.expectedDeviceId,fetcher=o.fetch??globalThis.fetch;if(typeof fetcher!=='function')throw new NeonError('input');
  const timeout=neonInteger(o.timeoutMs??10000,1,300000),maxBytes=neonInteger(o.maxResponseBytes??1024*1024,1,16*1024*1024),life=new AbortController();let closed=false;
  async function operation<T>(signal:AbortSignal|undefined,run:(signal:AbortSignal)=>Promise<T>):Promise<T>{if(closed)throw new NeonError('closed');if(signal?.aborted)throw new NeonError('aborted');const controller=new AbortController();let cancel:(e:NeonError)=>void=()=>{};
    const abort=()=>{controller.abort();cancel(new NeonError('aborted'));},close=()=>{controller.abort();cancel(new NeonError('closed'));};signal?.addEventListener('abort',abort,{once:true});life.signal.addEventListener('abort',close,{once:true});const timer=setTimeout(()=>{controller.abort();cancel(new NeonError('deadline'));},timeout);
    try{return await Promise.race([Promise.resolve().then(()=>run(controller.signal)),new Promise<never>((_,reject)=>{cancel=reject;})]);}catch(e){throw e instanceof NeonError?e:new NeonError('transport');}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);life.signal.removeEventListener('abort',close);controller.abort();}
  }
  async function auth(signal:AbortSignal){if(closed)throw new NeonError('closed');if(signal.aborted)throw new NeonError('aborted');try{await o.authorize?.();}catch{throw new NeonError('ownership');}if(signal.aborted)throw new NeonError('aborted');if(closed)throw new NeonError('closed');}
  async function wire(path:string,method:string,signal:AbortSignal,body?:string,binary=false):Promise<NeonNativeResponse<unknown>>{
    await auth(signal);let response:Response;try{response=await fetcher(origin+path,{method,body,signal,redirect:'error',credentials:'omit',cache:'no-store',headers:{Accept:binary?'application/octet-stream':'application/json',...(body===undefined?{}:{'Content-Type':'application/json'})}});}catch{if(signal.aborted)throw new NeonError('aborted');throw new NeonError('transport');}
    let reader:ReadableStreamDefaultReader<Uint8Array>|undefined;
    try{if(response.status!==200)throw new NeonError('upstream',response.status);if(response.url&&new URL(response.url).origin!==origin)throw new NeonError('ownership');const length=response.headers.get('content-length');if(length!==null&&(!/^\d+$/.test(length)||Number(length)>maxBytes))throw new NeonError('capacity');
      const chunks:Uint8Array[]= [];let size=0;reader=response.body?.getReader();if(!reader)throw new NeonError('format');for(;;){if(signal.aborted)throw new NeonError('aborted');const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>maxBytes)throw new NeonError('capacity');chunks.push(new Uint8Array(part.value));}await auth(signal);const rawBytes=new Uint8Array(size);let p=0;for(const chunk of chunks){rawBytes.set(chunk,p);p+=chunk.length;}if(binary)return{data:rawBytes,rawBytes,receivedTimeMs:Date.now()};
      let sourceText:string;try{sourceText=new TextDecoder('utf-8',{fatal:true}).decode(rawBytes);}catch{throw new NeonError('format');}return{data:parseNeonJson(sourceText),sourceText,rawBytes,receivedTimeMs:Date.now()};
    }finally{if(reader){await reader.cancel().catch(()=>{});reader.releaseLock();}else{await response.body?.cancel().catch(()=>{});}}
  }
  async function status(signal:AbortSignal){const response=await wire('/api/status','GET',signal);neonObject(response.data);if(!Array.isArray(response.data.result))throw new NeonError('format');const entries=response.data.result.map(validateNeonStatusEntry),phones=entries.filter(e=>e.model==='Phone');if(phones.length!==1||phones[0].data.device_id!==expectedDeviceId)throw new NeonError('ownership');return response as NeonNativeResponse<NeonNativeMethods['status']['output']>;}
  async function call<K extends keyof NeonNativeMethods>(method:K,input:NeonNativeMethods[K]['input'],request:{readonly signal?:AbortSignal}={}):Promise<NeonNativeResponse<NeonNativeMethods[K]['output']>> {
    if(!Object.hasOwn(routes,method))throw new NeonError('input');const [verb,base]=routes[method];let path:string=base,body:string|undefined;
    if(['status','startRecording','stopRecording','cancelRecording','getTemplate','getTemplateData','getCalibration'].includes(method)&&input!==undefined)throw new NeonError('input');
    if(method==='sendEvent'){const event=input as NeonNativeMethods['sendEvent']['input'];if(!event||!text(event.name,4096)||event.timestamp!==undefined&&(typeof event.timestamp!=='bigint'||event.timestamp<0n||event.timestamp>0x7fffffffffffffffn))throw new NeonError('input');body=stringifyNeonJson({name:event.name,...(event.timestamp===undefined?{}:{timestamp:event.timestamp})});}
    if(method==='setTemplateData'){body=stringifyNeonJson(input);const snapshot=parseNeonJson(body);neonObject(snapshot);for(const value of Object.values(snapshot))if(!Array.isArray(value)||value.some(v=>typeof v!=='string'))throw new NeonError('input');}
    if(method==='getCameraControl'||method==='setCameraControl'){
      const parameters=input as Record<string,unknown>;if(!parameters||typeof parameters!=='object'||parameters.camera!==undefined&&parameters.camera!=='world')throw new NeonError('input');const query=new URLSearchParams({camera:'world'}),controls=['ae_mode','man_exp','gain','brightness','contrast','gamma'];
      if(method==='getCameraControl'){if(!controls.includes(parameters.control as string))throw new NeonError('input');query.set(parameters.control as string,'');}
      else {let count=0;for(const [key,value]of Object.entries(parameters)){if(key==='camera')continue;if(!controls.includes(key)||(key==='ae_mode'?!['auto','manual'].includes(value as string):!Number.isSafeInteger(value)))throw new NeonError('input');query.set(key,String(value));count++;}if(!count)throw new NeonError('input');}
      path+='?'+query.toString();
    }
    return operation(request.signal,async signal=>{if(method==='status')return await status(signal) as NeonNativeResponse<NeonNativeMethods[K]['output']>;await status(signal);const response=await wire(path,verb,signal,body,method==='getCalibration');if(method!=='getCalibration'){neonObject(response.data);if(method!=='setCameraControl'&&!Object.hasOwn(response.data,'result'))throw new NeonError('format');const result=response.data.result;
      if(['startRecording','stopRecording','cancelRecording'].includes(method)){neonObject(result);if(!text(result.id)||result.rec_duration_ns!==undefined&&!integer(result.rec_duration_ns))throw new NeonError('format');}
      if(method==='sendEvent'){neonObject(result);if(typeof result.timestamp!=='bigint'&&(typeof result.timestamp!=='number'||!Number.isSafeInteger(result.timestamp)))throw new NeonError('format');}
      if(method==='getTemplateData'||method==='setTemplateData'){neonObject(result);if(Object.values(result).some(v=>!Array.isArray(v)||v.some(x=>typeof x!=='string')))throw new NeonError('format');}
      if(method==='getTemplate'){neonObject(result);if(result.items!==undefined&&(!Array.isArray(result.items)||result.items.some(v=>{neonObject(v);return typeof v.widget_type!=='string';})))throw new NeonError('format');}
      if(method==='getCameraControl'){neonObject(result);if(typeof result.control_name!=='string'||typeof result.value_type!=='string')throw new NeonError('format');if(typeof result.current_value==='number'){if(!Number.isSafeInteger(result.current_value)||!Number.isSafeInteger(result.value_min)||!Number.isSafeInteger(result.value_max))throw new NeonError('format');}else if(typeof result.current_value!=='string'||!Array.isArray(result.allowed_values)||result.allowed_values.some(x=>typeof x!=='string'))throw new NeonError('format');}
    }return response as NeonNativeResponse<NeonNativeMethods[K]['output']>;});
  }
  return Object.freeze({origin,expectedDeviceId,call,getStatus:(request:{readonly signal?:AbortSignal}={})=>call('status',undefined,request),watchStatus:(options:NeonStatusWatchOptions={})=>watchStatus(options,{origin,expectedDeviceId,lifetime:life.signal,setup:async signal=>{await call('status',undefined,{signal});},authorize:signal=>operation(signal,auth)}),close(){closed=true;life.abort();}});
}
/** Select exactly one connected stream from native status; never pick a phone or silently fall back between transports. */
export function selectNeonSensor(status:NeonEnvelope<readonly NeonStatusEntry[]>,sensor:NeonSensorName,connectionType:'DIRECT'|'WEBSOCKET'='DIRECT'):NeonConnectedSensor {
  const matches=status.result.filter(e=>e.model==='Sensor'&&e.data.sensor===sensor&&e.data.connected===true&&e.data.conn_type===connectionType);if(matches.length!==1)throw new NeonError('unsupported');validateNeonStatusEntry(matches[0]);return matches[0].data as NeonConnectedSensor;
}
