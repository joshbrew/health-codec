export async function runNovintFalconServerBrowserProof(config,entry='/core/api/remote.js'){
 const {connectHealthServer}=await import(entry);const results=[];
 for(const host of config.hosts){const client=await connectHealthServer(host.url,{token:host.token});try{
  if(client.subject!=='owner'||client.targetUserId!=='owner')throw Error('Browser principal');
  const d=await client.start('device',{libraryPath:'remote-code',backend:'other',firmware:'auto',mode:'force'});if(d.api!==undefined)throw Error('Native API escaped');
  const p=await d.getProfile();if(p.status!=='ok'||p.data.profile.backend!==host.backend||p.data.profile.startup.exchange!==1||p.data.profile.firmwareIdentityVerified!==false)throw Error('Browser startup');
  const r=await d.getActivity();if(r.status!=='ok'||r.data.activity.frames[0].encoders[0]!==-32768||r.data.activity.frames[0].encoders[1]!==2||r.data.activity.frames[0].raw[14]!==0)throw Error('Browser raw packets');
  if(host.backend==='libusb-1.0'){if(r.raw.reading.raw.transfers[1].statusBytes[0]!==0x12)throw Error('Browser USB status');}else if(r.raw.reading.raw.chunks[0][14]!==0)throw Error('Browser D2XX chunks');
  const it=d.stream('activity');if((await it.next()).value.raw.sequence!==2)throw Error('Browser stream');await it.return();
  let denied=false;try{await d.command('FT_Write',{bytes:new Uint8Array(16)});}catch(e){denied=e.code==='forbidden';}if(!denied)throw Error('Browser writer');if((await d.command('status')).data.observations!==2)throw Error('Browser prefetch');await d.disconnect();results.push(host.backend);
 }finally{await client.close();}}
 return {browserAuthenticatedHttp:true,backends:results,acquisitionAndHttpWorkers:true,pinnedSetup:true,nativeApiHostOnly:true,fullRawPacketsAndStatus:true,retainedStartupWithoutReplay:true,demandDrivenStream:true,outputDenied:true,compiledSyntheticDrivers:true,vendorLibraryLoaded:false,deviceConnected:false};
}
