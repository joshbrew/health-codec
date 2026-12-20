export async function runTeslasuitDeviceProof({entry='health-codec/local/teslasuit',apiEntry='health-codec/api',fixture=new URL('./fixtures/teslasuit-device.mjs',import.meta.url).href}={}){
 const {teslasuitDevice}=await import(entry),{createHealthApi}=await import(apiEntry),{teslasuitHostFixture,selected,sdkVersion,allStreams}=await import(fixture);
 const check=v=>{if(!v)throw Error('Teslasuit selected-host proof failed');};
 const f=teslasuitHostFixture(),definition=teslasuitDevice({host:f.host,sourceId:'proof-host',selection:selected,expectedSdkVersion:sdkVersion,streams:allStreams});check(f.state.opens===0);
 const api=createHealthApi({suit:definition});let device;
 try{
  device=await api.start('suit');check(device.api.native===f.host.api&&device.api.connection().nativeMethod().exact);
  const p=await device.getProfile();check(p.status==='ok'&&p.data.profile.sdkVersion.build===7);
  const raw=f.envelope('rawPpg',{extra:{view:new Uint8Array([7,9])}}),sent=f.state.callbacks.push(raw);raw.extra.view[0]=0;
  const optical=await device.getPpg();await sent;check(optical.status==='ok'&&optical.data.ppg===optical.raw&&optical.raw.extra.view[0]===7&&optical.data.ppg.data.nodes[0].infrared_data.value[1]===18446744073709551615n);
  const emg=f.emit('emg'),reading=await device.getEmg();await emg;check(reading.status==='ok'&&reading.data.emg.data.nodes[0].channels[0].channel_data.value[0]===-9223372036854775808n);
  const stream=device.stream('events');let credit=false;const hrv=f.emit('hrv').then(()=>credit=true),next=await stream.next();check(next.value.raw.kind==='hrv'&&!credit);await stream.return();await hrv;check(credit);
  for(const kind of ['mocapSensors','mocapSkeleton','ppg','bia','currentFeedback','forcePositions']){const sent=f.emit(kind),reading=await device.getEvents();await sent;check(reading.status==='ok'&&reading.raw.kind===kind);}
  const status=await device.command('status');check(status.status==='ok'&&!status.data.closed&&status.data.lastSequence===9);
 }finally{await api.close();}
 check(device.api.lastCloseResult.forced===false&&device.api.lastCloseResult.native.streams.length===7&&device.api.lastFailure===undefined&&f.state.closes===1);
 return{commonSelectedHost:true,nineCallbackFamilies:true,exactNativeTools:true,exactInt64AndUint64:true,explicitAvailability:true,awaitedCredit:true,sharedProducerCleanup:true,statusCommand:true,simulatedHostOnly:true,sdkLoaded:false,physicalOutput:false};
}
