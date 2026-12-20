import test from"node:test";import assert from"node:assert/strict";
import{createViatomPc80,viatomPc80Device,viatomPc80Gatt,encodeViatomPc80Time,ViatomError}from"../dist/local/viatom.js";
import{createHealthApi}from"../dist/api/index.js";
import{pc80native,pc80nativeGatt,nativeCalendar,nativeInfo}from"./fixtures/viatom-pc80-native.mjs";
import{pc80continuous,pc80transfer}from"./fixtures/viatom-pc80.mjs";
const tick=()=>new Promise(resolve=>setTimeout(resolve,0)),code=c=>e=>e instanceof ViatomError&&e.code===c;
test("PC80 native setup reads exact INFO only and waits for verified transfer serial before ACKs",async()=>{
 const f=pc80native({sendTransfer:false}),c=createViatomPc80(f.options);await c.ready;
 assert.deepEqual(f.state.commands.map(r=>r.command),[17]);assert.deepEqual(f.state.commands[0].payload,new Uint8Array(6));
 assert.equal(c.nativeMetadata().infoVerified,true);assert.equal(c.nativeMetadata().serialVerified,false);
 f.emit(85,pc80transfer());await tick();assert.equal(c.nativeMetadata().serialVerified,true);
 assert.deepEqual(f.state.commands.at(-1).payload,Uint8Array.of(0));assert.equal(c.nativeStats().transferAcks,1);
 assert.equal(c.nativeMetadata().nativeAckOwner,"health-codec");assert.equal((await c.close()).nativeAcquisitionStopped,false);
});
test("PC80 native continuous ACK follows payload validation and bounded admission,not waveform transformation",async()=>{
 const f=pc80native(),c=createViatomPc80(f.options);await c.ready;await tick();f.emit(170,pc80continuous());await tick();
 const ack=f.state.commands.find(r=>r.command===170);assert.deepEqual(ack.payload,Uint8Array.of(255,0));
 assert.equal(c.nativeStats().dataAcks,1);assert.equal(c.nativeStats().bufferedFrames,3);
 const values=[];for(let i=0;i<3;i++)values.push(await c.read(new AbortController().signal));assert.equal(values.at(-1).bytes[1],170);await c.close();
});
test("PC80 native continuous end is preserved without an invented data ACK",async()=>{
 const f=pc80native(),c=createViatomPc80(f.options);await c.ready;await tick();f.emit(170,Uint8Array.of(4));await tick();
 assert.equal(f.state.commands.filter(r=>r.command===170).length,0);assert.equal(c.nativeStats().bufferedFrames,3);await c.close();
});
test("PC80 native INFO,serial,model and filter pins reject mismatches before transfer acceptance",async()=>{
 const bad=pc80native({info:Uint8Array.of(9,2,3,4,0x12,0x34)}),a=createViatomPc80(bad.options);await assert.rejects(a.ready,code("ownership"));await a.close();assert.equal(bad.state.commands.length,1);
 for(const change of [b=>b[2]^=1,b=>b[0]^=1,b=>b[1]^=128]){const f=pc80native({sendTransfer:false}),c=createViatomPc80(f.options);await c.ready;const transfer=pc80transfer();change(transfer);f.emit(85,transfer);await c.close();
  assert.equal(f.state.commands.filter(r=>r.command===85).length,0);assert.equal(c.nativeMetadata().failureCode,"ownership");}
});
test("PC80 native rejects stored recording requests with REJ and never accepts opaque file bytes as live",async()=>{
 const f=pc80native({sendTransfer:false}),c=createViatomPc80(f.options);await c.ready;f.emit(85,pc80transfer(1));await tick();
 assert.deepEqual(f.state.commands.at(-1).payload,Uint8Array.of(2));assert.equal(c.nativeStats().rejectedTransfers,1);assert.equal(c.nativeMetadata().failureCode,"unsupported");await c.close();
});
test("PC80 native pre-transfer waveform and malformed continuous payload never get ACKed",async()=>{
 for(const transferred of [false,true]){const f=pc80native({sendTransfer:transferred}),c=createViatomPc80(f.options);await c.ready;await tick();f.emit(170,transferred?new Uint8Array(53):pc80continuous());await c.close();
  assert.equal(f.state.commands.some(r=>r.command===170),false);assert.equal(c.nativeMetadata().failureCode,transferred?"format":"ownership");}
});
test("PC80 native binary time encoder preserves documented order and validates civil calendar/weekday",()=>{
 assert.deepEqual(encodeViatomPc80Time(nativeCalendar),Uint8Array.of(56,34,12,28,10,0xea,7,4));
 for(const patch of [{day:31,month:2},{weekday:1},{second:60},{year:0}])assert.throws(()=>encodeViatomPc80Time({...nativeCalendar,...patch}),code("input"));
 assert.deepEqual(encodeViatomPc80Time({year:2024,month:2,day:29,hour:0,minute:0,second:0,weekday:5}),Uint8Array.of(0,0,0,29,2,0xe8,7,5));
});
test("PC80 native clock requests require explicit handler and cannot write before both pins",async()=>{
 const f=pc80native(),c=createViatomPc80(f.options);await c.ready;await tick();f.emit(51,new Uint8Array());await c.close();
 assert.equal(f.state.commands.some(r=>r.command===51),false);assert.equal(c.nativeMetadata().failureCode,"access-required");
 const g=pc80native({sendTransfer:false}),d=createViatomPc80({...g.options,timeSync:()=>nativeCalendar});await d.ready;
 await assert.rejects(d.syncTime(nativeCalendar),code("ownership"));assert.equal(g.state.commands.some(r=>r.command===51),false);await d.close();
});
test("PC80 native explicit and device-requested clock writes report transport acknowledgement only",async()=>{
 const f=pc80native(),c=createViatomPc80({...f.options,timeSync:()=>nativeCalendar});await c.ready;await tick();
 const receipt=await c.syncTime(nativeCalendar);assert.equal(receipt.acknowledgement,"transport-write-only");assert.deepEqual(f.state.commands.at(-1).payload,encodeViatomPc80Time(nativeCalendar));
 f.emit(51,new Uint8Array());await tick();await tick();assert.equal(c.nativeStats().timeWrites,2);assert.equal(c.nativeMetadata().failureCode,null);await c.close();
});
test("PC80 native explicit heartbeat uses FF00 and preserves native quarter battery status",async()=>{
 const f=pc80native(),c=createViatomPc80(f.options);await c.ready;const battery=await c.sendHeartbeat();
 assert.equal(battery.levelRaw,2);assert.deepEqual(f.state.commands.find(r=>r.command===255).payload,Uint8Array.of(0));assert.equal(c.nativeStats().heartbeatWrites,1);await c.close();
});
test("PC80 optional one-second heartbeat starts after transfer verification and is cleared on close",async()=>{
 const f=pc80native({sendTransfer:false}),c=createViatomPc80({...f.options,heartbeatMs:1000});await c.ready;
 assert.equal(c.nativeMetadata().heartbeatEnabled,false);f.emit(85,pc80transfer());await tick();assert.equal(c.nativeMetadata().heartbeatEnabled,true);
 await new Promise(resolve=>setTimeout(resolve,1100));assert.ok(c.nativeStats().heartbeatWrites>=1);await c.close();assert.equal(c.nativeMetadata().heartbeatEnabled,false);
});
test("PC80 native serializes fragmented complete commands and one pending response transaction",async()=>{
 const f=pc80native({maxWriteBytes:1}),c=createViatomPc80(f.options);await c.ready;const a=c.sendHeartbeat(),b=c.getInfo();await assert.rejects(b,code("busy"));await a;
 assert.ok(f.state.writes.every(b=>b.length===1));assert.ok(f.state.commands.every(r=>r.raw.length===r.payload.length+4));await c.close();
});
test("PC80 native buffer overflow closes before acknowledging the unretained packet",async()=>{
 const f=pc80native(),c=createViatomPc80({...f.options,maxBufferedFrames:2});await c.ready;await tick();f.emit(170,pc80continuous());await c.close();
 assert.equal(c.nativeMetadata().failureCode,"capacity");assert.equal(f.state.commands.some(r=>r.command===170),false);assert.equal(c.nativeStats().discardedFrames,2);
});
test("PC80 native deadlines and corrupt replies close without native retries",async()=>{
 const f=pc80native({holdInfo:true}),c=createViatomPc80({...f.options,timeoutMs:5});await assert.rejects(c.ready,code("deadline"));await c.close();assert.equal(f.state.commands.length,1);
 const g=pc80native({replyHeartbeat:false}),d=createViatomPc80({...g.options,timeoutMs:5});await d.ready;await assert.rejects(d.sendHeartbeat(),code("deadline"));await d.close();assert.equal(d.nativeStats().heartbeatWrites,1);
});
test("PC80 native common factory reuses canonical getters,stream end and exact native .api tools",async()=>{
 const f=pc80native({live:true}),d=createHealthApi({d:viatomPc80Device({ecg:true,heartRate:true,events:true,profile:true},f.options)}).device("d");await d.start({});
 assert.equal((await d.getProfile()).data.profile.nativeAckOwner,"health-codec");assert.equal(d.api.connection().nativeMetadata().infoVerified,true);
 const rows=[];for await(const r of d.stream("ecg"))rows.push(r);assert.equal(rows.length,2);assert.equal(rows[0].data.ecg.rawWords[0],65535);
 assert.equal((await d.getProfile()).data.profile.nativeSession.serialVerified,true);assert.ok(d.api.connection().nativeStats().dataAcks>=1);await d.disconnect();assert.equal(f.state.closes,1);
});
test("PC80 granted Web Bluetooth/Capacitor-compatible native path uses exact FFF0/FFF2/FFF1 UUIDs",async()=>{
 const f=pc80nativeGatt(viatomPc80Gatt),c=createViatomPc80(f.options);await c.ready;assert.deepEqual(f.requested,[viatomPc80Gatt.service,viatomPc80Gatt.command,viatomPc80Gatt.response]);
 assert.equal(c.nativeMetadata().info.serial,null);assert.equal((await c.close()).linkClosed,true);assert.equal(f.device.gatt.connected,false);
});
test("PC80 native pin snapshots and invalid options are checked before opening transport",async()=>{
 const f=pc80native();for(const patch of [{expectedInfoBytes:new Uint8Array(7)},{expectedSerialBytes:new Uint8Array(11)},{heartbeatMs:500},{expectedDeviceType:256}])assert.throws(()=>createViatomPc80({...f.options,...patch}),e=>e instanceof ViatomError&&["input","capacity"].includes(e.code));
 assert.equal(f.state.writes.length,0);const def=viatomPc80Device({profile:true},f.options);f.options.expectedInfoBytes.fill(9);f.options.expectedSerialBytes.fill(9);
 const d=createHealthApi({d:def}).device("d");await d.start({});assert.deepEqual((await d.getProfile()).data.profile.info.raw,nativeInfo);await d.disconnect();
});
test("PC80 native shared link ownership and stable reentrant close never steal an active link",async()=>{
 const f=pc80native(),a=createViatomPc80(f.options);await a.ready;const b=createViatomPc80(f.options);await assert.rejects(b.ready,code("ownership"));await b.close();assert.equal(f.state.closes,0);
 const old=f.link.close;f.link.close=async()=>{assert.equal(a.close(),first);return old();};const first=a.close();assert.equal(a.close(),first);assert.equal((await first).forced,false);assert.equal(f.state.closes,1);
});
test("PC80 native cancellation closes a late provider and reports uncertain native close",async()=>{
 const f=pc80native();let finish;const abort=new AbortController(),c=createViatomPc80({...f.options,signal:abort.signal,closeTimeoutMs:5,openLink:()=>new Promise(resolve=>finish=resolve)});
 await tick();abort.abort();await assert.rejects(c.ready);const closed=await c.close();assert.equal(closed.forced,true);finish(f.link);await tick();await tick();assert.equal(f.state.closes,1);
 const g=pc80native({closeForced:true}),d=createViatomPc80(g.options);await d.ready;assert.equal((await d.close()).forced,true);
});
