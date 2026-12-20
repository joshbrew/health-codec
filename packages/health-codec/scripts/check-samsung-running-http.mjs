import assert from'node:assert/strict';import{writeFile}from'node:fs/promises';import{startHealthDemoWorker}from'../../health-codec-node/src/server.mjs';import{connectHealthServer}from'../dist/api/remote.js';import{encodeHealthWire}from'../dist/rpc/wire.js';
let host,client,device,proof;
try{
 host=await startHealthDemoWorker({moduleUrl:new URL('../../health-codec-node/tests/samsung-running-server-fixture.mjs',import.meta.url),ownerId:'synthetic-owner',deviceIds:['watch'],resourceKeys:{watch:'pinned-watch'},allowedOrigins:[],sockets:false});
 assert.equal((await fetch(host.url,{method:'POST',body:encodeHealthWire({operation:'list'})})).status,401);
 client=await connectHealthServer(host.url,{token:host.token});device=await client.start('watch',{});await assert.rejects(device.command('retryExercise'),{code:'forbidden'});assert.equal((await device.command('beginRunning')).status,'ok');assert.equal((await device.command('feedCadence',{clock:'watch-system-epoch-ms',values:Array(200).fill(120.25),timestampsEpochMs:Array(200).fill(1000n)})).status,'ok');assert.equal((await device.command('finishRunning')).status,'ok');
 const r=await device.getActivity();assert.equal(r.status,'ok');assert.equal(r.raw.channels[0].unit,'mL');assert.equal(r.raw.channels[0].values[0],450.5);assert.equal(r.raw.extras[0].STATUS,0);assert.equal(r.raw.timestamps[0],9223372036854775000n);assert.equal(r.raw.source.targetUserId,'synthetic-owner');
 await device.disconnect();device=undefined;await client.close();client=undefined;assert.equal((await host.stats()).pending,0);assert.equal((await host.close()).forced,false);host=undefined;
 proof={authenticatedWorkerHttp:true,unauthorizedRejected:true,ungrantedCommandRejected:true,hostPinnedWatch:true,exerciseCommands:true,nativeFinalResult:true,exactClock:true,maxCadenceSamples:200,cleanClose:true,syntheticNativeFixture:true,physicalSamsung:false};
}finally{await device?.disconnect().catch(()=>{});await client?.close().catch(()=>{});await host?.close();}
if(process.argv[2])await writeFile(process.argv[2],JSON.stringify(proof,null,2)+'\n');console.log(JSON.stringify(proof));
