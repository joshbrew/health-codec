import {callbackDevice,LocalDeviceError} from '../../api/callback.js';
import {healthReading} from '../../api/index.js';
import type {HealthOperationContext} from '../../api/types.js';
import {hapticsFields,assertHapticsSignal} from '../../local/haptics-request.js';
import {snapshotNativeRecord} from '../../local/native-record.js';
import {utf8Length} from '../../files/binary.js';
import {actronikaDecodeLimits,checkedActronikaValue,ActronikaRecordError} from './reader.js';
import {actronikaSdkVersion} from './schema.js';
import type {ActronikaDecodeOptions} from './types.js';
import type {ActronikaHost,ActronikaConnection,ActronikaDescriptor,ActronikaSelection,ActronikaOpenRequest,ActronikaEvent,ActronikaConnectionEvent,ActronikaNativeClose,ActronikaCloseResult,ActronikaStartRequest,ActronikaDeviceOptions,ActronikaDeviceDefinition,ActronikaDeviceFailure} from './device-types.js';

export class ActronikaDeviceError extends Error {
  constructor(readonly code:ActronikaDeviceFailure){super(`Actronika device: ${code}`);this.name='ActronikaDeviceError';}
}
const fail=(code:ActronikaDeviceFailure):never=>{throw new ActronikaDeviceError(code);};
const fields=(input:unknown,keys:readonly string[])=>hapticsFields(input,keys,()=>new ActronikaDeviceError('input'));
const owners=/* @__PURE__ */new WeakMap<object,Session>();
function text(value:unknown):value is string {
  if(typeof value!=='string'||!value.length||value.length>256||/[\x00-\x1f\x7f]/.test(value))return false;
  try{utf8Length(value);return true;}catch{return false;}
}
const int32=(value:unknown):value is number=>Number.isInteger(value)&&(value as number)>=-2147483648&&(value as number)<=2147483647;
function bound(value:unknown,fallback:number,max:number){const n=value===undefined?fallback:value;if(!Number.isSafeInteger(n)||(n as number)<1||(n as number)>max)return fail('input');return n as number;}
const smallLimits={maxBytes:65536,maxValues:4096,maxDepth:12,maxArray:128};
function small(input:unknown){return snapshotNativeRecord(input,smallLimits,fail).value;}
function selection(input:unknown):ActronikaSelection {
  const s=fields(small(input),['serialNumber','outputType','deviceType','deviceVersion']);
  if(!Number.isInteger(s.serialNumber)||(s.serialNumber as number)<1||(s.serialNumber as number)>4294967294||![1,2,3].includes(s.outputType as number)||!int32(s.deviceType)||s.deviceType===-1||(s.deviceVersion!==undefined&&!text(s.deviceVersion)))return fail('input');
  return Object.freeze({...s}) as unknown as ActronikaSelection;
}
/** Capture only data methods,including class prototype methods,without invoking accessors. */
function method(input:unknown,key:string):Function|undefined {
  let p=input;
  for(let depth=0;p&&typeof p==='object'&&depth<8;depth++,p=Object.getPrototypeOf(p)){
    const d=Object.getOwnPropertyDescriptor(p,key);if(d)return 'value'in d&&typeof d.value==='function'?d.value:undefined;
  }
  return undefined;
}
interface Config {host:ActronikaHost;open:Function;request:ActronikaOpenRequest;decode:ReturnType<typeof actronikaDecodeLimits>;closeTimeoutMs:number}
class Session {
  native:ActronikaConnection|undefined;
  descriptor:ActronikaDescriptor|undefined;
  closed=false;
  validated=0;
  lastSequence=0;
  lastReceivedMonotonicNs:bigint|undefined;
  lastConnectionEvent:ActronikaConnectionEvent|undefined;
  lastFailure:ActronikaDeviceFailure|undefined;
  lastCloseResult:ActronikaCloseResult|undefined;
  private earlySession:string|undefined;
  private nativeClose:Function|undefined;
  private closing:Promise<void>|undefined;
  private nativeClosing:Promise<void>|undefined;
  private readonly lifetime=new AbortController();
  private detach:()=>void=()=>{};
  constructor(readonly config:Config,readonly onFailure:(error:LocalDeviceError)=>void){}
  private receipt(input:unknown):ActronikaNativeClose {
    const r=small(input) as ActronikaNativeClose,s=this.config.request.selection;
    const knownSession=this.descriptor?.sessionId??this.earlySession;
    if(!r||r.sourceId!==this.config.request.sourceId||!text(r.sessionId)||(knownSession&&r.sessionId!==knownSession)||r.serialNumber!==s.serialNumber||r.outputType!==s.outputType||!(r.instanceId===null||(int32(r.instanceId)&&r.instanceId>=0))||(this.descriptor&&r.instanceId!==this.descriptor.instanceId)||typeof r.forced!=='boolean')return fail('format');
    for(const key of ['callbacksDrained','disconnected','sdkReleased','ownedLogCallbackReleased']as const)if(typeof r[key]!=='boolean'||(!r.forced&&!r[key]))return fail('format');
    return r;
  }
  private report(native:ActronikaNativeClose){
    this.lastCloseResult=Object.freeze({status:'reported',forced:native.forced,native});
    if(!native.forced&&owners.get(this.config.host)===this)owners.delete(this.config.host);
  }
  private cleanup():Promise<void>{
    if(this.nativeClosing)return this.nativeClosing;
    if(!this.native||!this.nativeClose){this.lastCloseResult??=Object.freeze({status:'unconfirmed',forced:true,code:'source'});return Promise.resolve();}
    this.nativeClosing=Promise.resolve().then(async()=>{
      try{this.report(this.receipt(await this.nativeClose!.call(this.native)));}
      catch(error){this.lastCloseResult=Object.freeze({status:'unconfirmed',forced:true,code:error instanceof ActronikaDeviceError?'format':'source'});}
    });
    return this.nativeClosing;
  }
  close():Promise<void>{
    if(this.closing){void this.cleanup();return this.closing;}
    this.closed=true;
    this.detach();
    this.closing=Promise.resolve().then(async()=>{
      let timer:ReturnType<typeof setTimeout>|undefined;
      try{await Promise.race([this.cleanup(),new Promise<void>(resolve=>{timer=setTimeout(()=>{this.lastCloseResult=Object.freeze({status:'unconfirmed',forced:true,code:'deadline'});resolve();},this.config.closeTimeoutMs);})]);}
      finally{clearTimeout(timer);}
    });
    this.lifetime.abort();
    return this.closing;
  }
  private fault(code:ActronikaDeviceFailure){
    if(this.closed)return;
    this.lastFailure=code;
    void this.close();
    this.onFailure(new LocalDeviceError(code==='capacity'?'capacity':code==='aborted'?'aborted':code==='source'?'source-error':'invalid-output'));
  }
  async open(push:(event:ActronikaEvent,bytes:number)=>Promise<void>,signal:AbortSignal,startSignal?:AbortSignal){
    if(signal.aborted||startSignal?.aborted)return fail('aborted');
    if(owners.has(this.config.host))return fail('busy');
    owners.set(this.config.host,this);
    const abort=()=>this.fault('aborted');
    // The common bridge aborts its lifetime for ordinary disconnect too;that is not a native source failure.
    const lifetimeAbort=()=>{if(!this.descriptor)this.lastFailure??='aborted';void this.close();};
    signal.addEventListener('abort',lifetimeAbort,{once:true});
    startSignal?.addEventListener('abort',abort,{once:true});
    this.detach=()=>{signal.removeEventListener('abort',lifetimeAbort);startSignal?.removeEventListener('abort',abort);};
    try{
      const native=await this.config.open.call(this.config.host,this.config.request,{
        push:async(input:unknown)=>{
          if(this.closed||this.lifetime.signal.aborted)return fail('closed');
          try{
            const {value,bytes}=snapshotNativeRecord(input,this.config.decode,fail),r=value as ActronikaEvent;
            if(!r||r.sourceId!==this.config.request.sourceId||!text(r.sessionId)||(this.descriptor&&r.sessionId!==this.descriptor.sessionId)||(this.earlySession&&r.sessionId!==this.earlySession))return fail('identity');
            if(!Number.isSafeInteger(r.sequence)||r.sequence<=this.lastSequence||typeof r.receivedMonotonicNs!=='bigint'||r.receivedMonotonicNs<0n||r.receivedMonotonicNs>18446744073709551615n||(this.lastReceivedMonotonicNs!==undefined&&r.receivedMonotonicNs<this.lastReceivedMonotonicNs))return fail('identity');
            if(r.recordType==='ConnectionCallback'){
              if(r.scope!=='device')return fail('identity');
              checkedActronikaValue('ConnectionCallback',r.record);
              if(r.record.serialNumber!==this.config.request.selection.serialNumber)return fail('identity');
              this.lastConnectionEvent=r;
            }else if(r.recordType==='LogCallback'){
              if(!this.config.request.logs||r.scope!=='sdk-global')return fail('identity');
              checkedActronikaValue('LogCallback',r.record);
            }else return fail('format');
            this.earlySession??=r.sessionId;
            this.lastSequence=r.sequence;this.lastReceivedMonotonicNs=r.receivedMonotonicNs;this.validated++;
            // Preserve the final connection record without waiting for a consumer before native source shutdown.
            if(r.recordType==='ConnectionCallback'&&(r.record.state!==0||r.record.error!==0))return fail('source');
            await push(r,bytes);
          }catch(error){
            const code=error instanceof ActronikaDeviceError?error.code:error instanceof ActronikaRecordError?error.code==='capacity'?'capacity':'format':error instanceof LocalDeviceError?error.code==='capacity'?'capacity':'closed':'format';
            // The common buffer aborts its lifetime before its overflow rejection reaches this producer.
            if(code==='capacity'&&(this.lastFailure===undefined||this.lastFailure==='aborted'))this.lastFailure='capacity';
            this.fault(code);throw new ActronikaDeviceError(code);
          }
        },
        fail:()=>this.fault('source'),
      },this.lifetime.signal) as ActronikaConnection;
      this.native=native;this.nativeClose=method(native,'close');
      if(!native||!this.nativeClose)return fail('format');
      const property=Object.getOwnPropertyDescriptor(native,'descriptor');
      if(!property||!('value'in property))return fail('format');
      const d=small(property.value) as ActronikaDescriptor,s=this.config.request.selection;
      if(!d||d.sourceId!==this.config.request.sourceId||!text(d.sessionId)||(this.earlySession&&d.sessionId!==this.earlySession)||d.sdkVersion!==this.config.request.expectedSdkVersion||!int32(d.instanceId)||d.instanceId<0||d.connectionState!==0||d.logs!==this.config.request.logs)return fail('identity');
      checkedActronikaValue('DeviceInfo',d.device);
      if(d.device.serialNumber!==s.serialNumber||d.device.outputType!==s.outputType||d.device.deviceType!==s.deviceType||(s.deviceVersion!==undefined&&d.device.deviceVersion!==s.deviceVersion))return fail('identity');
      this.descriptor=d;
      const closed=native.closed;
      if(typeof closed!=='boolean')return fail('format');
      if(this.closed||signal.aborted||startSignal?.aborted||closed){await this.cleanup();return fail('closed');}
      return this;
    }catch(error){
      this.lastFailure??=error instanceof ActronikaDeviceError?error.code:error instanceof ActronikaRecordError?'format':'source';
      if(!this.native&&error&&typeof error==='object'){
        const d=Object.getOwnPropertyDescriptor(error,'closeResult');
        if(d&&'value'in d)try{this.report(this.receipt(d.value));}catch{}
      }
      await this.close();
      throw new ActronikaDeviceError(this.lastFailure);
    }finally{
      // The caller's startup signal is not a permanent acquisition subscription.
      startSignal?.removeEventListener('abort',abort);
      if(this.closed)this.detach();
    }
  }
}

/** Inert passive SDK host adapter. Startup pins identity/version and exposes only profile/events common reads.
 * The native API tree remains exact;common getters never scan,poll SDK getters,play effects or alter global audio/log settings.
 */
export function actronikaDevice<H extends ActronikaHost,const L extends boolean=false>(options:ActronikaDeviceOptions<H,L>):ActronikaDeviceDefinition<H,L>{
  const o=fields(options,['host','sourceId','selection','logs','decode','maxBufferedReadings','maxBufferedBytes','closeTimeoutMs']);
  const api=o.host&&typeof o.host==='object'?Object.getOwnPropertyDescriptor(o.host,'api'):undefined,open=method(o.host,'open');
  if(!o.host||typeof o.host!=='object'||!api||!('value'in api)||!api.value||typeof api.value!=='object'||!open||!text(o.sourceId)||(o.logs!==undefined&&typeof o.logs!=='boolean'))return fail('input');
  const decode=Object.freeze({...fields(o.decode===undefined?{}:o.decode,['maxBytes','maxValues','maxDepth','maxArrayLength'])}) as ActronikaDecodeOptions;
  const request=Object.freeze({sourceId:o.sourceId,selection:selection(o.selection),expectedSdkVersion:actronikaSdkVersion,logs:o.logs===true}),config:Config={host:o.host as H,open,request,decode:actronikaDecodeLimits(decode),closeTimeoutMs:bound(o.closeTimeoutMs,5000,30000)};
  const sizes=new WeakMap<object,number>();let last:Session|undefined;
  const bridge=callbackDevice({id:'actronika',transport:'native-sdk-host',routes:{events:{select:(event:ActronikaEvent)=>event}},retainedBytes:(r:ActronikaEvent)=>sizes.get(r)??0,maxBufferedReadings:bound(o.maxBufferedReadings,4,64),maxBufferedBytes:bound(o.maxBufferedBytes,1048576,67108864),connect:async(input:ActronikaStartRequest|undefined,callbacks,signal)=>{
    const start=fields(input??{},['signal']);assertHapticsSignal(start.signal,()=>new ActronikaDeviceError('input'));
    const owner=owners.get(config.host);if(owner)return fail(owner.lastCloseResult?.forced?'ownership':'busy');
    const s=last=new Session(config,callbacks.fail);
    return s.open((event,bytes)=>{sizes.set(event,bytes);return callbacks.push(event);},signal,start.signal as AbortSignal|undefined);
  }});
  return Object.freeze({...bridge,commands:Object.freeze({status(input:Record<string,never>|undefined,context:HealthOperationContext){
    fields(input??{},[]);if(context.signal.aborted)return fail('aborted');
    const s=last;if(!s||context.session!==s||!s.descriptor)return fail('closed');
    return Object.freeze({descriptor:s.descriptor,closed:s.closed,lastConnectionEvent:s.lastConnectionEvent??null,lastFailure:s.lastFailure??null,cleanup:s.lastCloseResult??null,validated:s.validated,lastSequence:s.lastSequence,lastReceivedMonotonicNs:s.lastReceivedMonotonicNs??null});
  }}),reservedCommands:Object.freeze(['status']),getProfile(input:Record<string,never>|undefined,context:HealthOperationContext){
    fields(input??{},[]);const s=bridge.api.connection();if(context.signal.aborted)return fail('aborted');if(context.session!==s)return fail('closed');return healthReading(s.descriptor!,s.descriptor!);
  },api:Object.freeze({native:api.value,connection:()=>bridge.api.connection().native!,stats:()=>Object.freeze({...bridge.api.bufferStats(),validated:last?.validated??0,lastSequence:last?.lastSequence??0,lastReceivedMonotonicNs:last?.lastReceivedMonotonicNs}),get lastCloseResult(){return last?.lastCloseResult;},get lastFailure(){return last?.lastFailure;},get lastConnectionEvent(){return last?.lastConnectionEvent;}})}) as unknown as ActronikaDeviceDefinition<H,L>;
}
