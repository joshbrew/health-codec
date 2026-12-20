import test from 'node:test';import assert from 'node:assert/strict';
import {startHealthDemoWorker}from 'health-codec-node/server';import {connectHealthServer}from 'health-codec/api/remote';import {encodeHealthWire}from 'health-codec/rpc/wire';
test('Pulsebit/HHM4 stored source/display and unsigned HR cross authenticated worker HTTP without conflating device user slots',{timeout:15000},async()=>{
  let host,client;try{
    host=await startHealthDemoWorker({moduleUrl:new URL('./fixtures/viatom-pulsebit-server.mjs',import.meta.url),ownerId:'fixture-owner',deviceIds:['pulsebit','hhm4','pulsebit-display','hhm4-display'],allowedOrigins:[],sockets:false});
    assert.equal((await fetch(host.url,{method:'POST',body:encodeHealthWire({operation:'describe'})})).status,401);client=await connectHealthServer(host.url,{token:host.token});
    for(const[id,model,sdkId,display]of [['pulsebit','Pulsebit',9,false],['hhm4','HHM4',76,false],['pulsebit-display','Pulsebit',9,true],['hhm4-display','HHM4',76,true]]){
      const d=await client.start(id),p=(await d.getProfile()).data.profile;assert.equal(p.model,model);assert.equal(p.sdkModelId,sdkId);assert.equal(p.index.userSlot,2);assert.equal(p.indexAssociation,'caller-supplied-unverified');assert.equal(p.sourceSampleRateHz,null);assert.equal(p.samples,display?22:11);
      const r=await d.getEcg();assert.ok(r.data.ecg.values instanceof Int16Array);assert.ok(r.data.ecg.sourceIndices instanceof Uint32Array);assert.ok(r.data.ecg.provenance instanceof Uint8Array);assert.ok(r.raw.block.data.raw instanceof Uint8Array);assert.equal(r.raw.source.targetUserId,'fixture-owner');assert.equal(r.data.ecg.values[0],-32768);assert.equal(r.data.ecg.clockBasis,display?'sdk-display-index':'source-word-index');assert.equal(r.data.ecg.provenance.at(-1),display?2:0);
      const h=await d.getHeartRate();assert.ok(h.data.heartRate.values instanceof Uint16Array);assert.equal(h.data.heartRate.values.at(-1),65535);assert.equal(h.data.heartRate.invalid,null);assert.equal(h.data.heartRate.sampleRateHz,null);
    }
  }finally{await client?.close();await host?.close();}
});
