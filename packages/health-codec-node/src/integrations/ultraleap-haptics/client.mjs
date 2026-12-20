import {fileURLToPath} from 'node:url';
import {decodeUltraleapHapticsHistory,decodeUltraleapHapticsControlPoint,decodeUltraleapHapticsFirmwareVersions} from 'health-codec/local/ultraleap-haptics';
import {openWireProcess} from '../../transports/process/wire-process.mjs';import {trackNativeSession,untrackNativeSession} from '../../native/lifecycle.mjs';
import {snapshotUltraleapHapticsOptions,UltraleapHapticsHostError as E} from './options.mjs';export {UltraleapHapticsHostError} from './options.mjs';
const leases=new Set(),u32=n=>Number.isInteger(n)&&n>=0&&n<=0xffffffff,big=n=>typeof n==='bigint'&&n>=0n&&n<=0xffffffffffffffffn,same=(a,b)=>a instanceof Uint8Array&&b instanceof Uint8Array&&a.length===b.length&&a.every((v,i)=>v===b[i]);
const ascii=v=>new TextEncoder().encode(v);
function version(v){for(const [k,value] of Object.entries({version_string:'4.1.1',long_version_string:'4.1.1-Windows-Win64',build_date:'2023-09-19',platform_name:'Windows-Win64',variant_name:'Public'}))if(!same(v?.[k],ascii(value)))throw new E('backend-version');if(v.major_version!==4||v.minor_version!==1||v.patch_version!==1)throw new E('backend-version');return v;}
function receipt(v){if(v?.nativeStatus!==0)throw new E('format');return v;}
function firmware(raw){const data=decodeUltraleapHapticsFirmwareVersions(raw);return {nativeStatus:0,firmware:data,raw:data.raw};}
/** Optional explicit native owner. No SDK/interpreter or device is loaded by import. */
export function createUltraleapHaptics(input){
 const o=snapshotUltraleapHapticsOptions(input);if(o.signal?.aborted)throw new E('aborted');
 const key=o.selection.kind==='device'?'device:'+Buffer.from(o.selection.identifier).toString('hex'):'mock:'+Buffer.from(o.selection.modelName).toString('hex')+':'+Buffer.from(o.selection.serialNumber).toString('hex');
 if(leases.has(key))throw new E('ownership');leases.add(key);
 let pipe,metadata,released=false,noProcessStarted=false,resolveExit,historySequence=0,validationFailure=null,hostFailure;const exited=new Promise(r=>{resolveExit=r;}),tracked={close};
 try{pipe=openWireProcess({executable:o.pythonExecutable,args:['-I','-u','-B',fileURLToPath(new URL('./bridge.py',import.meta.url))],signal:o.signal,timeoutMs:o.timeoutMs,closeTimeoutMs:o.closeTimeoutMs,maxBytes:262144,Error:E,registerCleanup:false,onExit:result=>{if(released)return;released=true;noProcessStarted=result===undefined;leases.delete(key);untrackNativeSession(tracked);resolveExit();}});}catch{leases.delete(key);throw new E('backend-missing');}
 trackNativeSession(tracked);
 function checkedFirmware(raw){try{return firmware(raw);}catch{hostFailure={code:'format',operation:'ulh_device_get_firmware_versions',firmwareFailure:{nativeStatus:0,rawBuffer:new Uint8Array(raw)}};throw new E('format');}}
 function identity(v){
  const s=o.selection;
  if(!v||!same(v.modelName,s.modelName)||!same(v.serialNumber,s.serialNumber)||v.isMock!==(s.kind==='sdk-mock')||v.connected!==true||!u32(v.connectionType)||!(v.identifier instanceof Uint8Array)||!v.identifier.length||v.identifier.length>=o.stringLimitBytes||v.identifier.includes(0)||(s.kind==='device'&&!same(v.identifier,s.identifier))||(metadata&&!same(v.identifier,metadata.identity.identifier)))throw new E('ownership');return v;
 }
 const {pythonExecutable,timeoutMs,signal,...init}=o;
 const ready=pipe.request('init',init).then(v=>{
  if(!v||v.profile!==o.profile||v.mode!==o.mode||v.selectionVerified!==true||v.physicalIdentityVerified!==false||v.emitting!==false||v.emissionEnabledByOwner!==false||v.hapeSupported!==true||v.hapeVersion!==3||v.historyCapacity!==o.historyCapacity||v.historyMode!==o.historyMode||!u32(v.controlPointUpdateFrequency)||!big(v.historyMaximum)||v.nativeWidths?.pointer!==8||v.nativeWidths.sizeT!==8||v.nativeWidths.status!==4||v.nativeWidths.bool!==1||v.nativeWidths.versionInfo!==56)throw new E('metadata');
  const selection=v.selection;if(!selection||selection.kind!==o.selection.kind||!same(selection.modelName,o.selection.modelName)||!same(selection.serialNumber,o.selection.serialNumber)||(selection.kind==='device'&&(selection.candidateIndex!==o.selection.candidateIndex||!same(selection.identifier,o.selection.identifier))))throw new E('ownership');
  metadata=structuredClone({...v,identity:identity(v.identity),libraryVersion:version(v.libraryVersion),firmware:checkedFirmware(v.firmware)});return structuredClone(metadata);
 }).catch(error=>{validationFailure=error instanceof E?error.code:'format';void close();throw error instanceof E?error:new E('format');});void ready.catch(()=>{});
 const closedPromise=exited.then(()=>close());
 async function close(){
  const r=await pipe.close();await exited;
  const noHandleOpened=noProcessStarted||r.noHandleOpened===true,handleClosed=r.handleClosed===true,contextExitRequired=r.contextExitRequired===true,contextClosed=r.contextClosed===true,listFreeRequired=r.listFreeRequired===true,listFreed=r.listFreed===true,nonemittingRequired=r.nonemittingRequired===true,nonemittingObserved=r.nonemittingObserved===true;
  return {forced:noProcessStarted?false:r.forced===true||(!noHandleOpened&&!handleClosed)||(r.contextExitRequired!==false&&!contextClosed)||(r.listFreeRequired!==false&&!listFreed)||(r.nonemittingRequired!==false&&!nonemittingObserved),processExited:true,noHandleOpened,unknownOwnership:r.unknownOwnership===true||(!noProcessStarted&&typeof r.noHandleOpened!=='boolean'),selectionVerified:r.selectionVerified===true,nonemittingRequired,nonemittingObserved,emissionEnabledByOwner:false,emittingAtClose:typeof r.emittingAtClose==='boolean'?r.emittingAtClose:null,handleClosed,contextExitRequired,contextClosed,listFreeRequired,listFreed,physicalStopAcknowledged:false,errors:Array.isArray(r.errors)?structuredClone(r.errors):[],...Object.fromEntries(['closeStatus','contextExitStatus','emissionQueryStatus'].filter(k=>Number.isInteger(r[k])).map(k=>[k,r[k]])),...((r.failure??hostFailure)?{failure:structuredClone(r.failure??hostFailure)}:{})};
 }
 async function native(method,args,validate){await ready;const value=await pipe.request(method,args);try{return validate(value);}catch(error){validationFailure=error instanceof E?error.code:'format';void close();throw error instanceof E?error:new E('format');}}
 function count(value){if(!Number.isSafeInteger(value)||value<1||value>o.historyCapacity)throw new E('input');return value;}
 async function history(method,n=o.historyCapacity){count(n);return native(method,{count:n},v=>{
  receipt(v);const expected=method==='read'?'ulh_device_'+(o.historyMode==='consume'?'consume':'get')+'_control_point_history':method;
  if(v.sequence!==historySequence+1||v.method!==expected||v.requestedCount!==n||!Number.isSafeInteger(v.writtenCount)||v.writtenCount<0||v.writtenCount>n)throw new E('sequence');
  const points=decodeUltraleapHapticsHistory(v.raw,v.writtenCount);historySequence++;return Object.freeze({...v,points,raw:points.length?new Uint8Array(points[0].raw.buffer,points[0].raw.byteOffset,v.writtenCount*36):new Uint8Array()});
 });}
 const boolean=(v,expected)=>{receipt(v);if(v.value!==expected)throw new E('ownership');return v;};
 const api=Object.freeze({
  ulh_get_version_info:()=>native('ulh_get_version_info',{},v=>({version:version(v?.version)})),
  ulh_device_get_info:()=>native('identity',{},v=>({identity:identity(v?.identity)})),
  ...Object.fromEntries([['ulh_device_get_identifier','identifier'],['ulh_device_get_model_name','modelName'],['ulh_device_get_serial_number','serialNumber']].map(([method,key])=>[method,()=>native(method,{},v=>{if(!same(v?.raw,metadata.identity[key]))throw new E('ownership');return v;})])),
  ulh_device_info_get_connection_type:()=>native('ulh_device_info_get_connection_type',{},v=>{if(v?.value!==metadata.identity.connectionType)throw new E('ownership');return v;}),
  ulh_device_info_is_mock:()=>native('ulh_device_info_is_mock',{},v=>boolean(v,o.selection.kind==='sdk-mock')),
  ulh_device_is_mock:()=>native('ulh_device_is_mock',{},v=>boolean(v,o.selection.kind==='sdk-mock')),
  ulh_device_is_connected:()=>native('ulh_device_is_connected',{},v=>{if(v?.value!==true)throw new E('ownership');return v;}),
  ulh_device_get_firmware_versions:()=>native('ulh_device_get_firmware_versions',{},v=>{receipt(v);return checkedFirmware(v.raw);}),
  ulh_device_get_control_point_update_frequency:()=>native('ulh_device_get_control_point_update_frequency',{},v=>{receipt(v);if(!u32(v.frequency))throw new E('format');return v;}),
  ulh_device_get_recent_control_point:()=>native('ulh_device_get_recent_control_point',{},v=>{receipt(v);const point=decodeUltraleapHapticsControlPoint(v.raw);return {nativeStatus:0,point,raw:point.raw};}),
  ulh_device_get_control_point_history:n=>history('ulh_device_get_control_point_history',n),
  ulh_device_consume_control_point_history:n=>history('ulh_device_consume_control_point_history',n),
  ulh_device_get_control_point_history_max_size:()=>native('ulh_device_get_control_point_history_max_size',{},v=>{receipt(v);if(!big(v.maxSize))throw new E('format');return v;}),
  async ulh_device_set_control_point_history_max_size(maxSize){if(!Number.isSafeInteger(maxSize)||maxSize<0||maxSize>4096)throw new E('input');return native('ulh_device_set_control_point_history_max_size',{maxSize},v=>{receipt(v);if(v.maxSize!==BigInt(maxSize))throw new E('format');return v;});},
  ulh_device_clear_control_point_history:()=>native('ulh_device_clear_control_point_history',{},receipt),
  ulh_device_hape_get_version:()=>native('ulh_device_hape_get_version',{},v=>{receipt(v);if(v.version!==3)throw new E('unsupported');return v;}),
  ulh_device_hape_is_supported:()=>native('ulh_device_hape_is_supported',{},v=>boolean(v,true)),
  ulh_device_hape_is_emitting:()=>native('ulh_device_hape_is_emitting',{},v=>boolean(v,false)),
 });
 return Object.freeze({ready,closedPromise,api,read:n=>history('read',n),metadata(){if(!metadata)throw new E('not-ready');if(pipe.closed)throw new E('closed');return structuredClone(metadata);},close,get closed(){return pipe.closed;},stats:()=>Object.freeze({...pipe.stats(),leaseHeld:!released,lastFailure:validationFailure??pipe.lastFailure?.code??null})});
}
