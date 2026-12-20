import {callbackDevice,LocalDeviceError} from '../../api/callback.js';
import {healthReading} from '../../api/index.js';
import type {HealthOperationContext} from '../../api/types.js';
import {assertHapticsSignal} from '../../local/haptics-request.js';
import {snapshotNativeRecord} from '../../local/native-record.js';
import {checkedTeslasuitValue,teslasuitDecodeLimits,TeslasuitRecordError} from './reader.js';
import {TeslasuitDeviceError,fail,fields,small,text,method,selection,streams,subsystemModes,sameStreams,sameDevice,sameVersion,streamData,object} from './device-validation.js';
import type {TeslasuitHost,TeslasuitDeviceOptions,TeslasuitDeviceDefinition,TeslasuitStreams,TeslasuitStream,TeslasuitOpenRequest,TeslasuitConnection,TeslasuitDescriptor,TeslasuitEvent,TeslasuitDeviceEvent,TeslasuitNativeClose,TeslasuitCloseResult,TeslasuitStartRequest,TeslasuitFailure} from './device-types.js';
export {TeslasuitDeviceError} from './device-validation.js';
const owners=/* @__PURE__ */new WeakMap<object,Session>();
const bound=(v:unknown,fallback:number,max:number)=>{const n=v===undefined?fallback:v;if(!Number.isSafeInteger(n)||(n as number)<1||(n as number)>max)return fail('input');return n as number;};
interface Config {readonly host:TeslasuitHost;readonly open:Function;readonly request:TeslasuitOpenRequest;readonly decode:ReturnType<typeof teslasuitDecodeLimits>;readonly closeTimeoutMs:number}
class Session {
  native:TeslasuitConnection|undefined;
  descriptor:TeslasuitDescriptor|undefined;
  closed=false;
  validated=0;
  lastSequence=0;
  lastReceivedMonotonicNs:bigint|undefined;
  lastDeviceEvent:TeslasuitDeviceEvent|undefined;
  lastFailure:TeslasuitFailure|undefined;
  lastCloseResult:TeslasuitCloseResult|undefined;
  private earlySession:string|undefined;
  private nativeClose:Function|undefined;
  private closing:Promise<void>|undefined;
  private nativeClosing:Promise<void>|undefined;
  private readonly lifetime=new AbortController();
  private detach:()=>void=()=>{};
  constructor(readonly config:Config,readonly onFailure:(error:LocalDeviceError)=>void){}
  private receipt(input:unknown):TeslasuitNativeClose{
    const r=small(input) as TeslasuitNativeClose,known=this.descriptor?.sessionId??this.earlySession;
    if(!r||r.sourceId!==this.config.request.sourceId||!text(r.sessionId)||(known&&r.sessionId!==known)||!(r.handleId===null||text(r.handleId))||(this.descriptor&&r.handleId!==this.descriptor.handleId)||typeof r.forced!=='boolean')return fail('format');
    sameDevice(r.device,this.config.request.selection.device);
    for(const key of ['callbacksDrained','deviceEventCallbackReleased','deviceHandleClosed','sdkReleased']as const)if(typeof r[key]!=='boolean'||(!r.forced&&!r[key]))return fail('format');
    const expected=subsystemModes(this.config.request.streams),seen=new Set();
    if(!Array.isArray(r.streams)||r.streams.length!==expected.size)return fail('format');
    for(const release of r.streams){
      const s=object(release),mode=expected.get(s.subsystem as never);
      if(!mode||seen.has(s.subsystem)||s.mode!==mode||typeof s.callbacksDrained!=='boolean'||(mode==='attached'?s.ownedStreamingStopped!==null:typeof s.ownedStreamingStopped!=='boolean')||(!r.forced&&(!s.callbacksDrained||(mode==='owned'&&!s.ownedStreamingStopped))))return fail('format');
      seen.add(s.subsystem);
    }
    return r;
  }
  private report(native:TeslasuitNativeClose){this.lastCloseResult=Object.freeze({status:'reported',forced:native.forced,native});if(!native.forced&&owners.get(this.config.host)===this)owners.delete(this.config.host);}
  private cleanup():Promise<void>{
    if(this.nativeClosing)return this.nativeClosing;
    if(!this.native||!this.nativeClose){this.lastCloseResult??=Object.freeze({status:'unconfirmed',forced:true,code:'source'});return Promise.resolve();}
    this.nativeClosing=Promise.resolve().then(async()=>{
      try{this.report(this.receipt(await this.nativeClose!.call(this.native)));}
      catch(error){this.lastCloseResult=Object.freeze({status:'unconfirmed',forced:true,code:error instanceof TeslasuitDeviceError||error instanceof TeslasuitRecordError?'format':'source'});}
    });return this.nativeClosing;
  }
  close():Promise<void>{
    if(this.closing){void this.cleanup();return this.closing;}
    this.closed=true;this.detach();
    this.closing=Promise.resolve().then(async()=>{
      let timer:ReturnType<typeof setTimeout>|undefined;
      try{await Promise.race([this.cleanup(),new Promise<void>(resolve=>{timer=setTimeout(()=>{this.lastCloseResult=Object.freeze({status:'unconfirmed',forced:true,code:'deadline'});resolve();},this.config.closeTimeoutMs);})]);}
      finally{clearTimeout(timer);}
    });this.lifetime.abort();return this.closing;
  }
  private fault(code:TeslasuitFailure){
    if(this.closed)return;this.lastFailure=code;void this.close();
    this.onFailure(new LocalDeviceError(code==='capacity'?'capacity':code==='aborted'?'aborted':code==='source'?'source-error':'invalid-output'));
  }
  async open(push:(event:TeslasuitEvent,bytes:number)=>Promise<void>,signal:AbortSignal,startSignal?:AbortSignal){
    if(signal.aborted||startSignal?.aborted)return fail('aborted');if(owners.has(this.config.host))return fail('busy');owners.set(this.config.host,this);
    const abort=()=>this.fault('aborted'),lifetimeAbort=()=>{if(!this.descriptor)this.lastFailure??='aborted';void this.close();};
    signal.addEventListener('abort',lifetimeAbort,{once:true});startSignal?.addEventListener('abort',abort,{once:true});
    this.detach=()=>{signal.removeEventListener('abort',lifetimeAbort);startSignal?.removeEventListener('abort',abort);};
    try{
      // Keep private identity bytes separate from mutable typed arrays delivered to a provider.
      const request=small(this.config.request) as TeslasuitOpenRequest;
      const native=await this.config.open.call(this.config.host,request,{
        push:async(input:unknown)=>{
          if(this.closed||this.lifetime.signal.aborted)return fail('closed');
          try{
            const {value,bytes}=snapshotNativeRecord(input,this.config.decode,fail),r=value as TeslasuitEvent;
            if(!r||r.sourceId!==this.config.request.sourceId||!text(r.sessionId)||(this.descriptor&&r.sessionId!==this.descriptor.sessionId)||(this.earlySession&&r.sessionId!==this.earlySession))return fail('identity');
            sameDevice(r.device,this.config.request.selection.device);
            if(!Number.isSafeInteger(r.sequence)||r.sequence<=this.lastSequence||typeof r.receivedMonotonicNs!=='bigint'||r.receivedMonotonicNs<0n||r.receivedMonotonicNs>18446744073709551615n||(this.lastReceivedMonotonicNs!==undefined&&r.receivedMonotonicNs<this.lastReceivedMonotonicNs))return fail('identity');
            if(r.kind==='deviceEvent'){
              const data=object(r.data);if(!Number.isInteger(data.event)||(data.event as number)<-2147483648||(data.event as number)>2147483647)return fail('format');this.lastDeviceEvent=r;
            }else{
              if(!Object.hasOwn(this.config.request.streams,r.kind))return fail('identity');streamData(r.kind,r.data);
            }
            this.earlySession??=r.sessionId;this.lastSequence=r.sequence;this.lastReceivedMonotonicNs=r.receivedMonotonicNs;this.validated++;
            if(r.kind==='deviceEvent'&&r.data.event!==1)return fail('source');
            await push(r,bytes);
          }catch(error){
            const code=error instanceof TeslasuitDeviceError?error.code:error instanceof TeslasuitRecordError?error.code==='capacity'?'capacity':'format':error instanceof LocalDeviceError?error.code==='capacity'?'capacity':'closed':'format';
            if(code==='capacity'&&(this.lastFailure===undefined||this.lastFailure==='aborted'))this.lastFailure='capacity';this.fault(code);throw new TeslasuitDeviceError(code);
          }
        },fail:()=>this.fault('source'),
      },this.lifetime.signal) as TeslasuitConnection;
      this.native=native;this.nativeClose=method(native,'close');if(!native||!this.nativeClose)return fail('format');
      const property=Object.getOwnPropertyDescriptor(native,'descriptor');if(!property||!('value'in property))return fail('format');
      const d=small(property.value) as TeslasuitDescriptor,s=this.config.request.selection;
      if(!d||d.sourceId!==this.config.request.sourceId||!text(d.sessionId)||(this.earlySession&&d.sessionId!==this.earlySession)||!text(d.handleId)||d.attached!==true||d.productType!==s.productType||d.deviceSide!==s.deviceSide||!(d.name===null||typeof d.name==='string')||!(d.serial===null||typeof d.serial==='string')||(s.serial!==undefined&&s.serial!==d.serial))return fail('identity');
      sameDevice(d.device,s.device);sameVersion(d.sdkVersion,this.config.request.expectedSdkVersion);sameStreams(d.streams,this.config.request.streams);this.descriptor=d;
      const closed=native.closed;if(typeof closed!=='boolean')return fail('format');
      if(this.closed||signal.aborted||startSignal?.aborted||closed){await this.cleanup();return fail('closed');}
      return this;
    }catch(error){
      this.lastFailure??=error instanceof TeslasuitDeviceError?error.code:error instanceof TeslasuitRecordError?'format':'source';
      if(!this.native&&error&&typeof error==='object'){const d=Object.getOwnPropertyDescriptor(error,'closeResult');if(d&&'value'in d)try{this.report(this.receipt(d.value));}catch{}}
      await this.close();throw new TeslasuitDeviceError(this.lastFailure);
    }finally{startSignal?.removeEventListener('abort',abort);if(this.closed)this.detach();}
  }
}
const metricKinds={events:[],activity:['mocapSensors','mocapSkeleton','forcePositions'],accelerometer:['mocapSensors'],gyroscope:['mocapSensors'],magnetometer:['mocapSensors'],ppg:['ppg','rawPpg'],heartRate:['ppg'],hrv:['hrv'],emg:['emg'],bodyComposition:['bia']} as const;
/** Inert selected passive host. Owned producers are limited to passive sources;BIA can only attach to an external authorized producer.
 * Common getters preserve complete typed envelopes/native output availability. Native API tools remain exact and local.
 */
export function teslasuitDevice<H extends TeslasuitHost,const S extends TeslasuitStreams>(options:TeslasuitDeviceOptions<H,S>):TeslasuitDeviceDefinition<H,S>{
  const o=fields(options,['host','sourceId','selection','expectedSdkVersion','streams','decode','maxBufferedReadings','maxBufferedBytes','closeTimeoutMs']);
  const api=o.host&&typeof o.host==='object'?Object.getOwnPropertyDescriptor(o.host,'api'):undefined,open=method(o.host,'open');
  if(!o.host||typeof o.host!=='object'||!api||!('value'in api)||!api.value||typeof api.value!=='object'||!open||!text(o.sourceId))return fail('input');
  const version=checkedTeslasuitValue('TsVersion',small(o.expectedSdkVersion)),selected=streams(small(o.streams));
  const request=Object.freeze({sourceId:o.sourceId,selection:selection(o.selection),expectedSdkVersion:version,streams:selected}),decode=Object.freeze({...fields(o.decode===undefined?{}:o.decode,['maxBytes','maxValues','maxDepth','maxArrayLength'])});
  const config:Config={host:o.host as H,open,request,decode:teslasuitDecodeLimits(decode),closeTimeoutMs:bound(o.closeTimeoutMs,5000,30000)};
  const routes:Record<string,{select:(r:TeslasuitEvent)=>TeslasuitEvent|undefined}>={events:{select:r=>r}};
  for(const[metric,kinds]of Object.entries(metricKinds))if(metric!=='events'&&kinds.some(k=>Object.hasOwn(selected,k)))routes[metric]={select:r=>(kinds as readonly string[]).includes(r.kind)?r:undefined};
  const sizes=new WeakMap<object,number>();let last:Session|undefined;
  const bridge=callbackDevice({id:'teslasuit',transport:'native-sdk-host',routes,retainedBytes:(r:TeslasuitEvent)=>sizes.get(r)??0,maxBufferedReadings:bound(o.maxBufferedReadings,4,64),maxBufferedBytes:bound(o.maxBufferedBytes,1048576,67108864),connect:async(input:TeslasuitStartRequest|undefined,callbacks,signal)=>{
    const start=fields(input??{},['signal']);assertHapticsSignal(start.signal,()=>new TeslasuitDeviceError('input'));
    const owner=owners.get(config.host);if(owner)return fail(owner.lastCloseResult?.forced?'ownership':'busy');
    const s=last=new Session(config,callbacks.fail);return s.open((event,bytes)=>{sizes.set(event,bytes);return callbacks.push(event);},signal,start.signal as AbortSignal|undefined);
  }});
  const readers:Record<string,Function>={},streamReaders:Record<string,Function>={};
  const query=(input:unknown)=>{const r=fields(input??{},['signal']);assertHapticsSignal(r.signal,()=>new TeslasuitDeviceError('input'));};
  for(const metric of Object.keys(routes)){
    const getter='get'+metric[0].toUpperCase()+metric.slice(1),read=(bridge as unknown as Record<string,Function>)[getter];
    readers[getter]=(input:unknown,context:HealthOperationContext)=>{query(input);return Reflect.apply(read,bridge,[input,context]);};
    streamReaders[metric]=(input:unknown,context:HealthOperationContext)=>{query(input);return Reflect.apply(bridge.streams[metric],bridge.streams,[input,context]);};
  }
  return Object.freeze({...bridge,...readers,streams:Object.freeze(streamReaders),getProfile(input:Record<string,never>|undefined,context:HealthOperationContext){
    fields(input??{},[]);const s=bridge.api.connection();if(context.signal.aborted)return fail('aborted');if(context.session!==s)return fail('closed');return healthReading(s.descriptor!,s.descriptor!);
  },commands:Object.freeze({status(input:Record<string,never>|undefined,context:HealthOperationContext){
    fields(input??{},[]);if(context.signal.aborted)return fail('aborted');const s=last;if(!s||context.session!==s||!s.descriptor)return fail('closed');
    return Object.freeze({descriptor:s.descriptor,closed:s.closed,lastDeviceEvent:s.lastDeviceEvent??null,lastFailure:s.lastFailure??null,cleanup:s.lastCloseResult??null,validated:s.validated,lastSequence:s.lastSequence,lastReceivedMonotonicNs:s.lastReceivedMonotonicNs??null});
  }}),reservedCommands:Object.freeze(['status']),api:Object.freeze({native:api.value,connection:()=>bridge.api.connection().native!,stats:()=>Object.freeze({...bridge.api.bufferStats(),validated:last?.validated??0,lastSequence:last?.lastSequence??0,lastReceivedMonotonicNs:last?.lastReceivedMonotonicNs}),get lastCloseResult(){return last?.lastCloseResult;},get lastFailure(){return last?.lastFailure;},get lastDeviceEvent(){return last?.lastDeviceEvent;}})}) as unknown as TeslasuitDeviceDefinition<H,S>;
}
