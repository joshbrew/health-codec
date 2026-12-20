import{encodeSensoCommand}from'health-codec/local/senso';
import{failure,vibration,freeze}from'./options.mjs';
// One worker-owned finite effect. No background source reader or positive retry is introduced.
export function driverOutput(options,write,onFault,now=()=>process.hrtime.bigint()){
 const policy=options.output;let latestPose,active,timer,starting,stopping,closed=false,uncertain=false,attempted=0,stops=0,lastStop=null;
 const ms=n=>BigInt(n)*1000000n;
 async function bounded(promise,timeout){let t;try{return await Promise.race([promise,new Promise((_,reject)=>{t=setTimeout(()=>reject(failure('deadline')),timeout);})]);}finally{clearTimeout(t);}}
 function snapshot(){return freeze({enabled:Boolean(policy),closed,active:active?{...active}:null,latestPoseMonotonicNs:latestPose??null,attempted,stops,uncertain,lastStop});}
 function fail(error){uncertain=true;clearTimeout(timer);onFault(error?.code??'transport');}
 function arm(){clearTimeout(timer);if(!active||closed||stopping)return;const deadline=active.startedMonotonicNs+ms(active.durationMs),stale=latestPose+ms(policy.maxSourceAgeMs),remaining=(deadline<stale?deadline:stale)-now();timer=setTimeout(()=>{void stop(deadline<=stale?'duration':'stale').catch(fail);},Math.max(0,Number(remaining)/1e6));}
 function observePose(clock){if(!policy)return;const expired=active&&latestPose!==undefined&&clock-latestPose>=ms(policy.maxSourceAgeMs);latestPose=clock;if(expired){void stop('stale').catch(fail);}else arm();}
 async function start(input){
  const request=vibration(input,options);if(closed||uncertain)throw failure('closed');if(active||stopping)throw failure('busy');
  const clock=now();if(latestPose===undefined||clock-latestPose>=ms(policy.maxSourceAgeMs))throw failure('stale');
  active={...request,startedMonotonicNs:clock};attempted++;
  const encoded=encodeSensoCommand({type:'vibration',dst:options.selection.mac,data:{type:request.motor,dur:request.durationMs,str:request.strength}},{protocol:'driver',transport:'tcp'});
  // Enqueue synchronously through the canonical ordered TCP writer before any stop may follow it.
  try{starting=Promise.resolve(write(encoded.bytes));}catch(error){starting=Promise.reject(error);}
  arm();
  try{await bounded(starting,options.writeTimeoutMs);if(closed||stopping||!active)throw failure('closed');return freeze({motor:request.motor,durationMs:request.durationMs,strength:request.strength,bytes:encoded.bytes.length,writtenTimeMs:Date.now(),acknowledgement:'local-tcp-write-only'});}
  catch(error){if(error?.code!=='closed')fail(error);throw failure(error?.code);}
 }
 function stop(reason='manual'){
  if(stopping)return stopping;if(!active)return Promise.resolve(freeze({stopped:false,reason,acknowledgement:'local-tcp-write-only'}));
  clearTimeout(timer);const effect=active;
  stopping=(async()=>{
   try{
    // A pending positive write must settle before a zero can be ordered after it. A timeout remains uncertain even if it later settles.
    await bounded(starting,policy.stopTimeoutMs);
    const encoded=encodeSensoCommand({type:'vibration',dst:options.selection.mac,data:{type:effect.motor,dur:0,str:0}},{protocol:'driver',transport:'tcp'});
    await bounded(Promise.resolve().then(()=>write(encoded.bytes)),policy.stopTimeoutMs);stops++;active=undefined;
    return lastStop=freeze({stopped:true,motor:effect.motor,reason,bytes:encoded.bytes.length,writtenTimeMs:Date.now(),acknowledgement:'local-tcp-write-only'});
   }catch(error){uncertain=true;throw failure(error?.code);}
  })().finally(()=>{stopping=undefined;});return stopping;
 }
 async function shutdown(){closed=true;clearTimeout(timer);try{await stop('close');}catch{uncertain=true;}return snapshot();}
 return{observePose,start,stop,snapshot,shutdown};
}
