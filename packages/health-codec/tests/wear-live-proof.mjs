export async function proveWearLive(importWear,importApi,importSources,fixture){
 const {createWearClient,decodeWearBatch}=await importWear(),{createHealthApi}=await importApi(),{wearDevice}=await importSources();
 if(!fixture.synthetic||fixture.pages.length!==4)throw Error('Expected synthetic native-engine fixture');
 const source={targetUserId:'fixture-owner',connectionId:'fixture-session',deviceId:'watch',transport:'wear-data-layer'};
 const profile={heightCm:172.5,weightKg:65.25,age:30,gender:0};
 let nativeChannels=0,exactMetadata=0,stops=0;
 for(const page of fixture.pages){
  const original=decodeWearBatch(page,source,'samsung-synthetic');
  const bridge={nodes:async()=>({nodes:[]}),exchange:async({request})=>{
   if(request.op==='stop'){stops++;return {version:1,ok:true,discardedQueuedSamples:0,unacknowledgedSamples:0};}
   return {version:1,ok:true,sessionId:request.sessionId,readIndex:request.readIndex,batch:{...page,sessionId:request.sessionId}};
  }};
  const client=createWearClient(bridge,{timeoutMs:1000,cleanupTimeoutMs:1000});
  const metric=page.stream==='samsung.spo2'?'oxygenSaturation':page.stream==='samsung.skin-temperature-on-demand'?'temperature':'bodyComposition';
  const method=metric==='oxygenSaturation'?'getOxygenSaturation':metric==='temperature'?'getTemperature':'getBodyComposition';
  const device=createHealthApi({watch:wearDevice(client,{[metric]:[page.stream]})}).device('watch');
  await device.start({nodeId:'watch',source,streams:[page.stream],...(page.stream.includes('bia')?{samsungUserProfile:profile}:{})});
  const result=await device[method]();if(result.status!=='ok')throw Error('Common getter failed:'+result.status);
  const batch=result.raw;
  if(batch.timestamps[0]!==9223372036854775000n)throw Error('Native clock rounded');
  if(JSON.stringify(batch.extras)!==JSON.stringify(original.extras))throw Error('Native extras changed');
  for(let i=0;i<batch.channels.length;i++){
   const channel=batch.channels[i],expected=original.channels[i];
   if(channel.key!==expected.key||channel.unit!==expected.unit||!Object.is(channel.values[0],expected.values[0]))throw Error('Native channel changed');nativeChannels++;
  }
  exactMetadata+=Object.keys(batch.extras[0]).length;
  await device.disconnect();if(device.api.lastCloseResult?.discardedQueuedSamples!==0)throw Error('Missing cleanup report');
 }
 if(stops!==4)throw Error('Unexpected stop count');
 return {syntheticNativeProfiles:4,nativeChannels,exactMetadata,exactBigintClocks:true,commonGetters:true,cleanClose:true,proprietarySdkLoaded:false,physicalSamsung:false};
}
