import {createHash} from 'node:crypto';
import {openHapticsDevice} from 'health-codec-node/openhaptics/device';
import {encodeHealthWire,decodeHealthWire} from 'health-codec/rpc/wire';
import {exposeHealthDevice} from 'health-codec-node/server';
import {nativeObject,nativeList} from '../../transports/process/native-validation.mjs';
const limits={maxBytes:65536,maxNodes:4096,maxDepth:20};
const bad=()=>{throw new TypeError('Invalid trusted OpenHaptics server configuration');};
const fields=(v,keys)=>nativeObject(v,keys,TypeError,true);
const identity=v=>typeof v==='string'&&v.length>0&&v.length<=256&&!/[\x00-\x1f\x7f]/.test(v)&&Buffer.from(v).toString('utf8')===v;
function checked(input){
 try{
  const top=fields(input,['device','audience']);
  const device=fields(top.device,['pythonExecutable','bridgeLibraryPath','libraryPath','profile','selection','mode','reads','timeoutMs','closeTimeoutMs','leaseMs']);
  // Inert canonical factory validates every host choice before serialization.
  openHapticsDevice(device);
  const audience=nativeList(top.audience,1,64,TypeError).map(value=>{
   const a=fields(value,['subject','targetUserId']);if(!identity(a.subject)||!identity(a.targetUserId))bad();return a;
  });
  const seen=new Set();for(const a of audience){const key=a.subject+'\0'+a.targetUserId;if(seen.has(key))bad();seen.add(key);}
  const config=decodeHealthWire(encodeHealthWire({device,audience},limits),limits);
  return {config,cleanupTimeoutMs:(device.closeTimeoutMs??2000)+2000,timeoutMs:Math.min(300000,Math.max(30000,(device.timeoutMs??10000)+1000))};
 }catch{bad();}
}
/** Inert native registry. Exact serial bytes identify one service-local resource,
 * independent of config-name/SDK/bridge/path/accessor aliases or target audience.
 */
export function openHapticsServerModule(input){
 const {config,cleanupTimeoutMs,timeoutMs}=checked(input),moduleUrl=new URL(import.meta.url);
 moduleUrl.searchParams.set('config',new TextDecoder().decode(encodeHealthWire(config,limits)));
 const serial=createHash('sha256').update(config.device.selection.serialNumber).digest('hex');
 return Object.freeze({moduleUrl,resourceKeys:Object.freeze({device:'openhaptics:serial:'+serial}),cleanupTimeoutMs,timeoutMs});
}
/** Exact subject+target admission happens before registration or native setup.
 * Remote input cannot select executables,SDKs,callbacks,devices or output modes.
 */
export function createDevices(context){
 const raw=new URL(import.meta.url).searchParams.get('config');if(!raw)bad();
 const {config}=checked(decodeHealthWire(raw,limits));
 if(!config.audience.some(a=>a.subject===context.subject&&a.targetUserId===context.targetUserId))return Object.create(null);
 return {device:exposeHealthDevice(openHapticsDevice(config.device),undefined,{commands:['status']})};
}
