import{createSource}from'../../../core/index.js';
import{IHealthSdkError}from'./types.js';
import type{IHealthSdkModel,IHealthSdkOptions,IHealthSdkRuntime,IHealthSdkPacket,IHealthSdkConnection,IHealthSdkReceipt,IHealthSdkClose,IHealthSdkModule,IHealthSdkDeviceInfo}from'./types.js';
import{iHealthSdkModel}from'./runtime.js';import{copyIHealthSdkEvent,createIHealthSdkDecoder}from'./codec.js';
const owners=new WeakMap<object,object>();
const bound=(v:number,min:number,max:number)=>{if(!Number.isSafeInteger(v)||v<min||v>max)throw new IHealthSdkError('input');return v;};
const text=(v:unknown,max=256)=>{if(typeof v!=='string'||!v.trim()||v.length>max||/[\x00-\x1f\x7f]/.test(v))throw new IHealthSdkError('input');return v;};
/** One explicitly selected native SDK connection/workflow. No scan,backend import,license load,history deletion or automatic clock setting.
 * SDK-wide lease plus connected-device preflight protects untagged iOS events. Never share the manager with concurrent external acquisitions.
 * Close keeps the lease/listeners quarantined until actual disconnect/connect-terminal and outstanding native calls settle.
 */
export async function connectIHealthSdk<const M extends IHealthSdkModel>(model:M,input:IHealthSdkOptions<M>):Promise<IHealthSdkConnection<M>>{
 const selected=iHealthSdkModel(model),options={...input},id=text(input.deviceId),workflow=input.workflow??'measurement',clock=input.clock??Date.now;
 const source=createSource({targetUserId:text(input.targetUserId),connectionId:text(input.connectionId),deviceId:id,transport:'ihealth-sdk'}),authorize=input.authorize,onPacket=input.onPacket,onError=input.onError,onDisconnect=input.onDisconnect;
 const timeout=bound(input.operationTimeoutMs??15000,1,120000),closeTimeout=bound(input.closeTimeoutMs??2000,1,30000),maxPackets=bound(input.maxPendingPackets??16,1,256),maxBytes=bound(input.maxPendingBytes??1048576,1024,16777216),maxEvent=bound(input.maxEventBytes??262144,256,4194304),maxRecords=bound(input.maxHistoryRecords??1000,1,10000);
 if(typeof authorize!=='function'||typeof onPacket!=='function'||typeof input.runtime!=='function'||typeof clock!=='function'||!['measurement','history','observe'].includes(workflow))throw new IHealthSdkError('input');
 if(workflow==='history'&&(model==='BP3L'||input.acknowledgeHistorySideEffects!==true))throw new IHealthSdkError('input');
 const scale=model==='HS2'?{unit:bound((input as IHealthSdkOptions<'HS2'>).scale?.unit,0,255),deviceUserId:bound((input as IHealthSdkOptions<'HS2'>).scale?.deviceUserId,0,65535)}:undefined;
 const controller=new AbortController(),signal=input.signal,pending=new Set<Promise<unknown>>(),cancels=new Set<(e:IHealthSdkError)=>void>();
 let runtime:IHealthSdkRuntime|undefined,leased=false,closed=false,closing:Promise<IHealthSdkClose>|undefined,resolveClose:((v:IHealthSdkClose)=>void)|undefined,closeTimer:ReturnType<typeof setTimeout>|undefined;
 let profile:Readonly<Record<string,unknown>>,native:IHealthSdkModule,connected=false,connectPending=false,connectIssued=false,preflightPending=false,finalCheckPending=false,finalConfirmed=false,cleanupChecks=0,commandBusy=false,started:'measurement'|'history'|undefined,measurementSubmitted=false,stopped=false,resultSeen=false,sequence=0,queueBytes=0,pumping=false;
 const queue:IHealthSdkPacket<M>[]=[],subscriptions:{remove():void}[]=[];
 let decode:ReturnType<typeof createIHealthSdkDecoder<M>>;
 let preflightReply:((value:unknown)=>void)|undefined,connectedReply:(()=>void)|undefined;
 const report=(error:IHealthSdkError)=>{try{onError?.(error);}catch{}};
 const methods=new Map<string,(...args:unknown[])=>unknown>();
 function method(name:string){const found=methods.get(name);if(!found)throw new IHealthSdkError('native');return found;}
 function check(){if(closed||controller.signal.aborted)throw new IHealthSdkError(signal?.aborted?'aborted':'closed');}
 function finish(){if(!closed||!leased||pending.size||preflightPending||connectPending||connected)return;
  // A final native snapshot follows all submitted operations and the disconnect ACK. This fences async host proxies as well as direct void SDK calls.
  if(connectIssued&&!finalConfirmed){if(finalCheckPending||cleanupChecks>=2)return;cleanupChecks++;finalCheckPending=true;preflightPending=true;const p=track(Promise.resolve().then(()=>method('getAllConnectedDevices')()));void p.catch(()=>{});return;}
  for(const sub of subscriptions.splice(0))try{sub.remove();}catch{}
  signal?.removeEventListener('abort',abort);if(runtime&&owners.get(runtime.manager as object)===lease)owners.delete(runtime.manager as object);leased=false;clearTimeout(closeTimer);resolveClose?.({forced:false});
 }
 function track<T>(promise:Promise<T>){pending.add(promise);void promise.finally(()=>{pending.delete(promise);finish();}).catch(()=>{});return promise;}
 function wait<T>(promise:Promise<T>):Promise<T>{return new Promise((resolve,reject)=>{let done=false;const end=(e?:IHealthSdkError,v?:T)=>{if(done)return;done=true;clearTimeout(timer);cancels.delete(cancel);e?reject(e):resolve(v!);};const cancel=(e:IHealthSdkError)=>end(e);cancels.add(cancel);const timer=setTimeout(()=>{const e=new IHealthSdkError('deadline');end(e);fatal(e);},timeout);promise.then(v=>end(undefined,v),e=>end(e instanceof IHealthSdkError?e:new IHealthSdkError('native')));if(closed)cancel(new IHealthSdkError('closed'));});}
 function invoke(name:string,args:unknown[]=[]){return track(Promise.resolve().then(()=>{check();if(name==='startMeasure'||name==='measureOnline')measurementSubmitted=true;if(name==='stopMeasure')stopped=true;return method(name)(...args);}));}
 function disconnectNative(){if(!runtime||!methods.has('disconnect'))return;const p=track(Promise.resolve().then(()=>method('disconnect')(id)));void p.catch(()=>{});}
 function close():Promise<IHealthSdkClose>{if(closing)return closing;closed=true;controller.abort();queue.length=0;queueBytes=0;closing=new Promise(resolve=>{resolveClose=resolve;});
  for(const cancel of[...cancels])cancel(new IHealthSdkError(signal?.aborted?'aborted':'closed'));cancels.clear();
  closeTimer=setTimeout(()=>resolveClose?.({forced:true}),closeTimeout);
  if(connected||connectPending){if(connected&&measurementSubmitted&&!resultSeen&&!stopped&&methods.has('stopMeasure')){stopped=true;const p=track(Promise.resolve().then(()=>method('stopMeasure')(id)));void p.catch(()=>{});}disconnectNative();}
  // No runtime/lease exists if authorization or loading failed. Native calls still settle through their tracked promises.
  if(!leased){signal?.removeEventListener('abort',abort);clearTimeout(closeTimer);resolveClose!({forced:false});}else finish();
  try{onDisconnect?.();}catch{}return closing;
 }
 function fatal(error:IHealthSdkError){if(!closed){report(error);void close();}}
 function abort(){void close();}
 const lease={};if(signal?.aborted)throw new IHealthSdkError('aborted');signal?.addEventListener('abort',abort,{once:true});
 async function policy(operation:string){check();await wait(track(Promise.resolve().then(()=>{check();return authorize(Object.freeze({targetUserId:source.targetUserId,deviceId:id,model,operation}));})));check();}
 function pump(){if(pumping||closed)return;pumping=true;void(async()=>{try{while(queue.length&&!closed){const packet=queue.shift()!;await onPacket(packet);queueBytes=Math.max(0,queueBytes-packet.retainedBytes);}}catch{fatal(new IHealthSdkError('native'));}finally{pumping=false;}})();}
 function receive(value:unknown){try{const copy=copyIHealthSdkEvent(value,maxEvent),raw=copy.native;
  if(preflightPending){const action=runtime!.platform==='ios'&&(model==='HS2'||model==='BP5S')?'action_get_all_connected_devices':profile.ACTION_GET_ALL_CONNECTED_DEVICES;
   // Android's reviewed empty result is {},without an action or devices field.
   if(raw.action===action||runtime!.platform==='android'&&Object.keys(raw).length===0){preflightPending=false;const devices=runtime!.platform==='android'&&Object.keys(raw).length===0?[]:raw.devices;if(!Array.isArray(devices)||devices.some(v=>typeof v!=='string'))throw new IHealthSdkError('protocol');
    if(finalCheckPending){finalCheckPending=false;if(devices.includes(id)){connected=true;disconnectNative();}else finalConfirmed=true;}else preflightReply?.(devices);finish();return;}
  }
  if(closed)return;if(!connected)throw new IHealthSdkError('ownership');
  if(raw.mac!==undefined&&raw.mac!==id)return;if(raw.type!==undefined&&raw.type!==model)throw new IHealthSdkError('protocol');
  const data=decode(raw),time=clock();if(!Number.isFinite(time)||time<0)throw new IHealthSdkError('protocol');
  if(data.kind==='result')resultSeen=true;
  const packet={model,platform:runtime!.platform,source,sequence:sequence++,receivedTimeMs:time,...data,native:raw,retainedBytes:copy.bytes+4096+(data.records?.length??0)*2048}as IHealthSdkPacket<M>;
  if(queue.length+(pumping?1:0)>=maxPackets||queueBytes+packet.retainedBytes>maxBytes)throw new IHealthSdkError('capacity');queue.push(packet);queueBytes+=packet.retainedBytes;pump();
 }catch(e){fatal(e instanceof IHealthSdkError?e:new IHealthSdkError('protocol'));}}
 function managerEvent(kind:'connected'|'failed'|'disconnected',value:unknown){try{const raw=copyIHealthSdkEvent(value,16384).native;if(raw.mac!==id){if(!closed&&kind==='connected'&&raw.type===model)throw new IHealthSdkError('ownership');return;}if(raw.type!==undefined&&raw.type!==model)throw new IHealthSdkError('protocol');
  if(kind==='connected'){if(!connectPending&&!connected&&!closed)throw new IHealthSdkError('ownership');connectPending=false;connected=true;if(closed)disconnectNative();else connectedReply?.();}
  else if(kind==='failed'){connectPending=false;connected=false;if(!closed)fatal(new IHealthSdkError('native'));finish();}
  else{connected=false;if(!closed)fatal(new IHealthSdkError('closed'));finish();}
 }catch(e){fatal(e instanceof IHealthSdkError?e:new IHealthSdkError('protocol'));}}
 try{
  await policy('connect');runtime=await wait(track(Promise.resolve().then(()=>{check();return options.runtime(model);})));check();
  if(!runtime||!['ios','android'].includes(runtime.platform)||!runtime.manager||typeof runtime.manager.connectDevice!=='function'||typeof runtime.manager.getDevicesIDPS!=='function'||!runtime.module||typeof runtime.managerEvents?.addListener!=='function'||typeof runtime.deviceEvents?.addListener!=='function')throw new IHealthSdkError('native');
  if(owners.has(runtime.manager as object))throw new IHealthSdkError('ownership');owners.set(runtime.manager as object,lease);leased=true;
  native=runtime.module;profile=Object.freeze(Object.fromEntries(Object.entries(runtime.profile).filter(([,v])=>typeof v==='string')));
  const required=['getAllConnectedDevices','getBattery','disconnect',...(model==='HS2'?['measureOnline','getOfflineData']:['startMeasure']),...(model==='BP3L'||model==='BP5S'?['stopMeasure']:[]),...(model==='BP5S'?['getOffLineNum','getOffLineData','getFunctionInfo','getHardwareVersion']:[]),...(model==='PO3'?['getHistoryData']:[])];
  for(const name of required){const fn=(native as unknown as Record<string,unknown>)[name];if(typeof fn!=='function')throw new IHealthSdkError('native');methods.set(name,fn.bind(native));}
  const constants=['ACTION_GET_ALL_CONNECTED_DEVICES',...(model==='PO3'?['ACTION_LIVEDA_PO','ACTION_RESULTDATA_PO','ACTION_ERROR_PO','ACTION_OFFLINEDATA_PO','OFFLINEDATA_PO','PULSE_WAVE_PO','BLOOD_OXYGEN_PO','PULSE_RATE_PO']:model==='HS2'?['ACTION_ONLINE_RESULT_HS','WEIGHT_HS','ACTION_ERROR_HS','ACTION_HISTORICAL_DATA_HS','HISTORDATA_HS']:['ACTION_ONLINE_RESULT_BP','HIGH_BLOOD_PRESSURE_BP','LOW_BLOOD_PRESSURE_BP','PULSE_BP','ACTION_ERROR_BP','ACTION_ONLINE_PRESSURE_BP','BLOOD_PRESSURE_BP','ACTION_ONLINE_PULSEWAVE_BP','PULSEWAVE_BP',...(model==='BP5S'?['ACTION_HISTORICAL_DATA_BP','HISTORICAL_DATA_BP']:[])])];
  if(constants.some(key=>typeof profile[key]!=='string'||!profile[key]||(profile[key]as string).length>256))throw new IHealthSdkError('native');
  decode=createIHealthSdkDecoder(model,profile,maxRecords,runtime.platform);
  if(options.prepare)await wait(track(Promise.resolve().then(()=>{check();return options.prepare!(runtime!,controller.signal);})));check();
  for(const[k,event]of[['connected','event_device_connected'],['failed','event_device_connect_failed'],['disconnected','event_device_disconnect']]as const)subscriptions.push(runtime.managerEvents.addListener(event,value=>managerEvent(k,value)));
  subscriptions.push(runtime.deviceEvents.addListener(runtime.platform==='ios'?selected.iosEvent:selected.androidEvent,receive));
  preflightPending=true;const existing=new Promise<unknown>(resolve=>{preflightReply=resolve;});await Promise.all([wait(existing),wait(invoke('getAllConnectedDevices'))]).then(([devices])=>{if(!Array.isArray(devices)||devices.length!==0)throw new IHealthSdkError('ownership');});check();
  const connectedEvent=new Promise<void>(resolve=>{connectedReply=resolve;});
  await Promise.all([wait(connectedEvent),wait(track(Promise.resolve().then(()=>{check();connectPending=true;connectIssued=true;return runtime!.manager.connectDevice(id,model);}))) ]);check();
 }catch(e){await close();throw e instanceof IHealthSdkError?e:new IHealthSdkError('native');}
 async function command(operation:string,methodName:string,args:unknown[]=[]):Promise<IHealthSdkReceipt>{check();if(commandBusy)throw new IHealthSdkError('busy');commandBusy=true;try{await policy(operation);await wait(invoke(methodName,[id,...args]));check();return{operation,submitted:true,acknowledged:false,repeated:false};}catch(e){if(e instanceof IHealthSdkError&&['deadline','native'].includes(e.code))fatal(e);throw e;}finally{commandBusy=false;}}
 let startedReceipt:Promise<IHealthSdkReceipt>|undefined;
 function startMeasurement(){check();if(workflow==='history')return Promise.reject(new IHealthSdkError('busy'));if(startedReceipt){if(started!=='measurement')return Promise.reject(new IHealthSdkError('busy'));return startedReceipt.then(r=>({...r,repeated:true}));}started='measurement';const p=command('startMeasurement',model==='HS2'?'measureOnline':'startMeasure',scale?[scale.unit,scale.deviceUserId]:[]);startedReceipt=p;return p;}
 function requestHistory(input:{acknowledgeSdkSideEffects:true}){check();if(model==='BP3L'||input?.acknowledgeSdkSideEffects!==true) return Promise.reject(new IHealthSdkError('input'));if(workflow==='measurement')return Promise.reject(new IHealthSdkError('busy'));if(startedReceipt){if(started!=='history')return Promise.reject(new IHealthSdkError('busy'));return startedReceipt.then(r=>({...r,repeated:true}));}started='history';const p=command('requestHistory',model==='BP5S'?'getOffLineData':model==='HS2'?'getOfflineData':'getHistoryData');startedReceipt=p;return p;}
 const connection={model,source,workflow,native:native!,profile:profile!,get closed(){return closed;},close,startMeasurement,
  async getDeviceInfo():Promise<IHealthSdkDeviceInfo>{check();if(commandBusy)throw new IHealthSdkError('busy');commandBusy=true;try{await policy('getDeviceInfo');let reply!:(value:unknown)=>void;const response=new Promise<unknown>(resolve=>{reply=resolve;});const result=await Promise.all([wait(track(response)),wait(track(Promise.resolve().then(()=>{check();return runtime!.manager.getDevicesIDPS(id,reply);}))) ]);check();const raw=copyIHealthSdkEvent(result[0],16384).native;if(raw.serialNumber!==undefined&&raw.serialNumber!==id||raw.serialnumber!==undefined&&raw.serialnumber!==id)throw new IHealthSdkError('protocol');return raw as IHealthSdkDeviceInfo;}catch(e){if(e instanceof IHealthSdkError&&['deadline','native','protocol','capacity'].includes(e.code))fatal(e);throw e;}finally{commandBusy=false;}},
  begin(){if(workflow==='observe')return Promise.resolve(undefined);return workflow==='history'?requestHistory({acknowledgeSdkSideEffects:true}):startMeasurement();},
  getBattery(input:{acknowledgeClockSync?:boolean}={}){if(runtime!.platform==='ios'&&model==='PO3'&&input.acknowledgeClockSync!==true)return Promise.reject(new IHealthSdkError('input'));return command('getBattery','getBattery');},
  ...(model==='BP3L'||model==='BP5S'?{stopMeasurement:()=>command('stopMeasurement','stopMeasure')}:{}),
  ...(model==='BP3L'?{}:{requestHistory}),
  ...(model==='BP5S'?{getHistoryCount:()=>command('getHistoryCount','getOffLineNum'),getFunctionInfo:()=>command('getFunctionInfo','getFunctionInfo'),getHardwareVersion:()=>command('getHardwareVersion','getHardwareVersion')}:{}),
 };
 return connection as unknown as IHealthSdkConnection<M>;
}
