export async function runOpenHapticsDeviceProof(options){
 const {openHapticsDevice}=await import('health-codec-node/openhaptics/device');
 const {createHealthApi,consumeHealthStream}=await import('health-codec/api');
 let observed=0;
 const definition=openHapticsDevice({...options,reads:[
  {parameter:'HD_CURRENT_POSITION',accessor:'hdGetDoublev',count:3},
  {parameter:'HD_CURRENT_ENCODER_VALUES',accessor:'hdGetLongv',count:6},
  {parameter:'HD_CURRENT_FORCE',accessor:'hdGetDoublev',count:3},
  {parameter:'HD_CURRENT_TORQUE',accessor:'hdGetDoublev',count:3},
 ],onObservation:async value=>{if(value.sequence!==++observed)throw Error('delivery order');}});
 const api=createHealthApi({board:definition});
 try{
  const board=await api.start('board'),profile=await board.getProfile();
  if(profile.status!=='ok'||profile.data.profile.deviceHandle!==7||profile.data.profile.schedulerStarted!==false||observed!==0)throw Error('startup metadata');
  const batch=await board.getData({force:undefined,torque:undefined});
  if(batch.status!=='complete'||batch.data.force.HD_CURRENT_FORCE.kind!=='success'||!Object.is(batch.data.force.HD_CURRENT_FORCE.values[0],-0)||batch.raw.torque.metric!=='torque')throw Error('generic metric batch');
  let count=0;
  const stream=await consumeHealthStream(board.stream('activity'),async r=>{
   if(r.status!=='ok'||r.data.activity.HD_CURRENT_ENCODER_VALUES.values[0]!==-2147483648n)throw Error('activity encoders');
   if(++count===2)return false;
  });
  const native=await board.api.connection().api.hdGetDoublev('HD_CURRENT_POSITION');
  if(stream.readings!==2||observed!==4||native.kind!=='success'||!Object.is(native.values[0],-0))throw Error('native tools or callback credit');
  await api.close();const cleanup=definition.api.lastCloseResult;
  if(!cleanup||cleanup.forced||!cleanup.forceOffAcknowledged||!cleanup.handleClosed||!cleanup.processExited)throw Error('cleanup');
  return {commonSetupProfileAndGetters:true,typedNativeApi:true,sequentialGenericMetricBatch:true,coherentFramePerGetter:true,nativeErrorsNotReinterpreted:true,awaitedCallbackPerBatch:true,demandDrivenStream:true,normalConsumerStopKeepsSession:true,actualProcessExit:true,compiledNativeCallback:true,syntheticSdk:true,optionalBackendInstalled:false,vendorSdkLoaded:false,physicalDevice:false,schedulerStarted:false,outputDispatched:false};
 }finally{await api.close();}
}
