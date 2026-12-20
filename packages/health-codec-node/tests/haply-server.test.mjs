import test from'node:test';import assert from'node:assert/strict';import{setTimeout as delay}from'node:timers/promises';
import{haplyServerModule}from'health-codec-node/haply/server';import{createHealthService}from'health-codec-node/server';import{decodeHealthWire}from'health-codec/rpc/wire';
import{startHaplyMonitorPeer}from'../../health-codec/tests/haply-monitor-peer.mjs';import{serverConfig,runHaplyServerProof}from'./haply-server-proof.mjs';
const grant=a=>({subject:a.token,targetUserId:'owner',deviceIds:['device','events']}),auth=token=>({token,transport:'test'});
async function call(s,id,command,actor='owner'){const r=await s.request(auth(actor),id,command),w=decodeHealthWire(r.bytes);assert.equal(w.ok,true,String(w.error?.code));return{id:r.sessionId,value:w.value};}
const list=(s,actor='owner')=>call(s,undefined,{operation:'list'},actor);
async function until(fn){for(let n=0;n<300;n++){if(fn())return;await delay(10);}assert.fail('Expected server state');}
test('registry is inert,JSON-only,strict and snapshots configuration/audiences/resources',async()=>{
 const peer=await startHaplyMonitorPeer();try{const input=serverConfig(peer),r=haplyServerModule(input);input.device.url='ws://forged/';input.audience[0].endpointAccess=false;
  const c=decodeHealthWire(r.moduleUrl.searchParams.get('config'));assert.equal(c.device.url,peer.config.stateUrl);assert.equal(c.audience[0].endpointAccess,true);assert.deepEqual(r.resourceKeys,{});assert.equal(r.cleanupTimeoutMs,4000);assert.equal(peer.connections,0);
  for(const patch of [{fetch:()=>{}},{socketFactory:()=>{}},{onObservation:()=>{}},{signal:new AbortController().signal},{source:{targetUserId:'other'}},{providerModule:'arbitrary'}])assert.throws(()=>haplyServerModule({...serverConfig(peer),device:{...serverConfig(peer).device,...patch}}));
  assert.throws(()=>haplyServerModule({...serverConfig(peer),audience:[{subject:'owner',targetUserId:'owner',admin:true}]}));const a=serverConfig(peer).audience[0];assert.throws(()=>haplyServerModule({...serverConfig(peer),audience:[a,a]}));
  let invoked=0;assert.throws(()=>haplyServerModule({get device(){invoked++;return{};},audience:[]}));assert.equal(invoked,0);
  const ids={device:'shared',events:'shared'},aliased=haplyServerModule({...serverConfig(peer),resourceIds:ids});ids.device='mutated';assert.equal(aliased.resourceKeys.device,aliased.resourceKeys.events);
 }finally{await peer.close();}
});
for(const sockets of[false,true])test('actual authenticated '+(sockets?'socket':'HTTP')+' worker preserves native data without actuator dispatch',async()=>{
 const peer=await startHaplyMonitorPeer();try{await runHaplyServerProof(serverConfig(peer),{sockets});assert.equal(peer.commands.length,1);assert.deepEqual(peer.errors,[]);}finally{await peer.close();}
});
test('exact subject/target admission rejects before any version fetch or socket acquisition',async()=>{
 const peer=await startHaplyMonitorPeer(),s=createHealthService({...haplyServerModule(serverConfig(peer)),authorize:a=>({...grant(a),targetUserId:a.token==='owner'?'other':'owner'})});
 try{for(const actor of['owner','outsider']){const r=await s.request(auth(actor),undefined,{operation:'list'});assert.equal(decodeHealthWire(r.bytes).ok,false);}assert.equal(peer.httpRequests.length,0);assert.equal(peer.connections,0);}finally{await s.close();await peer.close();}
});
test('selected endpoint permission never implies global events;unauthorized IDs remain forbidden',async()=>{
 const peer=await startHaplyMonitorPeer(),s=createHealthService({...haplyServerModule(serverConfig(peer)),authorize:grant});
 try{const session=await list(s,'viewer');assert.deepEqual(session.value.devices.map(v=>v.source.handleId),['device']);const id=session.id;await call(s,id,{operation:'start',deviceId:'device',request:{serviceWideAccess:true}},'viewer');
  const denied=await s.request(auth('viewer'),id,{operation:'start',deviceId:'events'});assert.equal(decodeHealthWire(denied.bytes).error.code,'forbidden');assert.equal(peer.eventConnections,0);
 }finally{await s.close();await peer.close();}
});
test('event-only audiences do not acquire the selected-device channel',async()=>{
 const peer=await startHaplyMonitorPeer(),config=serverConfig(peer,{audience:[{subject:'logger',targetUserId:'owner',serviceWideEvents:true}]}),s=createHealthService({...haplyServerModule(config),authorize:grant});
 try{const session=await list(s,'logger');assert.deepEqual(session.value.devices.map(v=>v.source.handleId),['events']);await call(s,session.id,{operation:'start',deviceId:'events'},'logger');assert.equal(peer.stateConnections,0);assert.equal(peer.eventConnections,1);}finally{await s.close();await peer.close();}
});
test('independent granted read-only monitor sessions can coexist without implicit hardware locks',async()=>{
 const peer=await startHaplyMonitorPeer(),s=createHealthService({...haplyServerModule(serverConfig(peer)),authorize:grant});
 try{const a=await list(s),b=await list(s,'viewer');await call(s,a.id,{operation:'start',deviceId:'device'});await call(s,b.id,{operation:'start',deviceId:'device'},'viewer');assert.equal(peer.stateConnections,2);assert.equal(s.stats().quarantinedResources,0);}finally{await s.close();await peer.close();}
});
test('optional resource aliases remain exclusive until both granted handles confirm disconnect',async()=>{
 const peer=await startHaplyMonitorPeer(),registry=haplyServerModule({...serverConfig(peer),resourceIds:{device:'logical-owner',events:'logical-owner'}}),s=createHealthService({...registry,authorize:grant});
 try{const a=await list(s),b=await list(s,'viewer');for(const deviceId of['device','events'])await call(s,a.id,{operation:'start',deviceId});await call(s,a.id,{operation:'disconnect',deviceId:'device'});
  await assert.rejects(call(s,b.id,{operation:'start',deviceId:'device'},'viewer'),{code:'busy'});await call(s,a.id,{operation:'disconnect',deviceId:'events'});await call(s,b.id,{operation:'start',deviceId:'device'},'viewer');
 }finally{await s.close();await peer.close();}
});
test('revocation during a pending global read blocks egress and closes only owned sockets',async()=>{
 let allowed=true;const peer=await startHaplyMonitorPeer(),s=createHealthService({...haplyServerModule(serverConfig(peer)),authorize:a=>allowed?grant(a):null});
 try{const a=await list(s);await call(s,a.id,{operation:'start',deviceId:'events'});await call(s,a.id,{operation:'read',deviceId:'events',metric:'events'});
  const pending=call(s,a.id,{operation:'read',deviceId:'events',metric:'events'}),rejected=assert.rejects(pending,{code:'unauthorized'});await delay(25);allowed=false;peer.sendEvent();await rejected;await until(()=>s.stats().sessions===0);await until(()=>peer.activeConnections===0);assert.deepEqual(await s.close(),{forced:false});
 }finally{await s.close();await peer.close();}
});
for(const startup of[false,true])test('unacknowledged '+(startup?'startup':'disconnect')+' socket cleanup retains optional resource quarantine after worker exit',async()=>{
 const peer=await startHaplyMonitorPeer({pauseState:true,noInventory:startup}),config=serverConfig(peer);config.device.timeoutMs=startup?100:1000;config.device.closeTimeoutMs=1;config.resourceIds={device:'uncertain-connection'};
 const s=createHealthService({...haplyServerModule(config),authorize:grant});
 try{const a=await list(s);if(startup)await assert.rejects(call(s,a.id,{operation:'start',deviceId:'device'}),{code:'source'});else{await call(s,a.id,{operation:'start',deviceId:'device'});await assert.rejects(call(s,a.id,{operation:'disconnect',deviceId:'device'}),{code:'source'});}
  await until(()=>s.stats().quarantinedResources===1);const b=await list(s,'viewer');await assert.rejects(call(s,b.id,{operation:'start',deviceId:'device'},'viewer'),{code:'busy'});assert.equal((await s.close()).forced,true);
 }finally{await s.close();await peer.close();}
});
