import assert from 'node:assert/strict';import {novintFalconServerModule} from 'health-codec-node/novint-falcon/server';import {startHealthDemoWorker} from 'health-codec-node/server';import {connectHealthServer,healthSocketTransport} from 'health-codec/api/remote';
export function serverConfig(device,extra={}){return {device,resourceId:'lab-falcon',audience:[{subject:'owner',targetUserId:'owner'},{subject:'viewer',targetUserId:'owner'}],...extra};}
export async function runNovintFalconServerProof(config,{sockets=false}={}){
 const host=await startHealthDemoWorker({...novintFalconServerModule(config),deviceIds:['device'],ownerId:'owner',sockets});let client;
 try{
  client=await connectHealthServer(sockets?healthSocketTransport(host.url.replace('http:','ws:')+'/socket',{token:host.token}):host.url,sockets?undefined:{token:host.token});assert.equal(client.subject,'owner');assert.equal(client.targetUserId,'owner');
  const d=await client.start('device',{pythonExecutable:'remote-code',libraryPath:'remote-driver',backend:'other',selection:{serialNumber:new Uint8Array([1])},firmware:'auto',mode:'force'});assert.equal(d.api,undefined);
  const p=await d.getProfile();assert.equal(p.status,'ok');assert.equal(p.data.profile.backend,config.device.backend);assert.equal(p.data.profile.firmware,'preloaded');assert.equal(p.data.profile.firmwareIdentityVerified,false);assert.equal(p.data.profile.startup.exchange,1);
  const r=await d.getActivity();assert.equal(r.status,'ok');assert.deepEqual(r.data.activity.frames[0].encoders,[-32768,2,32767]);assert.equal(r.data.activity.frames[0].raw[14],0);assert.equal(r.raw.sequence,1);assert.equal(r.raw.reading.exchange,2);
  if(config.device.backend==='libusb-1.0'){assert.deepEqual(p.data.profile.selection.serialDescriptor,config.device.selection.serialDescriptor);assert.deepEqual(r.raw.reading.raw.transfers[1].statusBytes,new Uint8Array([0x12,0x34]));}else assert.equal(r.raw.reading.raw.chunks[0][14],0);
  const it=d.stream('activity'),first=await it.next();assert.equal(first.value.status,'ok');assert.equal(first.value.raw.sequence,2);await it.return();assert.equal((await d.command('status')).data.observations,2);
  await assert.rejects(d.command('FT_Write',{bytes:new Uint8Array(16)}),{code:'forbidden'});await assert.rejects(d.command('libusb_control_transfer',{}),{code:'forbidden'});assert.equal((await d.getForce()).status,'unsupported');assert.equal(JSON.stringify(p).includes('libraryPath'),false);
  await d.disconnect();await client.close();assert.deepEqual(await host.close(),{forced:false});
  return {backend:config.device.backend,authenticatedWorkerServer:true,sockets,pinnedRemoteSetup:true,exactSubjectAndTarget:true,mandatoryPhysicalResourceReservation:true,nativeApiHostOnly:true,statusOnlyCommands:true,fullRawPacketsAndStatus:true,retainedStartupWithoutReplay:true,demandDrivenStream:true,nativeCleanupConfirmed:true,compiledSyntheticDriver:true,vendorLibraryLoaded:false,deviceConnected:false};
 }finally{await client?.close().catch(()=>{});await host.close();}
}
