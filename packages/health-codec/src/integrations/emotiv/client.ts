import {createSource,type SourceIdentity} from '../../core/index.js';
import {connectCortexRpc,cortexInteger,cortexTextBytes,type CortexRpcOptions,type CortexRpcClient} from './rpc.js';
import {cortexMethods} from './methods.js';
import type {CortexMethod,CortexParams,CortexResults} from './contracts.js';
import {CortexError,CortexWorkflowError,cortexStreams,type CortexStream,type CortexObject,type CortexReply,type CortexSession,type CortexHeadset,type CortexDescriptor,type CortexSample,type CortexSubscribeResult,type CortexUnsubscribeResult,type CortexWarning} from './models.js';
import {validateCortexDescriptor,validateCortexSample,cortexSampleRate,type CortexBatch} from './streams.js';
export interface CortexCredentials {readonly clientId:string;readonly clientSecret:string;/** Optional paid-license selection/debit; never invented by the adapter. */readonly license?:string;readonly debit?:number}
export const cortexLifecycleMethods=['authorize','generateNewToken','requestAccess','hasAccessRight','createSession','updateSession','subscribe','unsubscribe'] as const;
export type CortexManagedMethod=Exclude<CortexMethod,typeof cortexLifecycleMethods[number]>;
export type CortexScopedParams<M extends CortexManagedMethod>=Omit<CortexParams[M],'cortexToken'|'session'|'headset'|'headsetId'|'clientId'|'clientSecret'>;
export interface CortexDeviceOptions extends Omit<CortexRpcOptions,'onMessage'|'onError'> {
  readonly source:SourceIdentity;readonly headsetId:string;readonly expectedUser:string;readonly expectedApplicationId?:string;
  readonly credentials:CortexCredentials|(()=>CortexCredentials|Promise<CortexCredentials>);
  /** Existing private token, still checked against the actual current Launcher account/session. No storage is enabled by default. */
  readonly initialToken?:string;
  /** Await host persistence before publishing/using a newly issued token. No token is copied into sensor data/stats. */
  readonly onToken?:(token:string)=>void|Promise<void>;
  /** Default open does not consume activation quota. EEG requires explicit active selection or activate(). */
  readonly sessionStatus?:'open'|'active';
  /** Explicit selected-headset connect; bounded500ms setup checks only. No automatic discovery refresh/ongoing scan. */
  readonly connectHeadset?:boolean;readonly setupTimeoutMs?:number;
  readonly batchSamples?:{readonly eeg?:number;readonly mot?:number};readonly maxBufferedBatches?:number;readonly maxBufferedBytes?:number;
  readonly onBatch:(batch:CortexBatch)=>void|Promise<void>;readonly onWarning?:(warning:CortexWarning,raw:CortexObject)=>void;
  readonly onError?:(error:CortexError)=>void;
}
export interface CortexStopReport {readonly response:CortexReply<CortexUnsubscribeResult>;/** Undelivered coordinator tail data,not silently discarded. Callback/app-owned data is separate. */readonly partialBatches:readonly CortexBatch[]}
export interface CortexCloseReport {readonly forced:boolean;readonly sessionCloseAcknowledged:boolean;readonly socketClosed:boolean;readonly partialSamples:number}
export interface CortexConnection {
  /** Full typed native RPC escape hatch. Direct calls bypass managed identity/lifecycle; do not mix unmanaged session changes with this coordinator. */
  readonly rpc:CortexRpcClient;readonly session:CortexSession;readonly headset:CortexHeadset;readonly closed:boolean;
  subscribe(streams:readonly CortexStream[]):Promise<CortexReply<CortexSubscribeResult>>;
  unsubscribe(streams?:readonly CortexStream[]):Promise<CortexStopReport|undefined>;
  /** Full published recording/marker/profile/BCI/headset tools with this connection's token/session/headset injected. No automatic writes/exports/training. */
  call<M extends CortexManagedMethod>(method:M,params:CortexScopedParams<M>):Promise<CortexReply<CortexResults[M]>>;
  /** Explicit activation can consume licensed quota. Never triggered by a getter. */
  activate():Promise<CortexReply<CortexSession>>;
  /** Explicit token renewal,not per-sample login or hidden polling. Host persistence completes before adoption. */
  refreshToken():Promise<void>;
  stats():{readonly receivedSamples:number;readonly pendingBatches:number;readonly retainedBytes:number;readonly partialSamples:number};
  close():Promise<CortexCloseReport>;
}
export class CortexSubscriptionError extends CortexError {constructor(readonly response:CortexReply<CortexSubscribeResult|CortexUnsubscribeResult>){super('subscription');}}
type Delivery={batch:CortexBatch;bytes:number;started:boolean;released:boolean};
type Entry={descriptor:CortexDescriptor;snapshot:CortexDescriptor;samples:CortexSample[];frames:string[];bytes:number;sequence:number;generation:number;stopping:boolean;receivedTimeMs:number;pending:Set<Delivery>};
const string=(s:unknown)=>{if(typeof s!=='string'||!s.trim()||s.length>4096)throw new CortexError('input');return s;};
const snapshot=<T>(value:T):T=>{const copy=JSON.parse(JSON.stringify(value));const freeze=(v:unknown)=>{if(v&&typeof v==='object'){for(const child of Object.values(v))freeze(child);Object.freeze(v);}};freeze(copy);return copy;};
function checkSession(s:CortexSession,user:string,headsetId:string,appId?:string){if(!s||typeof s!=='object'||typeof s.id!=='string'||!s.id||s.owner!==user||s.headset?.id!==headsetId||appId&&s.appId!==appId||!['opened','activated','closed'].includes(s.status)||!Array.isArray(s.streams))throw new CortexError('identity');}
/** Host-owned Launcher/user/headset/session workflow. No first-device choice,live-session adoption,implicit debit,cloud opt-out change or recording. */
export async function connectCortex(input:CortexDeviceOptions):Promise<CortexConnection>{
  const options={...input},source=createSource(options.source),headsetId=string(options.headsetId),user=string(options.expectedUser),appId=options.expectedApplicationId;
  if(typeof options.onBatch!=='function'||!['open','active'].includes(options.sessionStatus??'open'))throw new CortexError('input');
  const timeout=cortexInteger(options.timeoutMs??10000,1,300000),setupMs=cortexInteger(options.setupTimeoutMs??30000,1,300000),maxPending=cortexInteger(options.maxBufferedBatches??4,1,64),maxBytes=cortexInteger(options.maxBufferedBytes??1048576,1024,67108864),sizes={eeg:cortexInteger(options.batchSamples?.eeg??32,1,2048),mot:cortexInteger(options.batchSamples?.mot??16,1,2048)};
  let rpc:CortexRpcClient|undefined,session:CortexSession|undefined,headset:CortexHeadset|undefined,credentials:CortexCredentials|undefined,token='',closed=false,closing:Promise<CortexCloseReport>|undefined,closingStarted=false,busy=false,terminal:CortexError|undefined,received=0,retained=0,pendingCount=0,tail:Promise<void>=Promise.resolve();
  const entries=new Map<CortexStream,Entry>(),wanted=new Set<CortexStream>(),early:{kind:CortexStream;sample:CortexSample;text:string;bytes:number;receipt:number}[]=[],cancels=new Set<(e:CortexError)=>void>();
  let earlyBytes=0;
  const life=new AbortController();
  const check=()=>{if(closed||closingStarted)throw terminal??new CortexError('closed');if(options.signal?.aborted)throw new CortexError('aborted');};
  function bound<T>(promise:Promise<T>,ms=timeout):Promise<T>{return new Promise((resolve,reject)=>{let done=false;const finish=(e?:unknown,value?:T)=>{if(done)return;done=true;clearTimeout(timer);cancels.delete(cancel);e?reject(e):resolve(value as T);},cancel=(e:CortexError)=>finish(e),timer=setTimeout(()=>finish(new CortexError('deadline')),ms);cancels.add(cancel);promise.then(v=>finish(undefined,v),e=>finish(e));});}
  const invoke=<M extends CortexMethod>(m:M,p:CortexParams[M],ms?:number)=>rpc!.call(m,p,ms?{timeoutMs:ms}:undefined);
  function fail(e:unknown){if(closed||closingStarted)return;terminal=e instanceof CortexError?e:new CortexError('transport');void close(true).catch(()=>{});try{options.onError?.(terminal);}catch{}}
  const counts=()=>[...entries.values()].reduce((sum,e)=>sum+e.samples.length,0)+early.length;
  function release(entry:Entry,d:Delivery){if(d.released)return;d.released=true;retained-=d.bytes;pendingCount--;entry.pending.delete(d);}
  function batch(kind:CortexStream,entry:Entry):CortexBatch{
    const result={kind,source,sessionId:session!.id,sequence:entry.sequence++,descriptor:entry.descriptor,samples:entry.samples,frames:entry.frames,receivedTimeMs:entry.receivedTimeMs,sampleRateHz:cortexSampleRate(headset!,kind),clock:'cortex-utc-seconds' as const,lossDetection:'native-counter-interpolation-and-quality-only' as const} as CortexBatch;
    entry.samples=[];entry.frames=[];return result;
  }
  function deliver(kind:CortexStream,entry:Entry){
    if(pendingCount>=maxPending)throw new CortexError('capacity');const value=batch(kind,entry),d:Delivery={batch:value,bytes:entry.bytes,started:false,released:false},generation=entry.generation;entry.bytes=0;pendingCount++;entry.pending.add(d);
    tail=tail.then(async()=>{if(closed||closingStarted||entry.generation!==generation||entries.get(kind)!==entry)return;d.started=true;await bound(Promise.resolve().then(()=>options.onBatch(value)));}).catch(fail).finally(()=>release(entry,d));
  }
  function collect(kind:CortexStream,sample:CortexSample,text:string,bytes:number,receipt=Date.now()){
    const entry=entries.get(kind);if(!entry)return;validateCortexSample(sample,entry.snapshot);if(retained+bytes>maxBytes)throw new CortexError('capacity');retained+=bytes;entry.samples.push(sample);entry.frames.push(text);entry.bytes+=bytes;entry.receivedTimeMs=receipt;
    if(entry.samples.length>2048)throw new CortexError('capacity');const target=kind==='eeg'?sizes.eeg:kind==='mot'?sizes.mot:1;if(!entry.stopping&&entry.samples.length>=target)deliver(kind,entry);
  }
  function notice(obj:CortexObject,text:string){
    if(closed||closingStarted)return;
    try{
      if(obj.warning){const warning=obj.warning as CortexWarning;if(typeof warning.code!=='number'||!Object.hasOwn(warning,'message'))throw new CortexError('format');try{options.onWarning?.(warning,obj);}catch{throw new CortexError('transport');}
        const msg=warning.message as CortexObject,ownSession=msg&&typeof msg==='object'&&!Array.isArray(msg)&&msg.sessionId===session?.id;
        if(session&&([2,3,10].includes(warning.code)||[0,1].includes(warning.code)&&ownSession||[110,112].includes(warning.code)&&entries.size))throw new CortexError('identity');return;
      }
      const kinds=cortexStreams.filter(k=>Object.hasOwn(obj,k));if(!kinds.length)return;if(kinds.length!==1)throw new CortexError('format');const kind=kinds[0];if(!session||obj.sid!==session.id)return;if(!entries.has(kind)&&!wanted.has(kind))return;
      const bytes=cortexTextBytes(text)+512;received++;
      if(wanted.has(kind)&&!entries.has(kind)){if(early.length>=2048||retained+bytes>maxBytes)throw new CortexError('capacity');retained+=bytes;earlyBytes+=bytes;early.push({kind,sample:obj as CortexSample,text,bytes,receipt:Date.now()});}
      else collect(kind,obj as CortexSample,text,bytes);
    }catch(e){fail(e);}
  }
  async function owner(){const r=await invoke('getUserLogin',{});check();if(!Array.isArray(r.result)||r.result.length!==1)throw new CortexWorkflowError('login');const u=r.result[0];if(u.username!==user||typeof u.currentOSUId!=='string'||u.currentOSUId!==u.loggedInOSUId)throw new CortexError('identity');}
  async function guard(){await owner();const r=await invoke('querySessions',{cortexToken:token});check();if(!Array.isArray(r.result))throw new CortexError('format');const matches=r.result.filter(s=>s.id===session!.id);if(matches.length!==1)throw new CortexError('identity');const current=matches[0];checkSession(current,user,headsetId,appId);if(current.status==='closed'||current.headset.status!=='connected'||JSON.stringify(current.headset.sensors)!==JSON.stringify(headset!.sensors)||current.headset.settings?.eegRate!==headset!.settings.eegRate||current.headset.settings?.memsRate!==headset!.settings.memsRate)throw new CortexError('identity');}
  async function operation<T>(action:()=>Promise<T>){check();if(busy)throw new CortexError('busy');busy=true;try{return await action();}catch(e){if(e instanceof CortexError&&['identity','format','deadline','transport','aborted'].includes(e.code))fail(e);throw e;}finally{busy=false;}}
  function validateNames(streams:readonly CortexStream[]){if(!Array.isArray(streams)||!streams.length||streams.length>9||new Set(streams).size!==streams.length||streams.some(s=>!cortexStreams.includes(s)))throw new CortexError('input');}
  function checkReply(result:CortexSubscribeResult|CortexUnsubscribeResult,names:readonly CortexStream[],descriptors=false){if(!result||!Array.isArray(result.success)||!Array.isArray(result.failure))throw new CortexError('format');const all=[...result.success,...result.failure].map(v=>v.streamName);if(all.length!==names.length||new Set(all).size!==all.length||all.some(v=>!names.includes(v as CortexStream)))throw new CortexError('identity');for(const f of result.failure)if(typeof f.code!=='number'||typeof f.message!=='string')throw new CortexError('format');if(descriptors)for(const d of result.success)validateCortexDescriptor(d,session!.id);}
  function takeTail(names:readonly CortexStream[]){const partial:CortexBatch[]=[];for(const kind of names){const entry=entries.get(kind);if(!entry)continue;entry.generation++;for(const d of [...entry.pending])if(!d.started){partial.push(d.batch);release(entry,d);}if(entry.samples.length){partial.push(batch(kind,entry));retained-=entry.bytes;entry.bytes=0;}entries.delete(kind);}return partial;}
  async function unsubscribe(names:readonly CortexStream[],ms?:number):Promise<CortexStopReport>{
    for(const kind of names){const entry=entries.get(kind);if(!entry)throw new CortexError('input');entry.stopping=true;entry.generation++;}
    const response=await invoke('unsubscribe',{cortexToken:token,session:session!.id,streams:names},ms);checkReply(response.result,names);if(response.result.failure.length)throw new CortexSubscriptionError(response);return {response,partialBatches:takeTail(names)};
  }
  async function close(force=false):Promise<CortexCloseReport>{
    if(closing)return closing;closingStarted=true;options.signal?.removeEventListener('abort',aborted);const reason=terminal??new CortexError(options.signal?.aborted?'aborted':'closed');for(const cancel of [...cancels])cancel(reason);
    closing=(async()=>{let forced=force||busy,sessionCloseAcknowledged=false,partialSamples=counts();
      if(rpc&&!rpc.closed&&session){try{if(!busy&&entries.size)await unsubscribe([...entries.keys()],Math.min(timeout,2000));const reply=await invoke('updateSession',{cortexToken:token,session:session.id,status:'close'},Math.min(timeout,2000));checkSession(reply.result,user,headsetId,appId);if(reply.result.id!==session.id||reply.result.status!=='closed')throw new CortexError('identity');sessionCloseAcknowledged=true;}catch{forced=true;}}
      else if(session)forced=true;
      closed=true;takeTail([...entries.keys()]);early.length=0;retained-=earlyBytes;earlyBytes=0;wanted.clear();
      let socketClosed=false;if(rpc){try{const report=await rpc.close();forced ||= report.forced;socketClosed=report.socketClosed;}catch{forced=true;}}
      life.abort();token='';for(const cancel of [...cancels])cancel(reason);return {forced,sessionCloseAcknowledged,socketClosed,partialSamples};
    })();return closing;
  }
  const aborted=()=>fail(new CortexError('aborted'));options.signal?.addEventListener('abort',aborted,{once:true});
  try{
    await bound((async()=>{
      check();rpc=await connectCortexRpc({...options,signal:life.signal,onMessage:notice,onError:fail});check();
      credentials=await bound(Promise.resolve(typeof options.credentials==='function'?options.credentials():options.credentials));check();if(!credentials)throw new CortexError('input');credentials={...credentials};string(credentials.clientId);string(credentials.clientSecret);if(credentials.debit!==undefined)cortexInteger(credentials.debit,0,Number.MAX_SAFE_INTEGER);
      await owner();const access=await invoke('requestAccess',{clientId:credentials.clientId,clientSecret:credentials.clientSecret});check();if(typeof access.result?.accessGranted!=='boolean')throw new CortexError('format');if(!access.result.accessGranted)throw new CortexWorkflowError('approval');
      if(options.initialToken)token=string(options.initialToken);else{const auth=await invoke('authorize',credentials);check();token=string(auth.result?.cortexToken);if(auth.result.warning?.code===6)throw new CortexWorkflowError('eula');await bound(Promise.resolve(options.onToken?.(token)));check();}
      const me=await invoke('getUserInformation',{cortexToken:token});check();if(me.result?.username!==user)throw new CortexError('identity');
      if(me.result.licenseAgreement?.accepted===false)throw new CortexWorkflowError('eula');
      const select=async()=>{const response=await invoke('queryHeadsets',{id:headsetId});check();if(!Array.isArray(response.result))throw new CortexError('format');const found=response.result.filter(h=>h.id===headsetId);if(found.length!==1)throw new CortexWorkflowError('headset');return found[0];};
      let chosen=await select();if(chosen.status!=='connected'&&options.connectHeadset){await invoke('controlDevice',{command:'connect',headset:headsetId});check();const end=Date.now()+timeout;while(chosen.status!=='connected'){if(Date.now()>=end)throw new CortexError('deadline');await bound(new Promise(r=>setTimeout(r,500)));check();chosen=await select();}}
      if(chosen.status!=='connected'||chosen.connectedBy==='usb cable')throw new CortexWorkflowError('headset');
      const created=await invoke('createSession',{cortexToken:token,headset:headsetId,status:options.sessionStatus??'open'});check();checkSession(created.result,user,headsetId,appId);session=snapshot(created.result);
      if(session.status==='closed'||session.headset.status!=='connected'||!Array.isArray(session.headset.sensors)||!session.headset.settings)throw new CortexError('format');headset=snapshot(session.headset);
    })(),setupMs);
    check();return Object.freeze({rpc:rpc!,get session(){return session!;},get headset(){return headset!;},get closed(){return closed||closingStarted;},close:()=>close(),
      subscribe:(names:readonly CortexStream[])=>operation(async()=>{validateNames(names);if(names.some(n=>entries.has(n)))throw new CortexError('busy');await guard();if(names.includes('eeg')&&session!.status!=='activated')throw new CortexWorkflowError('license');for(const n of names)wanted.add(n);
        try{const response=await invoke('subscribe',{cortexToken:token,session:session!.id,streams:names});check();checkReply(response.result,names,true);
          if(response.result.failure.length){const successes=response.result.success.map(d=>d.streamName);if(successes.length){try{const undone=await invoke('unsubscribe',{cortexToken:token,session:session!.id,streams:successes});checkReply(undone.result,successes);if(undone.result.failure.length)throw new CortexError('subscription');}catch(e){fail(e);throw e;}}throw new CortexSubscriptionError(response);}
          for(const descriptor of response.result.success)entries.set(descriptor.streamName,{descriptor,snapshot:snapshot(descriptor),samples:[],frames:[],bytes:0,sequence:0,generation:0,stopping:false,receivedTimeMs:0,pending:new Set()});
          const queued=early.splice(0);for(const row of queued){retained-=row.bytes;earlyBytes-=row.bytes;collect(row.kind,row.sample,row.text,row.bytes,row.receipt);}return response;
        }catch(e){retained-=earlyBytes;earlyBytes=0;early.length=0;throw e;}finally{for(const n of names)wanted.delete(n);}
      }),
      unsubscribe:(names?:readonly CortexStream[])=>operation(async()=>{const selected=names??[...entries.keys()];if(!selected.length)return undefined;validateNames(selected);try{return await unsubscribe(selected);}catch(e){fail(e);throw e;}}),
      call:<M extends CortexManagedMethod>(method:M,params:CortexScopedParams<M>)=>operation(async()=>{if((cortexLifecycleMethods as readonly string[]).includes(method)||!Object.hasOwn(cortexMethods,method))throw new CortexError('unsupported');await guard();
        if(entries.size&&['updateHeadset','updateHeadsetCustomInfo','controlDevice','syncWithHeadsetClock'].includes(method))throw new CortexError('busy');const values={...params} as Record<string,unknown>,spec=cortexMethods[method];
        const scoped={cortexToken:token,session:session!.id,headset:headsetId,headsetId,clientId:credentials!.clientId,clientSecret:credentials!.clientSecret};for(const [key,value]of Object.entries(scoped)){if(Object.hasOwn(values,key)&&values[key]!==value)throw new CortexError('identity');if((spec.parameters as readonly string[]).includes(key)){
          if(key==='session'&&!(spec.required as readonly string[]).includes(key)&&values.profile!==undefined)continue;
          if(key==='headset'&&method==='controlDevice'&&values.command==='refresh')continue;
          if(key==='headset'&&method==='setupProfile'&&!['load','unload','save'].includes(values.status as string))continue;
          values[key]=value;
        }}
        if(method==='queryHeadsets'){if(values.id!==undefined&&values.id!==headsetId)throw new CortexError('identity');values.id=headsetId;}
        return invoke(method,values as CortexParams[M]);
      }),
      activate:()=>operation(async()=>{await guard();const result=await invoke('updateSession',{cortexToken:token,session:session!.id,status:'active'});checkSession(result.result,user,headsetId,appId);if(result.result.id!==session!.id||result.result.status!=='activated')throw new CortexError('identity');session=snapshot(result.result);return result;}),
      refreshToken:()=>operation(async()=>{if(entries.size)throw new CortexError('busy');await owner();const result=await invoke('generateNewToken',{cortexToken:token,clientId:credentials!.clientId,clientSecret:credentials!.clientSecret});check();const renewed=string(result.result?.cortexToken);try{await bound(Promise.resolve(options.onToken?.(renewed)));}catch{const error=new CortexError('transport');fail(error);throw error;}check();token=renewed;await guard();}),
      stats:()=>({receivedSamples:received,pendingBatches:pendingCount,retainedBytes:retained,partialSamples:counts()}),
    });
  }catch(e){await close(true);throw e instanceof CortexError||e instanceof CortexWorkflowError?e:new CortexError('transport');}
}
