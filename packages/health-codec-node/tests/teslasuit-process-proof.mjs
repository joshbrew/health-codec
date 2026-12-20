import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {createTeslasuitProcessHost} from 'health-codec-node/teslasuit/process';
import {teslasuitServerModule} from 'health-codec-node/teslasuit/server';
import {teslasuitDevice} from 'health-codec/local/teslasuit';
import {createHealthApi} from 'health-codec/api';
import {startHealthDemoWorker} from 'health-codec-node/server';
import {connectHealthServer,healthSocketTransport} from 'health-codec/api/remote';
export const enabled=process.platform==='win32'&&process.arch==='x64'&&Boolean(process.env.HEALTH_CODEC_TESLASUIT_PROCESS_FIXTURES);
export const fixtures=enabled?JSON.parse(await readFile(process.env.HEALTH_CODEC_TESLASUIT_PROCESS_FIXTURES,'utf8')):{};
export const request=()=>({sourceId:'trusted-suit',selection:{device:{uuid:Uint8Array.from({length:16},(_,i)=>i)},productType:1,deviceSide:0,serial:'synthetic-serial'},expectedSdkVersion:{major:2,minor:5,patch:1,build:7},streams:{rawPpg:'owned'}});
export const backend=(name='auto',extra={})=>({sdk:{libraryPath:fixtures[name]?.path??'C:/not-loaded.dll',librarySha256:fixtures[name]?.hash??'a'.repeat(64),abiProfile:'estimated-windows-x64'},host:{exclusiveInitializationStatuses:[0],initializedOutputStatuses:[0],successfulCommandStatuses:[0],selection:{mocapSensorIndexes:[7],skeletonBoneIndexes:[7],biomechanicalIndexes:[1],forceJointIndexes:[18],emgChannelIndexesByNode:{7:[9]}}},startupTimeoutMs:10000,...extra});
export const serverConfig=(name='auto')=>({backend:backend(name),...request(),resourceId:'synthetic-sdk-domain',audience:[{subject:'owner',targetUserId:'participant'},{subject:'other',targetUserId:'participant'}]});
export async function until(check,timeout=5000){const end=Date.now()+timeout;while(!await check()){if(Date.now()>end)throw Error('Condition deadline');await delay(5);}}
export function selected(name='auto',extra={},r=request()){
 const host=createTeslasuitProcessHost(backend(name,extra)),definition=teslasuitDevice({host,...r}),api=createHealthApi({suit:definition});return{host,definition,api};
}
export function clean(receipt){
 assert.equal(receipt.forced,false);assert.equal(receipt.process.exited,true);assert.equal(receipt.process.exitCode,0);assert.equal(receipt.process.exitSignal,null);assert.equal(receipt.process.vendorValidated,false);assert.equal(receipt.process.softwareCallbacksClosedByProcessExit,true);
 const native=receipt.process.native;assert.equal(native.callbacksDrained,false);assert.equal(native.deviceEventCallbackReleased,false);assert.equal(native.forced,true);assert.equal(native.owner.vendorValidated,false);assert.equal(native.owner.output,null);assert.equal(native.deviceHandleClosed,true);assert.equal(native.sdkReleased,true);
}
export async function serverProof(sockets=false){
 // The demonstration server's fixed owner is also its subject/target identity.
 const c=serverConfig();c.audience=[{subject:'owner',targetUserId:'owner'}];
 const server=await startHealthDemoWorker({...teslasuitServerModule(c),deviceIds:['suit'],ownerId:'owner',sockets});let client;
 try{
  client=await connectHealthServer(sockets?healthSocketTransport(server.url.replace('http:','ws:')+'/socket',{token:server.token}):server.url,sockets?undefined:{token:server.token});
  const suit=await client.start('suit',{sourceId:'attacker',selection:{device:{uuid:new Uint8Array(16)}},streams:{emg:'owned'},backend:{sdk:{libraryPath:'FORBIDDEN'}},commands:['output']});
  assert.equal('api'in suit,false);assert.deepEqual((await suit.capabilities()).commands,['status']);
  const value=await suit.getPpg();assert.equal(value.status,'ok');assert.equal(value.raw.sourceId,'trusted-suit');assert.equal(value.raw.kind,'rawPpg');assert.equal(typeof value.raw.callbackReceivedMonotonicNs,'bigint');assert.equal(value.raw.data.nodes[0].green_data.value[1],18446744073709551615n);assert.ok(value.raw.data.nodes[0].green_data.value instanceof BigUint64Array);
  const status=await suit.command('status');assert.equal(status.status,'ok');assert.equal(status.data.process.transport,undefined);assert.equal(status.data.native.output,null);
  await assert.rejects(suit.command('ts_haptic_play_playable',{}),{code:'forbidden'});
  await client.close();client=undefined;assert.equal((await server.close()).forced,false);
  return{actualHttpAndSessionWorkers:true,actualForkedSdk:true,transport:sockets?'socket':'http',remoteRetargetingDenied:true,readonlyCommands:true,exactUint64:true,vendorValidated:false,physicalOutput:false};
 }finally{await client?.close().catch(()=>{});await server.close();}
}
