import test from 'node:test';
import assert from 'node:assert/strict';
import {createHealthApi} from '../dist/api/index.js';
import {MasimoError,decodeMasimoAscii1,createMasimoAscii1Decoder,connectMasimoAscii1,masimoAscii1Device} from '../dist/local/masimo.js';
import {connectNonin,NoninError} from '../dist/local/nonin.js';
const options={profile:'radical7-service-4649a',lineEnding:'crlf'};
// Manufacturer service manual13928/4649A-0307 section5.12.4. Line endings are explicit synthetic transport framing.
const printed='05/15/07 08:12:21 SN=0000070986 SPO2=---% BPM=--- PI=--.--% SPCO=--.-% SPMET=--.-% DESAT=-- PIDELTA=+-- PVI=--- ALARM=0000 EXC=000000';
const numeric=printed.replace('SPO2=---%','SPO2=098%').replace('BPM=---','BPM=072').replace('PI=--.--%','PI=04.20%').replace('SPCO=--.-%','SPCO=00.0%').replace('SPMET=--.-%','SPMET=01.2%');
const bytes=s=>new TextEncoder().encode(s),tick=()=>new Promise(r=>setTimeout(r,0));
const code=c=>e=>e instanceof MasimoError&&e.code===c;
const source={targetUserId:'fixture-user',connectionId:'fixture-stream',deviceId:'selected-monitor',transport:'serial'};
class Port {
  ready=Promise.resolve();closed=false;reads=0;closes=0;queue=[];wait;
  constructor(...chunks){this.queue=chunks;}
  async read(){this.reads++;if(this.closed)throw Error('closed');if(this.queue.length)return {bytes:this.queue.shift(),receivedTimeMs:123};return new Promise((resolve,reject)=>this.wait={resolve,reject});}
  async close(){this.closes++;this.closed=true;this.wait?.reject(Error('closed'));this.wait=undefined;return {forced:false};}
}
const link=(port,extra={})=>({...options,source,openPort:()=>port,timeoutMs:80,closeTimeoutMs:15,...extra});
test('manufacturer missing record preserves tokens, identity and unresolved calendar',()=>{
 const r=decodeMasimoAscii1(bytes(printed),options);
 assert.equal(r.serialNumber,'0000070986');assert.equal(r.oxygenSaturation.value,null);assert.equal(r.perfusionIndex.raw,'--.--%');assert.equal(r.pulseRate.value,null);
 assert.equal(r.calendar.yearOfCentury,7);assert.equal(r.calendar.clock,'device-local-unresolved-century');assert.equal(r.calendar.timeMs,undefined);
 assert.deepEqual(r.native,{desat:'--',piDelta:'+--',pvi:'---',alarm:'0000',exception:'000000'});
});
test('synthetic available/zero values retain original precision and unknown fields',()=>{
 const r=decodeMasimoAscii1(bytes(numeric+' FUTURE=a:1'),options);
 assert.equal(r.oxygenSaturation.value,98);assert.equal(r.pulseRate.value,72);assert.equal(r.perfusionIndex.value,4.2);assert.equal(r.carboxyhemoglobin.value,0);assert.equal(r.methemoglobin.value,1.2);
 assert.equal(r.fields.FUTURE,'a:1');assert.equal(Object.getPrototypeOf(r.fields),null);assert.ok(Object.isFrozen(r.fields));assert.equal(r.oxygenSaturation.validity,'not-interpreted');
});
test('raw body is owned and survives mutation of the caller buffer',()=>{
 const b=bytes(printed),r=decodeMasimoAscii1(b,options);b.fill(0);assert.equal(new TextDecoder().decode(r.raw),printed);
});
test('malformed native shapes fail instead of partially parsing values or duplicate fields',()=>{
 for(const line of [numeric+' SN=1',numeric.replace('SPO2=098%','SPO2=98x%'),numeric.replace('SPCO=00.0%','SPCO=0--%'),numeric.replace('SN=0000070986','SN=bad'),numeric.replace(' PI=04.20%',''),numeric+' BAD=a=b',numeric+' __proto__=bad',numeric.replace(' BPM=','  BPM=')])assert.throws(()=>decodeMasimoAscii1(bytes(line),options),code('format'));
});
test('calendar bounds reject impossible clocks/dates without inventing a century',()=>{
 for(const date of ['02/30/07','02/29/07','00/15/07','13/15/07','04/31/07'])assert.throws(()=>decodeMasimoAscii1(bytes(numeric.replace('05/15/07',date)),options),code('format'));
 assert.equal(decodeMasimoAscii1(bytes(numeric.replace('05/15/07','02/29/00')),options).calendar.yearOfCentury,0);
 for(const time of ['24:00:00','00:60:00','00:00:60'])assert.throws(()=>decodeMasimoAscii1(bytes(numeric.replace('08:12:21',time)),options),code('format'));
});
test('every two-chunk split produces the same exact record and counters',()=>{
 const wire=bytes(numeric+'\r\n');for(let split=0;split<=wire.length;split++){
 const d=createMasimoAscii1Decoder(options),rows=[];d.feed(wire.subarray(0,split),r=>{rows.push(r)});d.feed(wire.subarray(split),r=>{rows.push(r)});
 assert.equal(rows.length,1);assert.equal(rows[0].text,numeric);assert.deepEqual(d.stats(),{receivedBytes:wire.length,acceptedPackets:1,pendingBytes:0,failed:false});}
});
test('demand stop consumes exactly one record without swallowing the following one',()=>{
 const d=createMasimoAscii1Decoder(options),one=bytes(numeric+'\r\n'),both=bytes(numeric+'\r\n'+printed+'\r\n'),rows=[];
 const used=d.feed(both,r=>{rows.push(r);return false});assert.equal(used,one.length);assert.equal(d.stats().pendingBytes,0);
 d.feed(both.subarray(used),r=>{rows.push(r)});assert.equal(rows[1].text,printed);assert.equal(rows[0].text,numeric);
});
test('line framing is explicitly selected; wrong delimiter/ASCII/control input fails closed',()=>{
 const d=createMasimoAscii1Decoder({...options,lineEnding:'lf'});assert.equal(d.feed(bytes(numeric+'\n'),()=>false),numeric.length+1);
 for(const text of [numeric+'\n',numeric+'\rX\n',numeric+'\r\r\n',numeric+'\0\r\n',numeric+'é\r\n','\r\n']){
 const bad=createMasimoAscii1Decoder(options);assert.throws(()=>bad.feed(bytes(text),()=>{}),code('format'));assert.equal(bad.stats().failed,true);assert.throws(()=>bad.feed(bytes(numeric+'\r\n'),()=>{}),code('format'));}
 assert.throws(()=>createMasimoAscii1Decoder({...options,lineEnding:'lf'}).feed(bytes(numeric+'\r\n'),()=>{}),code('format'));
});
test('bounded overflow and invalid options are rejected before unbounded allocation',()=>{
 const d=createMasimoAscii1Decoder({...options,maxLineBytes:128});assert.throws(()=>d.feed(bytes('X'.repeat(129)),()=>{}),code('capacity'));assert.equal(d.stats().pendingBytes,128);
 for(const bad of [{...options,maxLineBytes:127},{...options,maxLineBytes:4097},{...options,lineEnding:'auto'},{...options,profile:'iap'}])assert.throws(()=>createMasimoAscii1Decoder(bad),code('input'));
});
test('reentrant feed is guarded without poisoning the outer consumer',()=>{
 const d=createMasimoAscii1Decoder(options);d.feed(bytes(numeric+'\r\n'),()=>{assert.throws(()=>d.feed(bytes(numeric),()=>{}),code('busy'));});assert.equal(d.stats().failed,false);
});
test('owned session is idle until read, preserves two coalesced records and receipt times',async()=>{
 const p=new Port(bytes(numeric+'\r\n'+printed+'\r\n')),c=await connectMasimoAscii1(link(p));
 assert.equal(p.reads,0);const a=await c.read();assert.equal(a.packet.oxygenSaturation.value,98);assert.equal(a.receivedTimeMs,123);
 const b=await c.read();assert.equal(b.packet.oxygenSaturation.value,null);assert.equal(b.receivedPacketIndex,1);assert.equal(p.reads,1);
 assert.equal((await c.close()).forced,false);assert.equal(p.closes,1);assert.equal((await c.close()).nativeAcquisitionStopped,false);
});
test('a native serial mismatch closes the link without yielding a wrong-source value',async()=>{
 const p=new Port(bytes(numeric+'\r\n')),c=await connectMasimoAscii1(link(p,{expectedSerialNumber:'0000000001'}));await assert.rejects(c.read(),code('ownership'));assert.equal(p.closes,1);
});
test('concurrent reads cannot acquire the same local cursor',async()=>{
 const p=new Port(),c=await connectMasimoAscii1(link(p));const pending=c.read();await assert.rejects(c.read(),code('busy'));await c.close();await assert.rejects(pending,code('closed'));
});
test('read deadline is over the whole fragmented record and tears down the owner',async()=>{
 const p=new Port(bytes('05/')),c=await connectMasimoAscii1(link(p,{timeoutMs:10}));await assert.rejects(c.read(),code('deadline'));assert.equal(p.closes,1);assert.equal(c.closed,true);
});
test('abort closes pending I/O and reports the original abort condition',async()=>{
 const controller=new AbortController(),p=new Port(),c=await connectMasimoAscii1(link(p,{signal:controller.signal}));const pending=c.read();controller.abort();await assert.rejects(pending,code('aborted'));assert.equal(p.closes,1);
});
test('late open is closed on arrival after caller deadline',async()=>{
 let resolve;const p=new Port();const pending=connectMasimoAscii1(link(p,{timeoutMs:10,openPort:()=>new Promise(r=>resolve=r)}));await assert.rejects(pending,code('deadline'));resolve(p);await tick();assert.equal(p.closed,true);assert.equal(p.closes,1);
});
test('failed native cleanup keeps its selected port quarantined',async()=>{
 const p=new Port();p.close=async()=>({forced:true});const c=await connectMasimoAscii1(link(p));assert.equal((await c.close()).forced,true);await assert.rejects(connectMasimoAscii1(link(p)),code('ownership'));
});
test('one shared owner registry fences acquisition across Masimo and Nonin entries',async()=>{
 const p=new Port(),c=await connectMasimoAscii1(link(p));await assert.rejects(connectNonin({source,openPort:()=>p,format:1}),e=>e instanceof NoninError&&e.code==='ownership');assert.equal(p.closes,0);await c.close();
});
test('port receipts/chunk lengths are bounded and partial bytes appear in cleanup report',async()=>{
 const p=new Port(bytes('05/15/')),c=await connectMasimoAscii1(link(p));const pending=c.read();await tick();await c.close();await assert.rejects(pending,code('closed'));assert.equal((await c.close()).partialBytes,6);
 const bad=new Port();bad.read=async()=>({bytes:new Uint8Array(0),receivedTimeMs:123});const b=await connectMasimoAscii1(link(bad));await assert.rejects(b.read(),code('capacity'));assert.equal(bad.closes,1);
});
test('common getter returns matching native raw and has no unsupported waveform route',async()=>{
 const p=new Port(bytes(numeric+'\r\n'));const d=createHealthApi({monitor:masimoAscii1Device(link(p))}).device('monitor');
 assert.equal((await d.setup({})).status,'ready');const r=await d.getOxygenSaturation();assert.equal(r.status,'ok');assert.equal(r.data.oxygenSaturation.value,98);assert.strictEqual(r.data.oxygenSaturation,r.raw.packet.oxygenSaturation);assert.equal(r.raw.source.targetUserId,'fixture-user');
 assert.equal((await d.getPpg()).status,'unsupported');await d.disconnect();assert.equal(d.api.lastCloseResult.portClosed,true);
});
test('common setup cannot change host-pinned target or port',async()=>{
 const p=new Port(),def=masimoAscii1Device(link(p));await assert.rejects(def.setup({source:{...source,targetUserId:'different'}},{signal:new AbortController().signal}),code('ownership'));assert.equal(p.reads,0);assert.equal(p.closes,0);
});
