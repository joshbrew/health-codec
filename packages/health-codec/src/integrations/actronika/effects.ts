import {hapticsFields,assertHapticsSignal} from '../../local/haptics-request.js';
import {snapshotNativeRecord} from '../../local/native-record.js';
import type {ActronikaConnection,ActronikaDescriptor} from './device-types.js';
import type {ActronikaEffectProperties} from './types.js';
import type {ActronikaEffectSdk,ActronikaEffectOptions,ActronikaEffectController,ActronikaEffectFailure,ActronikaEffectScope,ActronikaFiniteEffect,ActronikaFiniteEffectRequest,ActronikaEffectStopReceipt,ActronikaEffectStopReason,ActronikaEffectsClose} from './effect-types.js';

export class ActronikaEffectError extends Error {
  constructor(readonly code:ActronikaEffectFailure,readonly nativeStatus?:number){super(`Actronika effect: ${code}`);this.name='ActronikaEffectError';}
}
const fail=(code:ActronikaEffectFailure):never=>{throw new ActronikaEffectError(code);};
const fields=(value:unknown,keys:readonly string[])=>hapticsFields(value,keys,()=>new ActronikaEffectError('input'));
const owners=/* @__PURE__ */new WeakMap<object,Map<number,object>>();
const ints=(v:unknown,min=-2147483648,max=2147483647):v is number=>Number.isInteger(v)&&(v as number)>=min&&(v as number)<=max;
const text=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=256&&!/[\x00-\x1f\x7f]/.test(v);
function copy(value:unknown){return snapshotNativeRecord(value,{maxBytes:65536,maxValues:4096,maxDepth:12,maxArray:128},()=>fail('input')).value;}
function data(value:unknown,key:string):unknown {
  if(!value||typeof value!=='object')return fail('input');
  const d=Object.getOwnPropertyDescriptor(value,key);if(!d||!('value'in d))return fail('input');return d.value;
}
function method(value:object,key:string):Function {
  for(let p:object|null=value,depth=0;p&&depth<8;p=Object.getPrototypeOf(p),depth++){
    const d=Object.getOwnPropertyDescriptor(p,key);if(d){if('value'in d&&typeof d.value==='function')return d.value;break;}
  }
  return fail('input');
}
const propertyKeys=['priority','volume','speed','repeatCount','repeatDelay','playAtTime','maxDuration','effectBoost','overridePatternBoost','height','heading','tilting','frontBackInversion','upDownInversion','rightLeftInversion','frontBackAddition','upDownAddition','rightLeftAddition'] as const;
function properties(value:unknown,max:number):ActronikaEffectProperties {
  const p=fields(value,propertyKeys);
  for(const k of propertyKeys){
    if(['overridePatternBoost','frontBackInversion','upDownInversion','rightLeftInversion','frontBackAddition','upDownAddition','rightLeftAddition'].includes(k)){
      if(typeof p[k]!=='boolean')return fail('input');
    }else if(typeof p[k]!=='number'||!Number.isFinite(p[k])||!Number.isFinite(Math.fround(p[k] as number)))return fail('input');
  }
  if(!ints(p.priority,1,10)||!ints(p.repeatCount,0)||!ints(p.effectBoost,-100,100)||
    (p.volume as number)<0||(p.volume as number)>250||(p.speed as number)<0.01||(p.speed as number)>100||
    (p.repeatDelay as number)<0||(p.playAtTime as number)<0||(p.maxDuration as number)<=0||(p.maxDuration as number)>max||
    Math.fround(p.maxDuration as number)<=0||Math.fround(p.maxDuration as number)>max||
    Math.fround(p.playAtTime as number)>=Math.fround(p.maxDuration as number)||
    (p.height as number)<-1||(p.height as number)>1)return fail('input');
  return Object.freeze(p) as unknown as ActronikaEffectProperties;
}
/** Optional finite policy over explicitly supplied synchronous tools. No SDK is loaded and no native function is called at construction. */
export function createActronikaEffectController<S extends ActronikaEffectSdk,C extends ActronikaConnection>(options:ActronikaEffectOptions<S,C>):ActronikaEffectController<S,C> {
  const o=fields(options,['sdk','connection','signal','maxDurationSeconds','maxEffects']);
  if(!o.sdk||typeof o.sdk!=='object'||!o.connection||typeof o.connection!=='object'||!o.signal)return fail('input');
  assertHapticsSignal(o.signal,()=>new ActronikaEffectError('input'));
  const sdk=o.sdk as S,connection=o.connection as C,signal=o.signal as AbortSignal;
  const duration=o.maxDurationSeconds===undefined?30:o.maxDurationSeconds,capacity=o.maxEffects===undefined?4:o.maxEffects;
  if(typeof duration!=='number'||!Number.isFinite(duration)||duration<=0||Math.fround(duration)<=0||duration>300||!ints(capacity,1,32))return fail('input');
  const max=duration as number,maxEffects=capacity as number;
  const descriptor=copy(data(connection,'descriptor')) as ActronikaDescriptor;
  if(!descriptor||!text(descriptor.sourceId)||!text(descriptor.sessionId)||descriptor.sdkVersion!=='1.6.1'||!ints(descriptor.instanceId,0)||
    descriptor.connectionState!==0||typeof descriptor.logs!=='boolean'||!descriptor.device||!ints(descriptor.device.serialNumber,1,4294967294)||
    ![1,2,3].includes(descriptor.device.outputType)||!ints(descriptor.device.deviceType)||descriptor.device.deviceType===-1||
    !(descriptor.device.deviceVersion===null||text(descriptor.device.deviceVersion)))return fail('input');
  const scope:ActronikaEffectScope=Object.freeze({sourceId:descriptor.sourceId,sessionId:descriptor.sessionId,instanceId:descriptor.instanceId,serialNumber:descriptor.device.serialNumber,outputType:descriptor.device.outputType as 1|2|3});
  const tools=Object.fromEntries(['ski_playEffect','ski_stopEffect','ski_effectState','ski_connectionStatus','ski_getSkineticSerialNumber','ski_getSkineticType'].map(k=>[k,method(sdk,k)]));
  const token={},active=new Map<number,{readonly stopping:boolean;stop(reason:ActronikaEffectStopReason):ActronikaEffectStopReceipt}>();
  const closeEffects:ActronikaEffectStopReceipt[]=[];
  let operations=0;
  let closed=false,uncertain=false,claimed=false,closing=false,lastFailure:ActronikaEffectFailure|undefined,lastCloseResult:ActronikaEffectsClose|undefined;
  const call=(key:string,...args:unknown[])=>tools[key].call(sdk,scope.instanceId,...args);
  function claim(){
    const list=owners.get(sdk)??new Map<number,object>();
    if(list.has(scope.instanceId)&&list.get(scope.instanceId)!==token)return fail('busy');
    list.set(scope.instanceId,token);owners.set(sdk,list);claimed=true;
  }
  function release(){const list=owners.get(sdk);if(claimed&&list?.get(scope.instanceId)===token){list.delete(scope.instanceId);if(!list.size)owners.delete(sdk);}claimed=false;}
  function identity(){
    const d=copy(data(connection,'descriptor')) as ActronikaDescriptor;
    if(d.sourceId!==scope.sourceId||d.sessionId!==scope.sessionId||d.instanceId!==scope.instanceId||d.sdkVersion!=='1.6.1'||
      d.device?.serialNumber!==scope.serialNumber||d.device.outputType!==scope.outputType||d.device.deviceType!==descriptor.device.deviceType||d.device.deviceVersion!==descriptor.device.deviceVersion)return fail('identity');
    if(connection.closed!==false)return fail('closed');
    if(call('ski_getSkineticSerialNumber')!==scope.serialNumber||call('ski_getSkineticType')!==descriptor.device.deviceType)return fail('identity');
    if(call('ski_connectionStatus')!==0)return fail('source');
  }
  function failure(error:unknown,fallback:ActronikaEffectFailure='source'){lastFailure=error instanceof ActronikaEffectError?error.code:fallback;}
  function close():ActronikaEffectsClose {
    if(lastCloseResult)return lastCloseResult;
    closed=true;closing=true;signal.removeEventListener('abort',lifetimeAbort);
    // Publish a provisional receipt before calling native code that may reenter close().
    lastCloseResult=Object.freeze({...scope,forced:true,effects:Object.freeze([...closeEffects]),physicalStopConfirmed:false});
    for(const e of [...active.values()])if(!e.stopping)e.stop('close');
    closing=false;
    lastCloseResult=Object.freeze({...scope,forced:operations>0||uncertain||closeEffects.some(e=>e.forced),effects:Object.freeze([...closeEffects]),physicalStopConfirmed:false});
    if(!lastCloseResult.forced)release();
    return lastCloseResult;
  }
  function completeOperation(){
    operations--;
    if(!operations&&closed&&!closing){lastCloseResult=undefined;close();}
  }
  function lifetimeAbort(){lastFailure='aborted';close();}
  signal.addEventListener('abort',lifetimeAbort,{once:true});
  if(signal.aborted)lifetimeAbort();
  function play(input:ActronikaFiniteEffectRequest):ActronikaFiniteEffect {
    const r=fields(input,['patternId','properties','signal']);
    if(!ints(r.patternId,1))return fail('input');
    const p=properties(r.properties,max);
    assertHapticsSignal(r.signal,()=>new ActronikaEffectError('input'));
    const requestSignal=r.signal as AbortSignal|undefined;
    if(closed)return fail('closed');if(signal.aborted||requestSignal?.aborted)return fail('aborted');
    if(operations||active.size>=maxEffects)return fail('busy');
    claim();
    operations++;
    try{
    try{identity();}catch(error){failure(error);uncertain=active.size>0;close();throw new ActronikaEffectError(lastFailure!);}
    if(closed)return fail('closed');
    let id:unknown;
    try{id=call('ski_playEffect',r.patternId,p);}catch(error){failure(error);uncertain=true;close();throw new ActronikaEffectError(lastFailure!);}
    if(ints(id)&&id<0){lastFailure='sdk';throw new ActronikaEffectError('sdk',id);}
    if(!ints(id,1)||active.has(id)){lastFailure='ownership';uncertain=true;close();return fail('ownership');}
    const effectId=id,patternId=r.patternId as number;
    let receipt:ActronikaEffectStopReceipt|undefined,timer:ReturnType<typeof setTimeout>|undefined,stopping=false;
    let resolve!:(value:ActronikaEffectStopReceipt)=>void;
    const done=new Promise<ActronikaEffectStopReceipt>(r=>{resolve=r;});
    const abort=()=>stop('aborted');
    const pending={stop,get stopping(){return stopping;}};
    function stop(reason:ActronikaEffectStopReason):ActronikaEffectStopReceipt {
      if(receipt)return receipt;
      if(stopping)return fail('busy');
      stopping=true;operations++;
      try{
      clearTimeout(timer);requestSignal?.removeEventListener('abort',abort);
      let stopStatus:number|null=null,state:number|null=null;
      try{
        identity();
        const status=call('ski_stopEffect',effectId,0);if(!ints(status))return fail('source');stopStatus=status;
        const reported=call('ski_effectState',effectId);if(!ints(reported))return fail('source');state=reported;
      }catch(error){failure(error);}
      const forced=stopStatus!==0||state!==-1;
      if(forced){uncertain=true;lastFailure??='sdk';}
      receipt=Object.freeze({...scope,patternId,effectId,reason,requestedFadeSeconds:0,status:forced?'unconfirmed':'sdk-reported-stopped',forced,physicalStopConfirmed:false,native:Object.freeze({stopStatus,state}),raw:Object.freeze({properties:p})});
      if(active.get(effectId)===pending)active.delete(effectId);
      if(closed)closeEffects.push(receipt);
      resolve(receipt);
      if(forced&&!closing)close();
      return receipt;
      }finally{stopping=false;completeOperation();}
    }
    active.set(effectId,pending);
    requestSignal?.addEventListener('abort',abort,{once:true});
    // SDK calls can synchronously trigger native loss/reentrant abort before returning an ID.
    if(closed||signal.aborted||requestSignal?.aborted)stop(signal.aborted||requestSignal?.aborted?'aborted':'source');
    else timer=setTimeout(()=>stop('deadline'),Math.ceil(Math.max(p.maxDuration,Math.fround(p.maxDuration))*1000));
    return Object.freeze({...scope,patternId,effectId,properties:p,done,stop:()=>stop('manual')});
    }finally{completeOperation();}
  }
  function releaseAfterNativeClose(input:unknown){
    if(!closed||operations||active.size)return fail('ownership');
    const r=copy(input) as Record<string,unknown>;
    if(!r||Object.entries(scope).some(([k,v])=>r[k]!==v)||r.forced!==false||
      ['callbacksDrained','disconnected','sdkReleased','ownedLogCallbackReleased'].some(k=>r[k]!==true))return fail('ownership');
    release();
  }
  return Object.freeze({api:sdk,connection,get closed(){return closed;},get activeEffects(){return active.size;},get lastFailure(){return lastFailure;},get lastCloseResult(){return lastCloseResult;},play,close,releaseAfterNativeClose});
}
