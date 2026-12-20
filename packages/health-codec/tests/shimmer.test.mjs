import test from 'node:test';
import assert from 'node:assert/strict';
import { connectShimmer, shimmerDevice, createShimmerProjection } from '../dist/local/shimmer.js';
import { createHealthApi } from '../dist/api/index.js';
import { encodeHealthWire, decodeHealthWire } from '../dist/rpc/wire.js';
const tick = () => new Promise(r => setTimeout(r, 0));
const inquiry = (model='shimmer3') => ({ opcode: 2, adcRaw: 256, samplingRateHz: 128, numChannels: 1, bufferSize: 1, channelIds: [0x10], schema: { timestampFmt: 'u24', fields: [{ id: 0x10, name: 'ADC_A13', fmt: 'u16', endian: 'le', sizeBytes: 2, offsetTrusted: true }], frameBytes: 6, enabledSensors: 1, dataPreambleByte: 0, generation: model, generationAssumed: false, trusted: true, unknownChannelIds: [] }, bytes: Uint8Array.of(2,0,1,0x10), configByte0: 0, customInquiry: { firmwareFeature: false } });
class Cluster {
  deviceId='lab'; fields=[{name:'TIMESTAMP',kind:'raw',unit:'ticks',value:0},{name:'ADC_A13',kind:'raw',unit:null,value:-0},{name:'GSR',kind:'cal',unit:'µS',value:NaN}];raw=Uint8Array.of(0,0,0,0,0xff,0x7f);crcOk=null;timestampValid=false;
  getAll(name) { return this.fields.filter(f=>f.name===name); }
}
function fixture(model='shimmer3', extra={}) {
  const calls=[], batches=[], errors=[];let source=inquiry(model);
  const sdk={onStreamFrame:null,onDisconnect:null,deviceVersion:{hardwareVersion:3}, firmwareVersion:{firmwareIdentifier:3,major:1,minor:1,internal:6},
    async connect(){calls.push('connect');}, async disconnect(){calls.push('disconnect');}, async readDeviceVersion(){calls.push('hardware');return {hardwareVersion:10};}, async readFwVersion(){calls.push('firmware');return {fwId:3,major:1,minor:0,patch:24};},
    async inquiry(){calls.push('inquiry');return source;}, async startStreaming(){calls.push('start');}, async stopStreaming(){calls.push('stop');}, nativeControl(){return 42;}, ...extra};
  const options={model,transport:model==='shimmer3'?'serial':'bluetooth',ownership:'exclusive',expectedDeviceId:'lab',createClient:()=>sdk,batchFrames:1,onBatch:b=>{batches.push(b);},onError:e=>errors.push(e)};
  return {sdk,options,calls,batches,errors,emit:(v=new Cluster())=>sdk.onStreamFrame?.(v),get source(){return source;},set source(v){source=v;}};
}
test('both model handshakes establish native hardware/firmware before trusted inquiry and no acquisition during setup',async()=>{
  for(const model of ['shimmer3','shimmer3r']){const f=fixture(model),c=await connectShimmer(f.options);assert.equal(f.calls.includes('start'),false);assert.equal(c.sdk.nativeControl(),42);if(model==='shimmer3r')assert.deepEqual(f.calls,['connect','hardware','firmware','inquiry']);await c.start();assert.equal(c.descriptor.hardwareVersion,model==='shimmer3'?3:10);assert.equal(c.descriptor.inquiryExtensions.configByte0,0);f.emit();await tick();assert.equal(f.batches.length,1);await c.stop();await c.close();await c.close();assert.equal(f.calls.filter(x=>x==='stop').length,1);assert.equal(f.calls.filter(x=>x==='disconnect').length,1);}
});
test('class snapshots preserve raw/cal, CRC, invalid ticks, nonfinite values, extensions and exact owned bytes across the wire',async()=>{
  const f=fixture(),c=await connectShimmer(f.options);await c.start();const native=new Cluster();native.crcOk=false;native.extension={array:Uint8Array.of(0,255),label:'µS\u0000'};f.emit(native);await tick();const b=f.batches[0];assert.equal(Object.getPrototypeOf(b.frames[0]),Object.prototype);assert.equal(b.frames[0].getAll,undefined);assert.equal(b.frames[0].crcOk,false);assert.equal(b.frames[0].timestampValid,false);assert.ok(Number.isNaN(b.frames[0].fields[2].value));assert.ok(Object.is(b.frames[0].fields[1].value,-0));native.raw.fill(0);native.fields[1].value=100;native.extension.array.fill(0);assert.equal(b.frames[0].raw[4],255);assert.ok(Object.is(b.frames[0].fields[1].value,-0));assert.equal(b.frames[0].extensions.extension.array[1],255);const round=decodeHealthWire(encodeHealthWire(b));assert.equal(round.frames[0].extensions.extension.label,'µS\u0000');assert.ok(Number.isNaN(round.frames[0].fields[2].value));assert.equal(round.hardwareLossKnown,false);await c.close();
});
test('fixed batches do no idle sampling, expose same-frame grouping and report discarded partial frames',async()=>{
  const f=fixture(),c=await connectShimmer({...f.options,batchFrames:3});f.emit();assert.equal(f.batches.length,0);await c.start();f.emit();f.emit();assert.equal(f.batches.length,0);f.emit();await tick();assert.equal(f.batches[0].frames.length,3);const project=createShimmerProjection({ppg:[{name:'ADC_A13',kind:'raw'}],eda:[{name:'GSR',kind:'cal'}]});const grouped=project(f.batches[0]);assert.strictEqual(grouped.ppg.frames[0][0],f.batches[0].frames[0].fields[1]);assert.strictEqual(grouped.eda.descriptor,grouped.ppg.descriptor);f.emit();assert.equal((await c.stop()).discardedPartialFrames,1);await c.close();
});
test('common getter starts/stops, retains all raw fields and native tools, and construction is inert',async()=>{
  const f=fixture();let creates=0;const board=createHealthApi({s:shimmerDevice({...f.options,createClient(){creates++;return f.sdk;}},{ppg:[{name:'ADC_A13',kind:'raw'}]})}).device('s');assert.equal(creates,0);await board.start();const pending=board.getPpg();await tick();f.emit();const r=await pending;assert.equal(r.status,'ok');assert.ok(Object.is(r.data.ppg.frames[0][0].value,-0));assert.equal(r.raw.frames[0].fields.length,3);assert.equal(board.api.connection().sdk.nativeControl(),42);assert.equal(board.api.lastStopResult.status,'sdk-resolved');assert.equal((await board.getSleep()).status,'unsupported');await board.disconnect();
});
test('unknown generation/width and corrupted inquiry reject before START and release the owned client',async()=>{
  for(const mutate of [i=>{i.schema.trusted=false;},i=>{i.schema.generationAssumed=true;},i=>{i.schema.fields[0].assumed=true;},i=>{i.schema.fields[0].offsetTrusted=false;},i=>{i.schema.unknownChannelIds=[99];},i=>{i.schema.generation='shimmer3r';},i=>{i.schema.frameBytes++;},i=>{i.channelIds[0]++;},i=>{i.samplingRateHz=NaN;}]){const f=fixture();mutate(f.source);await assert.rejects(connectShimmer(f.options),/Shimmer/);assert.equal(f.calls.includes('start'),false);assert.equal(f.calls.at(-1),'disconnect');}
  const f=fixture();f.sdk.deviceVersion.hardwareVersion=10;await assert.rejects(connectShimmer(f.options),/identity-changed/);assert.equal(f.calls.includes('inquiry'),false);
});
test('SDK labels bind every frame; schema/field units/order drift fail the entire owned stream',async()=>{
  for(const mutate of [v=>{v.deviceId='other';},v=>{v.fields.reverse();},v=>{v.fields[1].unit='mV';},v=>{v.fields.pop();}]){const f=fixture(),c=await connectShimmer(f.options);await c.start();f.emit();await tick();const changed=new Cluster();mutate(changed);f.emit(changed);await tick();assert.equal(c.closed,true);assert.match(f.errors[0].message,/identity-changed/);await c.close();assert.equal(f.calls.filter(x=>x==='disconnect').length,1);}
});
test('getters, cycles, oversized/backing shared arrays reject without executing unknown code or leaking SDK errors',async()=>{
  for(const make of [()=>{const c=new Cluster();Object.defineProperty(c,'secret',{enumerable:true,get(){assert.fail('getter executed');}});return c;},()=>{const c=new Cluster();c.cycle=c;return c;},()=>{const c=new Cluster();c.raw=new Uint8Array(new SharedArrayBuffer(16));return c;},()=>{const c=new Cluster();c.fields[1].value='bad';return c;}]){const f=fixture(),c=await connectShimmer(f.options);await c.start();f.emit(make());await tick();assert.equal(c.closed,true);assert.equal(f.batches.length,0);await c.close();}
});
test('slow producers have a hard bound, visible overflow and one teardown',async()=>{
  let release;const credit=new Promise(r=>release=r),f=fixture(),c=await connectShimmer({...f.options,maxBatchBytes:32768,onBatch:()=>credit});await c.start();for(let i=0;i<100;i++)f.emit();await tick();assert.equal(c.closed,true);assert.equal(f.errors[0].code,'capacity');assert.equal(f.calls.filter(x=>x==='disconnect').length,1);release();await c.close();
});
test('a callback owned by another application is never overwritten or disconnected; clients cannot be reused',async()=>{
  const f=fixture(),other=()=>{};f.sdk.onStreamFrame=other;await assert.rejects(connectShimmer(f.options),/sdk-reused/);assert.strictEqual(f.sdk.onStreamFrame,other);assert.deepEqual(f.calls,[]);f.sdk.onStreamFrame=null;const c=await connectShimmer(f.options);await assert.rejects(connectShimmer(f.options),/sdk-reused/);await c.close();await assert.rejects(connectShimmer(f.options),/sdk-reused/);
});
test('late noncancelable connect completion is fenced before the final disconnect',async()=>{
  let release;const f=fixture(),controller=new AbortController();f.sdk.connect=()=>new Promise(r=>{release=()=>{f.calls.push('late-connect');r();};});let settled=false;
  const pending=connectShimmer({...f.options,signal:controller.signal});void pending.catch(()=>{settled=true;});await tick();controller.abort();await tick();assert.equal(settled,false);assert.equal(f.calls.includes('disconnect'),false);release();await assert.rejects(pending,/aborted/);assert.deepEqual(f.calls,['late-connect','disconnect']);
});
test('START uncertainty triggers STOP; failed STOP is recorded and disconnect still finishes',async()=>{
  const f=fixture('shimmer3',{async startStreaming(){f.calls.push('start');throw Error('private-token');}}),c=await connectShimmer(f.options);await assert.rejects(c.start(),/source-error/);await c.close();assert.equal(f.calls.includes('stop'),true);assert.equal(c.lastStop.status,'sdk-resolved');assert.equal(f.errors[0].message.includes('private-token'),false);
  const g=fixture('shimmer3',{async stopStreaming(){g.calls.push('stop');throw Error('private-token');}}),d=await connectShimmer(g.options);await d.start();await assert.rejects(d.stop(),/source-error/);await d.close();assert.equal(d.lastStop.status,'failed');assert.equal(g.calls.at(-1),'disconnect');
});
test('unexpected disconnect and common cancellation close the physical owner and detach callbacks',async()=>{
  const f=fixture(),c=await connectShimmer(f.options);await c.start();const stale=f.sdk.onStreamFrame;f.sdk.onDisconnect(Error('private-token'));await c.close();stale(new Cluster());assert.equal(f.batches.length,0);assert.equal(f.sdk.onStreamFrame,null);assert.equal(f.sdk.onDisconnect,null);
  const g=fixture(),board=createHealthApi({s:shimmerDevice(g.options,{ppg:[{name:'ADC_A13',kind:'raw'}]})}).device('s');await board.start();const controller=new AbortController(),pending=board.getPpg({signal:controller.signal});await tick();controller.abort();assert.equal((await pending).status,'aborted');await tick();assert.equal(g.calls.at(-1),'disconnect');await board.disconnect();
});
test('missing mappings are errors, explicit kinds cannot conflate raw/cal, and host mutations do not alter captured selectors',async()=>{
  assert.throws(()=>createShimmerProjection({ppg:[{name:'ADC_A13'}]}),/mapping/);assert.throws(()=>createShimmerProjection({sleep:[{name:'ADC_A13',kind:'raw'}]}),/mapping/);
  const f=fixture(),c=await connectShimmer(f.options);await c.start();f.emit();await tick();assert.throws(()=>createShimmerProjection({ppg:[{name:'ADC_A13',kind:'cal'}]})(f.batches[0]),/invalid-output/);const map={ppg:[{name:'ADC_A13',kind:'raw'}]},project=createShimmerProjection(map);map.ppg[0].name='wrong';assert.equal(project(f.batches[0]).ppg.frames[0][0].name,'ADC_A13');await c.close();
});
test('fresh inquiry snapshots preserve configuration provenance without sharing SDK-owned metadata buffers',async()=>{
  const f=fixture(),c=await connectShimmer(f.options),first=c.descriptor;f.source.bytes[0]=99;f.source.customInquiry.firmwareFeature=true;assert.equal(first.inquiry.bytes[0],2);assert.equal(first.inquiryExtensions.customInquiry.firmwareFeature,false);f.source.samplingRateHz=64;await c.start();assert.equal(c.descriptor.inquiry.samplingRateHz,64);assert.notStrictEqual(c.descriptor,first);await c.close();
});
test('a common stream owns repeated batches until return and rejects a competing reader',async()=>{
  const f=fixture(),board=createHealthApi({s:shimmerDevice(f.options,{ppg:[{name:'ADC_A13',kind:'raw'}],eda:[{name:'GSR',kind:'cal'}]})}).device('s');await board.start();const stream=board.stream('ppg'),first=stream.next();await tick();f.emit();assert.equal((await first).value.status,'ok');assert.equal(f.calls.includes('stop'),false);assert.equal((await board.getEda()).status,'source-error');const second=stream.next();await tick();f.emit();assert.equal((await second).value.raw.frames[0].sequence,1);await stream.return();assert.equal(f.calls.filter(x=>x==='stop').length,1);await board.disconnect();
});
test('a missing selected field closes the common owner rather than silently returning an empty metric',async()=>{
  const f=fixture(),board=createHealthApi({s:shimmerDevice(f.options,{ppg:[{name:'NOT_PRESENT',kind:'raw'}]})}).device('s');await board.start();const pending=board.getPpg();await tick();f.emit();assert.equal((await pending).status,'source-error');await tick();assert.equal(f.calls.at(-1),'disconnect');await board.disconnect();
});
test('closing during a noncancelable START fences it then attempts owned STOP exactly once',async()=>{
  let release;const f=fixture(),c=await connectShimmer(f.options);f.sdk.startStreaming=()=>new Promise(r=>{release=()=>{f.calls.push('late-start');r();};});const start=c.start();void start.catch(()=>{});await tick();let done=false;const closing=c.close().then(()=>{done=true;});await tick();assert.equal(done,false);release();await assert.rejects(start,/closed/);await closing;assert.deepEqual(f.calls.slice(-3),['late-start','stop','disconnect']);
});
