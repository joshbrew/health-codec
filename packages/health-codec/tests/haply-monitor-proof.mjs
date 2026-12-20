export async function runHaplyMonitorProof(config,entry='health-codec/local/haply/device',apiEntry='health-codec/api'){
 const {haplyDevice,haplyEventsDevice}=await import(entry),{createHealthApi,consumeHealthStream}=await import(apiEntry);let callbacks=0;
 const definition=haplyDevice({url:config.stateUrl,selection:{family:'inverse3',deviceId:'fixture-arm'},expectedServiceVersion:'3.5.0',endpointAccess:true,onObservation:async()=>{callbacks++;await Promise.resolve();}});
 const events=haplyEventsDevice({url:config.eventUrl,serviceUrl:config.serviceUrl,expectedServiceVersion:'3.5.0',serviceWideAccess:true});
 const api=createHealthApi({arm:definition,service:events});let native,data;
 try{
  const arm=await api.device('arm').start(),log=await api.device('service').start();data=await arm.getActivity();
  if(data.status!=='ok'||data.data.activity.device_id!=='fixture-arm'||!Object.is(data.data.activity.state.cursor_position.x,-0)||data.raw.frame.raw.packet.future.unicode!=='sensor α')throw Error('Lost native selected response');
  const profile=await arm.getProfile(),devices=await arm.getDevices();if(profile.data.profile.rawScope!=='whole-endpoint'||devices.data.devices.inverse3.length!==1)throw Error('Lost native inventory/profile');
  let count=0;await consumeHealthStream(arm.stream('activity'),async()=>{await Promise.resolve();return ++count<2;});
  const e=await log.getEvents();if(e.status!=='ok'||e.data.events.data.original_counter!=='18446744073709551615'||Object.hasOwn(e.data.events,'clock'))throw Error('Lost native global event');
  native=definition.api.connection();const status=await arm.command('status');if(status.data.probes!==3||callbacks!==3||native.profile().selection.family!=='inverse3')throw Error('Unexpected acquisition/prefetch');
 }finally{await api.close();}
 if(definition.api.lastCloseResult.forced||events.api.lastCloseResult.forced)throw Error('Missing actual socket cleanup');
 return {realHttpAndWebSockets:true,selectedCommonWorkflow:true,serviceEventsSeparate:true,rawNegativeZeroAndNativeFields:true,clockStringsPreserved:true,awaitedCallbacks:callbacks,demandDrivenProbes:3,concreteNativeApi:true,confirmedSocketCleanup:true,outputDispatched:false,optionalBackendRequired:false,vendorServiceExecuted:false,physicalDevice:false};
}
