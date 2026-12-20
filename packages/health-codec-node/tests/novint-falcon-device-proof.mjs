export async function runNovintFalconDeviceProof(options){
 const {novintFalconDevice}=await import('health-codec-node/novint-falcon/device');const {createHealthApi,consumeHealthStream}=await import('health-codec/api');let observations=0;
 const definition=novintFalconDevice({...options,onObservation:async value=>{if(value.sequence!==++observations)throw Error('common delivery sequence');}}),api=createHealthApi({board:definition});
 try{
  const board=await api.start('board'),profile=await board.getProfile();if(profile.status!=='ok'||profile.data.profile.backend!==options.backend||profile.data.profile.startup.exchange!==1||observations!==0)throw Error('common startup');
  const activity=await board.getActivity();if(activity.status!=='ok'||activity.data.activity.frames[0].encoders[1]!==2||activity.raw.reading.exchange!==2||activity.raw.backend!==options.backend)throw Error('common activity');
  let count=0;const stream=await consumeHealthStream(board.stream('activity'),async r=>{if(r.status!=='ok'||r.raw.reading.frames[0].raw[14]!==0)throw Error('common raw');return ++count!==2;});
  if(stream.readings!==2||observations!==3||board.api.connection().closed)throw Error('consumer credit');
  if(options.backend==='libusb-1.0'){if((await board.api.connection().api.libusb_get_device_descriptor()).descriptor.vendorId!==0x403||activity.raw.reading.raw.transfers[1].statusBytes[0]!==0x12)throw Error('USB tools');}
  else if((await board.api.connection().api.FT_GetDeviceInfo()).id!==0x0403cb48||activity.raw.reading.raw.chunks[0][14]!==0)throw Error('D2XX tools');
  await api.close();const cleanup=definition.api.lastCloseResult;if(!cleanup||cleanup.forced||!cleanup.processExited||!cleanup.zeroWriteCompleted||cleanup.physicalStopAcknowledged)throw Error('common cleanup');
  return {backend:options.backend,commonSetupProfileAndGetters:true,retainedStartupWithoutReplay:true,fullRawPacketsAndStatus:true,typedNativeApi:true,awaitedObservationPerBatch:true,demandDrivenStream:true,normalConsumerStopKeepsSession:true,actualProcessExit:true,compiledSyntheticDriver:true,optionalBackendInstalled:false,vendorLibraryLoaded:false,deviceConnected:false};
 }finally{await api.close();}
}
