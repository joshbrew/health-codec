import {actronikaDevice} from 'health-codec/local/actronika';
import {encodeHealthWire,decodeHealthWire} from 'health-codec/rpc/wire';
import {exposeHealthDevice} from 'health-codec-node/server';
const limits={maxBytes:65536,maxNodes:4096,maxDepth:16};
const fail=()=>{throw Error('Invalid trusted Actronika server configuration');};
const text=v=>typeof v==='string'&&v.length>0&&v.length<=256&&!/[\x00-\x1f\x7f]/.test(v);
function fields(v,keys){
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!keys.includes(k)))fail();return v;
}
function checked(config){
 const c=fields(decodeHealthWire(encodeHealthWire(config,limits),limits),['providerModule','resourceId','sourceId','selection','device','sdkGlobalLogAudience']);
 if(typeof c.providerModule!=='string'||!text(c.resourceId))fail();
 const url=new URL(c.providerModule);
 if(url.protocol!=='file:'||url.search||url.hash||url.username||url.password||!['','localhost'].includes(url.hostname))fail();
 c.providerModule=url.href;
 const device=fields(c.device??{},['decode','maxBufferedReadings','maxBufferedBytes','closeTimeoutMs']);
 if(c.sdkGlobalLogAudience!==undefined){
  if(!Array.isArray(c.sdkGlobalLogAudience)||!c.sdkGlobalLogAudience.length||c.sdkGlobalLogAudience.length>64)fail();
  const seen=new Set();
  for(const audience of c.sdkGlobalLogAudience){
   fields(audience,['subject','targetUserId']);if(!text(audience.subject)||!text(audience.targetUserId))fail();
   const key=audience.subject+'\0'+audience.targetUserId;if(seen.has(key))fail();seen.add(key);
  }
 }
 // Reuse the canonical device validation;this private host can never be opened by the returned registry.
 actronikaDevice({...device,host:{api:{},open:async()=>fail()},sourceId:c.sourceId,selection:c.selection,logs:c.sdkGlobalLogAudience!==undefined});
 return c;
}
/** Inert trusted registry. Provider imports occur only in the session worker;network input cannot select code,identity,logging or native setup. */
export function actronikaServerModule(config){
 const c=checked(config),moduleUrl=new URL(import.meta.url),closeMs=c.device?.closeTimeoutMs??5000;
 moduleUrl.searchParams.set('config',new TextDecoder().decode(encodeHealthWire(c,limits)));
 return Object.freeze({moduleUrl,resourceKeys:Object.freeze({vest:'actronika:'+c.resourceId}),cleanupTimeoutMs:closeMs+2000});
}
export async function createDevices(context){
 const config=new URL(import.meta.url).searchParams.get('config');if(!config)fail();
 const c=checked(decodeHealthWire(config,limits));
 if(c.sdkGlobalLogAudience&&!c.sdkGlobalLogAudience.some(a=>a.subject===context.subject&&a.targetUserId===context.targetUserId))throw Error('SDK-global logs are not authorized for this audience');
 const provider=await import(c.providerModule);
 if(typeof provider.createActronikaHost!=='function')fail();
 const host=await provider.createActronikaHost(context);
 const device=actronikaDevice({...c.device,host,sourceId:c.sourceId,selection:c.selection,logs:c.sdkGlobalLogAudience!==undefined});
 const supervised={...device,async disconnect(context){
  await device.disconnect(context);
  // Includes failed/late acquisition and native callback release,not just a returned connection.
  if(device.api.lastCloseResult?.forced===true)throw Error('Actronika cleanup unconfirmed');
 }};
 return{vest:exposeHealthDevice(supervised,undefined,{commands:['status']})};
}
