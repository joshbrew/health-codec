import { CloudError, parseCloudJson } from '../../../cloud/helpers.js';
import { cleanNightscout, nightscoutCollection, nightscoutIdentifier, nightscoutInstanceId, nightscoutServerUrl } from './nightscout.js';
import type { NightscoutCollection } from './nightscout.js';
import type { Json } from '../../../cloud/types.js';

/** Structural Socket.IO client interface. The application supplies its optional browser/Node library. */
export interface NightscoutSocket {
 on(event:string,listener:(...args:any[])=>void):unknown;
 off(event:string,listener:(...args:any[])=>void):unknown;
 emit(event:string,payload:unknown,ack:(result:unknown)=>void):unknown;
 connect():unknown;disconnect():unknown;
}
export interface NightscoutSocketOptions {
 readonly path:string;readonly forceNew:true;readonly multiplex:false;readonly autoConnect:false;
 readonly transports:readonly ['websocket'];readonly reconnection:true;readonly reconnectionAttempts:5;
 readonly reconnectionDelay:1000;readonly reconnectionDelayMax:30000;readonly randomizationFactor:0.5;readonly timeout:number;
}
export interface NightscoutStorageChange {
 readonly kind:'create'|'update'|'delete';readonly collection:NightscoutCollection;readonly identifier:string;
 /** Arrival clock, never a signed provider event time or physiological observation. */
 readonly receivedTimeMs:number;
 readonly source:{readonly transport:'cloud';readonly providerUserId:string;readonly targetUserId:string;readonly serverUrl:string};
 /** Optional transient preview only. REST exact-object reconciliation remains authoritative. */
 readonly document?:Json;
}
export interface NightscoutStorageOptions {
 readonly serverUrl:string;readonly accessToken:string;readonly targetUserId:string;readonly collections:readonly NightscoutCollection[];readonly allowHttpLoopback?:boolean;
 readonly socketFactory:(url:string,options:NightscoutSocketOptions)=>NightscoutSocket;
 readonly onChange:(change:NightscoutStorageChange)=>void|Promise<void>;
 /** Required after every subscription/reconnection, including initial start. Enqueue host-authorized REST catch-up. */
 readonly onReconcile:(collections:readonly NightscoutCollection[])=>void|Promise<void>;
 readonly onError:(error:CloudError)=>void;
 readonly includeDocuments?:boolean;readonly maxQueue?:number;readonly maxEventBytes?:number;readonly acknowledgementTimeoutMs?:number;
 readonly signal?:AbortSignal;readonly now?:()=>number;
}
const bound=(n:number,min:number,max:number)=>{if(!Number.isSafeInteger(n)||n<min||n>max)throw new CloudError('invalid-input');return n;};
/** No connection on import/construction. Dedicated Socket.IO namespace, bounded queue, fail visibly on a gap. */
export function createNightscoutStorageStream(options:NightscoutStorageOptions){
 const base=nightscoutServerUrl(options.serverUrl,options.allowHttpLoopback),target=options.targetUserId,secret=options.accessToken;
 if(typeof target!=='string'||!target.length||target.length>256||typeof secret!=='string'||!secret.length||secret.length>16384||/\s/.test(secret)||!Array.isArray(options.collections)||!options.collections.length||typeof options.socketFactory!=='function'||typeof options.onChange!=='function'||typeof options.onReconcile!=='function'||typeof options.onError!=='function'||options.includeDocuments!==undefined&&typeof options.includeDocuments!=='boolean')throw new CloudError('invalid-input');
 const requested=options.collections.map(nightscoutCollection);if(new Set(requested).size!==requested.length)throw new CloudError('invalid-input');
 const capacity=bound(options.maxQueue??64,1,4096),maxBytes=bound(options.maxEventBytes??1024*1024,128,4*1024*1024),timeout=bound(options.acknowledgementTimeoutMs??10000,10,60000);
 const encoder=new TextEncoder(),now=options.now??Date.now;let state:'idle'|'connecting'|'ready'|'closed'='idle',socket:NightscoutSocket|undefined,timer:ReturnType<typeof setTimeout>|undefined,epoch=0,draining=false,granted:NightscoutCollection[]=[],instance='';
 let reconciling=false;
 const queue:NightscoutStorageChange[]=[],listeners=new Map<string,(...args:any[])=>void>();
 let resolveStart:((v:readonly NightscoutCollection[])=>void)|undefined,rejectStart:((e:CloudError)=>void)|undefined;
 function stop(){if(state==='closed')return;state='closed';epoch++;clearTimeout(timer);timer=undefined;queue.length=0;options.signal?.removeEventListener('abort',abort);if(socket){for(const[event,fn]of listeners)socket.off(event,fn);listeners.clear();socket.disconnect();socket=undefined;}rejectStart?.(new CloudError('closed'));resolveStart=undefined;rejectStart=undefined;}
 function fail(code:'protocol'|'capacity'|'forbidden'|'transient'|'closed'|'deadline'){if(state==='closed')return;rejectStart?.(new CloudError(code));rejectStart=undefined;stop();try{options.onError(new CloudError(code));}catch{/* Error reporting cannot retain a live connection. */}}
 function abort(){fail('closed');}
 async function drain(){if(draining||reconciling||state!=='ready')return;draining=true;try{while(queue.length&&state==='ready'&&!reconciling)await options.onChange(queue.shift()!);}catch{fail('protocol');}finally{draining=false;if(queue.length&&state==='ready'&&!reconciling)void drain();}}
 function event(kind:NightscoutStorageChange['kind'],input:unknown){
  if(state!=='ready')return;
  try{
   // Snapshot with core JSON depth/node limits; no caller-owned event object escapes.
   const encoded=JSON.stringify(input);if(encoded===undefined||encoder.encode(encoded).length>maxBytes)throw new CloudError('capacity');
   const value=parseCloudJson(encoded) as {[key:string]:Json};if(!value||typeof value!=='object'||Array.isArray(value))throw new CloudError('protocol');
   const collection=nightscoutCollection(value.colName);if(!granted.includes(collection))throw new CloudError('forbidden');
   const raw=value.doc;if(kind!=='delete'&&(!raw||typeof raw!=='object'||Array.isArray(raw)))throw new CloudError('protocol');
   const identifier=nightscoutIdentifier(kind==='delete'?value.identifier:(raw as {[k:string]:Json}).identifier??(raw as {[k:string]:Json})._id);
   const time=bound(now(),0,Number.MAX_SAFE_INTEGER);if(queue.length>=capacity)throw new CloudError('capacity');
   queue.push({kind,collection,identifier,receivedTimeMs:time,source:{transport:'cloud',providerUserId:instance,targetUserId:target,serverUrl:base},...(options.includeDocuments&&kind!=='delete'?{document:cleanNightscout(raw!)}:{})});void drain();
  }catch(e){fail(e instanceof CloudError&&e.code==='capacity'?'capacity':e instanceof CloudError&&e.code==='forbidden'?'forbidden':'protocol');}
 }
 return Object.freeze({
  async start():Promise<readonly NightscoutCollection[]>{
   if(state!=='idle')throw new CloudError('invalid-input');if(options.signal?.aborted){stop();throw new CloudError('closed');}state='connecting';
   instance=await nightscoutInstanceId(base,options.allowHttpLoopback);if((state as string)==='closed')throw new CloudError('closed');
   const pending=new Promise<readonly NightscoutCollection[]>((resolve,reject)=>{resolveStart=resolve;rejectStart=reject;});
   const listen=(name:string,fn:(...args:any[])=>void)=>{listeners.set(name,fn);socket!.on(name,fn);};
   try{
    // A Socket.IO namespace is independent of the HTTP reverse-proxy mount path.
    socket=options.socketFactory(new URL(base).origin+'/storage',{path:new URL(base).pathname.replace(/\/$/,'')+'/socket.io',forceNew:true,multiplex:false,autoConnect:false,transports:['websocket'],reconnection:true,reconnectionAttempts:5,reconnectionDelay:1000,reconnectionDelayMax:30000,randomizationFactor:0.5,timeout});
    listen('connect',()=>{
     if(state==='closed')return;state='connecting';const current=++epoch;let acknowledged=false;clearTimeout(timer);timer=setTimeout(()=>fail('transient'),timeout);
     try{socket!.emit('subscribe',{accessToken:secret,collections:[...requested]},(result:unknown)=>{
      if(current!==epoch||state==='closed'||acknowledged)return;acknowledged=true;clearTimeout(timer);timer=undefined;
      try{const raw=result as {success?:boolean;collections?:unknown};if(raw?.success!==true||!Array.isArray(raw.collections)||!raw.collections.length)throw new CloudError('forbidden');
       const accepted=raw.collections.map(nightscoutCollection);if(new Set(accepted).size!==accepted.length||accepted.some(c=>!requested.includes(c)))throw new CloudError('forbidden');granted=accepted;
       // Enable event queuing before asynchronous REST enqueue completes.
       state='ready';reconciling=true;timer=setTimeout(()=>fail('deadline'),timeout);
       void Promise.resolve().then(()=>options.onReconcile(Object.freeze([...granted]))).then(()=>{
        if(current!==epoch||state==='closed')return;clearTimeout(timer);timer=undefined;reconciling=false;resolveStart?.(Object.freeze([...granted]));resolveStart=undefined;rejectStart=undefined;void drain();
       },()=>{if(current===epoch)fail('protocol');});
      }catch{fail('forbidden');}
     });}catch{fail('transient');}
    });
    listen('disconnect',()=>{if(state==='closed')return;epoch++;state='connecting';reconciling=false;queue.length=0;clearTimeout(timer);timer=setTimeout(()=>fail('transient'),180000);});
    // Socket.IO performs bounded reconnect/backoff; the outer deadline also covers exhausted attempts.
    listen('connect_error',()=>{if(state==='closed')return;state='connecting';if(!timer)timer=setTimeout(()=>fail('transient'),180000);});
    for(const kind of ['create','update','delete'] as const)listen(kind,(v:unknown)=>event(kind,v));
    options.signal?.addEventListener('abort',abort,{once:true});if(options.signal?.aborted)abort();else{timer=setTimeout(()=>fail('transient'),timeout);socket.connect();}
   }catch{fail('transient');}
   return pending;
  },stop,
  status:()=>Object.freeze({state,queued:queue.length,collections:Object.freeze([...granted])})
 });
}
