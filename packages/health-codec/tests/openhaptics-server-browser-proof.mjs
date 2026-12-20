export async function runOpenHapticsServerBrowserProof(config,entry='/core/api/remote.js'){
 const {connectHealthServer}=await import(entry),client=await connectHealthServer(config.url,{token:config.token});
 try{
  if(client.subject!=='owner'||client.targetUserId!=='owner')throw Error('Wrong authenticated principal');
  const d=await client.start('device',{pythonExecutable:'remote-code',libraryPath:'remote-sdk',selection:{serialNumber:new Uint8Array([1])},mode:'servo'});if(d.api!==undefined)throw Error('Native API crossed server');
  const p=await d.getProfile();if(p.status!=='ok'||p.data.profile.serialNumber[2]!==255||p.data.profile.mode!=='stopped-scheduler-monitor'||!(p.data.profile.sdkVersionString instanceof Uint8Array))throw Error('Native identity/bytes');
  const batch=await d.getData({force:undefined,torque:undefined});if(batch.status!=='complete'||batch.data.force.HD_CURRENT_FORCE.kind!=='success'||!Object.is(batch.data.force.HD_CURRENT_FORCE.values[0],-0))throw Error('Native force batch');
  const r=await d.getActivity();if(r.status!=='ok'||r.data.activity.HD_CURRENT_ENCODER_VALUES.values[0]!==-2147483648n||!Object.is(r.data.activity.HD_CURRENT_POSITION.values[0],-0))throw Error('Native activity');
  const it=d.stream('activity');if((await it.next()).value.status!=='ok')throw Error('Native stream');await it.return();
  let denied=false;try{await d.command('hdSetDoublev',{parameter:'HD_CURRENT_FORCE',values:[1,2,3]});}catch(e){denied=e.code==='forbidden';}if(!denied)throw Error('Unexpected output command');
  if((await d.command('status')).data.observations!==4)throw Error('Unexpected native polling');await d.disconnect();
  return {browserAuthenticatedHttp:true,acquisitionAndHttpWorkers:true,pinnedSetup:true,nativeApiHostOnly:true,typedBytesBigintsAndNegativeZero:true,sequentialGenericMetricBatch:true,demandDrivenStream:true,outputDenied:true,compiledNativeCallback:true,syntheticSdk:true,vendorSdkLoaded:false,physicalDevice:false};
 }finally{await client.close();}
}
