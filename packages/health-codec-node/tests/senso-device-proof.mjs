import assert from'node:assert/strict';import{createServer}from'node:net';
import{sensoDevice}from'health-codec-node/senso/device';import{createHealthApi}from'health-codec/api';
import{encodeHealthWire}from'health-codec/rpc/wire';
export async function sensoCommonFixture(){
 const peers=new Set(),mac='aa:bb:cc:dd:ee:ff',source={targetUserId:'owner',connectionId:'proof',deviceId:'chosen'},state={type:'state',src:mac,version:'3.1',glove:'lh',battery:0,calibrated:2.5};
 const raw={type:'raw_data',src:mac,name:'SensoDK3',version:'3.1',glove:'lh',data:{imu_0:[0,0,0,0,-1,0,0,0]},nativeExtra:{nullable:null}};
 const wire=JSON.stringify(raw).replace('"imu_0":[0,','"imu_0":[-0,');
 const server=createServer(s=>{peers.add(s);s.on('error',()=>{});s.on('close',()=>peers.delete(s));s.write(JSON.stringify(state)+'\n'+wire+'\n');});await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r);});
 return{options:{protocol:'dk3',transport:'tcp',remote:{address:'127.0.0.1',port:server.address().port},selection:{mac,hand:'lh',version:'3.1'},source,closeTimeoutMs:500},async close(){for(const s of peers)s.destroy();await new Promise(r=>server.close(r));}};
}
export async function runSensoDeviceProof(){
 const fixture=await sensoCommonFixture(),definition=sensoDevice(fixture.options),api=createHealthApi({glove:definition});
 try{const d=await api.start('glove');assert.equal((await d.getProfile()).data.profile.lastState.frame.packet.battery,0);const e=await d.getEvents();assert.equal(e.data.events,e.raw);const r=await d.getActivity();assert.equal(r.data.activity,r.raw.frame.packet);assert.equal(Object.is(r.data.activity.data.imu_0[0],-0),true);assert.equal(d.api.currentNative('raw_data'),r.raw);assert.equal(typeof r.raw.decodedMonotonicNs,'bigint');assert.deepEqual((await d.capabilities()).commands,['status']);await api.close();assert.equal(definition.api.lastCloseResult.forced,false);
  return{commonProfileEventsActivity:true,sourceSpecificNativeHints:true,completeNativeConnection:true,originalRawData:true,sourceNegativeZero:true,typedCurrentCache:true,reservedStatus:true,checkedCleanup:true,optionalBackendLoaded:false,vendorNetworkExecuted:false,physicalOutput:false};
 }finally{await api.close();await fixture.close();}
}
export async function runSensoFrameworkProof(sockets){
 const{startHealthDemoWorker}=await import('health-codec-node/server'),{connectHealthServer,healthSocketTransport}=await import('health-codec/api/remote');
 const fixture=await sensoCommonFixture(),moduleUrl=new URL('./senso-device-server-fixture.mjs',import.meta.url);moduleUrl.searchParams.set('config',new TextDecoder().decode(encodeHealthWire(fixture.options)));
 const server=await startHealthDemoWorker({moduleUrl,deviceIds:['glove'],ownerId:'owner',sockets,cleanupTimeoutMs:3000}),client=await connectHealthServer(sockets?healthSocketTransport(server.url.replace('http:','ws:')+'/socket',{token:server.token}):server.url,sockets?undefined:{token:server.token});
 try{const d=await client.start('glove');assert.equal('api'in d,false);assert.equal((await d.getProfile()).data.profile.source.targetUserId,'owner');assert.equal((await d.getEvents()).raw.scope,'device');const r=await d.getActivity();assert.equal(Object.is(r.raw.frame.packet.data.imu_0[0],-0),true);assert.equal(typeof r.raw.decodedMonotonicNs,'bigint');assert.equal((await d.command('status')).data.cache.observed,2);await assert.rejects(d.command('output',{}),{code:'forbidden'});await client.close();assert.equal((await server.close()).forced,false);
 }finally{await client.close().catch(()=>{});await server.close();await fixture.close();}
}
