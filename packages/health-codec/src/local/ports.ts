/** Raw byte transports. Device/firmware codecs remain explicit and live in their integration folders. */
export type BytePortErrorCode='input'|'busy'|'closed'|'aborted'|'deadline'|'capacity'|'transport'|'ownership';
export class BytePortError extends Error {
  constructor(readonly code:BytePortErrorCode){super(`Local byte transport: ${code}`);this.name='BytePortError';}
}
export interface BytePacket {
  readonly transport:'hid'|'usb'|'tcp';readonly bytes:Uint8Array;
  /** Host receipt time,never a device/acquisition clock. */readonly receivedTimeMs:number;
  /** HID report identifier is separate from the report payload. */readonly reportId?:number;
}
export interface BytePortOptions {
  readonly signal?:AbortSignal;readonly timeoutMs?:number;readonly closeTimeoutMs?:number;readonly maxPacketBytes?:number;
}
export interface ReadBytePort {
  readonly closed:boolean;readonly ready:Promise<void>;
  read(options?:{signal?:AbortSignal}):Promise<BytePacket>;
  /** Bounded caller wait. forced=true means native cleanup has not acknowledged; the device remains quarantined. */
  close():Promise<{forced:boolean}>;
}
export interface HidDeviceLike {
  readonly opened:boolean;
  open():Promise<void>;close():Promise<void>;
  sendReport(reportId:number,data:Uint8Array<ArrayBuffer>):Promise<void>;
  sendFeatureReport?(reportId:number,data:Uint8Array<ArrayBuffer>):Promise<void>;
  receiveFeatureReport?(reportId:number):Promise<DataView>;
  addEventListener(type:string,listener:EventListener):void;removeEventListener(type:string,listener:EventListener):void;
}
export interface HidPortOptions extends BytePortOptions {readonly maxQueuedReports?:number;readonly maxQueuedBytes?:number;/** null waits for native events until cancellation/close;open/write deadlines still apply. */readonly readTimeoutMs?:number|null;/** Fault observer;never called for a normal close. */readonly onError?:(error:BytePortError)=>void}
export interface HidBytePort extends ReadBytePort {
  readonly error?:BytePortError;
  write(bytes:Uint8Array,options:{reportId:number;signal?:AbortSignal}):Promise<void>;
  writeFeature(bytes:Uint8Array,options:{reportId:number;signal?:AbortSignal}):Promise<void>;
  /** Exact owned native feature-report bytes,including any native report prefix. No stripping or sensor interpretation. */
  readFeature(reportId:number,options?:{signal?:AbortSignal}):Promise<Uint8Array>;
}
export interface UsbDeviceLike {
  readonly opened:boolean;readonly configuration:{readonly configurationValue:number}|null;
  open():Promise<void>;close():Promise<void>;selectConfiguration(value:number):Promise<void>;
  claimInterface(interfaceNumber:number):Promise<void>;selectAlternateInterface(interfaceNumber:number,alternate:number):Promise<void>;
  transferIn(endpoint:number,length:number):Promise<{readonly status:'ok'|'stall'|'babble';readonly data?:DataView|null}>;
  transferOut(endpoint:number,data:Uint8Array<ArrayBuffer>):Promise<{readonly status:'ok'|'stall'|'babble';readonly bytesWritten:number}>;
}
export interface UsbPortOptions extends BytePortOptions {
  readonly configurationValue?:number;readonly interfaceNumber:number;readonly alternateSetting?:number;
  readonly inputEndpoint:number;readonly outputEndpoint?:number;readonly readLength:number;
}
export interface UsbBytePort extends ReadBytePort {write(bytes:Uint8Array,options?:{signal?:AbortSignal}):Promise<void>}
const integer=(value:number,min:number,max:number)=>{if(!Number.isSafeInteger(value)||value<min||value>max)throw new BytePortError('input');return value;};
const ownership=new WeakSet<object>();
function ownedBytes(input:Uint8Array,max:number):Uint8Array<ArrayBuffer>{
  if(!(input instanceof Uint8Array)||input.byteLength>max||typeof SharedArrayBuffer!=='undefined'&&input.buffer instanceof SharedArrayBuffer)throw new BytePortError('input');return new Uint8Array(input);
}
/** Keeps a physical-device lease until both opening/in-flight calls and native close settle. */
function lifetime(device:{readonly opened:boolean;open():Promise<void>;close():Promise<void>},options:BytePortOptions,onClose:()=>void){
  options={...options};
  const timeout=integer(options.timeoutMs??30000,1,300000),closeTimeout=integer(options.closeTimeoutMs??2000,1,30000),maxPacketBytes=integer(options.maxPacketBytes??65536,1,16*1024**2);
  if(!device||typeof device.open!=='function'||typeof device.close!=='function')throw new BytePortError('input');
  if(options.signal?.aborted)throw new BytePortError('aborted');if(device.opened||ownership.has(device))throw new BytePortError('ownership');ownership.add(device);
  let closed=false,reason:BytePortError|undefined,closing:Promise<{forced:boolean}>|undefined,opening:Promise<void>,stop:Promise<void>|undefined;
  const pending=new Set<Promise<unknown>>();
  const cancelCalls=new Set<(error:BytePortError)=>void>();
  const track=<T>(promise:Promise<T>)=>{pending.add(promise);void promise.finally(()=>pending.delete(promise)).catch(()=>{});return promise;};
  function close(error=new BytePortError('closed')):Promise<{forced:boolean}>{
    if(closing)return closing;let finishClose!:(result:{forced:boolean})=>void;closing=new Promise(resolve=>{finishClose=resolve;});closed=true;reason=error;options.signal?.removeEventListener('abort',aborted);for(const cancel of [...cancelCalls])cancel(error);try{onClose();}catch{}
    // Close now to interrupt transfers; if opening completes late, close that newly opened handle too.
    stop=Promise.resolve().then(()=>device.close()).catch(()=>{});
    const settled=(async()=>{await opening.catch(()=>{});await Promise.allSettled([...pending]);await stop;try{if(device.opened)await device.close();if(device.opened)return false;}catch{return false;}ownership.delete(device);return true;})();
    const timer=setTimeout(()=>finishClose({forced:true}),closeTimeout);void settled.then(ok=>{clearTimeout(timer);finishClose({forced:!ok});});return closing;
  }
  const aborted=()=>{void close(new BytePortError('aborted'));};options.signal?.addEventListener('abort',aborted,{once:true});
  // Register physical opening synchronously before a signal can run cleanup.
  opening=track(Promise.resolve().then(()=>{if(closed)throw reason;return device.open();}));
  async function call<T>(operation:()=>Promise<T>,signal?:AbortSignal,deadlineMs:number|null=timeout):Promise<T>{
    if(closed)throw reason;if(signal?.aborted){void close(new BytePortError('aborted'));throw new BytePortError('aborted');}
    return new Promise((resolve,reject)=>{
      let done=false;
      const finish=(error?:unknown,value?:T)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);cancelCalls.delete(cancel);if(error)reject(error);else resolve(value!);};
      const cancel=(error:BytePortError)=>finish(error);cancelCalls.add(cancel);
      const abort=()=>{const error=new BytePortError('aborted');void close(error);finish(error);};
      const timer=deadlineMs===null?undefined:setTimeout(()=>{const error=new BytePortError('deadline');void close(error);finish(error);},deadlineMs);
      signal?.addEventListener('abort',abort,{once:true});
      if(signal?.aborted){abort();return;}
      track(Promise.resolve().then(()=>{if(closed)throw reason;return operation();})).then(value=>finish(closed?reason:undefined,value),failure=>{const error=closed?reason!:failure instanceof BytePortError?failure:new BytePortError('transport');void close(error);finish(error);});
    });
  }
  const ready=call(()=>opening);void ready.catch(()=>{});
  return {get closed(){return closed;},get reason(){return reason??new BytePortError('closed');},ready,call,close,maxPacketBytes};
}
/** Open an explicitly granted HIDDevice. No chooser or report subscription runs on import/construction elsewhere. HID cannot pause a physical sender: overflowing its bounded ring closes visibly. */
export function openHidPort(device:HidDeviceLike,options:HidPortOptions={}):HidBytePort {
  options={...options};
  const maxReports=integer(options.maxQueuedReports??64,1,4096),maxBytes=integer(options.maxQueuedBytes??1024**2,1,64*1024**2);
  const readTimeout=options.readTimeoutMs===null?null:options.readTimeoutMs===undefined?options.timeoutMs??30000:integer(options.readTimeoutMs,1,300000);
  const ring:(BytePacket|undefined)[]=new Array(maxReports);let head=0,size=0,queuedBytes=0,reading=false,writing=false,pending:{resolve:(p:BytePacket)=>void;reject:(e:Error)=>void}|undefined;
  const state=lifetime(device,options,()=>{device.removeEventListener('inputreport',listener);ring.fill(undefined);size=queuedBytes=0;pending?.reject(state.reason);pending=undefined;if(state.reason.code!=='closed')try{options.onError?.(state.reason);}catch{}});
  const listener:EventListener=event=>{
    if(state.closed)return;
    try{
      const report=event as unknown as {data:DataView;reportId:number};integer(report.reportId,0,255);
      if(!(report.data instanceof DataView)||report.data.byteLength>state.maxPacketBytes)throw new BytePortError('capacity');
      const bytes=new Uint8Array(new Uint8Array(report.data.buffer,report.data.byteOffset,report.data.byteLength)),packet:BytePacket={transport:'hid',bytes,reportId:report.reportId,receivedTimeMs:Date.now()};
      if(pending){const request=pending;pending=undefined;request.resolve(packet);return;}
      if(size>=maxReports||queuedBytes+bytes.length>maxBytes)throw new BytePortError('capacity');ring[(head+size)%maxReports]=packet;size++;queuedBytes+=bytes.length;
    }catch(error){void state.close(error instanceof BytePortError?error:new BytePortError('transport'));}
  };
  try{device.addEventListener('inputreport',listener);}catch{void state.close(new BytePortError('transport'));throw new BytePortError('transport');}
  return {get closed(){return state.closed;},get error(){return state.closed?state.reason:undefined;},ready:state.ready,close:()=>state.close(),
    async read({signal}: {signal?:AbortSignal}={}){
      if(reading)throw new BytePortError('busy');if(state.closed)throw state.reason;reading=true;
      try{return await state.call(async()=>{await state.ready;if(state.closed)throw state.reason;if(size){const packet=ring[head]!;ring[head]=undefined;head=(head+1)%maxReports;size--;queuedBytes-=packet.bytes.length;return packet;}return new Promise<BytePacket>((resolve,reject)=>{pending={resolve,reject};});},signal,readTimeout);}finally{reading=false;}
    },
    async write(bytes,{reportId,signal}){
      integer(reportId,0,255);const snapshot=ownedBytes(bytes,state.maxPacketBytes);if(writing)throw new BytePortError('busy');writing=true;
      try{await state.call(async()=>{await state.ready;if(state.closed)throw state.reason;await device.sendReport(reportId,snapshot);},signal);}finally{writing=false;}
    },
    async writeFeature(bytes,{reportId,signal}){
      integer(reportId,0,255);if(!device.sendFeatureReport)throw new BytePortError('input');const snapshot=ownedBytes(bytes,state.maxPacketBytes);if(writing)throw new BytePortError('busy');writing=true;
      try{await state.call(async()=>{await state.ready;if(state.closed)throw state.reason;await device.sendFeatureReport!(reportId,snapshot);},signal);}finally{writing=false;}
    },
    async readFeature(reportId,{signal}={}){
      integer(reportId,0,255);if(!device.receiveFeatureReport)throw new BytePortError('input');if(writing)throw new BytePortError('busy');writing=true;
      try{return await state.call(async()=>{await state.ready;if(state.closed)throw state.reason;const view=await device.receiveFeatureReport!(reportId);if(!(view instanceof DataView)||view.byteLength>state.maxPacketBytes)throw new BytePortError('capacity');return new Uint8Array(new Uint8Array(view.buffer,view.byteOffset,view.byteLength));},signal);}finally{writing=false;}
    }
  };
}
/** Open an explicitly granted USBDevice with explicit configuration/interface/endpoints. Bulk/interrupt IN transfers are demand-driven; no timer,prefetch or protocol negotiation is invented. */
export function openUsbPort(device:UsbDeviceLike,options:UsbPortOptions):UsbBytePort {
  options={...options};
  integer(options.interfaceNumber,0,255);integer(options.inputEndpoint,1,15);integer(options.readLength,1,options.maxPacketBytes??65536);
  if(options.outputEndpoint!==undefined)integer(options.outputEndpoint,1,15);if(options.configurationValue!==undefined)integer(options.configurationValue,1,255);if(options.alternateSetting!==undefined)integer(options.alternateSetting,0,255);
  const state=lifetime(device,options,()=>{});let reading=false,writing=false;
  const ready=state.call(async()=>{
    await state.ready;
    if(state.closed)throw state.reason;
    if(options.configurationValue!==undefined&&device.configuration?.configurationValue!==options.configurationValue)await device.selectConfiguration(options.configurationValue);
    if(state.closed)throw state.reason;if(!device.configuration)throw new BytePortError('input');await device.claimInterface(options.interfaceNumber);
    if(state.closed)throw state.reason;if(options.alternateSetting!==undefined)await device.selectAlternateInterface(options.interfaceNumber,options.alternateSetting);
  });void ready.catch(()=>{});
  return {get closed(){return state.closed;},ready,close:()=>state.close(),
    async read({signal}: {signal?:AbortSignal}={}){
      if(reading)throw new BytePortError('busy');if(state.closed)throw state.reason;reading=true;
      try{return await state.call(async()=>{await ready;if(state.closed)throw state.reason;const result=await device.transferIn(options.inputEndpoint,options.readLength);
        if(result.status!=='ok'||!(result.data instanceof DataView)||result.data.byteLength>options.readLength)throw new BytePortError('transport');
        return {transport:'usb',bytes:new Uint8Array(new Uint8Array(result.data.buffer,result.data.byteOffset,result.data.byteLength)),receivedTimeMs:Date.now()};
      },signal);}finally{reading=false;}
    },
    async write(bytes,{signal}={}){
      if(options.outputEndpoint===undefined)throw new BytePortError('input');const snapshot=ownedBytes(bytes,state.maxPacketBytes);if(writing)throw new BytePortError('busy');writing=true;
      try{await state.call(async()=>{await ready;if(state.closed)throw state.reason;const result=await device.transferOut(options.outputEndpoint!,snapshot);if(result.status!=='ok'||result.bytesWritten!==snapshot.length)throw new BytePortError('transport');},signal);}finally{writing=false;}
    }
  };
}
