import{sensoDevice}from'./device.mjs';
import{fields,snapshotOptions}from'./options.mjs';
import{nativeList}from'../../transports/process/native-validation.mjs';
import{encodeHealthWire,decodeHealthWire}from'health-codec/rpc/wire';
import{exposeHealthDevice}from'health-codec-node/server';
const limits={maxBytes:65536,maxNodes:4096,maxDepth:16},bad=()=>{throw Error('Invalid trusted Senso server configuration');};
const token=s=>typeof s==='string'&&s.length>0&&s.length<=256&&!/[\x00-\x1f\x7f]/.test(s)&&Buffer.from(s).toString('utf8')===s;
const probe=Object.freeze({targetUserId:'validation',connectionId:'validation',deviceId:'glove'});
function checked(input){
 try{
  const c=fields(input,['device','audience','resourceId']);if(c.resourceId!==undefined&&!token(c.resourceId))bad();
  if(!c.device||typeof c.device!=='object')bad();const d=fields(c.device,Reflect.ownKeys(c.device));
  for(const k of['source','signal','onObservation'])if(Object.hasOwn(d,k))bad();
  // The canonical inert definition validates all native/common options,including nested accessors.
  sensoDevice({...d,source:probe});
  const native={...d,source:probe};delete native.cache;delete native.maxSkippedReadings;const n=snapshotOptions(native);
  const audience=nativeList(c.audience,1,64,TypeError).map(value=>{
   const a=fields(value,['subject','targetUserId','endpointMetadata','output']);
   if(!token(a.subject)||!token(a.targetUserId))bad();
   for(const k of['endpointMetadata','output'])if(a[k]!==undefined&&typeof a[k]!=='boolean')bad();
   if(a.endpointMetadata&&!n.endpointMetadata||a.output&&!n.output)bad();return a;
  });
  const keys=new Set();for(const a of audience){const k=a.subject+'\0'+a.targetUserId;if(keys.has(k))bad();keys.add(k);}
  const config=decodeHealthWire(encodeHealthWire({device:d,audience,...(c.resourceId===undefined?{}:{resourceId:c.resourceId})},limits),limits);
  return{config,n,cleanupTimeoutMs:n.closeTimeoutMs+(n.output?2*n.output.stopTimeoutMs:0)+3000};
 }catch{bad();}
}
/** Inert host-owned registry. Pass all returned fields intact to the existing service/HTTP/socket worker. */
export function sensoServerModule(input){
 const{config,n,cleanupTimeoutMs}=checked(input),moduleUrl=new URL(import.meta.url);moduleUrl.searchParams.set('config',new TextDecoder().decode(encodeHealthWire(config,limits)));
 return Object.freeze({moduleUrl,resourceKeys:Object.freeze({glove:config.resourceId===undefined?'senso:'+n.transport+':'+n.remote.address+':'+n.remote.port+':'+n.selection.mac:'senso:resource:'+config.resourceId}),cleanupTimeoutMs});
}
/** Exact subject+target admission precedes native construction. No client setup/read maps to host configuration. */
export function createDevices(context){
 const raw=new URL(import.meta.url).searchParams.get('config');if(!raw)bad();const{config:c}=checked(decodeHealthWire(raw,limits));
 const admission=c.audience.find(a=>a.subject===context.subject&&a.targetUserId===context.targetUserId);if(!admission)throw Error('Senso audience is not authorized');
 const device={...c.device};device.endpointMetadata=Boolean(device.endpointMetadata&&admission.endpointMetadata);if(!admission.output)delete device.output;
 const{transport,...source}=context.source('glove','native');
 const definition=sensoDevice({...device,source});
 return{glove:exposeHealthDevice(definition,undefined,{commands:admission.output?['status','vibrate','stopVibration']:['status']})};
}
