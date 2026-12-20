import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { setTimeout as delay } from 'node:timers/promises';
import { encodeBridgeMessage,decodeBridgeMessage } from 'health-codec/bridges';
import { startNativeGateway } from '../src/gateway.mjs';
const origin='http://127.0.0.1:4174',source={targetUserId:'p',connectionId:'c',deviceId:'device',transport:'test'};
function factory() {
  let opened=0,closed=0,reads=0,wait,resolveReady;
  const ready=()=>wait??Promise.resolve({descriptors:[]});
  return {get opened(){return opened;},get closed(){return closed;},hold(){wait=new Promise(r=>{resolveReady=r;});},release(){resolveReady?.({descriptors:[]});},
    create(){opened++;return {source,ready:ready(),async close(){closed++;},async readFrame(){reads++;return encodeBridgeMessage({id:900+reads,batch:{source,streamId:'s',sequence:reads-1,sampleRateHz:0,clockId:'original',timestamps:new Float64Array([1]),channels:[{key:'int',unit:'count',values:new BigInt64Array([9223372036854775800n])}],native:{bufferedSamples:0,capacitySamples:128,atCapacity:false,droppedSamples:null}}});}};}
  };
}
async function client(url,token,streamId='approved',suppliedOrigin=origin) {
  const ws=new WebSocket(url,{origin:suppliedOrigin});ws.binaryType='arraybuffer';
  const messages=[];let pending;ws.on('message',data=>{const message=decodeBridgeMessage(data);if(pending){const p=pending;pending=undefined;p.resolve(message);}else messages.push(message);});ws.on('error',()=>{});
  ws.on('close',()=>{pending?.reject(new Error('closed'));pending=undefined;});
  await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});
  const request=message=>{ws.send(encodeBridgeMessage(message));return messages.length ? Promise.resolve(messages.shift()) : new Promise((resolve,reject)=>{pending={resolve,reject};});};
  const auth=request({id:1,op:'auth',action:'open',streamId,token});
  return {ws,auth,request,close(){ws.terminate();}};
}
test('gateway authenticates, preserves int64 frames and patches only the request header',async()=>{
  const f=factory(),gateway=await startNativeGateway({allowedOrigins:[origin],streams:{approved:{name:'Approved source',create:f.create}}});let c;
  try {c=await client(gateway.url,gateway.token);assert.ok((await c.auth).result);const reply=await c.request({id:2,op:'read'});assert.equal(reply.id,2);assert.equal(reply.batch.channels[0].values[0],9223372036854775800n);assert.equal(reply.batch.source.targetUserId,'p');}
  finally{c?.close();await gateway.close();}assert.equal(f.opened,1);assert.equal(f.closed,1);
});
test('wrong token and unapproved stream never create a native handle',async()=>{
  const f=factory(),gateway=await startNativeGateway({allowedOrigins:[origin],streams:{approved:{name:'Only approved',create:f.create}}});
  try{for(const [token,id]of[[gateway.token+'wrong','approved'],[gateway.token,'unconfigured']]){const c=await client(gateway.url,token,id);assert.ok((await c.auth).error);c.close();}assert.equal(f.opened,0);}finally{await gateway.close();}
});
test('cross-origin and invalid-host upgrades are rejected before authentication',async()=>{
  const f=factory(),gateway=await startNativeGateway({allowedOrigins:[origin],streams:{approved:{name:'Only approved',create:f.create}}});
  try{await assert.rejects(client(gateway.url,gateway.token,'approved','https://unapproved.example'));assert.equal(f.opened,0);}finally{await gateway.close();}
});
test('one configured resource has one owner and write operations require explicit opt-in',async()=>{
  const f=factory(),gateway=await startNativeGateway({allowedOrigins:[origin],streams:{approved:{name:'Read only',create:f.create}}});let a,b;
  try{a=await client(gateway.url,gateway.token);await a.auth;b=await client(gateway.url,gateway.token);assert.ok((await b.auth).error);assert.equal(f.opened,1);const denied=await a.request({id:2,op:'insertMarker',value:3});assert.match(denied.error.message,/authorized/);}finally{a?.close();b?.close();await gateway.close();}
});
test('ordinary read permission does not grant native paired reads', async () => {
  let pairedCalls = 0;
  const f = factory();
  const operations = ['read'];
  const gateway = await startNativeGateway({ allowedOrigins: [origin], streams: {
    approved: { name: 'Ordinary reads', operations, create: () => ({
      ...f.create(),
      async readFramesWithRaw() { pairedCalls++; return [encodeBridgeMessage({ id: 2, result: null })]; },
    }) },
  } });
  operations.push('readWithRaw');
  let c;
  try {
    c = await client(gateway.url, gateway.token);
    assert.deepEqual((await c.auth).result.operations, ['read']);
    const response = await c.request({ id: 2, op: 'readWithRaw' });
    assert.match(response.error.message, /not authorized/);
    assert.equal(pairedCalls, 0);
  } finally {
    c?.close();
    await gateway.close();
  }
  assert.equal(f.closed, 1);
});
test('paired gateway read reuses a single binary frame for empty or unprocessed data', async () => {
  const f = factory();
  let pulls = 0;
  const gateway = await startNativeGateway({ allowedOrigins: [origin], streams: {
    approved: { name: 'Paired reads', operations: ['readWithRaw'], create() {
      const session = f.create();
      return { ...session, async readFramesWithRaw() {
        return [pulls++ ? await session.readFrame() : encodeBridgeMessage({ id: 900, result: null })];
      } };
    } },
  } });
  let c;
  try {
    c = await client(gateway.url, gateway.token);
    assert.deepEqual((await c.auth).result.operations, ['readWithRaw']);
    assert.deepEqual(await c.request({ id: 2, op: 'readWithRaw' }), { id: 2, result: null });
    const reply = await c.request({ id: 3, op: 'readWithRaw' });
    assert.equal(reply.id, 3);
    assert.equal(reply.hasProcessed, undefined);
    assert.equal(reply.batch.channels[0].values[0], 9223372036854775800n);
    assert.equal(pulls, 2);
  } finally {
    c?.close();
    await gateway.close();
  }
  assert.equal(f.closed, 1);
});
test('disconnect while native initialization is pending closes the acquired handle',async()=>{
  const f=factory();f.hold();const gateway=await startNativeGateway({allowedOrigins:[origin],streams:{approved:{name:'Pending source',create:f.create}}});let c;
  try{c=await client(gateway.url,gateway.token);void c.auth.catch(()=>{});await delay(20);c.close();await delay(20);f.release();await delay(20);assert.equal(f.closed,1);}finally{c?.close();await gateway.close();}
});
test('gateway validates the explicit exposure configuration',async()=>{
  await assert.rejects(startNativeGateway({allowedOrigins:[],streams:{}}));
  await assert.rejects(startNativeGateway({allowedOrigins:['*'],streams:{a:{name:'a',create(){}}}}));
  await assert.rejects(startNativeGateway({allowedOrigins:[origin],streams:{a:{name:'a',create(){},operations:['arbitrary']}}}));
});
