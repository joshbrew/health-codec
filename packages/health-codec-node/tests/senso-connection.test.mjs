import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:net';
import {createSocket} from 'node:dgram';
import {setTimeout as delay} from 'node:timers/promises';
import {connectSenso} from 'health-codec-node/senso';
import {runSensoConnectionProof} from './senso-connection-proof.mjs';
const mac='aa:bb:cc:dd:ee:ff',source={targetUserId:'participant',connectionId:'test',deviceId:'chosen-glove'},selection={mac,hand:'lh',version:'3.1'};
const state=(extra={})=>({src:mac,version:'3.1',type:'state',glove:'lh',calibrated:2,battery:0,frames_rx:0,hw_info:'keep  spaces ',...extra});
const line=p=>JSON.stringify(p)+'\n';
const defaults={protocol:'dk3',transport:'tcp',selection,source,connectTimeoutMs:1000,identityTimeoutMs:1000,readTimeoutMs:1000,closeTimeoutMs:500};
test('actual TCP/UDP workers and canonical wire retain raw IMU tuples,negative zero and original fields',runSensoConnectionProof);
async function tcp(t,handler){
 const peers=new Set(),inbound=[],server=createServer(s=>{peers.add(s);s.on('error',()=>{});s.on('close',()=>peers.delete(s));s.on('data',b=>inbound.push(b.toString()));handler(s);});
 await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r);});
 t.after(async()=>{for(const p of peers)p.destroy();await new Promise(r=>server.close(r));});
 return{options:{...defaults,remote:{address:'127.0.0.1',port:server.address().port}},peers,inbound};
}
async function udp(t,handler){
 const socket=createSocket('udp4'),packets=[];socket.on('error',()=>{});socket.on('message',(b,p)=>{packets.push(b.toString());handler?.(socket,b,p);});
 await new Promise((r,j)=>{socket.once('error',j);socket.bind(0,'127.0.0.1',r);});t.after(()=>new Promise(r=>socket.close(r)));
 return{socket,packets,options:{...defaults,transport:'udp',remote:{address:'127.0.0.1',port:socket.address().port},local:{address:'127.0.0.1',port:0},keepalive:{intervalMs:40}}};
}
async function open(t,options){const c=await connectSenso(options);t.after(()=>c.close());return c;}
async function until(check,ms=3000){const end=Date.now()+ms;while(!await check()){if(Date.now()>end)throw Error('Condition timeout');await delay(5);}}
function clean(r){assert.equal(r.forced,false);assert.equal(r.socketClosed,true);assert.equal(r.workerExited,true);assert.equal(r.workerTerminated,false);}

test('import is inert;invalid,accessor,unicast,source and protocol configurations fail before worker/socket',async()=>{
 let called=0;await assert.rejects(connectSenso({get protocol(){called++;return'dk3';}}),{code:'input'});assert.equal(called,0);
 const base={...defaults,remote:{address:'127.0.0.1',port:12345}};
 for(const extra of [{remote:{address:'localhost',port:1}},{remote:{address:'0.0.0.0',port:1}},{remote:{address:'239.1.1.1',port:1}},{selection:{mac,hand:'left'}},{source:{targetUserId:'a'}},{keepalive:{intervalMs:100}},{commands:['output']},{providerModule:'arbitrary'},{maxFramesPerChunk:20,maxQueuedReadings:1}])await assert.rejects(connectSenso({...base,...extra}),{code:'input'});
 await assert.rejects(connectSenso({...base,protocol:'driver',transport:'udp'}),{code:'unsupported'});
});
test('startup waits for actual selected identity and preserves original fields/zero/case',async t=>{
 const f=await tcp(t,s=>{s.write(line(state({src:'00:00:00:00:00:01'})));setTimeout(()=>s.write(line(state({src:mac.toUpperCase()}))),40);}),c=await open(t,f.options),r=await c.read();
 assert.equal(r.scope,'device');assert.equal(r.source.targetUserId,'participant');assert.equal(r.frame.packet.src,mac.toUpperCase());assert.equal(c.observed.mac,mac.toUpperCase());assert.equal(c.selection.mac,mac);assert.equal(r.frame.packet.battery,0);assert.equal(r.frame.packet.hw_info,'keep  spaces ');assert.equal(typeof r.decodedMonotonicNs,'bigint');assert.ok(r.receivedTimeMs>0);assert.ok(Object.isFrozen(r.frame.packet));assert.equal((await c.inspect()).foreignDevices,1);assert.equal(f.inbound.length,0);clean(await c.close());
});
test('real TCP arbitrary UTF8 splits,coalesced records and exact source clock/negative zero',async t=>{
 const pose={src:mac,type:'position',name:'Senso résumé',version:'3.1',data:{type:'lh',ts:'00018446744073709551615',palm:{pos:[0,0,0],quat:[1,0,0,0],delta:0},fingers:Array.from({length:5},()=>({ang:[0,0]}))}};
 const raw=line(pose).replace('"delta":0','"delta":-0');
 const f=await tcp(t,s=>{const b=Buffer.from(raw+line(state()));let n=0;const send=()=>{if(s.destroyed)return;if(n===b.length)s.end();else{s.write(b.subarray(n,++n));setImmediate(send);}};send();}),c=await open(t,{...f.options,identityTimeoutMs:3000}),results=[];
 for await(const r of c)results.push(r);assert.equal(results.length,2);assert.equal(results[0].frame.packet.data.ts,'00018446744073709551615');assert.equal(Object.is(results[0].frame.packet.data.palm.delta,-0),true);assert.equal(results[0].frame.raw.text,raw.slice(0,-1));assert.equal(results[0].frame.packet.name,'Senso résumé');assert.equal((await c.closedPromise).reason,'eof');clean(await c.close());
});
for(const field of ['hand','version'])test('selected '+field+' mismatch fails before readiness with checked cleanup',async t=>{
 const f=await tcp(t,s=>s.write(line(state(field==='hand'?{glove:'rh'}:{version:'3.2'}))));let error;
 await assert.rejects(connectSenso(f.options),e=>{error=e;return e.code==='identity';});clean(error.closeResult);
});
test('different MACs never become selected data;identity deadline is not renewed by foreign traffic',async t=>{
 const f=await tcp(t,s=>{const timer=setInterval(()=>s.write(line(state({src:'00:00:00:00:00:01'}))),10);s.on('close',()=>clearInterval(timer));});let error;
 await assert.rejects(connectSenso({...f.options,identityTimeoutMs:80}),e=>{error=e;return e.code==='deadline';});clean(error.closeResult);assert.ok(error.closeResult.stats.foreignDevices>0);
});
test('options are copied before asynchronous worker startup',async t=>{
 const f=await tcp(t,s=>s.write(line(state()))),options={...f.options,selection:{...selection},source:{...source},remote:{...f.options.remote}},opening=connectSenso(options);options.selection.mac='00:00:00:00:00:01';options.source.targetUserId='attacker';options.remote.port=1;
 const c=await opening;t.after(()=>c.close());assert.equal((await c.read()).source.targetUserId,'participant');clean(await c.close());
});
test('reserved inspect crosses held read and coalesces;one read only;close interrupts it',async t=>{
 const f=await tcp(t,s=>s.write(line(state()))),c=await open(t,f.options);await c.read();const pending=c.read();const rejected=assert.rejects(pending,{code:'closed'});
 await assert.rejects(c.read(),{code:'busy'});const a=c.inspect(),b=c.inspect();assert.equal(a,b);assert.equal((await a).verified,true);assert.equal(c.stats().pendingReads,1);clean(await c.close());await rejected;
});
test('TCP takes no new source data while paused and idle time is not a pending-read deadline',async t=>{
 const f=await tcp(t,s=>{s.write(line(state()));setTimeout(()=>s.write(line(state({frames_rx:2}))),50);}),c=await open(t,{...f.options,readTimeoutMs:60});await c.read();await delay(130);assert.equal(c.closed,false);const before=await c.inspect();assert.equal(before.receivedPackets,1);assert.equal((await c.read()).frame.packet.frames_rx,2);clean(await c.close());
});
test('read deadline closes worker independently and retains the initiating reason',async t=>{
 const f=await tcp(t,s=>s.write(line(state()))),c=await open(t,{...f.options,readTimeoutMs:50});await c.read();await assert.rejects(c.read(),{code:'deadline'});const r=await c.close();assert.equal(r.reason,'deadline');clean(r);
});
test('incomplete TCP frame deadline is not renewed by trickle bytes',async t=>{
 const f=await tcp(t,s=>{s.write(line(state()));s.on('data',()=>{});setTimeout(()=>{s.write('{"type":');const timer=setInterval(()=>s.write(' '),15);s.on('close',()=>clearInterval(timer));},30);}),c=await open(t,{...f.options,frameTimeoutMs:70,readTimeoutMs:1000});await c.read();await assert.rejects(c.read(),{code:'deadline'});clean(await c.close());
});
test('truncated EOF and malformed selected JSON close visibly without partial fabricated records',async t=>{
 for(const tail of ['{"type":','bad\n']){
  const f=await tcp(t,s=>{s.write(line(state()));setTimeout(()=>s.end(tail),30);}),c=await open(t,f.options);await c.read();await assert.rejects(c.read(),{code:tail==='bad\n'?'format':'truncated'});clean(await c.close());
 }
});
test('unknown endpoint messages excluded by default;explicit metadata stays separately scoped',async t=>{
 for(const enabled of [false,true]){
  const f=await tcp(t,s=>s.write(line(state())+line({type:'adapters',allUsers:'metadata'})+line(state({frames_rx:2})))),c=await open(t,{...f.options,endpointMetadata:enabled});await c.read();const second=await c.read();assert.equal(second.scope,enabled?'endpoint-metadata':'device');assert.equal(second.frame.kind,enabled?'unknown':'state');assert.equal((await c.inspect()).unscopedExcluded,enabled?0:1);clean(await c.close());
 }
});
test('native query allowlist,local-only write receipt,and output/setup denial',async t=>{
 const f=await tcp(t,s=>s.write(line(state()))),c=await open(t,f.options);const r=await c.sendQuery({type:'ping'});assert.equal(r.acknowledgement,'local-tcp-write-only');await until(()=>f.inbound.length>0);assert.equal(f.inbound.join(''),'{"type":"ping"}\n');
 for(const q of [{type:'scan'},{type:'adapters'}])await assert.rejects(c.sendQuery(q),{code:'scope'});
 for(const q of [{type:'vibration',data:{type:0,code:20}},{type:'configure',param:'left'},{type:'connect'},{type:'disconnect'},{type:'ping',bytes:'anything'}])await assert.rejects(c.sendQuery(q),e=>['input','unsupported'].includes(e.code));clean(await c.close());
});
test('explicit endpoint metadata admits scan/adapters queries with no response-correlation claim',async t=>{
 const f=await tcp(t,s=>s.write(line(state()))),c=await open(t,{...f.options,endpointMetadata:true});assert.equal((await c.sendQuery({type:'scan'})).type,'scan');assert.equal((await c.sendQuery({type:'adapters'})).type,'adapters');clean(await c.close());
});
test('live selected identity changes fail even after verified start',async t=>{
 const f=await tcp(t,s=>{s.write(line(state()));setTimeout(()=>s.write(line(state({glove:'rh'}))),40);}),c=await open(t,f.options);await c.read();await assert.rejects(c.read(),{code:'identity'});clean(await c.close());
});
test('module reservation covers MAC case/IPv4-mapped aliases until actual worker exit',async t=>{
 const f=await tcp(t,s=>s.write(line(state()))),c=await open(t,f.options);
 await assert.rejects(connectSenso({...f.options,remote:{...f.options.remote,address:'::ffff:127.0.0.1'},selection:{...selection,mac:mac.toUpperCase()}}),{code:'busy'});clean(await c.close());const next=await open(t,f.options);clean(await next.close());
});
test('pre-abort never opens;operation abort shuts down the whole connection',async t=>{
 const f=await tcp(t,s=>s.write(line(state()))),abort=new AbortController();abort.abort();await assert.rejects(connectSenso({...f.options,signal:abort.signal}),{code:'aborted'});
 const c=await open(t,f.options);await c.read();const controller=new AbortController(),read=c.read(controller.signal),checked=assert.rejects(read,{code:'aborted'});controller.abort();await checked;clean(await c.close());
});
test('iterator break closes the selected socket/worker',async t=>{
 const f=await tcp(t,s=>s.write(line(state()))),c=await open(t,f.options);for await(const r of c){assert.equal(r.frame.kind,'state');break;}assert.equal(c.closed,true);clean(await c.closedPromise);
});
test('UDP explicit ping registers ephemeral local peer and remains active while application read is held',async t=>{
 const f=await udp(t,(s,b,p)=>{if(JSON.parse(b).type==='ping')s.send(JSON.stringify(state()),p.port,p.address);}),c=await open(t,f.options);
 await delay(140);const status=await c.inspect();assert.ok(status.keepalives>=3);assert.ok(status.queuedReadings>=3);assert.ok(c.endpoint.local.port>0);assert.ok(f.packets.every(p=>JSON.parse(p).type==='ping'));
 const r=await c.read();assert.equal(r.frame.kind,'state');assert.equal(r.scope,'device');assert.equal(typeof r.decodedMonotonicNs,'bigint');clean(await c.close());
});
test('UDP rejects other peer ports and filters other device MACs',async t=>{
 let peer;const f=await udp(t,(s,b,p)=>{peer=p;s.send(JSON.stringify(state()),p.port,p.address);}),c=await open(t,{...f.options,keepalive:{intervalMs:1000}});await c.read();
 const stranger=createSocket('udp4');t.after(()=>new Promise(r=>stranger.close(r)));stranger.send(JSON.stringify(state()),peer.port,peer.address);f.socket.send(JSON.stringify(state({src:'00:00:00:00:00:01'})),peer.port,peer.address);await delay(40);const status=await c.inspect();assert.ok(status.udp.rejectedPeers>=1);assert.equal(status.foreignDevices,1);assert.equal(status.queuedReadings,0);clean(await c.close());
});
test('UDP unpausable selected queue overflow closes;no silent eviction',async t=>{
 let peer;const f=await udp(t,(s,b,p)=>{peer=p;s.send(JSON.stringify(state()),p.port,p.address);}),c=await open(t,{...f.options,keepalive:{intervalMs:1000},maxQueuedReadings:1});
 f.socket.send(JSON.stringify(state({frames_rx:2})),peer.port,peer.address);const r=await c.closedPromise;assert.equal(r.reason,'capacity');clean(r);
});
test('UDP malformed datagrams cannot be concatenated or decoded as partial stream records',async t=>{
 let peer;const f=await udp(t,(s,b,p)=>{peer=p;s.send(JSON.stringify(state()),p.port,p.address);}),c=await open(t,{...f.options,keepalive:{intervalMs:1000}});await c.read();f.socket.send('{"type":',peer.port,peer.address);const r=await c.closedPromise;assert.equal(r.reason,'format');clean(r);
});
test('UDP oversized datagrams fail the native packet cap before JSON decode',async t=>{
 let peer;const f=await udp(t,(s,b,p)=>{peer=p;s.send(JSON.stringify(state()),p.port,p.address);}),c=await open(t,{...f.options,keepalive:{intervalMs:1000},maxFrameBytes:256});await c.read();f.socket.send(Buffer.alloc(257,32),peer.port,peer.address);const r=await c.closedPromise;assert.equal(r.reason,'capacity');clean(r);
});
test('first selected frame must fit the queue before verified readiness is announced',async t=>{
 const f=await tcp(t,s=>s.write(line(state())));let error;await assert.rejects(connectSenso({...f.options,maxQueuedWireBytes:32}),e=>{error=e;return e.code==='capacity';});clean(error.closeResult);assert.equal(error.closeResult.stats.verified,false);
});
test('passive fixed-port UDP does not write ping or setup without explicit opt-in',async t=>{
 const unused=createSocket('udp4');await new Promise(r=>unused.bind(0,'127.0.0.1',r));const localPort=unused.address().port;await new Promise(r=>unused.close(r));const f=await udp(t);const options={...f.options,local:{address:'127.0.0.1',port:localPort}};delete options.keepalive;
 const opening=connectSenso(options),timer=setInterval(()=>f.socket.send(JSON.stringify(state()),localPort,'127.0.0.1'),20);let c;
 try{c=await opening;t.after(()=>c.close());await c.read();assert.equal(f.packets.length,0);assert.equal((await c.inspect()).keepalives,0);}finally{clearInterval(timer);if(c)clean(await c.close());}
});
test('pre-start lifetime abort cancels waiting identity and closes the acquired socket',async t=>{
 const f=await tcp(t,()=>{}),controller=new AbortController(),opening=connectSenso({...f.options,signal:controller.signal});await until(()=>f.peers.size===1);controller.abort();let error;await assert.rejects(opening,e=>{error=e;return e.code==='aborted';});clean(error.closeResult);
});
test('driver TCP pose/gesture route stays separate and exposes no DK3 query operation',async t=>{
 const pose={src:mac,type:'position',name:'Senso driver',data:{type:'lh',palm:{pos:[0,0,0],quat:[1,0,0,0]},fingers:Array.from({length:5},()=>({ang:[0,0]}))}},gesture={src:mac,type:'gesture',data:{hand:'lh',name:'pinch_start',fingers:[0,1]}};
 const f=await tcp(t,s=>s.write(line(pose)+line(gesture))),c=await open(t,{...f.options,protocol:'driver',selection:{mac,hand:'lh'}});assert.equal((await c.read()).frame.kind,'position');assert.equal((await c.read()).frame.kind,'gesture');await assert.rejects(c.sendQuery({type:'ping'}),{code:'unsupported'});clean(await c.close());
});
