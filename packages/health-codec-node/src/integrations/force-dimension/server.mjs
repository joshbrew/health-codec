import {forceDimensionDevice} from 'health-codec-node/force-dimension/device';
import {encodeHealthWire,decodeHealthWire} from 'health-codec/rpc/wire';
import {exposeHealthDevice} from 'health-codec-node/server';
import {nativeObject,nativeList} from '../../transports/process/native-validation.mjs';
const limits={maxBytes:65536,maxNodes:4096,maxDepth:20};
const bad=()=>{throw new TypeError('Invalid trusted Force Dimension server configuration');};
const fields=(v,keys)=>nativeObject(v,keys,TypeError,true);
const identity=v=>typeof v==='string'&&v.length>0&&v.length<=256&&!/[\x00-\x1f\x7f]/.test(v)&&Buffer.from(v).toString('utf8')===v;
function checked(input){
 try{
  const top=fields(input,['device','audience']);
  const device=fields(top.device,['pythonExecutable','libraryPath','bridgePath','selection','mode','operations','timeoutMs','closeTimeoutMs','leaseMs']);
  // Canonical factory validates/snapshots host choices without spawning Python,
  // loading a native library,or consulting platform/device globals.
  forceDimensionDevice(device);
  const audience=nativeList(top.audience,1,64,TypeError).map(value=>{
   const a=fields(value,['subject','targetUserId']);if(!identity(a.subject)||!identity(a.targetUserId))bad();return a;
  });
  const seen=new Set();for(const a of audience){const key=a.subject+'\0'+a.targetUserId;if(seen.has(key))bad();seen.add(key);}
  const config=decodeHealthWire(encodeHealthWire({device,audience},limits),limits);
  return {config,cleanupTimeoutMs:(device.closeTimeoutMs??2000)+2000,timeoutMs:Math.min(300000,Math.max(30000,(device.timeoutMs??10000)+1000))};
 }catch{bad();}
}
/** Inert selected native registry. The mandatory service-local serial lease
 * spans workers and retains quarantine when native cleanup is unconfirmed.
 */
export function forceDimensionServerModule(input){
 const {config,cleanupTimeoutMs,timeoutMs}=checked(input),moduleUrl=new URL(import.meta.url);
 moduleUrl.searchParams.set('config',new TextDecoder().decode(encodeHealthWire(config,limits)));
 return Object.freeze({moduleUrl,resourceKeys:Object.freeze({device:'force-dimension:serial:'+config.device.selection.serialNumber}),cleanupTimeoutMs,timeoutMs});
}
/** Exact subject+target admission precedes registration and all native work.
 * Remote requests never supply the executable,SDK path,selection,mode or readers.
 */
export function createDevices(context){
 const raw=new URL(import.meta.url).searchParams.get('config');if(!raw)bad();
 const {config}=checked(decodeHealthWire(raw,limits));
 if(!config.audience.some(a=>a.subject===context.subject&&a.targetUserId===context.targetUserId))return Object.create(null);
 return {device:exposeHealthDevice(forceDimensionDevice(config.device),undefined,{commands:['status']})};
}
