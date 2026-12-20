import {pullDevice} from 'health-codec/api/pull';
import {healthReading} from 'health-codec/api';
import {nativeObject} from '../../transports/process/native-validation.mjs';
import {createUltraleapHaptics} from './client.mjs';
import {snapshotUltraleapHapticsOptions} from './options.mjs';

export class UltraleapHapticsDeviceError extends Error{
 constructor(code){super(`Ultraleap haptics device: ${code}`);this.name='UltraleapHapticsDeviceError';this.code=code;}
}
const E=UltraleapHapticsDeviceError;
function configuration(input){
 if(!input||typeof input!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(input)))throw new E('input');
 const native=Object.create(null);let observer;
 for(const key of Reflect.ownKeys(input)){
  const d=Object.getOwnPropertyDescriptor(input,key);
  if(typeof key!=='string'||!d.enumerable||!('value'in d))throw new E('input');
  if(key==='onObservation')observer=d.value;else native[key]=d.value;
 }
 if(observer!==undefined&&typeof observer!=='function')throw new E('input');
 return {options:snapshotUltraleapHapticsOptions(native),observer};
}
async function observe(callback,value,signal){
 if(!callback)return;
 let abort;
 const canceled=new Promise((_,reject)=>{abort=()=>reject(new E('aborted'));signal.addEventListener('abort',abort,{once:true});if(signal.aborted)abort();});
 try{await Promise.race([Promise.resolve().then(()=>{if(signal.aborted)throw new E('aborted');return callback(value,Object.freeze({signal}));}),canceled]);}
 finally{signal.removeEventListener('abort',abort);}
}
/** Inert selected SDK4 monitor definition. Startup only queries metadata;
 * common reads never prime,prefetch,replay startup or infer source clocks. */
export function ultraleapHapticsDevice(input){
 const {options:o,observer}=configuration(input);let last;
 const base=pullDevice({id:'ultraleap-haptics',transport:'native',routes:{activity:{read:s=>s.read(),select:r=>r.activity}},
  connect(input,life){
   const setup=nativeObject(input??{},['signal'],E,true);
   if(setup.signal!==undefined&&!(setup.signal instanceof AbortSignal))throw new E('input');
   if(life.aborted||o.signal?.aborted||setup.signal?.aborted)throw new E('aborted');
   last=undefined;
   const controller=new AbortController(),abort=()=>controller.abort(),signals=[...new Set([life,...(o.signal?[o.signal]:[]),...(setup.signal?[setup.signal]:[])])];
   // A caller may reuse the lifetime signal for startup. Detaching startup
   // cancellation must not also detach its lifetime ownership in that case.
   const startupOnly=setup.signal!==life&&setup.signal!==o.signal?setup.signal:undefined;
   for(const signal of signals)signal.addEventListener('abort',abort,{once:true});
   const detach=()=>{for(const signal of signals)signal.removeEventListener('abort',abort);};
   let native;
   try{native=createUltraleapHaptics({...o,signal:controller.signal});}catch(error){detach();throw error;}
   let closing,metadata,sequence=0,callbacks=0;
   const s=last={native,retired:false,lastFailure:null,lastCloseResult:undefined,
    ready:native.ready.then(m=>{metadata=structuredClone(m);return m;}).catch(error=>{s.lastFailure=typeof error?.code==='string'?error.code:'source';throw error;}).finally(()=>startupOnly?.removeEventListener('abort',abort)),
    get closed(){return s.retired||native.closed;},
    close(){
     if(closing)return closing;
     s.retired=true;detach();
     // Start native graceful cleanup before aborting callbacks. The reservation
     // is retained by the native owner until actual child exit.
     closing=native.close().then(receipt=>{s.lastCloseResult=structuredClone(receipt);return receipt;});
     controller.abort();return closing;
    },
    async read(){
     if(s.closed)throw new E('closed');
     try{
      const reading=await native.read();
      if(controller.signal.aborted)throw new E('aborted');
      if(sequence===Number.MAX_SAFE_INTEGER)throw new E('capacity');
      const activity=Object.freeze({points:reading.points});
      const observation=Object.freeze({sequence:++sequence,metric:'activity',activity,reading});
      try{await observe(observer,observation,controller.signal);}catch{throw new E(controller.signal.aborted?'aborted':'callback');}
      if(controller.signal.aborted)throw new E('aborted');
      if(observer)callbacks++;
      return observation;
     }catch(error){s.lastFailure=typeof error?.code==='string'?error.code:'source';void s.close();throw error;}
    },
    profile(){if(!metadata)throw new E('not-ready');if(s.closed)throw new E('closed');return structuredClone(metadata);},
    status(){return Object.freeze({closed:s.closed,profile:o.profile,historyMode:o.historyMode,selection:structuredClone(o.selection),observations:sequence,callbacks,lastFailure:s.lastFailure,cleanup:s.lastCloseResult?structuredClone(s.lastCloseResult):null,native:native.stats()});},
   };
   void s.ready.catch(()=>{});
   void native.closedPromise.then(receipt=>{
    s.lastCloseResult??=structuredClone(receipt);
    if(!closing){s.lastFailure??=native.stats().lastFailure??'closed';s.retired=true;detach();controller.abort();}
   });
   return s;
  },
 });
 function session(context){if(!last||context.session!==last)throw new E('closed');if(context.signal.aborted)throw new E('aborted');return last;}
 return Object.freeze({...base,
  async disconnect(context){await base.disconnect(context);if(last?.lastCloseResult?.forced)throw new E('cleanup');},
  getProfile(request,context){nativeObject(request??{},[],E,true);return healthReading(session(context).profile());},
  commands:Object.freeze({status(request,context){nativeObject(request??{},[],E,true);return session(context).status();}}),
  reservedCommands:Object.freeze(['status']),
  api:Object.freeze({connection:()=>base.api.connection().native,stats:()=>base.api.stats(),
   get lastCloseResult(){const r=last?.lastCloseResult??base.api.lastCloseResult;return r?structuredClone(r):r;},
   get lastFailure(){return last?.lastFailure??null;},
  }),
 });
}
