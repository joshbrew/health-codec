import assert from 'node:assert/strict';
import {actronikaServerModule} from 'health-codec-node/actronika/server';
import {startHealthDemoWorker} from 'health-codec-node/server';
import {connectHealthServer} from 'health-codec/api/remote';
export const serverConfig=()=>({providerModule:new URL('./actronika-server-fixture.mjs',import.meta.url).href,resourceId:'browser-fixture',sourceId:'trusted-source',selection:{serialNumber:1234,outputType:2,deviceType:17826049}});
export async function runActronikaFinalProof(){
 const server=await startHealthDemoWorker({...actronikaServerModule(serverConfig()),deviceIds:['vest'],ownerId:'owner',sockets:false});let client;
 try{
  client=await connectHealthServer(server.url,{token:server.token});
  const d=await client.start('vest',{sourceId:'attacker',logs:true});assert.equal('api'in d,false);assert.equal(client.targetUserId,'owner');
  const event=await d.getEvents();assert.equal(event.status,'ok');assert.equal(event.raw.scope,'device');assert.equal(event.raw.nativeTick,33n);assert.equal(event.raw.view[0],7);
  const status=await d.command('status');assert.equal(status.status,'ok');assert.equal(status.data.descriptor.device.serialNumber,1234);assert.equal(status.data.descriptor.logs,false);assert.equal(status.data.lastConnectionEvent.nativeTick,33n);
  assert.deepEqual((await d.capabilities()).commands,['status']);await client.close();client=undefined;
  assert.equal((await server.close()).forced,false);
  return{authenticatedHttp:true,actualHttpAndSessionWorkers:true,hostPinnedSetup:true,nativeApiLocalOnly:true,statusCommand:true,canonicalWire:true,typedValuesPreserved:true,confirmedCleanup:true,optionalBackendsInstalled:false,simulatedSdkOnly:true,sdkLoaded:false,physicalOutput:false};
 }finally{await client?.close().catch(()=>{});await server.close();}
}
