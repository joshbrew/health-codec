import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {existsSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {createHealthApi} from 'health-codec/api';
import {brainFlowDevice} from 'health-codec-node/brainflow';
import {lslDevice,createLslOutlet,resolveLslStreams} from 'health-codec-node/lsl';
const require=createRequire(import.meta.url);
const lsl=process.env.HEALTH_CODEC_LSL_LIBRARY??fileURLToPath(new URL('../../../.temp/health-codec-native-sdks/liblsl-1.17.7/liblsl-1.17.7-Win_amd64/bin/lsl.dll',import.meta.url));
const brainflow=process.env.HEALTH_CODEC_BRAINFLOW_LIBRARY??join(dirname(require.resolve('brainflow/package.json')),'brainflow/lib',process.platform==='win32'?'BoardController.dll':process.platform==='darwin'?'libBoardController.dylib':'libBoardController.so');
const source={targetUserId:'synthetic-owner',connectionId:'common-native-test',deviceId:'synthetic',transport:'native-test'};

test('common BrainFlow getters preserve full native raw rows while projecting explicit EEG/PPG rows',{skip:!existsSync(brainflow),timeout:12000},async()=>{
  const device=createHealthApi({board:brainFlowDevice({eeg:{preset:0,channels:['row:1','row:2']},ppg:{preset:0,channels:['row:24','row:25']}})}).device('board');
  try{
    assert.equal((await device.setup({libraryPath:brainflow,source,boardId:-1,batchSamples:16,capacitySamples:256})).status,'ready');
    const eeg=await device.getEeg();assert.equal(eeg.status,'ok');assert.equal(eeg.raw.channels.length,32);assert.equal(eeg.data.eeg.channels.length,2);
    assert.strictEqual(eeg.data.eeg.timestamps,eeg.raw.timestamps);assert.strictEqual(eeg.data.eeg.channels[0].values,eeg.raw.channels[1].values);assert.ok(eeg.raw.timestamps.every(t=>t>1e9));assert.equal(eeg.raw.native.droppedSamples,null);
    const snapshot=eeg.raw.channels[1].values.slice(),ppg=await device.getPpg();assert.equal(ppg.status,'ok');assert.deepEqual(ppg.data.ppg.channels.map(c=>c.key),['row:24','row:25']);assert.deepEqual(eeg.raw.channels[1].values,snapshot);
    assert.deepEqual(await device.api.connection().insertMarker(12,0),{inserted:true});
  }finally{await device.disconnect();}
  assert.deepEqual(device.api.lastCloseResult,{forced:false});
});
test('common BrainFlow validates selected presets before opening and invalid row descriptors close before readiness',{skip:!existsSync(brainflow),timeout:10000},async()=>{
  const missingPreset=createHealthApi({board:brainFlowDevice({ppg:{preset:2}})}).device('board');assert.equal((await missingPreset.setup({libraryPath:brainflow,source,boardId:-1,presets:[0]})).status,'source-error');
  const missingRow=createHealthApi({board:brainFlowDevice({eeg:{preset:0,channels:['row:250']}})}).device('board');assert.equal((await missingRow.setup({libraryPath:brainflow,source,boardId:-1})).status,'source-error');assert.deepEqual(missingRow.api.lastCloseResult,{forced:false});
});
test('normal common BrainFlow stream return keeps session alive with no hidden native reads',{skip:!existsSync(brainflow),timeout:10000},async()=>{
  const device=createHealthApi({board:brainFlowDevice({eeg:{preset:0}})}).device('board');
  try{await device.setup({libraryPath:brainflow,source,boardId:-1});const stream=device.stream('eeg');assert.equal((await stream.next()).value.status,'ok');const pulls=device.api.stats().pulls;await delay(50);assert.equal(device.api.stats().pulls,pulls);await stream.return();assert.equal(device.api.connection().closed,false);assert.equal((await device.getEeg()).status,'ok');}finally{await device.disconnect();}
});
for(const [format,C,values]of [['float32',Float32Array,[1.25,-2.5]],['double64',Float64Array,[NaN,Infinity]],['int8',Int8Array,[-128,127]],['int16',Int16Array,[-32768,32767]],['int32',Int32Array,[-2147483648,2147483647]],['int64',BigInt64Array,[9223372036854775800n,-9223372036854775800n]],['string',Array,['embedded\0null','β marker']]]){
  test(`common LSL ${format} getter retains original timestamps,type,metadata and native correction evidence`,{skip:!existsSync(lsl),timeout:15000},async()=>{
    const sourceId=`common-lsl-${randomUUID()}`,outlet=createLslOutlet({libraryPath:lsl,source,outlet:{name:'common synthetic stream',type:'HealthCodecTest',sourceId,format,sampleRateHz:0,channels:[{key:'test',unit:'native-unit',label:'Test'}]}});
    const device=createHealthApi({stream:lslDevice(['events'])}).device('stream');
    try{
      const ready=await outlet.ready,found=await resolveLslStreams({libraryPath:lsl,selector:{property:'source_id',value:sourceId}});
      assert.equal((await device.setup({libraryPath:lsl,source,selector:{property:'uid',value:found[0].id},includeXml:true})).status,'ready');
      assert.match((await device.api.connection().ready).descriptors[0].metadata.xml,/<label>Test<\/label>/);
      const time=await outlet.clock(),timestamps=new Float64Array([time,time+.017]);
      await outlet.push({source,streamId:'synthetic',sequence:0,sampleRateHz:0,clockId:ready.descriptors[0].clockId,timestamps,channels:[{key:'test',unit:'native-unit',values:format==='string'?values:new C(values)}],native:{bufferedSamples:0,capacitySamples:4096,atCapacity:false,droppedSamples:null}});
      const result=await device.getEvents();assert.equal(result.status,'ok');assert.strictEqual(result.raw,result.data.events);assert.deepEqual([...result.raw.timestamps],[...timestamps]);assert.deepEqual([...result.raw.channels[0].values],values);assert.equal(result.raw.channels[0].values.constructor,C);assert.equal(result.raw.sampleRateHz,0);assert.equal(result.raw.channels[0].unit,'native-unit');
      const correction=await device.api.connection().clockCorrection();assert.ok(Number.isFinite(correction.offsetSeconds));assert.equal(correction.sourceClockId,result.raw.clockId);assert.deepEqual([...result.raw.timestamps],[...timestamps]);
    }finally{await device.disconnect();await outlet.close();}
    assert.deepEqual(device.api.lastCloseResult,{forced:false});
  });
}
test('common LSL cancellation closes an empty native inlet without continuing polling',{skip:!existsSync(lsl),timeout:12000},async()=>{
  const sourceId=`common-cancel-${randomUUID()}`,outlet=createLslOutlet({libraryPath:lsl,source,outlet:{name:'cancel test',type:'HealthCodecTest',sourceId,format:'string',sampleRateHz:0,channels:[{key:'marker',unit:'code'}]}}),device=createHealthApi({inlet:lslDevice(['events'])}).device('inlet');
  try{await outlet.ready;const found=await resolveLslStreams({libraryPath:lsl,selector:{property:'source_id',value:sourceId}});await device.setup({libraryPath:lsl,source,selector:{property:'uid',value:found[0].id}});
    const native=device.api.connection(),controller=new AbortController(),pending=device.getEvents({signal:controller.signal});await delay(20);controller.abort();assert.equal((await pending).status,'aborted');await delay(100);assert.equal(native.closed,true);const pulls=device.api.stats().pulls;await delay(30);assert.equal(device.api.stats().pulls,pulls);
  }finally{await device.disconnect();await outlet.close();}
});
test('native binding routes reject invalid metrics/preset/channels before SDK activity',()=>{
  assert.throws(()=>lslDevice([]));assert.throws(()=>lslDevice(['eeg','eeg']));assert.throws(()=>brainFlowDevice({ppg:{preset:3}}));assert.throws(()=>brainFlowDevice({ppg:{preset:0,channels:['row:1','row:1']}}));
});
