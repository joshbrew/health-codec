import {ownerState} from './owner-state.mjs';

export class TeslasuitOutputError extends Error{
 constructor(code){super('Teslasuit experimental output: '+code);this.name='TeslasuitOutputError';this.code=code;}
}
const fail=code=>{throw new TeslasuitOutputError(code);};
const limit=18446744073709551615n,retained=new Set(),claimed=new WeakSet();
function own(value,keys){
 if(!value||typeof value!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(value)))fail('input');
 const out=Object.create(null);for(const key of Reflect.ownKeys(value)){const d=Object.getOwnPropertyDescriptor(value,key);if(typeof key!=='string'||!keys.includes(key)||!d.enumerable||!('value'in d))fail('input');out[key]=d.value;}return out;
}
function integer(v,min,max){if(!Number.isSafeInteger(v)||v<min||v>max)fail('input');return v;}
function uint64(v,min=0n){if(typeof v!=='bigint'||v<min||v>limit)fail('input');return v;}
const pointer=v=>uint64(v,1n);
function array(value,max,convert){
 if(!Array.isArray(value)||!value.length||value.length>max||Reflect.ownKeys(value).length!==value.length+1)fail('input');
 const out=[];for(let i=0;i<value.length;i++){const d=Object.getOwnPropertyDescriptor(value,String(i));if(!d||!('value'in d))fail('input');out.push(convert(d.value));}return Object.freeze(out);
}
const name=v=>typeof v==='string'&&v.length>0&&v.length<=64&&!/[\x00-\x1f\x7f]/.test(v)&&Buffer.from(v).toString('utf8')===v;
function unique(values){if(new Set(values).size!==values.length)fail('input');}
function policy(input,productType){
 const p=own(input,['maxHoldMs','maxStartMs','profiles']);
 integer(p.maxHoldMs,1,2147483647);integer(p.maxStartMs,1,2147483647);
 if(!p.profiles||typeof p.profiles!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(p.profiles)))fail('input');
 const keys=Reflect.ownKeys(p.profiles);if(!keys.length||keys.length>128||keys.some(k=>!name(k)))fail('input');
 const profiles=own(p.profiles,keys),result=Object.create(null);
 for(const key of keys){
  const item=own(profiles[key],['kind','params','channels','asset','maximumDurationMs','configs']);
  if(item.kind==='touch'){
   if(Object.keys(item).some(k=>!['kind','params','channels'].includes(k)))fail('input');
   const params=array(item.params,64,v=>{const r=own(v,['type','value']);return Object.freeze({type:integer(r.type,1,4),value:uint64(r.value)});});unique(params.map(p=>p.type));
   const channels=array(item.channels,256,pointer);unique(channels);result[key]=Object.freeze({kind:'touch',params,channels});
  }else if(item.kind==='asset'){
   if(Object.keys(item).some(k=>!['kind','asset','maximumDurationMs'].includes(k)))fail('input');
   result[key]=Object.freeze({kind:'asset',asset:pointer(item.asset),maximumDurationMs:uint64(item.maximumDurationMs,1n)});
  }else if(item.kind==='force'){
   if(productType!==2||Object.keys(item).some(k=>!['kind','configs'].includes(k)))fail('input');
   const configs=array(item.configs,64,v=>{
    const r=own(v,['bone','angle','hardness_percent','lock_direction']);
    if(typeof r.angle!=='number'||!Number.isFinite(r.angle)||!Number.isFinite(Math.fround(r.angle)))fail('input');
    return Object.freeze({bone:integer(r.bone,-2147483648,2147483647),angle:Math.fround(r.angle),hardness_percent:integer(r.hardness_percent,0,100),lock_direction:integer(r.lock_direction,1,3)});
   });unique(configs.map(c=>c.bone));result[key]=Object.freeze({kind:'force',configs});
  }else fail('input');
 }
 return Object.freeze({maxHoldMs:p.maxHoldMs,maxStartMs:p.maxStartMs,profiles:Object.freeze(result)});
}
/** Optional local controller over a verified owner connection. No native call is made by construction. */
export function createTeslasuitOutput(connection,input){
 const owner=ownerState(connection);if(!owner)fail('owner');if(!owner.active())fail('closed');
 const p=policy(input,owner.productType);if(claimed.has(connection))fail('ownership');
 const {ffi,types,asyncApi,handle}=owner,cache=new Map();
 let closed=false,quarantined=false,current,lastReceipt=null,sequence=0n;
 function allocate(type,values){
  const pointer=ffi.alloc(type,values.length);retained.add(pointer);return pointer;
 }
 function buffers(key,profile){
  if(cache.has(key))return cache.get(key);let result;
  if(profile.kind==='touch')result={params:allocate(types.TsHapticParam,profile.params),channels:allocate('void*',profile.channels)};
  else if(profile.kind==='force')result={configs:allocate(types.TsForceFeedbackConfig,profile.configs),bones:allocate('int32_t',profile.configs.map(c=>c.bone))};
  else result={};
  result.output=ffi.alloc('uint64_t',1);retained.add(result.output);result.flag=ffi.alloc('bool',1);retained.add(result.flag);
  cache.set(key,result);return result;
 }
 function writeProfile(profile,b){
  // params is a non-const C input. Reuse allocations,but restore every fixed host value before each cue.
  if(profile.kind==='touch'){ffi.encode(b.params,types.TsHapticParam,profile.params,profile.params.length);ffi.encode(b.channels,'void*',profile.channels,profile.channels.length);}
  if(profile.kind==='force'){ffi.encode(b.configs,types.TsForceFeedbackConfig,profile.configs,profile.configs.length);ffi.encode(b.bones,'int32_t',profile.configs.map(c=>c.bone),profile.configs.length);}
 }
 function stats(){return Object.freeze({closed,quarantined,active:current?Object.freeze({cueId:current.id,profile:current.key,kind:current.profile.kind,phase:current.phase,expiresMonotonicNs:current.expires??null}):null,lastReceipt});}
 function cancel(c,reason){if(!c.cancelled){c.cancelled=reason;clearTimeout(c.startTimer);clearTimeout(c.holdTimer);c.wake();}}
 function eligible(c){
  if(!owner.active()){cancel(c,'closed');return false;}
  if(closed){cancel(c,'closed');return false;}
  if(c.signal?.aborted)cancel(c,'aborted');
  return !c.cancelled;
 }
 async function identity(c,closing=false){
  try{await owner.verify(closing);return true;}catch(error){
   const d=error&&typeof error==='object'?Object.getOwnPropertyDescriptors(error):{};
   c.identityFailure??=Object.freeze({code:typeof d.code?.value==='string'?d.code.value:'source',...(typeof d.getter?.value==='string'?{getter:d.getter.value}:{}),...(typeof d.nativeStatus?.value==='number'?{nativeStatus:d.nativeStatus.value}:{})});
   c.failure??='identity';quarantined=true;return false;
  }
 }
 async function call(c,name,args,output=false){
  try{
   const status=await asyncApi[name](args),accepted=owner.successfulCommandStatuses.includes(status),available=output&&owner.initializedOutputStatuses.includes(status);
   c.operations.push(Object.freeze({name,status,completed:true,accepted,...(output?{outputAvailable:available}:{})}));
   return {status,accepted,available};
  }catch{
   c.operations.push(Object.freeze({name,status:null,completed:false,accepted:false,...(output?{outputAvailable:false}:{})}));return {status:null,accepted:false,available:false};
  }
 }
 async function perform(c){
  let playableId=null,activationAttempted=false,activationAccepted=false,nativeData=null;
  let stop=Object.freeze({attempted:false,identityVerified:false,accepted:false,status:null}),remove=null;
  let b;
  const output=async(name,args,type='uint64_t')=>{
   const ptr=type==='bool'?b.flag:b.output,result=await call(c,name,[...args,ptr],true);
   const value=result.available?(type==='uint64_t'?BigInt(ffi.decode(ptr,type)):ffi.decode(ptr,type)):null;
   if(result.available)c.operations[c.operations.length-1]=Object.freeze({...c.operations[c.operations.length-1],outputValue:value});
   return {...result,value};
  };
  const nativeFailure=()=>{c.failure='native';quarantined=true;};
  try{
   b=buffers(c.key,c.profile);writeProfile(c.profile,b);
   if(!eligible(c))return;
   if(!await identity(c)||!eligible(c))return;
   if(c.profile.kind!=='force'){
    const created=c.profile.kind==='touch'
     ?await output('ts_haptic_create_touch',[handle,b.params,BigInt(c.profile.params.length),b.channels,BigInt(c.profile.channels.length),BigInt(c.holdMs)])
     :await output('ts_haptic_create_playable_from_asset',[handle,c.profile.asset,false]);
    if(!created.available){nativeFailure();return;}playableId=created.value;
    if(!created.accepted){nativeFailure();return;}
    if(!eligible(c))return;
    const exists=await output('ts_haptic_is_playable_exists',[handle,playableId],'bool');if(!exists.available||!exists.value){nativeFailure();return;}if(!eligible(c))return;
    const looped=await output('ts_haptic_get_playable_looped',[handle,playableId],'bool');if(!looped.available||looped.value){nativeFailure();return;}if(!eligible(c))return;
    const duration=await output('ts_haptic_get_playable_duration',[handle,playableId]);
    if(duration.available)nativeData=c.profile.kind==='touch'?Object.freeze({params:c.profile.params,numberOfChannels:c.profile.channels.length,durationMs:duration.value}):Object.freeze({durationMs:duration.value});
    if(!duration.available||duration.value<=0n||duration.value>BigInt(c.holdMs)||(c.profile.kind==='asset'&&duration.value>c.profile.maximumDurationMs)){nativeFailure();return;}
   }else nativeData=Object.freeze({configs:c.profile.configs});
   if(!eligible(c)||!await identity(c)||!eligible(c))return;
   clearTimeout(c.startTimer);c.phase='activating';c.expires=process.hrtime.bigint()+BigInt(c.holdMs)*1000000n;
   c.holdTimer=setTimeout(()=>cancel(c,'hold-expired'),c.holdMs);
   activationAttempted=true;
   const result=c.profile.kind==='force'?await call(c,'ts_force_feedback_enable',[handle,b.configs,BigInt(c.profile.configs.length)]):await call(c,'ts_haptic_play_playable',[handle,playableId]);
   activationAccepted=result.accepted;if(!result.accepted)nativeFailure();
   if(!c.failure&&!c.cancelled){c.phase='active';await c.cancelPromise;}
  }catch{c.failure??='source';quarantined=true;}
  finally{
   c.phase='stopping';clearTimeout(c.startTimer);clearTimeout(c.holdTimer);
   try{c.signal?.removeEventListener('abort',c.abort);}catch{c.failure??='source';quarantined=true;}
   // Stop follows any in-flight positive call. No queued work or global-player clear can run ahead of it.
   if(activationAttempted){
    const verified=await identity(c,true);
    if(verified){const result=c.profile.kind==='force'?await call(c,'ts_force_feedback_disable',[handle,b.bones,BigInt(c.profile.configs.length)]):await call(c,'ts_haptic_stop_playable',[handle,playableId]);stop=Object.freeze({attempted:true,identityVerified:true,accepted:result.accepted,status:result.status});if(!result.accepted)quarantined=true;}
   }
   if(playableId!==null){
    const verified=await identity(c,true);
    if(verified){const result=await call(c,'ts_haptic_remove_playable',[handle,playableId]);remove=Object.freeze({attempted:true,identityVerified:true,accepted:result.accepted,status:result.status});if(!result.accepted)quarantined=true;}
    else remove=Object.freeze({attempted:false,identityVerified:false,accepted:false,status:null});
   }
   const uncertain=activationAttempted&&!stop.accepted||(playableId!==null&&!remove?.accepted);
   if(uncertain)quarantined=true;
   lastReceipt=Object.freeze({cueId:c.id,profile:c.key,kind:c.profile.kind,result:uncertain?'unconfirmed':c.failure?'failed':c.cancelled==='hold-expired'?'completed':'cancelled',reason:c.failure??c.cancelled??'native',activationAttempted,activationAccepted,playableId,expiresMonotonicNs:c.expires??null,nativeData,identityFailure:c.identityFailure??null,operations:Object.freeze(c.operations),stop,remove,quarantined,vendorValidated:false,physicalConfirmation:'not-reported'});
   current=undefined;c.resolve(lastReceipt);
  }
 }
 function stopNow(reason){const c=current;if(!c)return Promise.resolve(reason==='closed'?lastReceipt:null);cancel(c,reason);return c.done;}
 const controller=Object.freeze({stats,
  async run(key,input){
   if(closed||!owner.active())fail('closed');if(quarantined)fail('quarantined');if(current)fail('busy');
   if(typeof key!=='string'||!Object.hasOwn(p.profiles,key))fail('profile');
   const o=own(input,['holdMs','signal']);integer(o.holdMs,1,p.maxHoldMs);if(o.signal!==undefined&&!(o.signal instanceof AbortSignal))fail('input');if(o.signal?.aborted)fail('aborted');
   if(sequence===limit)fail('capacity');let resolve,wake;
   const c={id:++sequence,key,profile:p.profiles[key],holdMs:o.holdMs,signal:o.signal,phase:'preparing',operations:[],done:new Promise(r=>{resolve=r;}),cancelPromise:new Promise(r=>{wake=r;}),resolve:null,wake:null};
   c.resolve=resolve;c.wake=wake;c.abort=()=>cancel(c,'aborted');c.signal?.addEventListener('abort',c.abort,{once:true});
   c.startTimer=setTimeout(()=>cancel(c,'start-deadline'),p.maxStartMs);current=c;
   // Reserve synchronously;preparation never runs inside caller/native callback stacks.
   Promise.resolve().then(()=>perform(c)).catch(()=>{quarantined=true;current=undefined;c.resolve(lastReceipt);});
   return c.done;
  },
  stop:()=>stopNow('manual'),
  close(){closed=true;return stopNow('closed');},
 });
 owner.registerOutput(controller);claimed.add(connection);return controller;
}
