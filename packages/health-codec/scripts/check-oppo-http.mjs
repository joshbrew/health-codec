import assert from'node:assert/strict';
import{writeFile}from'node:fs/promises';
import{startHealthDemoWorker}from'../../health-codec-node/src/server.mjs';
import{connectHealthServer}from'../dist/api/remote.js';
import{encodeHealthWire}from'../dist/rpc/wire.js';
let host,client,device;
try{
  host=await startHealthDemoWorker({moduleUrl:new URL('../../health-codec-node/tests/oppo-server-fixture.mjs',import.meta.url),ownerId:'synthetic-owner',deviceIds:['health-connect','healthkit'],resourceKeys:{'health-connect':'android-store',healthkit:'apple-store'},allowedOrigins:[],sockets:false});assert.equal((await fetch(host.url,{method:'POST',body:encodeHealthWire({operation:'list'})})).status,401);
  client=await connectHealthServer(host.url,{token:host.token});
  for(const provider of['health-connect','healthkit']){
    device=await client.start(provider,{});const q={fromTimeMs:0,toTimeMs:3000},steps=await device.getSteps(q);assert.equal(steps.status,'ok');assert.equal(steps.raw.originAppIds[0],'observed.oppo.fixture');assert.equal(steps.raw.changes[0].record.value,0);assert.equal(steps.raw.changes[0].record.startZoneOffsetSeconds,-3600);
    if(provider==='health-connect'){const hrv=await device.getHrv(q),skin=await device.getTemperature(q);assert.equal(hrv.raw.metric,'hrvRmssd');assert.equal(hrv.raw.changes[0].record.value,31.25);assert.ok(skin.raw.changes[0].record.deltasCelsius instanceof Float64Array);assert.deepEqual([...skin.raw.changes[0].record.deltasCelsius],[0,-.25]);}
    await device.disconnect();device=undefined;
  }
  await client.close();client=undefined;assert.equal((await host.stats()).pending,0);assert.equal((await host.close()).forced,false);host=undefined;
  const proof={authenticatedWorkerHttp:true,unauthorizedRejected:true,bothNativeProviders:true,hostPinnedPublisher:true,nativeZeroAndClock:true,nativeHrvStatistic:true,typedSkinDeltas:true,cleanClose:true,physicalOppo:false,nativePhoneStore:false};if(process.argv[2])await writeFile(process.argv[2],JSON.stringify(proof,null,2)+'\n');console.log(JSON.stringify(proof));
}finally{await device?.disconnect();await client?.close();await host?.close();}
