import {teslasuitDevice} from 'health-codec/local/teslasuit';
import {encodeHealthWire,decodeHealthWire} from 'health-codec/rpc/wire';
import {exposeHealthDevice} from 'health-codec-node/server';
import {checkedProcessConfig,checkedProcessRequest,configLimits,snapshot} from './process-config.mjs';
import {createTeslasuitProcessHost} from './process.mjs';
import {own,token} from './host-config.mjs';
const invalid=()=>{throw Error('Invalid trusted Teslasuit server configuration');};
function checked(input){
 try{
  const c=own(snapshot(input),['backend','resourceId','audience','sourceId','selection','expectedSdkVersion','streams','device']);
  if(!token(c.resourceId)||!Array.isArray(c.audience)||!c.audience.length||c.audience.length>64)invalid();
  const seen=new Set();for(const value of c.audience){const a=own(value,['subject','targetUserId']);if(!token(a.subject)||!token(a.targetUserId))invalid();const key=a.subject+'\0'+a.targetUserId;if(seen.has(key))invalid();seen.add(key);}
  const process=checkedProcessConfig(c.backend);c.backend=process.config;
  const request=checkedProcessRequest({sourceId:c.sourceId,selection:c.selection,expectedSdkVersion:c.expectedSdkVersion,streams:c.streams},process.normalized);
  const device=own(c.device??{},['decode','maxBufferedReadings','maxBufferedBytes','closeTimeoutMs']);device.closeTimeoutMs??=Math.min(30000,c.backend.closeTimeoutMs+2000);c.device=device;
  if(device.closeTimeoutMs<c.backend.closeTimeoutMs+1000)invalid();
  teslasuitDevice({...device,...request,host:{api:{},open:async()=>invalid()}});return c;
 }catch{invalid();}
}
/** Trusted fixed read-only registry;no listener,worker,process,SDK or output starts on construction. */
export function teslasuitServerModule(input){
 const c=checked(input),moduleUrl=new URL(import.meta.url);moduleUrl.searchParams.set('config',new TextDecoder().decode(encodeHealthWire(c,configLimits)));
 return Object.freeze({moduleUrl,resourceKeys:Object.freeze({suit:'teslasuit:'+c.resourceId}),cleanupTimeoutMs:c.device.closeTimeoutMs+2000});
}
export async function createDevices(context){
 const raw=new URL(import.meta.url).searchParams.get('config');if(!raw)invalid();const c=checked(decodeHealthWire(raw,configLimits));
 if(!c.audience.some(a=>a.subject===context.subject&&a.targetUserId===context.targetUserId))throw Error('Teslasuit audience is not authorized');
 const host=createTeslasuitProcessHost(c.backend),device=teslasuitDevice({...c.device,host,sourceId:c.sourceId,selection:c.selection,expectedSdkVersion:c.expectedSdkVersion,streams:c.streams});
 const supervised={...device,commands:Object.freeze({status:async(request,operation)=>{
  const status=await device.commands.status(request,operation);
  return Object.freeze({...status,process:host.api.stats(),native:await host.api.inspect()});
 }}),async disconnect(operation){await device.disconnect(operation);if(device.api.lastCloseResult?.forced===true)throw Error('Teslasuit process cleanup unconfirmed');}};
 return {suit:exposeHealthDevice(supervised,undefined,{commands:['status']})};
}
