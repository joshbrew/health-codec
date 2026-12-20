import{callbackDevice}from'../../../api/local.js';import type{CallbackDeviceDefinition,LocalBufferOptions}from'../../../api/local.js';
import{IHealthSdkError}from'./types.js';import type{IHealthSdkModel,IHealthSdkOptions,IHealthSdkSetup,IHealthSdkConnection,IHealthSdkPacket}from'./types.js';
import{connectIHealthSdk}from'./client.js';import{iHealthSdkModel}from'./runtime.js';
export type IHealthSdkDeviceOptions<M extends IHealthSdkModel>=Omit<IHealthSdkOptions<M>,keyof IHealthSdkSetup|'onPacket'|'onError'|'onDisconnect'|'signal'> & LocalBufferOptions;
type Metrics<M extends IHealthSdkModel>='events'|(M extends'HS2'?'weight':M extends'PO3'?'ppg'|'oxygenSaturation'|'heartRate':'bloodPressure'|'pressure'|'heartRate');
type Routes<M extends IHealthSdkModel>={[K in Metrics<M>]:{select:(packet:IHealthSdkPacket<M>)=>IHealthSdkPacket<M>|undefined;start?:(connection:IHealthSdkConnection<M>)=>unknown}};
export type IHealthSdkDevice<M extends IHealthSdkModel>=M extends IHealthSdkModel?CallbackDeviceDefinition<IHealthSdkSetup,IHealthSdkConnection<M>,IHealthSdkPacket<M>,Routes<M>>:never;
/** Selected native SDK with concrete model hints and familiar getters. A measurement getter submits its workflow once,after installing the reader.
 * History workflow returns native history packets through the same model getter or events;observe starts no measurement.
 * Every packet retains platform/native values,records,device clocks and exact copied SDK event. BP cuff waves are pressure,not optical PPG.
 * Read one PO3 packet for correlated SpO2/pulse/PPG:successive getters consume successive SDK events. Disconnect stops the physical session.
 */
export function iHealthSdkDevice<const M extends IHealthSdkModel>(model:M,input:IHealthSdkDeviceOptions<M>):IHealthSdkDevice<M>{
 iHealthSdkModel(model);const options={...input,...(model==='HS2'?{scale:{...(input as IHealthSdkDeviceOptions<'HS2'>).scale}}:{})};
 const keys=model==='HS2'?['weight']:model==='PO3'?['ppg','oxygenSaturation','heartRate']:['bloodPressure','pressure','heartRate'];
 const routes:Record<string,{start?:(c:IHealthSdkConnection<M>)=>unknown;select:(p:IHealthSdkPacket<M>)=>IHealthSdkPacket<M>|undefined}>=Object.fromEntries(keys.map(key=>[key,{start:(c:IHealthSdkConnection<M>)=>c.begin(),select:(p:IHealthSdkPacket<M>)=>{if(p.kind==='device-error')throw new IHealthSdkError('device-error');if(p.kind==='history'||p.kind==='history-empty')return p;
  if(key==='pressure')return p.kind==='pressure'||p.kind==='wave'?p:undefined;
  return p.kind==='result'||model==='PO3'&&p.kind==='live'?p:undefined;
 }}]));routes.events={select:(p:IHealthSdkPacket<M>)=>p};
 return callbackDevice({id:'ihealth-sdk:'+model,transport:'native',maxBufferedReadings:input.maxBufferedReadings,maxBufferedBytes:input.maxBufferedBytes,bufferWhileIdle:false,
  connect:(setup:IHealthSdkSetup,events,signal)=>connectIHealthSdk(model,{...options,targetUserId:setup.targetUserId,connectionId:setup.connectionId,signal,onPacket:events.push,onError:events.fail,onDisconnect:()=>events.fail()}as IHealthSdkOptions<M>),
  routes:routes as Routes<M>,retainedBytes:(p:IHealthSdkPacket<M>)=>p.retainedBytes,
 })as IHealthSdkDevice<M>;
}
