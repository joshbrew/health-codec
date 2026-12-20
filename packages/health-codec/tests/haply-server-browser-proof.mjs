export async function runHaplyServerBrowserProof(config,entry='/core/api/remote.js'){
 const {connectHealthServer}=await import(entry),client=await connectHealthServer(config.url,{token:config.token});
 try{if(client.subject!=='owner'||client.targetUserId!=='owner')throw Error('Wrong principal');
  const device=await client.start('device',{url:'ws://forged/',output:true}),events=await client.start('events');if(device.api!==undefined)throw Error('Native API crossed server');
  const r=await device.getActivity(),e=await events.getEvents();
  if(r.status!=='ok'||!Object.is(r.data.activity.state.cursor_position.x,-0)||!(r.raw.frame.raw.bytes instanceof Uint8Array)||r.raw.frame.raw.packet.future.unicode!=='sensor α')throw Error('Lost native frame');
  if(e.status!=='ok'||e.data.events.data.original_counter!=='18446744073709551615'||Object.hasOwn(e.data.events,'clock'))throw Error('Lost native event');
  let denied=false;try{await device.command('output',{force:1});}catch(error){denied=error.code==='forbidden';}if(!denied)throw Error('Unexpected actuator command');
  if((await device.command('status')).data.probes!==1)throw Error('Unexpected probes');
  return{browserAuthenticatedHttp:true,acquisitionAndHttpWorkers:true,wholeEndpointAndGlobalScopes:true,pinnedSetup:true,nativeApiHostOnly:true,typedWireBytesAndNegativeZero:true,sourceClockStrings:true,outputDenied:true,vendorServiceExecuted:false,physicalDevice:false};
 }finally{await client.close();}
}
