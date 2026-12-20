export async function runForceDimensionDeviceProof({pythonExecutable,bridgePath,libraryPath}){
 const {forceDimensionDevice}=await import('health-codec-node/force-dimension/device');
 const {createHealthApi,consumeHealthStream}=await import('health-codec/api');
 let observed=0;
 const definition=forceDimensionDevice({pythonExecutable,bridgePath,libraryPath,selection:{index:1,serialNumber:65535,systemType:104},mode:'brake-monitor',operations:['dhdGetPosition','dhdGetForceAndTorque','dhdGetStatus'],onObservation:async value=>{observed++;if(value.sequence!==observed)throw Error('delivery order');}});
 const api=createHealthApi({board:definition});
 try{
  const board=await api.start('board'),profile=await board.getProfile();
  if(profile.status!=='ok'||profile.data.profile.serialNumber!==65535||observed!==0)throw Error('startup profile');
  const batch=await board.getData({force:undefined,torque:undefined});
  if(batch.status!=='complete'||batch.data.force.dhdGetForceAndTorque.kind!=='success'||!Object.is(batch.data.force.dhdGetForceAndTorque.outputs.fx,-0)||batch.raw.torque.metric!=='torque')throw Error('generic batch');
  let samples=0;
  const stream=await consumeHealthStream(board.stream('activity'),reading=>{if(reading.status!=='ok'||reading.data.activity.dhdGetPosition.kind!=='success')throw Error('activity');if(++samples===2)return false;});
  const native=await board.api.connection().api.dhdGetPosition();
  if(native.kind!=='success'||native.raw.fixture.nativeThreadCount!==1||stream.readings!==2||observed!==4)throw Error('native escape/callback count');
  await api.close();const cleanup=definition.api.lastCloseResult;
  if(!cleanup||cleanup.forced||!cleanup.stopAcknowledged||!cleanup.handleClosed||!cleanup.processExited)throw Error('cleanup');
  return {commonSetupProfileAndGetters:true,typedNativeApi:true,sequentialGenericMetricBatch:true,nativeErrorsNotReinterpreted:true,awaitedCallbackPerBatch:true,demandDrivenStream:true,normalConsumerStopKeepsSession:true,actualProcessExit:true,syntheticAbiShim:true,optionalBackendInstalled:false,vendorSdkLoaded:false,physicalDevice:false,outputDispatched:false};
 }finally{await api.close();}
}
