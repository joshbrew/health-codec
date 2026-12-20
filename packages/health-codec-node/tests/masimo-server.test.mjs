import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:net';
import {startHealthDemoWorker} from 'health-codec-node/server';
import {connectHealthServer} from 'health-codec/api/remote';
import {encodeHealthWire} from 'health-codec/rpc/wire';
test('selected Masimo ASCII1 synthetic TCP -> separate worker -> authenticated HTTP preserves native/typed data', {timeout:15000}, async()=>{
  const sockets=new Set();let host,client,writes=0;
  const line='05/15/07 08:12:21 SN=0000070986 SPO2=098% BPM=072 PI=04.20% SPCO=00.0% SPMET=01.2% DESAT=-- PIDELTA=+-- PVI=--- ALARM=0000 EXC=000000';
  const server=createServer(socket=>{
    sockets.add(socket);socket.on('error',()=>{});socket.on('close',()=>sockets.delete(socket));socket.on('data',b=>writes+=b.length);
    const wire=line+'\r\n'+line.replace('SPO2=098%','SPO2=---%')+'\r\n';socket.write(wire.slice(0,7));
    setImmediate(()=>{if(!socket.destroyed)socket.write(wire.slice(7));});
  });
  try {
    await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r);});
    const moduleUrl=new URL('./masimo-server-fixture.mjs',import.meta.url);moduleUrl.searchParams.set('port',String(server.address().port));
    host=await startHealthDemoWorker({moduleUrl,ownerId:'fixture-owner',deviceIds:['monitor'],allowedOrigins:[],sockets:false});
    assert.equal((await fetch(host.url,{method:'POST',body:encodeHealthWire({operation:'describe'})})).status,401);
    client=await connectHealthServer(host.url,{token:host.token});const monitor=await client.start('monitor');
    const hr=await monitor.getHeartRate();assert.equal(hr.status,'ok');assert.equal(hr.data.heartRate.value,72);
    assert.equal(hr.raw.packet.perfusionIndex.value,4.2);assert.equal(hr.raw.packet.calendar.yearOfCentury,7);assert.equal(hr.raw.source.targetUserId,'fixture-owner');
    assert.equal(new TextDecoder().decode(hr.raw.packet.raw),line);assert.equal(hr.raw.packet.native.exception,'000000');
    const oxygen=await monitor.getOxygenSaturation();assert.equal(oxygen.data.oxygenSaturation.value,null);assert.equal(oxygen.raw.receivedPacketIndex,1);
    assert.equal((await monitor.getPpg()).status,'unsupported');assert.equal(writes,0);
  } finally {
    await client?.close();await host?.close();for(const s of sockets)s.destroy();if(server.listening)await new Promise(r=>server.close(r));
  }
});
