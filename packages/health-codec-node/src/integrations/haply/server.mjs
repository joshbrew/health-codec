import {haplyDevice,haplyEventsDevice} from 'health-codec/local/haply/device';
import {encodeHealthWire,decodeHealthWire} from 'health-codec/rpc/wire';
import {exposeHealthDevice} from 'health-codec-node/server';
import {nativeObject,nativeList} from '../../transports/process/native-validation.mjs';
const limits={maxBytes:65536,maxNodes:4096,maxDepth:20};
const bad=()=>{throw Error('Invalid trusted Haply server configuration');};
const token=v=>typeof v==='string'&&v.length>0&&v.length<=256&&!/[\x00-\x1f\x7f]/.test(v)&&Buffer.from(v).toString('utf8')===v;
const common=['url','expectedServiceVersion','timeoutMs','closeTimeoutMs','maxVersionBytes','maxSendBytes','maxBytes','maxValues','maxDepth','maxValidationSteps'];
const fields=(input,keys)=>nativeObject(input,keys,TypeError,true);
function checked(input){
 try{
  const top=fields(input,['device','events','audience','resourceIds']);if(!top.device&&!top.events)bad();
  const device=top.device===undefined?undefined:fields(top.device,[...common,'selection','endpointAccess','configurationPolicy']);
  const events=top.events===undefined?undefined:fields(top.events,[...common,'serviceUrl','serviceWideAccess','maxQueuedEvents','maxQueuedEventBytes']);
  // Canonical factories validate/snapshot all native options without globals,I/O or SDK startup.
  if(device)haplyDevice(device);if(events)haplyEventsDevice(events);
  const audience=nativeList(top.audience,1,64,TypeError).map(v=>{
   const a=fields(v,['subject','targetUserId','endpointAccess','serviceWideEvents']);if(!token(a.subject)||!token(a.targetUserId))bad();
   for(const key of ['endpointAccess','serviceWideEvents'])if(a[key]!==undefined&&typeof a[key]!=='boolean')bad();
   if(a.endpointAccess&&!device||a.serviceWideEvents&&!events)bad();return a;
  });
  const seen=new Set();for(const a of audience){const key=a.subject+'\0'+a.targetUserId;if(seen.has(key))bad();seen.add(key);}
  const resourceIds=top.resourceIds===undefined?{}:fields(top.resourceIds,['device','events']);
  for(const[key,value]of Object.entries(resourceIds))if(!token(value)||key==='device'&&!device||key==='events'&&!events)bad();
  const config=decodeHealthWire(encodeHealthWire({...(device?{device}:{}),...(events?{events}:{}),audience,resourceIds},limits),limits);
  const options=[device,events].filter(Boolean),closeMs=Math.max(...options.map(o=>o.closeTimeoutMs??2000)),requestMs=Math.max(...options.map(o=>o.timeoutMs??10000));
  return {config,cleanupTimeoutMs:closeMs+2000,timeoutMs:Math.min(300000,Math.max(30000,requestMs+1000))};
 }catch{bad();}
}
/** Inert JSON-only registry. Multiple monitors are allowed unless the host explicitly supplies logical resource IDs. */
export function haplyServerModule(input){
 const {config,cleanupTimeoutMs,timeoutMs}=checked(input),moduleUrl=new URL(import.meta.url);moduleUrl.searchParams.set('config',new TextDecoder().decode(encodeHealthWire(config,limits)));
 const resourceKeys=Object.fromEntries(Object.entries(config.resourceIds).map(([id,value])=>[id,'haply:resource:'+value]));
 return Object.freeze({moduleUrl,resourceKeys:Object.freeze(resourceKeys),cleanupTimeoutMs,timeoutMs});
}
/** Exact authenticated audience admission precedes registration and all upstream version/socket work. */
export function createDevices(context){
 const raw=new URL(import.meta.url).searchParams.get('config');if(!raw)bad();const {config:c}=checked(decodeHealthWire(raw,limits));
 const audience=c.audience.find(a=>a.subject===context.subject&&a.targetUserId===context.targetUserId);if(!audience)throw Error('Haply audience is not authorized');
 const registrations=Object.create(null);
 if(c.device&&audience.endpointAccess)registrations.device=exposeHealthDevice(haplyDevice(c.device),undefined,{commands:['status']});
 if(c.events&&audience.serviceWideEvents)registrations.events=exposeHealthDevice(haplyEventsDevice(c.events),undefined,{commands:['status']});
 return registrations;
}
