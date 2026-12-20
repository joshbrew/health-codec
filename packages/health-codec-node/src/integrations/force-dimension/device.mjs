import {pullDevice} from 'health-codec/api/pull';
import {healthReading} from 'health-codec/api';
import {nativeObject} from '../../transports/process/native-validation.mjs';
import {createForceDimension} from './client.mjs';
import {snapshotForceDimensionOptions} from './options.mjs';
export class ForceDimensionDeviceError extends Error {
 constructor(code){super(`Force Dimension device: ${code}`);this.name='ForceDimensionDeviceError';this.code=code;}
}
const E=ForceDimensionDeviceError;
const forceOps=new Set(['dhdGetForce','dhdGetForceAndTorque','dhdGetForceAndTorqueAndGripperForce']);
const torqueOps=new Set(['dhdGetForceAndTorque','dhdGetForceAndTorqueAndGripperForce']);
function configuration(input){
 if(!input||typeof input!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(input)))throw new E('input');
 const native=Object.create(null);let observer;
 for(const key of Reflect.ownKeys(input)){
  const d=Object.getOwnPropertyDescriptor(input,key);
  if(typeof key!=='string'||!d.enumerable||!('value'in d))throw new E('input');
  if(key==='onObservation')observer=d.value;else native[key]=d.value;
 }
 if(observer!==undefined&&typeof observer!=='function')throw new E('input');
 return {options:snapshotForceDimensionOptions(native),observer};
}
async function observe(callback,value,signal){
 if(!callback)return;
 let abort;
 const canceled=new Promise((_,reject)=>{abort=()=>reject(new E('aborted'));signal.addEventListener('abort',abort,{once:true});if(signal.aborted)abort();});
 try{await Promise.race([Promise.resolve().then(()=>{if(signal.aborted)throw new E('aborted');return callback(value,Object.freeze({signal}));}),canceled]);}
 finally{signal.removeEventListener('abort',abort);}
}
/** Inert native monitoring definition. Backend,identity/mode/read selection are host-pinned. */
export function forceDimensionDevice(input){
 const {options:o,observer}=configuration(input);
 let last;
 const routes={activity:route('activity',o.operations)};
 const force=o.operations.filter(op=>forceOps.has(op)),torque=o.operations.filter(op=>torqueOps.has(op));
 if(force.length)routes.force=route('force',force);
 if(torque.length)routes.torque=route('torque',torque);
 function route(metric,operations){return {read:s=>s.read(metric,operations),select:r=>r.readings};}
 const base=pullDevice({id:'force-dimension',transport:'native',routes,
  connect(input,life){
   const setup=nativeObject(input??{},['signal'],E,true);
   if(setup.signal!==undefined&&!(setup.signal instanceof AbortSignal))throw new E('input');
   if(life.aborted||o.signal?.aborted||setup.signal?.aborted)throw new E('aborted');
   last=undefined;
   const controller=new AbortController(),abort=()=>controller.abort();
   const signals=[life,...(o.signal?[o.signal]:[]),...(setup.signal?[setup.signal]:[])];
   for(const signal of signals)signal.addEventListener('abort',abort,{once:true});
   const detach=()=>{for(const signal of signals)signal.removeEventListener('abort',abort);};
   let native;
   try{native=createForceDimension({...o,signal:controller.signal});}catch(error){detach();throw error;}
   let closing,metadata,sequence=0,callbacks=0;
   const s=last={native,lastFailure:null,lastCloseResult:undefined,retired:false,
    ready:native.ready.then(m=>{metadata=structuredClone(m);return m;}).catch(error=>{s.lastFailure=typeof error?.code==='string'?error.code:'source';throw error;}).finally(()=>setup.signal?.removeEventListener('abort',abort)),
    get closed(){return s.retired||native.closed;},
    close(){
     if(closing)return closing;
     s.retired=true;detach();
     // Start graceful close before aborting native transport,so a regular
     // disconnect does not manufacture an aborted source failure.
     closing=native.close().then(receipt=>{s.lastCloseResult=receipt;return receipt;});
     controller.abort();return closing;
    },
    async read(metric,operations){
     if(s.closed)throw new E('closed');
     try{
      const receipts=await native.readBatch(operations);
      if(controller.signal.aborted)throw new E('aborted');
      if(sequence===Number.MAX_SAFE_INTEGER)throw new E('capacity');
      const readings=Object.create(null);for(let i=0;i<operations.length;i++)readings[operations[i]]=receipts[i];
      const observation=Object.freeze({sequence:++sequence,metric,readings:Object.freeze(readings)});
      try{await observe(observer,observation,controller.signal);}catch{throw new E(controller.signal.aborted?'aborted':'callback');}
      if(controller.signal.aborted)throw new E('aborted');
      if(observer)callbacks++;
      return observation;
     }catch(error){s.lastFailure=typeof error?.code==='string'?error.code:'source';void s.close();throw error;}
    },
    profile(){if(!metadata)throw new E('not-ready');if(s.closed)throw new E('closed');return structuredClone(metadata);},
    status(){return Object.freeze({closed:s.closed,selection:o.selection,operations:o.operations,observations:sequence,callbacks,lastFailure:s.lastFailure,cleanup:s.lastCloseResult??null,native:native.stats()});},
   };
   void s.ready.catch(()=>{});
   void native.closedPromise.then(receipt=>{
    s.lastCloseResult??=receipt;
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
   get lastCloseResult(){return last?.lastCloseResult??base.api.lastCloseResult;},
   get lastFailure(){return last?.lastFailure??null;},
  }),
 });
}
