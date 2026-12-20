import test from 'node:test';import assert from 'node:assert/strict';
import{openHidPort,openUsbPort,BytePortError}from'../dist/local/ports.js';
import{encodeAntFrame,createAntFrameDecoder,AntFrameError}from'../dist/local/ant.js';
import{createDeviceWorkerRuntime}from'../dist/local/devices/worker.js';
const pause=()=>{let resolve;const promise=new Promise(r=>resolve=r);return{promise,resolve};};
const tick=()=>new Promise(r=>setTimeout(r,5));
class Hid extends EventTarget{
  opened=false;sent=[];closes=0;async open(){this.opened=true;}async close(){this.opened=false;this.closes++;}async sendReport(id,data){this.sent.push({id,data});}
  report(bytes,id=0){const event=new Event('inputreport');Object.assign(event,{data:bytes instanceof DataView?bytes:new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),reportId:id});this.dispatchEvent(event);}
}
class Usb{
  opened=false;configuration=null;calls=[];next=Uint8Array.of(1,0,255);async open(){this.opened=true;this.calls.push('open');}async close(){this.opened=false;this.calls.push('close');}async selectConfiguration(value){this.configuration={configurationValue:value};this.calls.push(['config',value]);}async claimInterface(n){this.calls.push(['claim',n]);}async selectAlternateInterface(n,a){this.calls.push(['alternate',n,a]);}
  async transferIn(endpoint,n){this.calls.push(['in',endpoint,n]);const b=this.next;return{status:'ok',data:new DataView(b.buffer,b.byteOffset,b.byteLength)};}
  async transferOut(endpoint,data){this.calls.push(['out',endpoint,[...data]]);return{status:'ok',bytesWritten:data.length};}
}
const usbOptions={configurationValue:1,interfaceNumber:2,inputEndpoint:5,outputEndpoint:6,readLength:64};
const rejects=(promise,code)=>assert.rejects(promise,e=>e instanceof BytePortError&&e.code===code);
test('HID captures sliced owned reports and keeps the report ID separate from payload',async()=>{
  const d=new Hid(),p=openHidPort(d);await p.ready;const bytes=Uint8Array.of(99,1,0,2,99);d.report(new DataView(bytes.buffer,1,3),7);bytes.fill(9);const report=await p.read();assert.deepEqual([...report.bytes],[1,0,2]);assert.equal(report.reportId,7);assert.equal(report.transport,'hid');assert.ok(Number.isSafeInteger(report.receivedTimeMs));assert.deepEqual(await p.close(),{forced:false});assert.equal(d.opened,false);
});
test('HID pending reads do not spin and reject concurrent readers; writes snapshot input before native awaits',async()=>{
  const d=new Hid(),p=openHidPort(d);await p.ready;const read=p.read();await rejects(p.read(),'busy');await tick();d.report(Uint8Array.of(0));assert.equal((await read).bytes[0],0);
  const bytes=Uint8Array.of(1,2);const written=p.write(bytes,{reportId:1});bytes.fill(9);await written;assert.deepEqual([...d.sent[0].data],[1,2]);await p.close();
});
test('HID overflow closes visibly without silently evicting history',async()=>{
  const d=new Hid(),p=openHidPort(d,{maxQueuedReports:1});await p.ready;d.report(Uint8Array.of(1));d.report(Uint8Array.of(2));assert.equal(p.closed,true);await rejects(p.read(),'capacity');await p.close();
});
test('HID abort closes an idle wait and releases its exact physical lease',async()=>{
  const d=new Hid(),controller=new AbortController(),p=openHidPort(d,{signal:controller.signal});await p.ready;assert.throws(()=>openHidPort(d),e=>e.code==='ownership');const read=p.read();controller.abort();await rejects(read,'aborted');await p.close();const again=openHidPort(d);await again.ready;await again.close();
});
test('HID report deadline cancels the pending native wait and ends the session',async()=>{
  const d=new Hid(),p=openHidPort(d,{timeoutMs:10});await p.ready;await rejects(p.read(),'deadline');assert.equal(p.closed,true);assert.deepEqual(await p.close(),{forced:false});
});
test('HID feature reports preserve exact native bytes and share bounded output control ownership',async()=>{
  const d=new Hid(),native=Uint8Array.of(1,0,255),gate=pause();d.receiveFeatureReport=async()=>{await gate.promise;return new DataView(native.buffer);};d.sendFeatureReport=async(id,data)=>d.sent.push({id,data});const p=openHidPort(d);await p.ready;const read=p.readFeature(1);await rejects(p.writeFeature(Uint8Array.of(2),{reportId:2}),'busy');gate.resolve();const bytes=await read;native.fill(9);assert.deepEqual([...bytes],[1,0,255]);await p.writeFeature(Uint8Array.of(0),{reportId:3});assert.equal(d.sent[0].id,3);await p.close();
});
test('USB negotiates only explicit configuration/interface/alternate and pulls a single transfer on demand',async()=>{
  const d=new Usb(),config={...usbOptions,alternateSetting:1},p=openUsbPort(d,config);config.inputEndpoint=9;await p.ready;assert.deepEqual(d.calls,['open',['config',1],['claim',2],['alternate',2,1]]);await tick();assert.equal(d.calls.length,4);const r=await p.read();assert.deepEqual([...r.bytes],[1,0,255]);assert.deepEqual(d.calls.at(-1),['in',5,64]);await p.write(Uint8Array.of(0,2));assert.deepEqual(d.calls.at(-1),['out',6,[0,2]]);await p.close();
});
test('USB preserves sliced bytes and rejects stalled/partial transfers instead of treating them as samples',async()=>{
  const d=new Usb(),all=Uint8Array.of(9,0,1,9);d.next=all.subarray(1,3);const p=openUsbPort(d,usbOptions);await p.ready;const r=await p.read();all.fill(8);assert.deepEqual([...r.bytes],[0,1]);d.transferOut=async()=>({status:'ok',bytesWritten:1});await rejects(p.write(Uint8Array.of(1,2)),'transport');await p.close();
  const d2=new Usb();d2.transferIn=async()=>({status:'stall'});const p2=openUsbPort(d2,usbOptions);await p2.ready;await rejects(p2.read(),'transport');await p2.close();
});
test('USB opening cancellation closes a late handle and holds ownership until native acknowledgement',async()=>{
  const gate=pause(),d=new Usb();d.open=async()=>{await gate.promise;d.opened=true;};const controller=new AbortController(),p=openUsbPort(d,{...usbOptions,signal:controller.signal,closeTimeoutMs:10});await tick();controller.abort();await rejects(p.ready,'aborted');assert.deepEqual(await p.close(),{forced:true});assert.throws(()=>openUsbPort(d,usbOptions),e=>e.code==='ownership');gate.resolve();await tick();await tick();assert.equal(d.opened,false);const again=openUsbPort(d,usbOptions);await again.ready;await again.close();
});
test('USB lifetime abort rejects user read immediately while an uninterruptible transfer stays quarantined',async()=>{
  const d=new Usb(),gate=pause(),controller=new AbortController();d.transferIn=async()=>{await gate.promise;return{status:'ok',data:new DataView(new ArrayBuffer(0))};};const p=openUsbPort(d,{...usbOptions,signal:controller.signal,closeTimeoutMs:10});await p.ready;const read=p.read();await tick();controller.abort();await rejects(read,'aborted');assert.deepEqual(await p.close(),{forced:true});assert.throws(()=>openUsbPort(d,usbOptions),e=>e.code==='ownership');gate.resolve();await tick();await tick();const again=openUsbPort(d,usbOptions);await again.ready;await again.close();
});
test('USB read and output concurrency are bounded and arbitrary native error strings never escape',async()=>{
  const d=new Usb(),gate=pause();d.transferIn=()=>gate.promise;const p=openUsbPort(d,usbOptions);await p.ready;const read=p.read();await rejects(p.read(),'busy');gate.resolve({status:'babble'});await rejects(read,'transport');await p.close();
  const d2=new Usb();d2.open=async()=>{throw new Error('secret device log');};const p2=openUsbPort(d2,usbOptions);await assert.rejects(p2.ready,e=>e.code==='transport'&&!e.message.includes('secret'));await p2.close();
});
test('pre-aborted and invalid configurations open no device and invalid reports close safely',async()=>{
  const d=new Usb();assert.throws(()=>openUsbPort(d,{...usbOptions,inputEndpoint:0}),BytePortError);assert.throws(()=>openUsbPort(d,{...usbOptions,signal:AbortSignal.abort()}),e=>e.code==='aborted');assert.deepEqual(d.calls,[]);const h=new Hid(),p=openHidPort(h,{maxPacketBytes:1});await p.ready;h.report(Uint8Array.of(1,2));await rejects(p.read(),'capacity');await p.close();
});
test('ANT reset wire vector and every split preserve framed payload and checksums',()=>{
  const frame=encodeAntFrame(0x4a,Uint8Array.of(0));assert.deepEqual([...frame],[0xa4,1,0x4a,0,0xef]);for(let split=0;split<=frame.length;split++){const decoder=createAntFrameDecoder(),out=[];decoder.feed(frame.subarray(0,split),f=>out.push(f));decoder.feed(frame.subarray(split),f=>out.push(f));decoder.finish();assert.equal(out.length,1);assert.equal(out[0].messageId,0x4a);assert.deepEqual([...out[0].payload],[0]);}
});
test('ANT embedded sync bytes,maximum payload,checksum errors and unfinished frames stay explicit',()=>{
  const frame=encodeAntFrame(0x4e,new Uint8Array(255).fill(0xa4)),decoder=createAntFrameDecoder(),out=[];decoder.feed(frame,f=>out.push(f));assert.equal(out[0].payload.length,255);const bad=frame.slice();bad[5]^=1;assert.throws(()=>decoder.feed(bad,()=>{}),e=>e instanceof AntFrameError&&e.code==='checksum');decoder.feed(frame.subarray(0,3),()=>{});assert.throws(()=>decoder.finish(),e=>e.code==='truncated');decoder.reset();assert.equal(decoder.pendingBytes,0);assert.throws(()=>decoder.feed(Uint8Array.of(0),()=>{}),e=>e.code==='sync');
});
test('RFCOMM uses an exact authorized service in the existing acquisition/framing worker',async()=>{
  const service='00001101-0000-1000-8000-00805f9b34fb',messages=[];let closed=0,cancelled=0;
  const port={getInfo:()=>({bluetoothServiceClassId:service}),open:async()=>{},close:async()=>{closed++;},readable:new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('0|1|2\n'));},cancel(){cancelled++;}}),writable:new WritableStream()};
  const runtime=createDeviceWorkerRuntime({getPorts:async()=>[port],post:m=>messages.push(m)});await runtime.handle({type:'init',id:1,profile:'hegduino',streams:['serial']});await runtime.handle({type:'serial-open',id:2,bluetoothServiceClassId:service});await tick();const packet=messages.find(m=>m.type==='packets').packets[0];assert.equal(packet.samples.red[0],0);assert.equal(packet.samples.infrared[0],1);await runtime.handle({type:'close',id:3});assert.equal(closed,1);assert.equal(cancelled,1);
});
test('RFCOMM ambiguous or mixed USB/Bluetooth identifiers never open a guessed device',async()=>{
  const service='00001101-0000-1000-8000-00805f9b34fb';let opens=0;
  for(const mixed of [false,true]){const messages=[],port={getInfo:()=>({bluetoothServiceClassId:service}),open:async()=>{opens++;},close:async()=>{},readable:null,writable:null};const runtime=createDeviceWorkerRuntime({getPorts:async()=>[port,port],post:m=>messages.push(m)});await runtime.handle({type:'init',id:1,profile:'hegduino',streams:['serial']});await runtime.handle({type:'serial-open',id:2,bluetoothServiceClassId:service,...(mixed?{usbVendorId:1,usbProductId:2}:{})});assert.ok(messages.some(m=>m.error));}assert.equal(opens,0);
});
test('HID passive readTimeout null does not remove native open/write deadlines or cancellation',async()=>{
 const d=new Hid(),a=new AbortController(),p=openHidPort(d,{timeoutMs:10,readTimeoutMs:null,signal:a.signal});await p.ready;const read=p.read();await new Promise(r=>setTimeout(r,30));assert.equal(p.closed,false);a.abort();await rejects(read,'aborted');await p.close();assert.equal(p.error.code,'aborted');
});
test('HID fault observer can reenter close without duplicate native closes or losing the original fault',async()=>{
 const d=new Hid();let p,receipt,seen;p=openHidPort(d,{maxQueuedReports:1,onError:e=>{seen=e.code;receipt=p.close();}});await p.ready;d.report(Uint8Array.of(1));d.report(Uint8Array.of(2));assert.equal(seen,'capacity');assert.equal(p.error.code,'capacity');assert.deepEqual(await receipt,{forced:false});assert.equal(d.closes,1);const again=openHidPort(d);await again.ready;await again.close();
});
