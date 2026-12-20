import{createSource}from'../../core/index.js';
import{openCommandGattChannels,type CommandGattChannelLink}from'../../transports/bluetooth/command-gatt.js';
import type{DeviceBluetooth}from'../../transports/bluetooth/types.js';
import{AranetError,type AranetModel,type AranetOptions,type AranetConnection,type AranetReading}from'./types.js';
import{aranetProfile,aranetUuids,decodeAranetCurrent}from'./codec.js';
import{streamAranetHistory}from'./history.js';
import type{AranetHistoryParameter,AranetHistoryOptions}from'./history-types.js';
import{streamAranetNotifications,type AranetNotificationParameter,type AranetNotificationOptions,type AranetLogMetadata}from'./notification-history.js';
import{decodeAranetState,aranetSettingCommand,type AranetInterval}from'./settings.js';
const integer=(n:number,min:number,max:number)=>{if(!Number.isSafeInteger(n)||n<min||n>max)throw new AranetError('input');return n;};
const optionKeys=new Set(['model','targetUserId','connectionId','device','bluetooth','smartHomeEnabled','service','aranet4Format','notificationHistory','signal','clock','operationTimeoutMs','minReadIntervalMs']);
/** Snapshot config without invoking getters. Prevent credentials/unknown knobs being silently ignored. */
export function aranetOptions<M extends AranetModel>(input:AranetOptions<M>):AranetOptions<M>{
  if(!input||typeof input!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(input)))throw new AranetError('input');
  const out:Record<string,unknown>={};for(const key of Reflect.ownKeys(input)){const d=Object.getOwnPropertyDescriptor(input,key)!;if(typeof key!=='string'||!optionKeys.has(key)||!d.enumerable||!('value'in d))throw new AranetError('input');out[key]=d.value;}
  const o=out as unknown as AranetOptions<M>;aranetProfile(o.model,o.service,o.aranet4Format,o.notificationHistory);integer(o.operationTimeoutMs??10000,1,60000);integer(o.minReadIntervalMs??1000,0,3600000);
  if(o.smartHomeEnabled!==undefined&&typeof o.smartHomeEnabled!=='boolean'||o.clock!==undefined&&typeof o.clock!=='function')throw new AranetError('input');
  if(o.signal!==undefined&&(!(o.signal instanceof AbortSignal)))throw new AranetError('input');
  createSource({targetUserId:o.targetUserId,connectionId:o.connectionId,deviceId:'pending',transport:'bluetooth'});return o;
}
/** Owned browser/Capacitor structural GATT session. Explicit model/service/format selection,no scan loop,
 * background read,notification queue,setting write,cloud dependency or silent protocol fallback.
 * A timeout/abort disconnects and fences pending native work;shared ownership is retained until native settlement.
 */
export async function connectAranet<const M extends AranetModel>(input:AranetOptions<M>):Promise<AranetConnection<M>>{
  const o=aranetOptions(input),profile=aranetProfile(o.model,o.service,o.aranet4Format,o.notificationHistory);if(o.smartHomeEnabled!==true)throw new AranetError('input');
  const life=new AbortController(),timeout=o.operationTimeoutMs??10000,spacing=o.minReadIntervalMs??1000,clock=o.clock??Date.now;
  let closed=false,busy=false,sequence=0,lastReadAt:number|undefined,link:CommandGattChannelLink|undefined,closing:Promise<{forced:boolean}>|undefined;
  const cancels=new Set<(e:AranetError)=>void>();
  const check=()=>{if(closed||life.signal.aborted)throw new AranetError(o.signal?.aborted?'aborted':'closed');};
  const bounded=<T>(promise:Promise<T>)=>new Promise<T>((resolve,reject)=>{let done=false;const finish=(e?:AranetError,v?:T)=>{if(done)return;done=true;clearTimeout(timer);cancels.delete(cancel);e?reject(e):resolve(v as T);},cancel=(e:AranetError)=>finish(e),timer=setTimeout(()=>{finish(new AranetError('deadline'));void close();},timeout);cancels.add(cancel);promise.then(v=>finish(undefined,v),e=>finish(e instanceof AranetError?e:new AranetError('transport')));if(closed)cancel(new AranetError('closed'));});
  const abort=()=>{void close();};
  function close():Promise<{forced:boolean}>{
    if(closing)return closing;closed=true;o.signal?.removeEventListener('abort',abort);for(const cancel of[...cancels])cancel(new AranetError(o.signal?.aborted?'aborted':'closed'));life.abort();
    closing=Promise.resolve().then(async()=>{if(!link)return{forced:false};let timer:ReturnType<typeof setTimeout>|undefined;try{return await Promise.race([link.close(),new Promise<{forced:boolean}>(resolve=>{timer=setTimeout(()=>resolve({forced:true}),Math.min(timeout,2000));})]);}catch{return{forced:true};}finally{clearTimeout(timer);}});return closing;
  }
  async function operation<T>(run:()=>Promise<T>):Promise<T>{check();if(busy)throw new AranetError('busy');busy=true;try{const result=await run();check();return result;}catch(e){void close();throw e instanceof AranetError?e:new AranetError('transport');}finally{busy=false;}}
  o.signal?.addEventListener('abort',abort,{once:true});
  try{
    if(o.signal?.aborted)throw new AranetError('aborted');
    const bluetooth=o.bluetooth??(typeof navigator==='undefined'?undefined:(navigator as Navigator&{bluetooth?:DeviceBluetooth}).bluetooth);
    if(!o.device&&(!bluetooth||!o.bluetooth&&!globalThis.isSecureContext))throw new AranetError('input');
    const device=o.device??await bounded(bluetooth!.requestDevice({filters:[{namePrefix:o.model==='aranet4'?'Aranet4':o.model==='aranet2'?'Aranet2':o.model==='radiation'?'Aranet☢':'AranetRn'}],optionalServices:[profile.service,aranetUuids.informationService]}));check();
    link=openCommandGattChannels({device,expectedDeviceId:device.id,Error:AranetError,channels:[{id:'current',notify:false,writeWithResponse:true,protocol:{service:profile.service,command:aranetUuids.command,response:profile.currentCharacteristic,maxWriteBytes:8,maxNotifyBytes:512}},...(o.notificationHistory?[{id:'history-v1',notify:true,writeWithResponse:true,protocol:{service:profile.service,command:aranetUuids.command,response:aranetUuids.historyV1,maxWriteBytes:8,maxNotifyBytes:512}}]:[])]},life.signal,()=>{void close();});
    await bounded(link.ready);check();const source=createSource({targetUserId:o.targetUserId,connectionId:o.connectionId,deviceId:device.id,transport:o.bluetooth?.transport??device.transport??'web-bluetooth'});
    const readWord=async(characteristic:string)=>{const raw=await bounded(link!.read(profile.service,characteristic,{maxBytes:2}));check();if(raw.length!==2)throw new AranetError('format');return{value:new DataView(raw.buffer,raw.byteOffset,2).getUint16(0,true),raw};};
    const readInterval=async():Promise<AranetInterval>=>{const r=await readWord(aranetUuids.interval);return{seconds:r.value,raw:r.raw};};
    const readState=async()=>{const raw=await bounded(link!.read(profile.service,aranetUuids.state,{maxBytes:512}));check();return decodeAranetState(o.model,raw);};
    const metadata=async():Promise<AranetLogMetadata>=>{const count=await readWord(aranetUuids.totalReadings),interval=await readWord(aranetUuids.interval),age=await readWord(aranetUuids.age);return{totalReadings:count.value,intervalSeconds:interval.value,ageSeconds:age.value,raw:{totalReadings:count.raw,interval:interval.raw,age:age.raw}};};
    return Object.freeze({get closed(){return closed;},ready:Promise.resolve(),profile,source,
      current:()=>operation(async()=>{
        if(lastReadAt!==undefined){const remaining=spacing-(performance.now()-lastReadAt);if(remaining>0)await new Promise<void>((resolve,reject)=>{const fail=()=>{clearTimeout(timer);life.signal.removeEventListener('abort',fail);reject(new AranetError('closed'));},timer=setTimeout(()=>{life.signal.removeEventListener('abort',fail);resolve();},remaining);life.signal.addEventListener('abort',fail,{once:true});if(life.signal.aborted)fail();});}check();
        const raw=await bounded(link!.read(profile.service,profile.currentCharacteristic,{maxBytes:47}));check();lastReadAt=performance.now();const receivedTimeMs=clock();if(!Number.isFinite(receivedTimeMs))throw new AranetError('input');
        return{source,receivedTimeMs,sequence:sequence++,current:decodeAranetCurrent(o.model,raw,o.aranet4Format)}as AranetReading<M>;
      }),
      information:(field:'model'|'serial'|'firmware'|'hardware'|'manufacturer')=>{const fields={model:'2a24',serial:'2a25',firmware:'2a26',hardware:'2a27',manufacturer:'2a29'}as const;if(!Object.hasOwn(fields,field))return Promise.reject(new AranetError('input'));return operation(async()=>{const raw=await bounded(link!.read(aranetUuids.informationService,`0000${fields[field]}-0000-1000-8000-00805f9b34fb`,{maxBytes:256}));let value:string;try{value=new TextDecoder('utf-8',{fatal:true}).decode(raw);}catch{throw new AranetError('format');}return{field,value,raw};});},
      history:<P extends AranetHistoryParameter<M>>(parameter:P,input:AranetHistoryOptions={})=>streamAranetHistory({model:o.model,source,signal:life.signal,clock,check,acquire(){check();if(busy)throw new AranetError('busy');busy=true;},release(){busy=false;},write:command=>bounded(link!.write(command)),read:()=>bounded(link!.read(profile.service,aranetUuids.historyV2,{maxBytes:512})),close},parameter,input),
      logMetadata:()=>operation(metadata),settings:()=>operation(async()=>({state:await readState(),interval:await readInterval()})),
      setBluetoothRange:(value:'normal'|'extended')=>{const command=aranetSettingCommand('bluetoothRange',value);return operation(async()=>{const previous=await readState();await bounded(link!.write(command));const observed=await readState();return{setting:'bluetoothRange' as const,requested:value,command,previous,observed,verified:observed.bluetoothRange===value};});},
      setSmartHomeIntegration:(enabled:boolean)=>{const command=aranetSettingCommand('smartHomeEnabled',enabled);return operation(async()=>{const previous=await readState();await bounded(link!.write(command));const observed=await readState();return{setting:'smartHomeEnabled' as const,requested:enabled,command,previous,observed,verified:observed.smartHomeEnabled===enabled};});},
      ...(['aranet4','aranet2'].includes(o.model)?{
        notificationHistory:<P extends Extract<AranetHistoryParameter<M>,AranetNotificationParameter>>(parameter:P,input:AranetNotificationOptions={})=>streamAranetNotifications({model:o.model,source,signal:life.signal,enabled:o.notificationHistory===true,clock,check,acquire(){check();if(busy)throw new AranetError('busy');busy=true;},release(){busy=false;},metadata,write:command=>bounded(link!.write(command)),subscribe:receive=>bounded(link!.subscribe(receive)),unsubscribe:()=>bounded(link!.unsubscribe()),close},parameter,input),
        setMeasurementInterval:(minutes:1|2|5|10)=>{const command=aranetSettingCommand('measurementInterval',minutes);return operation(async()=>{await readState();const previous=await readInterval();await bounded(link!.write(command));const observed=await readInterval();return{setting:'measurementInterval' as const,requestedMinutes:minutes,command,previous,observed,verified:observed.seconds===minutes*60};});},
      }:{}),close,
    })as unknown as AranetConnection<M>;
  }catch(e){const closeResult=await close(),error=e instanceof AranetError?e:new AranetError('transport');Object.defineProperty(error,'closeResult',{value:closeResult});throw error;}
}
