import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {readFile} from 'node:fs/promises';
import {createHealthApi} from '../dist/api/index.js';
import {createCapacitorBluetooth} from '../dist/local/capacitor.js';
import {connectMovesense,openMovesenseBle,movesenseDevice,movesenseStreams,movesenseResources,movesenseResource,decodeMovesenseValue,decodeMovesenseHello,movesenseReadingToSignalBlock,movesenseUuids} from '../dist/local/movesense.js';
const source={targetUserId:'fixture-user',connectionId:'fixture-session',deviceId:'fixture-device',transport:'synthetic-gatt'};
const tick=()=>new Promise(r=>setTimeout(r,0));
const hello=serial=>Uint8Array.of(1,...new TextEncoder().encode([serial,'Movesense','DFU','App','2.3.2','sdk-extra',''].join('\0')));
const reply=(ref,body=[],status=200)=>Uint8Array.of(1,ref,status&255,status>>8,...body);
const sample=(timestamp,values,floats=false)=>{const b=new Uint8Array(4+4*values.length),v=new DataView(b.buffer);v.setUint32(0,timestamp,true);values.forEach((n,i)=>floats?v.setFloat32(4+4*i,n,true):v.setInt32(4+4*i,n,true));return b;};
function fake(config={}){
  let receive,fail,closed=false,closes=0;const writes=[];
  const link={ready:Promise.resolve(),get closed(){return closed;},maxWriteBytes:config.maxWriteBytes??512,
    async write(bytes){writes.push([...bytes]);if(config.write)await config.write(bytes,{send:(p)=>receive(p),error:(e)=>fail(e)});else if(bytes[0]===0)receive(Uint8Array.of(1,bytes[1],...hello(config.serial??'SERIAL123')));else receive(reply(bytes[1],config.getBody??[]));},
    async close(){closed=true;closes++;return {forced:false};},
  };
  return {link,writes,get closes(){return closes;},openLink(_signal,onPacket,onError){receive=onPacket;fail=onError;return link;},send(p){receive(p);},error(e){fail(e);}};
}
const opts=f=>({source,expectedSerial:'SERIAL123',openLink:f.openLink,onReading:()=>{}});

test('every built-in native GET schema matches independent official-YAML-derived numeric vectors',async()=>{
  const fixture=JSON.parse(await readFile(new URL('./fixtures/movesense-get.json',import.meta.url),'utf8'));
  const json=value=>JSON.stringify(value,(_k,v)=>typeof v==='bigint'?v+'n':v);
  assert.equal(fixture.vectors.length,15);for(const vector of fixture.vectors)assert.equal(json(movesenseResources[vector.name].decode(Uint8Array.from(Buffer.from(vector.hex,'hex')))),json(vector.expected),vector.name);
});

test('GSP numeric object-tree decoder honors view offsets, ordered arrays and exact64-bit words',()=>{
  const b=new Uint8Array(16),v=new DataView(b.buffer);v.setBigUint64(0,2n**63n+99n,true);b[8]=2;v.setInt16(9,-32768,true);v.setInt16(11,32767,true);b[13]=255;
  const decoded=decodeMovesenseValue(b.subarray(0,14),{fields:[['exact','u64'],['array',{array:'i16'}],['flag','u8']]});assert.equal(decoded.exact,2n**63n+99n);assert.deepEqual(decoded.array,[-32768,32767]);assert.equal(decoded.flag,255);
  const padded=new Uint8Array(25);padded.set(b.subarray(0,14),5);assert.equal(decodeMovesenseValue(padded.subarray(5,19),{fields:[['exact','u64'],['array',{array:'i16'}],['flag','u8']]}).flag,255);
  assert.throws(()=>decodeMovesenseValue(b,'u64'),/format/);assert.throws(()=>decodeMovesenseValue(new Uint8Array(0),'u8'),/format/);assert.throws(()=>decodeMovesenseValue(Uint8Array.of(1),{fields:[['__proto__','u8']]}),/input/);
  assert.throws(()=>decodeMovesenseValue(new Uint8Array(new SharedArrayBuffer(8)),'u64'),/input/);
});
test('modern HELLO has no status word and retains appended firmware strings; legacy or malformed formats reject',()=>{
  const h=decodeMovesenseHello(hello('S'));assert.equal(h.serialNumber,'S');assert.deepEqual(h.extraStrings,['sdk-extra']);assert.deepEqual(h.raw,hello('S'));
  assert.throws(()=>decodeMovesenseHello(new TextEncoder().encode('Hello')),/unsupported/);assert.throws(()=>decodeMovesenseHello(hello('S').subarray(0,-1)),/format/);
});
test('native generated SBEM layouts distinguish ECG counts/mV, grouped motion,HR and temperature order',()=>{
  const ecg=movesenseStreams.ecg(125,{samples:2}),raw=sample(0xffffffff,[-2147483648,2147483647]);const n=ecg.decode(raw);assert.ok(n.Samples instanceof Int32Array);assert.deepEqual([...n.Samples],[-2147483648,2147483647]);assert.equal(n.Timestamp,0xffffffff);
  const mv=movesenseStreams.ecg(250,{samples:2,unit:'mV'});assert.ok(mv.decode(sample(1,[-1.25,2.5],true)).Samples instanceof Float32Array);assert.equal(mv.path,'/Meas/ECG/250/mV');
  for(const kind of ['accelerometer','gyroscope','magnetometer','imu6','imu6m','imu9']){const stream=movesenseStreams.motion(kind,104,{samples:2}),a=new Uint8Array(stream.frameBytes),v=new DataView(a.buffer);v.setUint32(0,1000,true);for(let i=4;i<a.length;i+=4)v.setFloat32(i,(i-4)/4+.5,true);const native=stream.decode(a);assert.equal(native.Timestamp,1000);const groups=Object.keys(native).filter(k=>k.startsWith('Array'));assert.equal(groups.length,(a.length-4)/24);assert.equal(native[groups[0]][0].x,.5);if(groups.length>1)assert.equal(native[groups[1]][0].x,6.5);}
  const hr=new Uint8Array(8),hv=new DataView(hr.buffer);hv.setFloat32(0,0,true);hv.setUint16(4,812,true);hv.setUint16(6,900,true);assert.deepEqual([...movesenseStreams.heartRate({rrCount:2}).decode(hr).rrData],[812,900]);assert.equal(movesenseStreams.heartRate({rrCount:2}).decode(hr).average,0);
  const temp=new Uint8Array(8),tv=new DataView(temp.buffer);tv.setFloat32(0,309.5,true);tv.setUint32(4,1234,true);assert.deepEqual(movesenseStreams.temperature().decode(temp),{Measurement:309.5,Timestamp:1234});
  assert.throws(()=>ecg.decode(raw.subarray(1)),/format/);const nan=sample(0,[NaN],true);assert.throws(()=>movesenseStreams.ecg(125,{samples:1,unit:'mV'}).decode(nan),/format/);
});
test('native resource decoders preserve directory uint64,UTC microseconds and exact capability arrays',()=>{
  const log=new Uint8Array(17),v=new DataView(log.buffer);log[0]=1;v.setUint32(1,12,true);v.setUint32(5,123456,true);v.setBigUint64(9,2n**60n,true);assert.equal(movesenseResources.logEntries.decode(log).elements[0].Size,2n**60n);
  const t=new Uint8Array(8);new DataView(t.buffer).setBigInt64(0,-12345678901234567n,true);assert.equal(movesenseResources.utcTime.decode(t),-12345678901234567n);
  assert.equal(movesenseResources.loggerState.decode(Uint8Array.of(3)),3);
});
test('setup verifies exact physical serial, remains passive and owns/disposes the link once',async()=>{
  const f=fake(),c=await connectMovesense(opts(f));assert.equal(c.hello.serialNumber,'SERIAL123');assert.equal(c.helloResponse.raw[0],1);assert.deepEqual(c.helloResponse.payload,c.hello.raw);assert.deepEqual(f.writes.map(w=>w[0]),[0]);assert.deepEqual(await c.close(),{forced:false,unsubscribed:0,linkClosed:true});await c.close();assert.equal(f.closes,1);
  const wrong=fake({serial:'OTHER'});await assert.rejects(connectMovesense(opts(wrong)),/identity/);assert.equal(wrong.closes,1);
  await assert.rejects(connectMovesense(opts(f)),/ownership/);assert.equal(f.closes,1);
});
test('reference-scoped continuation assembly keeps interleaved subscriptions and complete raw packets separate',async()=>{
  const f=fake(),readings=[],c=await connectMovesense({...opts(f),onReading:r=>readings.push(r)}),a=await c.subscribe(movesenseStreams.ecg(125,{samples:2})),b=await c.subscribe(movesenseStreams.motion('accelerometer',13,{samples:1}));
  assert.equal(a.response.status,200);assert.deepEqual(a.response.raw,reply(a.reference));const ecg=sample(100,[-9,42]),motion=sample(200,[1,2,3],true);
  f.send(Uint8Array.of(2,a.reference,...ecg.subarray(0,6)));f.send(Uint8Array.of(2,b.reference,...motion));f.send(Uint8Array.of(3,a.reference,...ecg.subarray(6)));await tick();await tick();
  assert.deepEqual(readings.map(r=>r.path),[b.path,a.path]);assert.deepEqual([...readings[1].native.Samples],[-9,42]);assert.deepEqual(readings[1].payload,ecg);assert.equal(readings[1].packets.length,2);assert.equal(readings[1].lossDetection,'no-sequence-or-checksum');
  assert.deepEqual(await c.close(),{forced:false,unsubscribed:2,linkClosed:true});assert.equal(f.writes.filter(w=>w[0]===2).length,2);
});
test('early frames wait for subscription acknowledgment and late async decodes are fenced after unsubscribe',async()=>{
  let late;const f=fake({write(bytes,io){if(bytes[0]===0)io.send(Uint8Array.of(1,bytes[1],...hello('SERIAL123')));else if(bytes[0]===1){io.send(Uint8Array.of(2,bytes[1],7));io.send(reply(bytes[1]));}else io.send(reply(bytes[1]));}}),readings=[];
  const c=await connectMovesense({...opts(f),onReading:r=>readings.push(r)}),sub=await c.subscribe({path:'/Custom',frameBytes:1,decode:()=>new Promise(r=>late=r)});await tick();await sub.unsubscribe();late(7);await tick();assert.equal(readings.length,0);await c.close();
});
test('busy commands do not queue; raw native error status survives while typed getters reject before decoding',async()=>{
  let send,ref;const f=fake({write(b,io){if(b[0]===0)io.send(Uint8Array.of(1,b[1],...hello('SERIAL123')));else{send=io.send;ref=b[1];}}}),c=await connectMovesense(opts(f));
  const p=c.getRaw('/Test');await tick();await assert.rejects(c.getRaw('/Other'),/busy/);send(reply(ref,[9,8],404));const r=await p;assert.equal(r.status,404);assert.deepEqual([...r.payload],[9,8]);
  const p2=c.get(movesenseResource('/Test','u8'));await tick();send(reply(ref,[],403));await assert.rejects(p2,e=>e.code==='status'&&e.status===403);assert.equal(c.closed,false);await c.close();
});
test('CRC-free GSP does not silently resynchronize,complete gaps or orphan continuations',async()=>{
  for(const mode of ['orphan','overlong','replace','timeout']){const f=fake(),errors=[],c=await connectMovesense({...opts(f),fragmentTimeoutMs:10,onError:e=>errors.push(e.code)}),sub=await c.subscribe(movesenseStreams.ecg(125,{samples:2}));
    if(mode==='orphan')f.send(Uint8Array.of(3,sub.reference,1));
    else if(mode==='overlong')f.send(Uint8Array.of(2,sub.reference,...new Uint8Array(13)));
    else {f.send(Uint8Array.of(2,sub.reference,0));if(mode==='replace')f.send(Uint8Array.of(2,sub.reference,0));}
    await new Promise(r=>setTimeout(r,20));assert.equal(c.closed,true);assert.ok(errors.length);await c.close();
  }
});
test('slow callback overflow closes visibly with nonnegative bounded counters',async()=>{
  const f=fake(),errors=[],c=await connectMovesense({...opts(f),maxBufferedReadings:1,onReading:()=>new Promise(()=>{}),onError:e=>errors.push(e.code)}),sub=await c.subscribe(movesenseStreams.temperature());
  f.send(Uint8Array.of(2,sub.reference,...new Uint8Array(8)));f.send(Uint8Array.of(2,sub.reference,...new Uint8Array(8)));await tick();assert.deepEqual(errors,['capacity']);assert.equal(c.closed,true);await c.close();await tick();assert.equal(c.stats().retainedBytes,0);assert.equal(c.stats().pendingReadings,0);
});
test('all native GSP controls encode explicit commands,exact UTC and NUL-delimited logger paths',async()=>{
  const f=fake(),c=await connectMovesense(opts(f));await c.setUtcTime(2n**63n+7n);await c.setLoggerState(3);await c.setLoggerState(2);await c.setLoggerConfig(['/Meas/ECG/125','/Time/Detailed']);await c.setSystemMode(5);await c.clearLogbook();
  assert.deepEqual(f.writes.map(w=>w[0]),[0,8,9,9,6,7,5]);assert.equal(new DataView(Uint8Array.from(f.writes[1]).buffer).getBigUint64(2,true),2n**63n+7n);assert.equal(new TextDecoder().decode(Uint8Array.from(f.writes[4].slice(2))),'/Meas/ECG/125\0/Time/Detailed\0');
  assert.throws(()=>c.setUtcTime(Number.MAX_SAFE_INTEGER),/input/);await assert.rejects(c.setLoggerConfig(['/Bad?path']),/input/);await c.close();
});
function logFake(behavior){return fake({write(b,io){if(b[0]===0)io.send(Uint8Array.of(1,b[1],...hello('SERIAL123')));else if(b[0]===3){io.send(reply(b[1]));behavior(b[1],io.send);}else io.send(reply(b[1]));}});}
const logPacket=(ref,offset,body=[],type=2)=>{const b=new Uint8Array(6+body.length),v=new DataView(b.buffer);b[0]=type;b[1]=ref;v.setUint32(2,offset,true);b.set(body,6);return b;};
test('raw log transfer verifies every offset and explicit end marker while retaining SBEM bytes/packets',async()=>{
  const f=logFake((ref,send)=>{send(logPacket(ref,0,[83,66]));send(logPacket(ref,2,[69,77],3));send(logPacket(ref,4));send(logPacket(ref,4));}),c=await connectMovesense(opts(f)),r=await c.fetchLog(0x12345678);assert.equal(new TextDecoder().decode(r.bytes),'SBEM');assert.equal(r.complete,true);assert.equal(r.packets.length,3);assert.deepEqual(f.writes[1].slice(2),[120,86,52,18]);await c.close();
});
test('log holes/duplicates/limits/missing end marker fail rather than returning a successful partial file',async()=>{
  for(const mode of ['hole','duplicate','capacity','timeout']){const f=logFake((ref,send)=>{send(logPacket(ref,0,[1,2]));if(mode==='hole')send(logPacket(ref,3,[3]));if(mode==='duplicate')send(logPacket(ref,0,[1,2]));if(mode==='capacity')send(logPacket(ref,2,[3,4]));}),c=await connectMovesense(opts(f));await assert.rejects(c.fetchLog(1,{maxBytes:3,timeoutMs:15}),e=>['integrity','capacity','deadline'].includes(e.code));assert.equal(c.closed,true);await c.close();}
});
test('ATT write limits reject unsupported commands without splitting or closing a healthy link',async()=>{
  const f=fake({maxWriteBytes:20}),c=await connectMovesense(opts(f));await assert.rejects(c.setLoggerConfig(['/Meas/ECG/125','/Time/Detailed']),/capacity/);assert.equal(f.writes.length,1);assert.equal(c.closed,false);await c.close();
});
test('common getters retain exact typed native selection and unsubscribe after each read',async()=>{
  const f=fake(),def=movesenseDevice({ecg:movesenseStreams.ecg(125,{samples:2})},{source,expectedSerial:'SERIAL123',openLink:f.openLink}),board=createHealthApi({sensor:def}).device('sensor');await board.start({});const p=board.getEcg();await tick();const ref=f.writes.find(w=>w[0]===1)[1],raw=sample(10,[-5,7]);f.send(Uint8Array.of(2,ref,...raw));const r=await p;assert.equal(r.status,'ok');assert.equal(r.data.ecg,r.raw.native);assert.deepEqual([...r.data.ecg.Samples],[-5,7]);assert.equal(board.api.lastStopResult.status,200);
  const block=movesenseReadingToSignalBlock(r.raw,movesenseStreams.ecg(125,{samples:2}));assert.deepEqual([...block.channels[0].values],[-5,7]);assert.equal(block.startTimeMs,10);assert.match(block.clockId,/relative-ms/);assert.ok(r.raw.native.Samples.buffer.byteLength);await board.disconnect();
});
test('host factories pin participant/serial/link ownership before opening',async()=>{
  const f=fake(),board=createHealthApi({s:movesenseDevice({temperature:movesenseStreams.temperature()},{source,expectedSerial:'SERIAL123',openLink:f.openLink})}).device('s');await assert.rejects(board.start({expectedSerial:'OTHER'}));assert.equal(f.writes.length,0);
  const denied=createHealthApi({s:movesenseDevice({temperature:movesenseStreams.temperature()},{source,expectedSerial:'SERIAL123',openLink:f.openLink})}).device('s');await assert.rejects(denied.start({source:{...source,targetUserId:'OTHER'}}));assert.equal(f.writes.length,0);assert.throws(()=>movesenseDevice({ecg:undefined}),/input/);
  const again=createHealthApi({s:movesenseDevice({temperature:movesenseStreams.temperature()},{source,expectedSerial:'SERIAL123',openLink:f.openLink})}).device('s');await again.start({openLink:()=>{throw Error('must not use request override');}});await again.disconnect();
});

test('abort/deadline fence pending commands and late opens with owned cleanup',async()=>{
  const f=fake({write(b,io){if(b[0]===0)io.send(Uint8Array.of(1,b[1],...hello('SERIAL123')));}}),controller=new AbortController(),c=await connectMovesense({...opts(f),signal:controller.signal}),p=c.getRaw('/Test');await tick();controller.abort();await assert.rejects(p,/aborted/);await c.close();assert.equal(f.closes,1);
  let resolve;const late=fake(),opening=connectMovesense({...opts(late),timeoutMs:10,openLink:()=>new Promise(r=>resolve=r)});await assert.rejects(opening,/deadline/);resolve(late.link);await tick();assert.equal(late.closes,1);
});
test('reference IDs are never reused for late replies;exhaustion requires an explicit fresh session',async()=>{
  const f=fake(),c=await connectMovesense(opts(f));for(let i=0;i<254;i++)await c.getRaw('/Test');assert.equal(c.stats().referencesUsed,255);await assert.rejects(c.getRaw('/Test'),/capacity/);assert.equal(new Set(f.writes.map(w=>w[1])).size,255);await c.close();
});
test('log expected size and native error sentinel retain explicit integrity/status evidence',async()=>{
  const f=logFake((ref,send)=>{send(logPacket(ref,0,[1]));send(logPacket(ref,1));}),c=await connectMovesense(opts(f));await assert.rejects(c.fetchLog(1,{expectedBytes:2n}),/integrity/);await c.close();
  const e=logFake((ref,send)=>send(logPacket(ref,0xffffffff,[153,1]))),ec=await connectMovesense(opts(e));await assert.rejects(ec.fetchLog(1),error=>error.code==='status'&&error.status===409&&error.packet.length===8);await ec.close();
});
function nativeGatt(id='native-fixture'){
  class Characteristic extends EventTarget{
    value;starts=0;stops=0;writes=[];
    async startNotifications(){this.starts++;return this;}async stopNotifications(){this.stops++;return this;}
    async readValue(){return this.value;}async writeValueWithResponse(bytes){this.writes.push([...bytes]);if(bytes[0]===0)notify.send(Uint8Array.of(1,bytes[1],...hello('SERIAL123')));else notify.send(reply(bytes[1]));}
    send(bytes){const padded=new Uint8Array(bytes.length+8);padded.set(bytes,4);this.value=new DataView(padded.buffer,4,bytes.length);this.dispatchEvent(new Event('characteristicvaluechanged'));padded.fill(0);}
  }
  const write=new Characteristic(),notify=new Characteristic(),device=new EventTarget();device.id=id;device.name='Movesense SERIAL123';let connects=0,disconnects=0;
  device.gatt={connected:false,async connect(){connects++;this.connected=true;return this;},disconnect(){disconnects++;this.connected=false;},async getPrimaryService(uuid){assert.equal(uuid,movesenseUuids.service);return{async getCharacteristic(uuid){return uuid===movesenseUuids.write?write:notify;}};}};
  return {device,write,notify,get connects(){return connects;},get disconnects(){return disconnects;}};
}
test('structural browser GATT path owns exact device/characteristics, copies views and stops notifications',async()=>{
  const native=nativeGatt(),readings=[],c=await connectMovesense({...opts(fake()),openLink:(signal,onPacket,onError)=>openMovesenseBle({device:native.device,signal},onPacket,onError),onReading:r=>readings.push(r)});
  await assert.rejects(openMovesenseBle({device:native.device},()=>{},()=>{}),/ownership/);const sub=await c.subscribe(movesenseStreams.ecg(125,{samples:1}));native.notify.send(Uint8Array.of(2,sub.reference,...sample(100,[-999])));await tick();assert.equal(readings[0].native.Samples[0],-999);assert.equal(native.notify.starts,1);assert.equal(native.connects,1);
  const report=await c.close();assert.equal(report.forced,false);assert.equal(native.notify.stops,1);assert.equal(native.device.gatt.connected,false);
});
test('actual Capacitor structural adapter uses the same GSP client without BLE runtime imports',async()=>{
  let listener,connected=false,stopped=0,disconnected=0;const writes=[];
  const plugin={async initialize(){},async isEnabled(){return true;},async requestDevice(){return{deviceId:'capacitor-movesense-fixture',name:'Movesense SERIAL123'};},async connect(){connected=true;},async disconnect(){connected=false;disconnected++;},async read(){return new DataView(new ArrayBuffer(0));},async startNotifications(_id,service,characteristic,callback){assert.equal(service,movesenseUuids.service);assert.equal(characteristic,movesenseUuids.notify);listener=callback;},async stopNotifications(){stopped++;},async write(_id,service,characteristic,value){assert.equal(characteristic,movesenseUuids.write);const bytes=new Uint8Array(value.buffer,value.byteOffset,value.byteLength);writes.push([...bytes]);const data=bytes[0]===0?Uint8Array.of(1,bytes[1],...hello('SERIAL123')):reply(bytes[1]);listener(new DataView(data.buffer));},async writeWithoutResponse(){throw Error('must use confirmed write');}};
  const bluetooth=createCapacitorBluetooth(plugin);await bluetooth.initialize();const c=await connectMovesense({...opts(fake()),openLink:(signal,packet,error)=>openMovesenseBle({bluetooth,signal},packet,error)});assert.equal(c.hello.serialNumber,'SERIAL123');await c.close();await bluetooth.close();assert.ok(disconnected);assert.equal(connected,false);assert.equal(stopped,1);assert.deepEqual(writes.map(w=>w[0]),[0]);
});
test('raw GSP acquisition and filtering execute in an actual worker with native buffers retained',async()=>{
  const worker=new Worker(new URL('./fixtures/movesense-worker.mjs',import.meta.url));try{const value=await new Promise((resolve,reject)=>{worker.once('message',resolve);worker.once('error',reject);worker.once('exit',code=>{if(code)reject(Error('worker exit'+code));});});assert.ok(value.threadId>0);assert.deepEqual(value.raw,[1,2,3,4]);assert.deepEqual(value.filtered,[1,1.5,2.5,3.5]);assert.equal(value.retained,16);assert.equal(value.report.forced,false);}finally{await worker.terminate();}
});
