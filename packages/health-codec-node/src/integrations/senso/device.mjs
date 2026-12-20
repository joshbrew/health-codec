import {pullDevice} from 'health-codec/api/pull';
import {healthReading} from 'health-codec/api';
import {LocalDeviceError} from 'health-codec/api/callback';
import {connectSenso} from './client.mjs';
import {snapshotOptions,fields,freeze} from './options.mjs';
export class SensoDeviceError extends Error{
 constructor(code){super('Senso device: '+code);this.name='SensoDeviceError';this.code=code;}
}
const bad=code=>{throw new SensoDeviceError(code);},end=Symbol('Senso source EOF');
const bound=(v,def,min,max)=>{const n=v===undefined?def:v;if(!Number.isSafeInteger(n)||n<min||n>max)bad('input');return n;};
// Inspect only data properties;callbacks/signals remain local host configuration,not remote setup values.
function configuration(input){
 if(!input||typeof input!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(input)))bad('input');
 const native=Object.create(null),extras=Object.create(null),keys=['onObservation','cache','maxSkippedReadings'];
 for(const key of Reflect.ownKeys(input)){const d=Object.getOwnPropertyDescriptor(input,key);if(typeof key!=='string'||!d.enumerable||!('value'in d))bad('input');(keys.includes(key)?extras:native)[key]=d.value;}
 if(extras.onObservation!==undefined&&typeof extras.onObservation!=='function')bad('input');
 let cacheBytes=2097152;if(extras.cache===false)cacheBytes=0;else if(extras.cache!==undefined){const c=fields(extras.cache,['maxWireBytes']);cacheBytes=bound(c.maxWireBytes,2097152,32,33554432);}
 return{options:snapshotOptions(native),onObservation:extras.onObservation,cacheBytes,maxSkippedReadings:bound(extras.maxSkippedReadings,64,1,4096)};
}
const copyProfile=s=>freeze({protocol:s.native.protocol,transport:s.native.transport,source:s.native.source,selection:s.native.selection,observed:s.native.observed,endpoint:s.native.endpoint,
 cacheEnabled:s.cacheBytes>0,lastState:s.cache.get('state')??null});
function awaitHook(handler,observation,signal){
 if(!handler)return Promise.resolve();if(signal.aborted)return Promise.reject(new SensoDeviceError('aborted'));
 let abort;
 return Promise.race([Promise.resolve().then(()=>handler(observation,Object.freeze({signal}))),new Promise((_,reject)=>{abort=()=>reject(new SensoDeviceError('aborted'));signal.addEventListener('abort',abort,{once:true});if(signal.aborted)abort();})]).finally(()=>signal.removeEventListener('abort',abort));
}
/** Canonical selected common definition. Inert until setup;all connection options remain host-pinned. */
export function sensoDevice(input){
 const config=configuration(input),o=config.options;let last;
 const base=pullDevice({id:'senso',transport:'native',maxSkippedReadings:config.maxSkippedReadings,
  isDone:r=>r===end,
  routes:{events:{read:s=>s.read(),select:r=>r===end?undefined:r},activity:{read:s=>s.read(),select:r=>r!==end&&r.scope==='device'&&['position','raw_data','gesture'].includes(r.frame.kind)?r.frame.packet:undefined}},
  async connect(input,life){
   last=undefined;
   const setup=fields(input??{},['signal']);if(setup.signal!==undefined&&!(setup.signal instanceof AbortSignal))bad('input');if(life.aborted||setup.signal?.aborted||o.signal?.aborted)bad('aborted');
   const controller=new AbortController(),abort=()=>controller.abort(),lifetimes=[life,...(o.signal?[o.signal]:[])];
   for(const signal of [...lifetimes,...(setup.signal?[setup.signal]:[])])signal.addEventListener('abort',abort,{once:true});
   const detach=()=>{for(const signal of lifetimes)signal.removeEventListener('abort',abort);};
   let native;
   try{
    if(lifetimes.some(s=>s.aborted)||setup.signal?.aborted)controller.abort();
    native=await connectSenso({...o,signal:controller.signal});
    const first=await native.read();if(!first)bad('closed');if(controller.signal.aborted)bad('aborted');
    let closing,ended=false,pending=first,cacheWireBytes=0,lastSequence=0,lastClock=-1n;
    const cache=new Map(),counts={observed:0,callbacks:0,cacheReplacements:0};
    const s=last={native,cache,cacheBytes:config.cacheBytes,closed:false,lastFailure:null,lastCloseResult:null,
     async close(){
      if(closing)return closing;s.closed=true;pending=undefined;cache.clear();cacheWireBytes=0;detach();
      closing=Promise.resolve(native.close()).then(receipt=>{s.lastCloseResult=receipt;return receipt;});controller.abort();return closing;
     },
     async read(){
      if(s.closed)bad('closed');if(ended)return end;
      try{
       const r=pending??await native.read(controller.signal);pending=undefined;if(r===null){ended=true;return end;}
       // The fixed native owner has already copied/validated the packet. This boundary checks delivery provenance without a second full decode/copy.
       if(r.sequence<=lastSequence||r.decodedMonotonicNs<lastClock||r.source.targetUserId!==o.source.targetUserId||r.source.connectionId!==o.source.connectionId||r.source.deviceId!==o.source.deviceId)bad('identity');
       if(r.scope==='device'){
        const p=r.frame.packet,hand=r.frame.kind==='position'?p.data.type:r.frame.kind==='gesture'?p.data.hand:p.glove;
        if(p.src.toLowerCase()!==o.selection.mac||hand!==o.selection.hand||o.selection.version!==undefined&&p.version!==o.selection.version)bad('identity');
       }else if(!o.endpointMetadata||r.frame.kind!=='unknown')bad('identity');
       lastSequence=r.sequence;lastClock=r.decodedMonotonicNs;counts.observed++;
       remember(r);
       try{await awaitHook(config.onObservation,r,controller.signal);}catch{bad(controller.signal.aborted?'aborted':'callback');}
       if(controller.signal.aborted)bad('aborted');if(config.onObservation)counts.callbacks++;
       return r;
      }catch(error){s.lastFailure=typeof error?.code==='string'?error.code:'source';void s.close();throw error;}
     },
     profile:()=>copyProfile(s),
     status:async()=>freeze({closed:s.closed||native.closed,ended,lastFailure:s.lastFailure,cleanup:s.lastCloseResult,source:native.source,selection:native.selection,observed:native.observed,cache:{enabled:config.cacheBytes>0,wireBytes:cacheWireBytes,kinds:[...cache.keys()],...counts},native:await native.inspect()}),
     current(kind){if(!['position',...(o.protocol==='driver'?['gesture']:['raw_data','state'])].includes(kind))bad('input');return cache.get(kind)??null;},
    };
    function remember(r){
     if(!config.cacheBytes||r.scope!=='device')return;const key=r.frame.kind,old=cache.get(key);if(old===r)return;const bytes=r.frame.raw.bytes.byteLength,next=cacheWireBytes-(old?.frame.raw.bytes.byteLength??0)+bytes;
     if(next>config.cacheBytes)bad('capacity');if(old)counts.cacheReplacements++;cache.set(key,r);cacheWireBytes=next;
    }
    remember(first);
    void native.closedPromise.then(receipt=>{
     s.lastCloseResult??=receipt;
     if(receipt.reason!=='eof'&&!closing){s.lastFailure??=receipt.reason;void s.close();}
    });
    return s;
   }catch(error){
    detach();controller.abort();if(native){const receipt=await native.close();if(last?.native===native){last.closed=true;last.lastFailure=error?.code??'source';last.lastCloseResult=receipt;last.cache.clear();}if(error&&typeof error==='object'&&!Object.hasOwn(error,'closeResult'))Object.defineProperty(error,'closeResult',{value:receipt});}
    throw error;
   }finally{setup.signal?.removeEventListener('abort',abort);}
  },
 });
 function session(context){if(!last||context.session!==last)bad('closed');if(context.signal.aborted)bad('aborted');return last;}
 return Object.freeze({...base,
  async disconnect(context){await base.disconnect(context);if(last?.lastCloseResult?.forced)bad('source');},
  getProfile(request,context){fields(request??{},[]);return healthReading(session(context).profile());},
  commands:Object.freeze({status(request,context){fields(request??{},[]);return session(context).status();},...(o.protocol==='driver'?{
   vibrate(request,context){return session(context).native.vibrate(request,context.signal);},
   stopVibration(request,context){fields(request??{},[]);return session(context).native.stopVibration(context.signal);},
  }:{})}),reservedCommands:Object.freeze(o.protocol==='driver'?['status','stopVibration']:['status']),
  api:Object.freeze({
   connection:()=>base.api.connection().native,
   currentNative:kind=>base.api.connection().current(kind),
   inspect:()=>base.api.connection().native.inspect(),
   stats:()=>base.api.stats(),
   get lastCloseResult(){return last?.lastCloseResult??base.api.lastCloseResult;},
   get lastFailure(){return last?.lastFailure??null;},
  }),
 });
}
