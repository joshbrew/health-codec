import test from 'node:test';import assert from 'node:assert/strict';import{setTimeout as delay}from'node:timers/promises';
import{createHealthService}from'health-codec-node/server';import{decodeHealthWire}from'health-codec/rpc/wire';
const auth={transport:'test'},grant=a=>({subject:a.token,targetUserId:'participant',deviceIds:['left','right']});
async function call(s,id,command,token='owner'){const r=await s.request({...auth,token},id,command),wire=decodeHealthWire(r.bytes);assert.equal(wire.ok,true);return{id:r.sessionId,value:wire.value};}
const fixture=forced=>{const u=new URL('./server-resource-fixture.mjs',import.meta.url);if(forced)u.searchParams.set('forced','true');return u;};
test('shared aliases remain owned until the last handle disconnects,including repeated disconnects',async()=>{
 const s=createHealthService({moduleUrl:fixture(),authorize:grant,resourceKeys:{left:'one-device',right:'one-device'}});
 try{const a=(await call(s,undefined,{operation:'list'})).id,b=(await call(s,undefined,{operation:'list'},'viewer')).id;
  for(const deviceId of ['left','right'])await call(s,a,{operation:'start',deviceId});
  await call(s,a,{operation:'disconnect',deviceId:'left'});await call(s,a,{operation:'disconnect',deviceId:'left'});
  await assert.rejects(call(s,b,{operation:'start',deviceId:'left'},'viewer'),{code:'busy'});
  assert.equal((await call(s,a,{operation:'read',deviceId:'right',metric:'activity'})).value.data.activity.id,'right');
  await call(s,a,{operation:'disconnect',deviceId:'right'});await call(s,b,{operation:'start',deviceId:'left'},'viewer');
 }finally{assert.deepEqual(await s.close(),{forced:false});}
});
test('caller mutation cannot redirect a snapshotted resource lease and accessors never execute',async()=>{
 const keys={left:'shared',right:'shared'},s=createHealthService({moduleUrl:fixture(),authorize:grant,resourceKeys:keys});keys.left='retargeted';
 try{const a=(await call(s,undefined,{operation:'list'})).id,b=(await call(s,undefined,{operation:'list'},'viewer')).id;await call(s,a,{operation:'start',deviceId:'right'});await assert.rejects(call(s,b,{operation:'start',deviceId:'left'},'viewer'),{code:'busy'});}finally{await s.close();}
 let invoked=0;assert.throws(()=>createHealthService({moduleUrl:fixture(),authorize:grant,resourceKeys:{get left(){invoked++;return'shared';}}}));assert.equal(invoked,0);
});
test('one clean alias cannot erase quarantine from an unconfirmed remaining alias',async()=>{
 const s=createHealthService({moduleUrl:fixture(true),authorize:grant,resourceKeys:{left:'shared',right:'shared'}});
 try{const a=(await call(s,undefined,{operation:'list'})).id;for(const deviceId of ['left','right'])await call(s,a,{operation:'start',deviceId});await call(s,a,{operation:'disconnect',deviceId:'left'});
  await assert.rejects(call(s,a,{operation:'disconnect',deviceId:'right'}),{code:'source'});for(let n=0;n<100&&!s.stats().quarantinedResources;n++)await delay(10);assert.equal(s.stats().quarantinedResources,1);
  const b=(await call(s,undefined,{operation:'list'},'viewer')).id;await assert.rejects(call(s,b,{operation:'start',deviceId:'left'},'viewer'),{code:'busy'});
 }finally{assert.deepEqual(await s.close(),{forced:true});}
});
test('denied setup on a filtered alias releases only that attempt,not an active sibling resource',async()=>{
 const url=fixture();url.searchParams.set('filtered','true');const s=createHealthService({moduleUrl:url,authorize:grant,resourceKeys:{left:'shared',right:'shared'}});
 try{const a=(await call(s,undefined,{operation:'list'},'limited')).id,b=(await call(s,undefined,{operation:'list'},'owner')).id;await call(s,a,{operation:'start',deviceId:'right'},'limited');
  const reply=await s.request({...auth,token:'limited'},a,{operation:'start',deviceId:'left'});assert.equal(decodeHealthWire(reply.bytes).error.code,'forbidden');await assert.rejects(call(s,b,{operation:'start',deviceId:'left'},'owner'),{code:'busy'});
  await call(s,a,{operation:'disconnect',deviceId:'right'},'limited');await call(s,b,{operation:'start',deviceId:'left'},'owner');assert.equal(s.stats().quarantinedResources,0);
 }finally{assert.deepEqual(await s.close(),{forced:false});}
});
