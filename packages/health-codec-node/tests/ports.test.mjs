import test from'node:test';import assert from'node:assert/strict';import{createServer}from'node:net';import{once}from'node:events';
import{openTcpPort}from'health-codec-node/ports';import{BytePortError}from'health-codec/local/ports';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function server(){let peer;const listener=createServer(socket=>{peer=socket;socket.on('error',()=>{});});listener.listen(0,'127.0.0.1');await once(listener,'listening');return{listener,get peer(){return peer;},port:listener.address().port,async close(){peer?.destroy();await new Promise(r=>listener.close(r));}};}
test('real TCP source retains owned bytes and bounds packet sizes without device-clock inference',async()=>{
  const s=await server(),p=openTcpPort({host:'127.0.0.1',port:s.port,maxPacketBytes:3});try{await p.ready;s.peer.write(Uint8Array.of(0,1,2,3,4));const a=await p.read(),b=await p.read();assert.deepEqual([...a.bytes,...b.bytes],[0,1,2,3,4]);assert.equal(a.transport,'tcp');assert.ok(Number.isSafeInteger(a.receivedTimeMs));assert.equal(a.bytes.length,3);assert.equal(b.bytes.length,2);}finally{await p.close();await s.close();}
});
test('TCP write input snapshots and a pending read cannot queue overlapping consumers',async()=>{
  const s=await server(),p=openTcpPort({host:'127.0.0.1',port:s.port});try{await p.ready;const read=p.read();await assert.rejects(p.read(),e=>e.code==='busy');s.peer.write(Uint8Array.of(1));await read;const received=once(s.peer,'data'),bytes=Uint8Array.of(1,0,2),write=p.write(bytes);bytes.fill(9);await write;assert.deepEqual([...(await received)[0]],[1,0,2]);}finally{await p.close();await s.close();}
});
test('TCP lifetime abort immediately ends a stalled reader and closes the socket',async()=>{
  const s=await server(),controller=new AbortController(),p=openTcpPort({host:'127.0.0.1',port:s.port,signal:controller.signal});try{await p.ready;const read=p.read();controller.abort();await assert.rejects(read,e=>e.code==='aborted');assert.deepEqual(await p.close(),{forced:false});assert.equal(p.closed,true);}finally{await p.close();await s.close();}
});
test('TCP EOF drains complete buffered bytes and then reports closure without fabricating empty samples',async()=>{
  const s=await server(),p=openTcpPort({host:'127.0.0.1',port:s.port});try{await p.ready;s.peer.end(Uint8Array.of(0,255));assert.deepEqual([...(await p.read()).bytes],[0,255]);await assert.rejects(p.read(),e=>e.code==='closed');}finally{await p.close();await s.close();}
});
test('TCP demand timeout is bounded and transport errors are sanitized',async()=>{
  const s=await server(),p=openTcpPort({host:'127.0.0.1',port:s.port,timeoutMs:30});try{await p.ready;await assert.rejects(p.read(),e=>e instanceof BytePortError&&e.code==='deadline');await p.close();}finally{await p.close();await s.close();}
});
test('TCP requires an explicit IP and rejects pre-aborted connection before opening',()=>{
  for(const host of ['https://secret.invalid','localhost',''])assert.throws(()=>openTcpPort({host,port:1}),e=>e.code==='input');assert.throws(()=>openTcpPort({host:'127.0.0.1',port:1,signal:AbortSignal.abort()}),e=>e.code==='aborted');
});
test('an explicitly idle TCP read has no deadline timer while cancellation and normal delivery remain live',async()=>{
  const s=await server(),p=openTcpPort({host:'127.0.0.1',port:s.port,timeoutMs:20,readTimeoutMs:null});try{await p.ready;let settled=false;const read=p.read().finally(()=>settled=true);await wait(50);assert.equal(settled,false);s.peer.write(Uint8Array.of(7));assert.deepEqual([...(await read).bytes],[7]);const life=new AbortController(),pending=p.read({signal:life.signal});life.abort();await assert.rejects(pending,e=>e.code==='aborted');assert.equal(p.closed,true);}finally{await p.close();await s.close();}
});
test('TCP read deadlines can be narrowed independently and invalid values cannot open a socket',async()=>{
  for(const readTimeoutMs of [0,-1,NaN,300001])assert.throws(()=>openTcpPort({host:'127.0.0.1',port:1,readTimeoutMs}),e=>e.code==='input');
  const s=await server(),p=openTcpPort({host:'127.0.0.1',port:s.port,timeoutMs:1000,readTimeoutMs:15});try{await p.ready;await assert.rejects(p.read(),e=>e.code==='deadline');}finally{await p.close();await s.close();}
});
