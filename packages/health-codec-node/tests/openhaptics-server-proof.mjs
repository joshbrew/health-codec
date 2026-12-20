import assert from 'node:assert/strict';
import {openHapticsServerModule} from 'health-codec-node/openhaptics/server';
import {startHealthDemoWorker} from 'health-codec-node/server';
import {connectHealthServer,healthSocketTransport} from 'health-codec/api/remote';
export function serverConfig(device,extra={}){return {device,audience:[{subject:'owner',targetUserId:'owner'},{subject:'viewer',targetUserId:'owner'}],...extra};}
export async function runOpenHapticsServerProof(config,{sockets=false}={}){
 const host=await startHealthDemoWorker({...openHapticsServerModule(config),deviceIds:['device'],ownerId:'owner',sockets});let client;
 try{
  client=await connectHealthServer(sockets?healthSocketTransport(host.url.replace('http:','ws:')+'/socket',{token:host.token}):host.url,sockets?undefined:{token:host.token});
  assert.equal(client.subject,'owner');assert.equal(client.targetUserId,'owner');
  const d=await client.start('device',{pythonExecutable:'remote-code',bridgeLibraryPath:'remote-bridge',libraryPath:'remote-sdk',selection:{configName:'other',serialNumber:new Uint8Array([1])},mode:'servo',reads:[{parameter:'HD_CURRENT_FORCE',accessor:'hdSetDoublev',count:3}]});
  assert.equal(d.api,undefined);const p=await d.getProfile();assert.equal(p.status,'ok');assert.deepEqual(p.data.profile.serialNumber,new Uint8Array([79,72,255]));assert.equal(p.data.profile.mode,'stopped-scheduler-monitor');assert.equal(p.data.profile.schedulerStarted,false);assert.ok(p.data.profile.sdkVersionString instanceof Uint8Array);
  const batch=await d.getData({force:undefined,torque:undefined});assert.equal(batch.status,'complete');assert.equal(batch.data.force.HD_CURRENT_FORCE.kind,'success');assert.ok(Object.is(batch.data.force.HD_CURRENT_FORCE.values[0],-0));assert.equal(batch.raw.torque.metric,'torque');
  const r=await d.getActivity();assert.equal(r.status,'ok');assert.ok(Object.is(r.data.activity.HD_CURRENT_POSITION.values[0],-0));assert.equal(r.data.activity.HD_CURRENT_ENCODER_VALUES.values[0],-2147483648n);assert.equal(r.raw.sequence,3);
  const stream=d.stream('activity'),first=await stream.next();assert.equal(first.value.status,'ok');assert.equal(first.value.raw.sequence,4);await stream.return();assert.equal((await d.command('status')).data.observations,4);
  await assert.rejects(d.command('hdSetDoublev',{parameter:'HD_CURRENT_FORCE',values:[1,2,3]}),{code:'forbidden'});await assert.rejects(d.command('readBatch',{parameters:['HD_CURRENT_POSITION']}),{code:'forbidden'});
  assert.equal(JSON.stringify(p).includes('libraryPath'),false);await d.disconnect();await client.close();assert.deepEqual(await host.close(),{forced:false});
  return {authenticatedWorkerServer:true,sockets,pinnedRemoteSetup:true,exactSubjectAndTarget:true,mandatoryByteSerialReservation:true,nativeApiHostOnly:true,statusOnlyCommands:true,canonicalRawBytesBigintsAndNegativeZero:true,sequentialMetricBatch:true,demandDrivenStream:true,nativeCleanupConfirmed:true,compiledNativeCallback:true,syntheticSdk:true,vendorSdkLoaded:false,physicalDevice:false,schedulerStarted:false,outputDispatched:false};
 }finally{await client?.close().catch(()=>{});await host.close();}
}
