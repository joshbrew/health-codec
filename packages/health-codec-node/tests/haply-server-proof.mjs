import assert from'node:assert/strict';
import{haplyServerModule}from'health-codec-node/haply/server';
import{startHealthDemoWorker}from'health-codec-node/server';
import{connectHealthServer,healthSocketTransport}from'health-codec/api/remote';
export function serverConfig(peer,extra={}){return{
 device:{url:peer.config.stateUrl,selection:{family:'inverse3',deviceId:'fixture-arm'},expectedServiceVersion:'3.5.0',endpointAccess:true},
 events:{url:peer.config.eventUrl,serviceUrl:peer.config.serviceUrl,expectedServiceVersion:'3.5.0',serviceWideAccess:true},
 audience:[{subject:'owner',targetUserId:'owner',endpointAccess:true,serviceWideEvents:true},{subject:'viewer',targetUserId:'owner',endpointAccess:true}],...extra};}
export async function runHaplyServerProof(config,{sockets=false}={}){
 const registry=haplyServerModule(config),host=await startHealthDemoWorker({...registry,deviceIds:['device','events'],ownerId:'owner',sockets});let client;
 try{
  client=await connectHealthServer(sockets?healthSocketTransport(host.url.replace('http:','ws:')+'/socket',{token:host.token}):host.url,sockets?undefined:{token:host.token});
  assert.equal(client.subject,'owner');assert.equal(client.targetUserId,'owner');
  const device=await client.start('device',{url:'ws://forged/',selection:{deviceId:'forged'},output:true}),events=await client.start('events',{serviceWideAccess:false});assert.equal(device.api,undefined);
  const frame=await device.getActivity();assert.equal(frame.status,'ok');assert.equal(frame.data.activity.device_id,'fixture-arm');assert.ok(Object.is(frame.data.activity.state.cursor_position.x,-0));assert.equal(frame.raw.frame.raw.packet.future.unicode,'sensor α');assert.ok(frame.raw.frame.raw.bytes instanceof Uint8Array);
  assert.equal((await device.getProfile()).data.profile.selection.deviceId,'fixture-arm');assert.equal((await device.getDevices()).data.devices.inverse3.length,1);
  const event=await events.getEvents();assert.equal(event.status,'ok');assert.equal(event.data.events.data.original_counter,'18446744073709551615');assert.equal(Object.hasOwn(event.data.events,'clock'),false);
  assert.equal((await events.getProfile()).data.profile.rawScope,'service-wide');assert.equal((await device.command('status')).data.probes,1);
  await assert.rejects(device.command('output',{force:[1,2,3]}),{code:'forbidden'});await assert.rejects(device.command('sendCommand',{}),{code:'forbidden'});
  await device.disconnect();await events.disconnect();await client.close();assert.deepEqual(await host.close(),{forced:false});
  return{authenticatedWorkerServer:true,sockets,pinnedRemoteSetup:true,wholeEndpointAndGlobalScopes:true,nativeApiHostOnly:true,commandAllowlist:true,canonicalRawWire:true,negativeZeroAndClockStrings:true,cleanSocketCleanup:true,outputDispatched:false,vendorServiceExecuted:false,physicalDevice:false};
 }finally{await client?.close().catch(()=>{});await host.close();}
}
