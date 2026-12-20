import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Worker} from 'node:worker_threads';
import {createHealthApi} from '../dist/api/index.js';
import {readEmpaticaE4,empaticaE4AccelerationG,readEmpaticaBiomarker,readEmpaticaTable,readEmpaticaReport,empaticaReportColumns,readEmbracePlus,embracePlusSensors,empaticaE4Device,empaticaBiomarkerDevice,empaticaRawDevice,empaticaBiomarkers,EmpaticaError,validateEmbracePlusRecord} from '../dist/files/empatica.js';
import {readRecordingInWorker} from '../dist/files/recording-worker.js';
import {binaryFile} from '../dist/files/binary.js';
import {encodeHealthWire,decodeHealthWire} from '../dist/rpc/wire.js';
const collect=it=>Array.fromAsync(it),encoder=new TextEncoder(),fixture=name=>new Uint8Array(readFileSync(new URL('./fixtures/empatica/'+name,import.meta.url))),is=code=>e=>e instanceof EmpaticaError&&e.code===code;
async function* chunks(text,n=1){const bytes=encoder.encode(text);for(let i=0;i<bytes.length;i+=n)yield bytes.subarray(i,i+n);}
const bvp='1800000000.000000\n64\n-0.25\n1.5\n0\n';
test('E4 all six formats retain native rows, measured headers, samples and irregular detections',async()=>{
 for(const [kind,unit]of [['BVP','vendor-BVP'],['EDA','uS'],['TEMP','degC'],['HR','bpm']]){
  const out=await collect(readEmpaticaE4(bvp,kind,{batchSize:2}));assert.equal(out.length,2);assert.equal(out[0].unit,unit);assert.equal(out[0].header.sampleRateHz,64);assert.equal(out[0].header.rawRows[0][0],'1800000000.000000');assert.deepEqual([...out[0].values],[-.25,1.5]);assert.equal(out[1].firstSampleIndex,2);assert.equal(out[1].values[0],0);assert.deepEqual(out[0].rawRows[0],['-0.25']);
 }
 const acc=(await collect(readEmpaticaE4('1800000000,1800000000,1800000000\n32,32,32\n64,-64,0\n','ACC')))[0];assert.ok(acc.values instanceof Int32Array);assert.deepEqual([...empaticaE4AccelerationG(acc)],[1,-1,0]);assert.deepEqual([...acc.values],[64,-64,0]);
 const ibi=(await collect(readEmpaticaE4('1800000000, IBI\n7.734375,0.875000\n100,1.000000\n','IBI')))[0];assert.equal(ibi.header.sampleRateHz,undefined);assert.deepEqual(ibi.detections,[{offsetSeconds:7.734375,intervalSeconds:.875},{offsetSeconds:100,intervalSeconds:1}]);
});
test('E4 accepts arbitrary chunk boundaries, CRLF, bounded range sources and browser Blobs',async()=>{
 const expected=await collect(readEmpaticaE4(bvp,'BVP'));for(const n of [1,2,7,31])assert.deepEqual(await collect(readEmpaticaE4(chunks(bvp,n),'BVP')),expected);
 assert.deepEqual(await collect(readEmpaticaE4(new Blob([bvp.replaceAll('\n','\r\n')]),'BVP')),expected);
 assert.deepEqual(await collect(readEmpaticaE4(binaryFile(encoder.encode(bvp)),'BVP')),expected);
});
test('E4 rejects mismatched axes/rates, malformed values, invalid IBI, integer overflow and incomplete headers',async()=>{
 const invalid=[['ACC','1,2,1\n32,32,32\n1,2,3'],['ACC','1,1,1\n32,64,32\n1,2,3'],['ACC','1,1,1\n32,32,32\n1.5,2,3'],['ACC','1,1,1\n32,32,32\n2147483648,2,3'],['BVP','1\n0\n1'],['BVP','1\n64\n'],['BVP','1\n64\nNaN'],['BVP','1\n64\n1,2'],['IBI','1,IBI\n1,0'],['IBI','1,IBI\n2,1\n1,1'],['IBI','1,unknown\n1,1']];
 for(const [kind,text]of invalid){if(text==='1\n64\n')continue;await assert.rejects(collect(readEmpaticaE4(text,kind)),is('format'));}
 await assert.rejects(collect(readEmpaticaE4('1','BVP')),is('format'));assert.deepEqual(await collect(readEmpaticaE4('1\n64\n','BVP')),[]);
});
test('E4 abort, capacity, backpressure and producer cleanup preserve bounded ownership',async()=>{
 let pulls=0,closed=false;const input=(async function*(){try{pulls++;yield encoder.encode('1\n64\n1\n');pulls++;yield encoder.encode('2\n');}finally{closed=true;}})();const it=readEmpaticaE4(input,'BVP',{batchSize:1});await it.next();assert.equal(pulls,1);await new Promise(r=>setTimeout(r,5));assert.equal(pulls,1);await it.return();assert.equal(closed,true);
 await assert.rejects(collect(readEmpaticaE4(bvp,'BVP',{signal:AbortSignal.abort()})),is('aborted'));
 await assert.rejects(collect(readEmpaticaE4(bvp,'BVP',{maxBytes:4})),is('capacity'));
 await assert.rejects(collect(readEmpaticaE4(chunks(bvp,20),'BVP',{maxChunkBytes:4})),is('capacity'));
 // Large-stream budgets are explicit; whole-input imports retain the original 64MiB hard cap.
 assert.equal((await collect(readEmpaticaE4(chunks(bvp),'BVP',{maxBytes:2*1024**3,maxRows:100000000}))).length,1);
});
test('all30 documented biomarker field sets decode blanks, zero, future columns and exact native column names',async()=>{
 assert.equal(Object.keys(empaticaBiomarkers).length,30);
 for(const [kind,fields]of Object.entries(empaticaBiomarkers)){
  const keys=Object.keys(fields),columns=['timestamp_unix','timestamp_iso','participant_full_id',...keys,'missing_value_reason','future'];
  const input=columns.join(',')+'\n1800000000000,2027-01-15T08:00:00Z,synthetic,'+keys.map((_,i)=>i===0?'0':'').join(',')+',worn_with_low_signal_quality,00001\n';
  const [row]=await collect(readEmpaticaBiomarker(chunks(input,3),kind));assert.equal(row.values[keys[0]],fields[keys[0]]==='code'&&kind!=='sleep-detection'?'0':0);for(const key of keys.slice(1))assert.equal(row.values[key],null);assert.equal(row.rawCells.at(-1),'00001');assert.equal(row.missingValueReason,'worn_with_low_signal_quality');assert.equal(row.timestampUnixMs,1800000000000);
 }
 assert.equal(empaticaBiomarkers['step-time'].step_time_right_m,'s');assert.equal(empaticaBiomarkers['step-time-variance'].step_time_variance_s,'s2');
});
const biomarker='timestamp_unix,timestamp_iso,participant_full_id,pulse_rate_bpm,missing_value_reason\n1800000000000,2027-01-15T08:00:00Z,synthetic,,future_reason\n';
test('biomarkers preserve unknown reasons and reject duplicate/missing/invalid or ragged columns',async()=>{
 assert.equal((await collect(readEmpaticaBiomarker(biomarker,'pulse-rate')))[0].values.pulse_rate_bpm,null);
 for(const input of [biomarker.replace('pulse_rate_bpm','other'),biomarker.replace('missing_value_reason','pulse_rate_bpm'),biomarker.replace('1800000000000','NaN'),biomarker.replace(',,future_reason',',bad,future_reason'),biomarker.replace(',future_reason','')])await assert.rejects(collect(readEmpaticaBiomarker(input,'pulse-rate')),is('format'));
});
test('reports and metadata retain duplicate columns and heterogeneous clocks positionally',async()=>{
 const [h,r]=await collect(readEmpaticaTable('date,date,timezone_offset_s,unknown\n2026-10-22,2026-10-23,-25200,0001'));assert.deepEqual(h.columns,['date','date','timezone_offset_s','unknown']);assert.deepEqual(r.cells,['2026-10-22','2026-10-23','-25200','0001']);
});
test('all nine report families plus demographics/metadata expose typed positional fields without percentage/clock coercion',async()=>{
 assert.equal(Object.keys(empaticaReportColumns).length,11);
 for(const [kind,fields]of Object.entries(empaticaReportColumns)){
  const input=[...fields,fields[0],'future'].join(',')+'\n'+[...fields.map(()=>''),'00001','new'].join(',');
  const [row]=await collect(readEmpaticaReport(input,kind));assert.deepEqual(row.fields[fields[0]],['','00001']);assert.equal(row.rawCells.at(-1),'new');for(const key of fields.slice(1))assert.deepEqual(row.fields[key],['']);
 }
 const [sleep]=await collect(readEmpaticaReport('sleep_efficiency_percentage,total_sleep_time_min\n0.89,536','sleep-report'));assert.deepEqual(sleep.fields.sleep_efficiency_percentage,['0.89']);
});
test('unpublished activity/position classification encodings remain native strings rather than guessed numeric enums',async()=>{
 for(const [kind,column,value]of [['activity-classification','activity_class','WALK'],['activity-intensity','activity_intensity','future-code'],['body-position','body_position_left','123']]){
  const input=`timestamp_unix,timestamp_iso,participant_full_id,${column},missing_value_reason\n1800000000000,2027-01-15T08:00:00Z,synthetic,${value},`;
  assert.equal((await collect(readEmpaticaBiomarker(input,kind)))[0].values[column],value);
 }
});
test('EmbracePlus raw validation retains exact times, empty/missing channels, IMU parameters and unknown fields',async()=>{
 const blocks=await collect(readEmbracePlus(fixture('embraceplus-deflate.avro')));assert.equal(blocks.length,3);assert.equal(blocks[0].records[0].rawData.bvp.timestampStart,1800000000000000n);assert.equal(blocks[0].records[0].rawData.systolicPeaks.peaksTimeNanos[0],1800000000000000123n);assert.equal(embracePlusSensors(blocks[0],'gyroscope').length,0);assert.equal(embracePlusSensors(blocks[0],'bvp')[0],blocks[0].records[0].rawData.bvp);assert.ok(blocks[0].header.schemaText.includes('futureField'));
 validateEmbracePlusRecord({rawData:{bvp:{timestampStart:0n,samplingFrequency:0,values:[]}}});
 for(const r of [{rawData:{bvp:{timestampStart:1800000000000000,samplingFrequency:64,values:[1]}}},{rawData:{tags:{tagsTimeMicros:[1800000000000000]}}},{rawData:{bvp:{timestampStart:0n,samplingFrequency:0,values:[1]}}},{rawData:{accelerometer:{timestampStart:0n,samplingFrequency:1,x:[1],y:[],z:[1],imuParams:{}}}}])assert.throws(()=>validateEmbracePlusRecord(r),is('format'));
});
test('complete EmbracePlus envelopes roundtrip through the existing HTTP/socket wire codec with exact values and shared identities',async()=>{
 const block=(await collect(readEmbracePlus(fixture('embraceplus-null.avro'))))[0],envelope={data:{ppg:block},raw:block},decoded=decodeHealthWire(encodeHealthWire(envelope));
 assert.equal(decoded.data.ppg,decoded.raw);assert.equal(decoded.raw.records[0].rawData.systolicPeaks.peaksTimeNanos[0],1800000000000000123n);assert.ok(decoded.raw.header.metadata['avro.schema'] instanceof Uint8Array);assert.equal(Object.getPrototypeOf(decoded.raw.header.metadata),null);assert.deepEqual([...decoded.raw.raw],[...block.raw]);
});
test('common file handles expose only supplied getters, replay finite streams and retain concrete native outputs',async()=>{
 const health=createHealthApi({e4:empaticaE4Device({BVP:()=>bvp,IBI:()=>'1,IBI\n1,0.875'},{batchSize:1}),derived:empaticaBiomarkerDevice({heartRate:{kind:'pulse-rate',open:()=>biomarker}}),raw:empaticaRawDevice(['ppg','events'],()=>fixture('embraceplus-null.avro'))});
 const e4=await health.start('e4',{}),first=await e4.getPpg();assert.equal(first.status,'ok');assert.equal(first.data.ppg.values[0],-.25);assert.equal((await e4.getEeg()).status,'unsupported');const all=await collect(e4.stream('ppg'));assert.equal(all.length,3);assert.equal(all[2].data.ppg.firstSampleIndex,2);assert.equal((await e4.getPpg()).data.ppg.firstSampleIndex,0);
 const derived=await health.start('derived',{});assert.equal((await derived.getHeartRate()).data.heartRate.values.pulse_rate_bpm,null);
 const raw=await health.start('raw',{});assert.equal((await raw.getPpg()).data.ppg.records[0].rawData.systolicPeaks.peaksTimeNanos[0],1800000000000000123n);
 await e4.disconnect();await derived.disconnect();await raw.disconnect();
});
test('finite common streams close producers on return and reject a second consumer without disrupting the first',async()=>{
 let closed=0;const def=empaticaE4Device({BVP:()=>({async *[Symbol.asyncIterator](){try{yield encoder.encode(bvp);}finally{closed++;}}})},{batchSize:1}),controller=new AbortController(),base={source:{id:'e4',handleId:'e4',transport:'file'},signal:controller.signal,session:undefined};
 const ready=await def.setup({},base),ctx={...base,session:ready.session},it=def.streams.ppg(undefined,ctx);await it.next();await assert.rejects(def.getPpg(undefined,ctx),is('busy'));await it.return();assert.equal(closed,1);await def.disconnect(ctx);await assert.rejects(def.getPpg(undefined,ctx),is('closed'));
});
function workerFactory(){const worker=new Worker(new URL('./fixtures/recording-node-worker.mjs',import.meta.url),{type:'module'}),listeners=new Map();return {postMessage:(m,t)=>worker.postMessage(m,t),terminate:()=>worker.terminate(),addEventListener(type,listener){const fn=type==='message'?data=>listener({data}):listener;listeners.set(listener,fn);worker.on(type,fn);},removeEventListener(type,listener){const fn=listeners.get(listener);if(fn)worker.off(type,fn);listeners.delete(listener);}};}
for(const format of ['avro','embraceplus','empatica-e4','empatica-biomarker','empatica-report'])test(`actual Node worker ${format} retains all blocks and acknowledges output without detached shared headers`,async()=>{
 const input=format==='avro'||format==='embraceplus'?fixture('embraceplus-deflate.avro'):format==='empatica-e4'?bvp:format==='empatica-report'?'date,total_sleep_time_min\n2026-10-22,536':biomarker,events=[];
 await readRecordingInWorker(input,{format,batchSize:1,options:format==='empatica-e4'?{kind:'BVP',batchSize:1}:format==='empatica-biomarker'?{kind:'pulse-rate'}:format==='empatica-report'?{kind:'sleep-report'}:{},workerFactory,onBatch:async batch=>{events.push(...batch);await new Promise(r=>setTimeout(r,1));}});
 if(format==='embraceplus'){assert.equal(events.length,3);for(const e of events){assert.equal(e.header.sync.length,16);assert.equal(e.records[0].rawData.systolicPeaks.peaksTimeNanos[0],1800000000000000123n);}}else if(format==='avro')assert.equal(events.length,4);else if(format==='empatica-e4')assert.equal(events.length,3);else if(format==='empatica-report')assert.deepEqual(events[0].fields.total_sleep_time_min,['536']);else assert.equal(events[0].values.pulse_rate_bpm,null);
});
test('worker parser capacity/abort/consumer failures stay sanitized',async()=>{
 await assert.rejects(readRecordingInWorker(bvp,{format:'empatica-e4',options:{kind:'BVP',maxBytes:4},workerFactory,onBatch:()=>{}}),e=>e.code==='capacity');
 const c=new AbortController();await assert.rejects(readRecordingInWorker(fixture('embraceplus-null.avro'),{format:'embraceplus',workerFactory,signal:c.signal,onBatch:()=>c.abort()}),e=>e.code==='aborted');
});
