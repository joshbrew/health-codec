export async function runForceDimensionServerBrowserProof(config,entry='/core/api/remote.js'){
 const {connectHealthServer}=await import(entry),client=await connectHealthServer(config.url,{token:config.token});
 try{
  if(client.subject!=='owner'||client.targetUserId!=='owner')throw Error('Wrong authenticated principal');
  const device=await client.start('device',{pythonExecutable:'remote-code',libraryPath:'remote-library',selection:{serialNumber:1},mode:'force'});if(device.api!==undefined)throw Error('Native API crossed server');
  const profile=await device.getProfile();if(profile.status!=='ok'||profile.data.profile.serialNumber!==65535||profile.data.profile.mode!=='brake-monitor'||!(profile.data.profile.systemName instanceof Uint8Array))throw Error('Native identity/bytes');
  const data=await device.getData({force:undefined,torque:undefined});if(data.status!=='complete'||data.data.force.dhdGetForceAndTorque.kind!=='success'||!Object.is(data.data.force.dhdGetForceAndTorque.outputs.fx,-0))throw Error('Native force batch');
  const r=await device.getActivity();if(r.status!=='ok'||r.data.activity.dhdGetStatus.outputs.status[14]!==6||!Object.is(r.data.activity.dhdGetPosition.outputs.px,-0))throw Error('Native activity');
  const stream=device.stream('activity');const first=await stream.next();if(first.value.status!=='ok')throw Error('Native stream');await stream.return();
  let denied=false;try{await device.command('setForce',{force:1});}catch(error){denied=error.code==='forbidden';}if(!denied)throw Error('Unexpected output command');
  if((await device.command('status')).data.observations!==4)throw Error('Unexpected native polling');await device.disconnect();
  return {browserAuthenticatedHttp:true,acquisitionAndHttpWorkers:true,pinnedSetup:true,nativeApiHostOnly:true,typedBytesAndNegativeZero:true,sequentialGenericMetricBatch:true,demandDrivenStream:true,outputDenied:true,syntheticAbiShim:true,vendorSdkLoaded:false,physicalDevice:false};
 }finally{await client.close();}
}
