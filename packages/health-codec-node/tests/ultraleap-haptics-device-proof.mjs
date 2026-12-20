export async function runUltraleapHapticsDeviceProof(options){
 const {ultraleapHapticsDevice}=await import('health-codec-node/ultraleap-haptics/device'),{createHealthApi,consumeHealthStream}=await import('health-codec/api');let observations=0;
 const lifetime=new AbortController(),definition=ultraleapHapticsDevice({...options,signal:lifetime.signal,onObservation:async value=>{if(value.sequence!==++observations)throw Error('common sequence');}}),api=createHealthApi({board:definition});
 try{
  const d=await api.start('board',{signal:lifetime.signal}),p=await d.getProfile();if(p.status!=='ok'||p.data.profile.historyMode!==options.historyMode||observations!==0||definition.api.stats().pulls!==0)throw Error('common setup');
  const r=await d.getActivity();if(r.status!=='ok'||r.raw.sequence!==1||r.raw.reading.sequence!==1||r.data.activity.points!==r.raw.reading.points||!Object.is(r.data.activity.points[0].cp.y,-0)||!Number.isNaN(r.data.activity.points[0].cp.z))throw Error('common raw history');
  let n=0;const stream=await consumeHealthStream(d.stream('activity'),async value=>{if(value.status!=='ok'||value.raw.reading.method!=='ulh_device_'+(options.historyMode==='consume'?'consume':'get')+'_control_point_history')throw Error('common read mode');return ++n!==2;});
  if(stream.readings!==2||observations!==3||d.api.connection().closed)throw Error('consumer credit');
  const direct=await d.api.connection().api.ulh_device_get_control_point_history(1);if(direct.sequence!==4||observations!==3)throw Error('native API');
  const status=await d.command('status');if(status.status!=='ok'||status.data.observations!==3||status.data.callbacks!==3)throw Error('common status');
  const native=d.api.connection();lifetime.abort();let timer;
  try{await Promise.race([native.closedPromise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Reused lifetime signal detached')),2500);})]);}finally{clearTimeout(timer);}
  await api.close();const close=definition.api.lastCloseResult;if(!close||close.forced||!close.processExited||!close.handleClosed||!close.contextClosed||!close.nonemittingObserved||close.physicalStopAcknowledged)throw Error('cleanup');
  return {commonSetupProfileAndGetters:true,noStartupHistoryRead:true,fullRawHistoryAndNativeApi:true,awaitedObservationPerBatch:true,demandDrivenStream:true,normalConsumerStopKeepsSession:true,reusedStartupLifetimeSignal:true,separateInactiveCloseContextReceipts:true,actualProcessExit:true,compiledSyntheticSdk:true,optionalBackendInstalled:false,vendorLibraryLoaded:false,physicalDeviceOpened:false,outputDispatched:false};
 }finally{await api.close();}
}
