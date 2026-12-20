import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:https';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {Worker} from 'node:worker_threads';
import {WebSocketServer} from 'ws';
import {connectCortex,connectCortexRpc,CortexError} from 'health-codec/local/emotiv';
import {createCortexNodeSocketFactory} from '../src/emotiv.mjs';
import {createCortexFixture,testHeadset} from '../../health-codec/tests/fixtures/emotiv-fixture.mjs';

const certDir=await mkdtemp(join(tmpdir(),'health-codec-emotiv-tls-'));
async function certificate(name,san){
  const keyPath=join(certDir,name+'-key.pem'),certPath=join(certDir,name+'-cert.pem');
  execFileSync(process.platform==='win32'?join(process.env.ProgramFiles??'C:/Program Files','Git/usr/bin/openssl.exe'):'openssl',['req','-x509','-newkey','rsa:2048','-sha256','-nodes','-keyout',keyPath,'-out',certPath,'-days','2','-subj','/CN=health-codec-loopback','-addext','subjectAltName='+san],{stdio:'ignore'});
  return {key:await readFile(keyPath),cert:await readFile(certPath,'utf8')};
}
const trusted=await certificate('trusted','IP:127.0.0.1,DNS:localhost'),wrongHost=await certificate('wrong','DNS:wrong.invalid');
after(async()=>{const target=resolve(certDir);assert.ok(target.startsWith(join(resolve(tmpdir()),'health-codec-emotiv-tls-')));await rm(target,{recursive:true,force:true});});
const source={targetUserId:'synthetic-user',connectionId:'tls-fixture',deviceId:testHeadset.id,transport:'synthetic-cortex'};
const settings={source,headsetId:testHeadset.id,expectedUser:'synthetic-user',expectedApplicationId:'fixture-app',credentials:{clientId:'synthetic-app',clientSecret:'SYNTHETIC-PRIVATE'},sessionStatus:'active',batchSamples:{eeg:2,mot:2},timeoutMs:1000};
async function serverFixture(t,{tls=trusted,redirect=false,fixtureOptions={}}={}){
  const server=createServer({...tls,minVersion:'TLSv1.2'}),sockets=new Set(),clients=[];let upgrades=0;
  server.on('connection',socket=>{sockets.add(socket);socket.on('close',()=>sockets.delete(socket));});server.on('tlsClientError',()=>{});
  const wss=new WebSocketServer({noServer:true,perMessageDeflate:false});
  server.on('upgrade',(request,socket,head)=>{upgrades++;if(redirect){socket.end('HTTP/1.1 302 Found\r\nLocation: wss://outside.invalid/\r\nContent-Length: 0\r\nConnection: close\r\n\r\n');return;}wss.handleUpgrade(request,socket,head,ws=>{ws.on('error',()=>{});const fixture=createCortexFixture(value=>ws.send(typeof value==='string'?value:JSON.stringify(value)),fixtureOptions);clients.push(fixture);ws.on('message',text=>fixture.handle(JSON.parse(text.toString())));});});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  t.after(async()=>{for(const socket of sockets)socket.destroy();for(const client of wss.clients)client.terminate();await new Promise(resolve=>wss.close(resolve));await new Promise(resolve=>server.close(resolve));});
  const url='wss://127.0.0.1:'+server.address().port;return {url,clients,upgrades:()=>upgrades,createSocket:createCortexNodeSocketFactory({ca:tls.cert})};
}

test('verified TLS performs the complete owned session and native EEG batch workflow',async t=>{
  let receive;const got=new Promise(resolve=>receive=resolve),f=await serverFixture(t,{fixtureOptions:{afterSubscribe:(_,fixture)=>{fixture.sample('eeg',0);fixture.sample('eeg',1);}}});
  const c=await connectCortex({...settings,url:f.url,createSocket:f.createSocket,onBatch:receive});await c.subscribe(['eeg']);const batch=await got;
  assert.equal(batch.samples.length,2);assert.equal(batch.samples[0].eeg[2],4200);assert.deepEqual(JSON.parse(batch.frames[0]),batch.samples[0]);assert.equal(batch.sampleRateHz,128);
  const report=await c.close();assert.deepEqual(report,{forced:false,sessionCloseAcknowledged:true,socketClosed:true,partialSamples:0});assert.deepEqual(f.clients[0].state.closedSessions,['owned-session']);assert.equal(f.upgrades(),1);
});
test('untrusted certificates and trusted certificates with the wrong hostname fail before application requests',async t=>{
  const f=await serverFixture(t);await assert.rejects(connectCortexRpc({url:f.url,createSocket:createCortexNodeSocketFactory(),timeoutMs:1000}),e=>e instanceof CortexError&&e.code==='transport');assert.equal(f.upgrades(),0);
  const bad=await serverFixture(t,{tls:wrongHost});await assert.rejects(connectCortexRpc({url:bad.url,createSocket:bad.createSocket,timeoutMs:1000}),/transport/);assert.equal(bad.upgrades(),0);
});
test('native WebSocket redirects are never followed',async t=>{
  const f=await serverFixture(t,{redirect:true});await assert.rejects(connectCortexRpc({url:f.url,createSocket:f.createSocket,timeoutMs:1000}),/transport/);assert.equal(f.upgrades(),1);assert.equal(f.clients.length,0);
});
test('oversized text frames close the actual native connection with bounded input',async t=>{
  const f=await serverFixture(t,{fixtureOptions:{intercept:(request,fixture)=>{fixture.send('x'.repeat(2048));return true;}}}),rpc=await connectCortexRpc({url:f.url,createSocket:f.createSocket,maxMessageBytes:1024,timeoutMs:1000});
  await assert.rejects(rpc.call('getCortexInfo',{}),/capacity/);const report=await rpc.close();assert.equal(report.socketClosed,true);assert.equal(f.clients[0].state.requests.length,1);
});
test('cancellation settles actual pending RPCs without replaying commands',async t=>{
  const f=await serverFixture(t,{fixtureOptions:{intercept:()=>true}}),rpc=await connectCortexRpc({url:f.url,createSocket:f.createSocket}),abort=new AbortController(),call=rpc.call('getCortexInfo',{}, {signal:abort.signal}),rejected=assert.rejects(call,/aborted/);
  abort.abort();await rejected;await rpc.close();assert.ok(f.clients[0].state.requests.length<=1);
});
test('a real Node worker owns TLS acquisition and transfers selected EEG signal buffers',async t=>{
  const f=await serverFixture(t,{fixtureOptions:{afterSubscribe:(_,fixture)=>{fixture.sample('eeg',0);fixture.sample('eeg',1);}}});
  const worker=new Worker(new URL('./fixtures/emotiv-worker.mjs',import.meta.url),{workerData:{...settings,url:f.url,ca:trusted.cert}});t.after(()=>worker.terminate());
  const result=await new Promise((resolve,reject)=>{worker.once('message',resolve);worker.once('error',reject);worker.once('exit',code=>{if(code)reject(Error('worker exit '+code));});});
  assert.equal(result.error,undefined);assert.equal(result.kind,'eeg');assert.equal(result.samples,2);assert.equal(result.rate,128);assert.deepEqual([...result.first],[4200,4201]);assert.deepEqual([...result.filtered],[4200,4200.5]);assert.equal(result.report.sessionCloseAcknowledged,true);
});
