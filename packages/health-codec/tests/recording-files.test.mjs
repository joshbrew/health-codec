import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Worker} from 'node:worker_threads';
import {registerHooks} from 'node:module';
import {binaryFile,HealthImportError} from '../dist/files/binary.js';
import {openEdf,edfAnnotations} from '../dist/files/edf.js';
import {readXdf} from '../dist/files/xdf.js';
import {readXml,readXmlStream,xmlRecords} from '../dist/files/xml.js';
import {readAppleHealthXml,readGpx,readTcx} from '../dist/files/health-xml.js';
import {readRecordingInWorker,startRecordingWorker} from '../dist/files/recording-worker.js';
const fixture=name=>new Uint8Array(readFileSync(new URL(`./fixtures/${name}`,import.meta.url)));
const collect=async iterable=>{const result=[];for await(const event of iterable)result.push(event);return result;};
const rejects=(promise,code)=>assert.rejects(promise,e=>e instanceof HealthImportError&&e.code===code&&!e.message.includes('secret'));
const text=new TextEncoder();

for(const format of ['edf','bdf'])test(`independent ${format.toUpperCase()} signed extremes,unequal channel rates and affine calibration`,async()=>{
  const file=await openEdf(fixture(`reference.${format}`));assert.equal(file.header.format,format);assert.equal(file.header.startDate,'01.10.26');assert.equal(file.header.records,2);assert.deepEqual(file.header.signals.map(s=>s.sampleRateHz),[4,1]);
  const rows=await collect(file.records()),block=rows[0].signals[0];assert.equal(rows[1].onsetSeconds,1);assert.equal(rows[0].onsetSource,'nominal');assert.deepEqual([...block.digital],format==='edf'?[-32768,-1,0,32767]:[-8388608,-1,0,8388607]);assert.equal(block.physical[0],-100);assert.equal(block.physical[3],300);assert.ok(block.physical[2]>99.99&&block.physical[2]<100.01);assert.equal(block.raw.length,format==='edf'?8:12);
  const rawOnly=await collect(file.records({fromRecord:1,physical:false}));assert.equal(rawOnly.length,1);assert.equal(rawOnly[0].signals[0].physical,undefined);
});
for(const format of ['edf','bdf'])test(`${format}+ discontinuities,timekeeping,UTF-8 and annotation duration remain explicit`,async()=>{
  const file=await openEdf(new Blob([fixture(`reference-plus.${format}`)])),records=await collect(file.records());assert.equal(file.header.continuity,'discontinuous');assert.equal(file.header.declaredRecords,-1);assert.deepEqual(records.map(r=>r.onsetSeconds),[0.125,10.125]);assert.equal(records[0].signals[1].physical,undefined);assert.equal(records[0].signals[1].annotations[1].durationSeconds,1.5);assert.deepEqual(records[0].signals[1].annotations[1].texts,['sleep é']);
});
for(const format of ['edf','bdf'])test(`real pyedflib0.1.42 ${format}+ output retains counts and annotations`,async()=>{
  const f=await openEdf(fixture(`pyedflib-plus.${format}`)),records=await collect(f.records());assert.equal(f.header.continuity,'continuous');assert.equal(records.length,2);assert.deepEqual([...records[0].signals[0].digital],format==='edf'?[-32768,-1,0,32767]:[-8388608,-1,0,8388607]);const note=records[0].signals.at(-1).annotations.find(a=>a.texts[0]==='sleep synthetic');assert.equal(note.onsetSeconds,0.125);assert.equal(note.durationSeconds,1.5);
});
test('EDF range reads are bounded and do not prefetch while a yielded record is held',async()=>{
  const original=binaryFile(fixture('reference.edf')),calls=[],source={size:original.size,read:async(o,n)=>{calls.push([o,n]);return original.read(o,n);}};
  const file=await openEdf(source);assert.equal(calls.length,2);const iterator=file.records();await iterator.next();assert.equal(calls.length,3);await new Promise(r=>setTimeout(r,5));assert.equal(calls.length,3);await iterator.return();assert.equal(calls.length,3);
});
test('EDF budgets,partial records,bad headers and invalid TAL fail without partial records',async()=>{
  const bytes=fixture('reference.edf');await rejects(openEdf(bytes.subarray(0,-1)),'truncated');await rejects(openEdf(bytes,{maxSignals:1}),'format');await rejects(openEdf(bytes,{maxSamplesPerRecord:1}),'capacity');await rejects(openEdf(bytes,{maxRecordBytes:2}),'capacity');
  const bad=bytes.slice();bad.fill(32,244,252);bad[244]=48;await rejects(openEdf(bad),'format');assert.throws(()=>edfAnnotations(text.encode('+0\x14unterminated')),HealthImportError);
});
test('pre-aborted binary operations and bad random-access hosts fail explicitly',async()=>{
  const abort=AbortSignal.abort();await rejects(openEdf(fixture('reference.edf'),{signal:abort}),'aborted');await rejects(openEdf({size:1024,read:async()=>new Uint8Array(1)}),'truncated');
});
test('XDF decodes all seven formats,exact int64,omitted timestamps,clock measurements and metadata',async()=>{
  const events=await collect(readXdf(fixture('reference.xdf'))),samples=events.filter(e=>e.kind==='samples');assert.equal(samples.length,7);assert.deepEqual([...samples[3].values],[-9223372036854775808n,9223372036854775807n]);assert.deepEqual(samples[6].values,['é','']);
  for(const s of samples){assert.equal(s.timestamps[0],100.25);assert.ok(Number.isNaN(s.timestamps[1]));assert.deepEqual([...s.timestampPresent],[1,0]);assert.equal(s.channelCount,1);}
  assert.equal(events.find(e=>e.kind==='clock-offset').offsetSeconds,-0.125);assert.equal(events.filter(e=>e.kind==='boundary').length,1);assert.equal(events.find(e=>e.kind==='unknown').tag,99);assert.equal(events.at(-1).complete,true);assert.deepEqual(events.at(-1).unclosedStreamIds,[]);
});
test('XDF64-bit chunk lengths cannot overflow JavaScript bounds or trigger huge allocation',async()=>{
  await rejects(collect(readXdf(Uint8Array.from([88,68,70,58,8,255,255,255,255,255,255,255,255]))),'capacity');
  await rejects(collect(readXdf(fixture('reference.xdf'),{maxChunkBytes:10})),'capacity');await rejects(collect(readXdf(fixture('reference.xdf'),{maxChannels:0})),'capacity');await rejects(collect(readXdf(fixture('reference.xdf'),{maxSamplesPerChunk:1})),'capacity');await rejects(collect(readXdf(fixture('reference.xdf').subarray(0,-1))),'truncated');
});
test('XDF missing footers are explicitly reported or rejected by caller policy',async()=>{
  const full=fixture('reference.xdf'),all=await collect(readXdf(full)),footer=all.find(e=>e.kind==='stream-footer');const cut=full.slice(0,footer.offset);const events=await collect(readXdf(cut));assert.equal(events.at(-1).complete,false);assert.equal(events.at(-1).unclosedStreamIds.length,7);await rejects(collect(readXdf(cut,{requireFooters:true})),'truncated');
});
test('XDF consumer backpressure stops source reads between chunks',async()=>{
  const original=binaryFile(fixture('reference.xdf'));let reads=0;const iterator=readXdf({size:original.size,async read(o,n){reads++;return original.read(o,n);}});await iterator.next();const held=reads;await new Promise(r=>setTimeout(r,5));assert.equal(reads,held);await iterator.return();
});
test('XML one-byte UTF-8 boundaries,namespace scope,mixed text and exact raw subtrees',async()=>{
  const xml='<r xmlns="urn:r" xmlns:x="urn:x"><x:item a="&quot;">é<![CDATA[<raw>]]><b/>tail&#x1f600;</x:item></r>',bytes=text.encode(xml);
  async function* chunks(){for(const b of bytes)yield Uint8Array.of(b);}
  const events=await collect(readXmlStream(chunks())),item=events.find(e=>e.kind==='start'&&e.localName==='item');assert.equal(item.namespaceURI,'urn:x');assert.equal(item.attributes[0].value,'"');assert.equal(item.attributes[0].namespaceURI,'');
  const records=await collect(xmlRecords(readXml(xml),e=>e.depth===1));assert.equal(records[0].rawXml,'<x:item a="&quot;">é<![CDATA[<raw>]]><b/>tail&#x1f600;</x:item>');assert.deepEqual(records[0].node.content.filter(v=>typeof v==='string'),['é','<raw>','tail😀']);
});
test('XML external entities,entity declarations,unknown references and namespace alias duplicates are rejected',async()=>{
  for(const xml of ['<!DOCTYPE r SYSTEM "https://secret.invalid"><r/>','<!DOCTYPE r [<!ENTITY s "secret">]><r/>','<r>&secret;</r>'])await rejects(collect(readXml(xml,{allowInternalDoctype:true})),'unsupported');
  for(const xml of ['<r xmlns:a="urn:a" xmlns:b="urn:a" a:x="1" b:x="2"/>','<r><missing:x/></r>','<r a="1" a="2"/>','<r>&#0;</r>','<r><b></r>','<r/>trailing','<r/><r/>'])await rejects(collect(readXml(xml)),'format');
});
test('XML truncation,record/depth/token/event budgets and invalid UTF-8 fail safely',async()=>{
  await rejects(collect(readXml('<r><b>')),'truncated');await rejects(collect(readXml(Uint8Array.of(60,114,62,255,60,47,114,62))),'format');await rejects(collect(readXml('<r><b/></r>',{maxDepth:1})),'capacity');await rejects(collect(readXml('<r>'+ 's'.repeat(100)+'</r>',{maxTokenChars:64})),'capacity');await rejects(collect(xmlRecords(readXml('<r><b>secret</b></r>'),e=>e.depth===1,{maxRecordChars:5})),'capacity');
});
const apple='<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE HealthData [<!ELEMENT HealthData ANY><!ELEMENT Record ANY>]><HealthData locale="en_US"><Record type="HKQuantityTypeIdentifierHeartRate" sourceName="synthetic" startDate="2026-10-01 12:00:00 -0700" endDate="2026-10-01 12:00:00 -0700" value="0" unit="count/min"><MetadataEntry key="note" value="é &amp; &quot;ok&quot;"/></Record><Workout workoutActivityType="HKWorkoutActivityTypeRunning"><WorkoutEvent type="pause"/></Workout><Future log="preserved"/></HealthData>';
test('Apple XML keeps decimal/category strings,explicit offsets,metadata,workouts and unknown records',async()=>{
  const events=await collect(readAppleHealthXml(apple));assert.equal(events[0].kind,'header');assert.equal(events[1].attributes.value,'0');assert.equal(events[1].attributes.startDate,'2026-10-01 12:00:00 -0700');assert.equal(events[1].node.content[0].attributes[1].value,'é & "ok"');assert.equal(events[2].kind,'workout');assert.equal(events[3].kind,'other');assert.ok(events[1].rawXml.includes('&amp;'));await rejects(collect(readAppleHealthXml('<notHealth/>')),'format');
});
test('GPX retains separate track segments,zero coordinates,native extensions and missing time',async()=>{
  const xml='<gpx xmlns="http://www.topografix.com/GPX/1/1" xmlns:t="http://www.garmin.com/xmlschemas/TrackPointExtension/v1"><trk><name>Synthetic</name><trkseg><trkpt lat="0" lon="0"><ele>0</ele><extensions><t:TrackPointExtension><t:hr>60</t:hr><t:cad>0</t:cad></t:TrackPointExtension></extensions></trkpt></trkseg><trkseg><trkpt lat="1" lon="2"><time>2026-10-01T12:00:00Z</time></trkpt></trkseg></trk></gpx>';
  const records=await collect(readGpx(xml)),points=records.filter(e=>e.kind==='point');assert.equal(points.length,2);assert.deepEqual(points.map(p=>p.segmentIndex),[0,1]);assert.equal(points[0].point.latitude,0);assert.equal(points[0].point.altitudeMeters,0);assert.equal(points[0].point.time,undefined);assert.equal(points[0].point.cadencePerMinute,0);assert.equal(points[0].point.heartRateBpm,60);
});
test('TCX native position,HR,cadence,extension speed/power and complete point XML survive',async()=>{
  const xml='<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2" xmlns:a="http://www.garmin.com/xmlschemas/ActivityExtension/v2"><Activities><Activity Sport="Biking"><Id>2026-10-01T12:00:00Z</Id><Lap StartTime="2026-10-01T12:00:00Z"><DistanceMeters>100</DistanceMeters><Track><Trackpoint><Time>2026-10-01T12:00:01Z</Time><Position><LatitudeDegrees>0</LatitudeDegrees><LongitudeDegrees>0</LongitudeDegrees></Position><HeartRateBpm><Value>100</Value></HeartRateBpm><Cadence>0</Cadence><Extensions><a:TPX><a:Speed>2.5</a:Speed><a:Watts>0</a:Watts></a:TPX></Extensions></Trackpoint></Track></Lap></Activity></Activities></TrainingCenterDatabase>';
  const events=await collect(readTcx(xml)),p=events.find(e=>e.kind==='point');assert.equal(p.point.powerWatts,0);assert.equal(p.point.heartRateBpm,100);assert.equal(p.point.speedMetersPerSecond,2.5);assert.equal(p.point.latitude,0);assert.ok(p.rawXml.includes('<a:Watts>0'));
});
test('fitness XML refuses wrong schemas or invalid geographic ranges rather than guessing',async()=>{
  await rejects(collect(readGpx('<gpx/>')),'unsupported');await rejects(collect(readTcx('<TrainingCenterDatabase/>')),'unsupported');await rejects(collect(readGpx('<gpx xmlns="http://www.topografix.com/GPX/1/1"><wpt lat="100" lon="0"/></gpx>')),'format');
});
function workerFactory(){const worker=new Worker(new URL('./fixtures/recording-node-worker.mjs',import.meta.url),{type:'module'}),listeners=new Map();return {postMessage:(m,t)=>worker.postMessage(m,t),terminate:()=>worker.terminate(),addEventListener(type,listener){const fn=type==='message'?data=>listener({data}):listener;listeners.set(listener,fn);worker.on(type,fn);},removeEventListener(type,listener){const fn=listeners.get(listener);if(fn)worker.off(type,fn);listeners.delete(listener);}};}
for(const format of ['edf','xdf','apple-health'])test(`actual Node recording worker imports ${format} with acknowledged owned output`,async()=>{
  const input=format==='apple-health'?apple:fixture(format==='edf'?'reference-plus.bdf':'reference.xdf'),events=[];
  await readRecordingInWorker(input,{format,batchSize:2,workerFactory,onBatch:async batch=>{events.push(...batch);await new Promise(r=>setTimeout(r,1));}});assert.ok(events.length>2);
  if(format==='xdf')assert.equal(events.find(e=>e.kind==='samples'&&e.format==='int64').values[1],9223372036854775807n);
  if(format==='edf')assert.equal(events[1].signals[0].digital[0],-8388608);
});
test('recording runtime grants no further work until the exact batch acknowledgement',async()=>{
  let receive;const output=[];startRecordingWorker({onMessage:fn=>receive=fn,postMessage:m=>output.push(m)});receive({type:'start',format:'apple-health',input:apple,options:{},batchSize:1});await new Promise(r=>setTimeout(r,15));assert.equal(output.length,1);assert.equal(output[0].type,'batch');await new Promise(r=>setTimeout(r,5));assert.equal(output.length,1);receive({type:'ack',sequence:99});assert.equal(output[1].type,'error');
});
test('worker abort and consumer deadline stop parsing without retaining input or leaking private errors',async()=>{
  const controller=new AbortController();await rejects(readRecordingInWorker(apple,{format:'apple-health',workerFactory,signal:controller.signal,onBatch:()=>{controller.abort();}}),'aborted');
  await rejects(readRecordingInWorker(apple,{format:'apple-health',workerFactory,timeoutMs:100,onBatch:()=>new Promise(()=>{})}),'deadline');await rejects(readRecordingInWorker(apple,{format:'apple-health',workerFactory,onBatch:()=>{throw new Error('secret');}}),'worker');
});

test('recording import defers reader modules until the selected iterator pulls', async () => {
  const readers = new Set();
  const hook = registerHooks({
    resolve(specifier, context, next) {
      if (context.parentURL?.endsWith('/dist/files/recording-worker.js?isolation')) readers.add(specifier);
      return next(specifier, context);
    },
  });
  try {
    const { readHealthFile } = await import('../dist/files/recording-worker.js?isolation');
    assert.deepEqual([...readers], ['./binary.js']);
    const recording = readHealthFile(fixture('reference.edf'), 'edf');
    assert.deepEqual([...readers], ['./binary.js']);
    const header = await recording.next();
    assert.equal(header.value.format, 'edf');
    assert.deepEqual([...readers], ['./binary.js', './edf.js']);
    await recording.return();
  } finally {
    hook.deregister();
  }
});

test('a rejected acknowledgement during reader startup prevents later batches', async () => {
  let receive;
  const output = [];
  startRecordingWorker({ onMessage: listener => { receive = listener; }, postMessage: message => output.push(message) });
  receive({ type: 'start', format: 'edf', input: fixture('reference.edf'), batchSize: 1 });
  receive({ type: 'ack', sequence: 0 });
  // A subsequent import and full read give the pending reader a chance to finish.
  const { readHealthFile } = await import('../dist/files/recording-worker.js');
  await collect(readHealthFile(fixture('reference.edf'), 'edf'));
  assert.deepEqual(output, [{ type: 'error', code: 'input', offset: 0 }]);
});
