import assert from 'node:assert/strict';
import{createServer}from'node:net';import{createSocket}from'node:dgram';
import{connectSenso}from'health-codec-node/senso';
import{encodeHealthWire,decodeHealthWire}from'health-codec/rpc/wire';
export async function runSensoConnectionProof(){
 const source={targetUserId:'proof',connectionId:'proof',deviceId:'selected'},selection={mac:'aa:bb:cc:dd:ee:ff',hand:'lh',version:'3.1'};
 const packet={src:selection.mac,version:'3.1',type:'raw_data',glove:'lh',name:'SensoDK3',data:{imu_0:[0,0,0,0,-1,0,0,0],imu_8:[0,0,0,0,-1,0,0,0]},nativeExtra:{spaces:'keep  spaces',nullable:null}};
 const payload=JSON.stringify(packet).replace('"imu_0":[0,','"imu_0":[-0,'),peers=new Set();
 const tcp=createServer(s=>{peers.add(s);s.on('error',()=>{});s.on('close',()=>peers.delete(s));s.end(payload+'\n');});await new Promise((r,j)=>{tcp.once('error',j);tcp.listen(0,'127.0.0.1',r);});
 const udp=createSocket('udp4');udp.on('message',(b,p)=>{assert.equal(JSON.parse(b).type,'ping');udp.send(payload,p.port,p.address);});await new Promise((r,j)=>{udp.once('error',j);udp.bind(0,'127.0.0.1',r);});
 try{
  for(const transport of ['tcp','udp']){
   const c=await connectSenso({protocol:'dk3',transport,remote:{address:'127.0.0.1',port:transport==='tcp'?tcp.address().port:udp.address().port},selection,source,...(transport==='udp'?{local:{address:'127.0.0.1',port:0},keepalive:{intervalMs:1000}}:{})});
   try{const r=await c.read();assert.equal(r.frame.kind,'raw_data');assert.equal(r.scope,'device');assert.equal(r.frame.packet.data.imu_8[4],-1);assert.equal(Object.is(r.frame.packet.data.imu_0[0],-0),true);assert.equal(r.frame.packet.nativeExtra.spaces,'keep  spaces');assert.equal(typeof r.decodedMonotonicNs,'bigint');assert.ok(Object.isFrozen(r.frame.packet.data.imu_0));
    const restored=decodeHealthWire(encodeHealthWire(r));assert.equal(restored.decodedMonotonicNs,r.decodedMonotonicNs);assert.equal(Object.is(restored.frame.packet.data.imu_0[0],-0),true);assert.deepEqual(restored.frame.raw.bytes,r.frame.raw.bytes);
   }finally{const close=await c.close();assert.equal(close.forced,false);assert.equal(close.socketClosed,true);assert.equal(close.workerExited,true);}
  }
 }finally{for(const s of peers)s.destroy();await new Promise(r=>tcp.close(r));await new Promise(r=>udp.close(r));}
 return{actualTcp:true,actualUdp:true,actualWorker:true,observedIdentity:true,nativeRawImu:true,canonicalWire:true,sourceNegativeZero:true,sourceFieldsRetained:true,checkedSocketAndWorkerClose:true,optionalBackendLoaded:false,vendorNetworkExecuted:false,physicalOutput:false};
}
