import assert from'node:assert/strict';
import{writeFile}from'node:fs/promises';
import{startHealthDemoWorker}from'../../health-codec-node/src/server.mjs';
import{connectHealthServer}from'../dist/api/remote.js';
import{encodeHealthWire}from'../dist/rpc/wire.js';
let host,client,device,proof;
try{
 host=await startHealthDemoWorker({moduleUrl:new URL('../../health-codec-node/tests/wear-live-server-fixture.mjs',import.meta.url),ownerId:'synthetic-owner',deviceIds:['watch'],resourceKeys:{watch:'selected-watch'},allowedOrigins:[],sockets:false});
 assert.equal((await fetch(host.url,{method:'POST',body:encodeHealthWire({operation:'list'})})).status,401);
 client=await connectHealthServer(host.url,{token:host.token});device=await client.start('watch',{});
 const result=await device.getBodyComposition();assert.equal(result.status,'ok');assert.equal(result.raw.stream,'samsung.bia');assert.equal(result.raw.source.targetUserId,'synthetic-owner');assert.equal(result.raw.timestamps[0],9223372036854775000n);assert.equal(result.raw.channels.length,8);assert.equal(result.raw.channels[7].unit,'kcal');assert.equal(result.raw.extras[0].STATUS,0);
 await device.disconnect();device=undefined;await client.close();client=undefined;assert.equal((await host.stats()).pending,0);assert.equal((await host.close()).forced,false);host=undefined;
 proof={authenticatedWorkerHttp:true,unauthorizedRejected:true,hostPinnedWatch:true,nativeBiaFields:true,nativeBmrKcal:true,exactBigintClocks:true,cleanClose:true,syntheticNativeFixture:true,physicalSamsung:false};
}finally{await device?.disconnect().catch(()=>{});await client?.close().catch(()=>{});await host?.close();}
if(process.argv[2])await writeFile(process.argv[2],JSON.stringify(proof,null,2)+'\n');console.log(JSON.stringify(proof));
