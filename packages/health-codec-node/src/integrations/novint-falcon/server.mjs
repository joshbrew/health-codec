import {createHash} from 'node:crypto';
import {novintFalconDevice} from 'health-codec-node/novint-falcon/device';
import {encodeHealthWire,decodeHealthWire} from 'health-codec/rpc/wire';
import {exposeHealthDevice} from 'health-codec-node/server';
import {nativeObject,nativeList} from '../../transports/process/native-validation.mjs';
import {withRequiredHealthResources,requiredHealthResources} from '../../server/resource-policy.mjs';
const limits={maxBytes:65536,maxNodes:4096,maxDepth:20};
const bad=()=>{throw new TypeError('Invalid trusted Novint Falcon server configuration');};
const fields=(v,keys)=>nativeObject(v,keys,TypeError,true);
const identity=v=>typeof v==='string'&&v.length>0&&v.length<=256&&!/[\x00-\x1f\x7f]/.test(v)&&Buffer.from(v).toString('utf8')===v;
function checked(input){
 try{
  const top=fields(input,['device','audience','resourceId']);if(!identity(top.resourceId))bad();
  const device=fields(top.device,['pythonExecutable','libraryPath','backend','firmware','selection','mode','timeoutMs','closeTimeoutMs','leaseMs','exchangeTimeoutMs','pollIntervalMs']);
  // Validate the exact selected native/common options without starting a process.
  novintFalconDevice(device);
  const audience=nativeList(top.audience,1,64,TypeError).map(value=>{const a=fields(value,['subject','targetUserId']);if(!identity(a.subject)||!identity(a.targetUserId))bad();return a;});
  const seen=new Set();for(const a of audience){const key=a.subject+'\0'+a.targetUserId;if(seen.has(key))bad();seen.add(key);}
  const config=decodeHealthWire(encodeHealthWire({device,audience,resourceId:top.resourceId},limits),limits);
  const resourceKeys=Object.freeze({device:'novint-falcon:resource:'+createHash('sha256').update(config.resourceId,'utf8').digest('hex')});
  return {config,resourceKeys,cleanupTimeoutMs:(device.closeTimeoutMs??2000)+2000,timeoutMs:Math.min(300000,Math.max(30000,(device.timeoutMs??10000)+1000))};
 }catch{bad();}
}
/** Inert host registry. Required service-local resource identity is independent
 * of backend/path/address/serial aliases and patient/audience attribution. */
export function novintFalconServerModule(input){
 const {config,resourceKeys,cleanupTimeoutMs,timeoutMs}=checked(input),url=new URL(import.meta.url);
 url.searchParams.set('config',new TextDecoder().decode(encodeHealthWire(config,limits)));
 return Object.freeze({moduleUrl:withRequiredHealthResources(url,resourceKeys),resourceKeys,cleanupTimeoutMs,timeoutMs});
}
/** Authentication/admission precedes any native setup;remote controls cannot
 * replace paths,devices,firmware,callbacks or the zero-command monitoring mode. */
export function createDevices(context){
 const url=new URL(import.meta.url),values=url.searchParams.getAll('config');if(values.length!==1)bad();
 const {config,resourceKeys}=checked(decodeHealthWire(values[0],limits)),required=requiredHealthResources(url);
 if(!required||Object.keys(required).length!==1||required.device!==resourceKeys.device)bad();
 if(!config.audience.some(a=>a.subject===context.subject&&a.targetUserId===context.targetUserId))return Object.create(null);
 return {device:exposeHealthDevice(novintFalconDevice(config.device),undefined,{commands:['status']})};
}
