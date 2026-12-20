import assert from 'node:assert/strict';
import {forceDimensionServerModule} from 'health-codec-node/force-dimension/server';
import {startHealthDemoWorker} from 'health-codec-node/server';
import {connectHealthServer,healthSocketTransport} from 'health-codec/api/remote';
export function serverConfig(device,extra={}){return {device,audience:[{subject:'owner',targetUserId:'owner'},{subject:'viewer',targetUserId:'owner'}],...extra};}
export async function runForceDimensionServerProof(config,{sockets=false}={}){
 const registry=forceDimensionServerModule(config),host=await startHealthDemoWorker({...registry,deviceIds:['device'],ownerId:'owner',sockets});let client;
 try{
  client=await connectHealthServer(sockets?healthSocketTransport(host.url.replace('http:','ws:')+'/socket',{token:host.token}):host.url,sockets?undefined:{token:host.token});
  assert.equal(client.subject,'owner');assert.equal(client.targetUserId,'owner');
  const device=await client.start('device',{pythonExecutable:'remote-executable',libraryPath:'remote-library',selection:{index:9,serialNumber:3},mode:'force',operations:['dhdSetForce']});assert.equal(device.api,undefined);
  const profile=await device.getProfile();assert.equal(profile.status,'ok');assert.equal(profile.data.profile.serialNumber,65535);assert.equal(profile.data.profile.mode,'brake-monitor');assert.ok(profile.data.profile.systemName instanceof Uint8Array);
  const grouped=await device.getData({force:undefined,torque:undefined});assert.equal(grouped.status,'complete');assert.equal(grouped.data.force.dhdGetForceAndTorque.kind,'success');assert.ok(Object.is(grouped.data.force.dhdGetForceAndTorque.outputs.fx,-0));assert.equal(grouped.raw.torque.metric,'torque');
  const activity=await device.getActivity();assert.equal(activity.status,'ok');assert.ok(Object.is(activity.data.activity.dhdGetPosition.outputs.px,-0));assert.equal(activity.data.activity.dhdGetStatus.outputs.status[14],6);assert.equal(activity.raw.sequence,3);
  const stream=device.stream('activity'),a=await stream.next();assert.equal(a.value.status,'ok');assert.equal(a.value.raw.sequence,4);await stream.return();assert.equal((await device.command('status')).data.observations,4);
  await assert.rejects(device.command('setForce',{force:1}),{code:'forbidden'});await assert.rejects(device.command('readBatch',{operations:['dhdSetForce']}),{code:'forbidden'});
  assert.equal(JSON.stringify(profile).includes('libraryPath'),false);await device.disconnect();await client.close();assert.deepEqual(await host.close(),{forced:false});
  return {authenticatedWorkerServer:true,sockets,pinnedRemoteSetup:true,exactSubjectAndTarget:true,mandatorySerialReservation:true,nativeApiHostOnly:true,statusOnlyCommands:true,canonicalRawBytesAndNegativeZero:true,sequentialMetricBatch:true,demandDrivenStream:true,nativeCleanupConfirmed:true,syntheticAbiShim:true,vendorSdkLoaded:false,physicalDevice:false,outputDispatched:false};
 }finally{await client?.close().catch(()=>{});await host.close();}
}
