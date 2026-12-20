import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
import {createBrainFlowSession,createLslOutlet,createLslSession,resolveLslStreams} from '../src/index.mjs';
import {startNativeGateway} from '../src/gateway.mjs';
import {createHealthApi} from 'health-codec/api';
import {gatewayDevice} from 'health-codec/api/bridges';
const require=createRequire(import.meta.url),libraryPath=process.env.HEALTH_CODEC_BRAINFLOW_LIBRARY??join(dirname(require.resolve('brainflow/package.json')),'brainflow/lib',process.platform==='win32'?'BoardController.dll':process.platform==='darwin'?'libBoardController.dylib':'libBoardController.so');
const lsl = process.env.HEALTH_CODEC_LSL_LIBRARY ?? fileURLToPath(
  new URL('../../../.temp/health-codec-native-sdks/liblsl-1.17.7/liblsl-1.17.7-Win_amd64/bin/lsl.dll', import.meta.url),
);
const workerUrl = new URL('./fixtures/browser-gateway-worker.mjs', import.meta.url);

function installBrowserWorkers(t) {
  const workers=[],original=globalThis.Worker;
  globalThis.Worker=class {
    constructor(url){this.worker=new Worker(url);workers.push(this);this.worker.on('message',data=>this.onmessage?.({data}));this.worker.on('error',error=>this.onerror?.(error));}
    postMessage(message){this.worker.postMessage(message);}terminate(){this.terminated??=this.worker.terminate();return this.terminated;}
  };
  t.after(async () => {
    globalThis.Worker = original;
    await Promise.all(workers.map(worker => worker.terminate()));
  });
  return workers;
}

test('common browser gateway runs the shipped socket/decoder worker against a real native BrainFlow host',{skip:!existsSync(libraryPath),timeout:12000},async t=>{
  const workers=installBrowserWorkers(t);let native;
  const source={targetUserId:'synthetic-owner',connectionId:'browser-common',deviceId:'synthetic-board',transport:'brainflow'};
  const gateway=await startNativeGateway({allowedOrigins:['http://127.0.0.1:4174'],streams:{approved:{name:'Synthetic board',create:()=>native=createBrainFlowSession({libraryPath,source,boardId:-1,batchSamples:8}),operations:['read']}}});
  const device=createHealthApi({board:gatewayDevice(['eeg'])}).device('board');
  try{
    assert.equal((await device.setup({url:gateway.url,token:gateway.token,streamId:'approved',workerUrl})).status,'ready');
    const result=await device.getEeg();assert.equal(result.status,'ok');assert.strictEqual(result.raw,result.data.eeg);assert.ok(result.raw.timestamps.every(t=>t>1e9));assert.equal(result.raw.native.droppedSamples,null);assert.equal(result.raw.channels.length,32);
    const stream=device.stream('eeg');assert.equal((await stream.next()).value.status,'ok');const pulls=device.api.stats().pulls;await new Promise(resolve=>setTimeout(resolve,30));assert.equal(device.api.stats().pulls,pulls);await stream.return();assert.equal(native.closed,false);
    await device.disconnect();await Promise.all(workers.map(w=>w.terminated));
  }finally{await device.disconnect();await gateway.close();}
  assert.equal(native.closed,true);
});

test('browser gateway reports native LSL publisher loss and closes the selected session', {
  skip: !existsSync(lsl), timeout: 15_000,
}, async t => {
  const workers = installBrowserWorkers(t);
  const sourceId = 'gateway-loss-' + randomUUID();
  const source = { targetUserId: 'synthetic-owner', connectionId: randomUUID(), deviceId: 'test-outlet', transport: 'lsl' };
  const outlet = createLslOutlet({ libraryPath: lsl, source, outlet: {
    name: 'Synthetic gateway loss test', type: 'HealthCodecTest', sourceId, format: 'float32',
    sampleRateHz: 0, channels: [{ key: 'event', unit: 'code' }],
  } });
  const device = createHealthApi({ inlet: gatewayDevice(['events']) }, { timeoutMs: 6_000 }).device('inlet');
  let gateway, native;
  try {
    const { descriptors: [publisher] } = await outlet.ready;
    const selector = { property: 'source_id', value: sourceId };
    const [selected] = await resolveLslStreams({ libraryPath: lsl, selector, resolveTimeoutMs: 2_000 });
    gateway = await startNativeGateway({
      allowedOrigins: ['http://127.0.0.1:4174'],
      streams: { inlet: { name: 'Test outlet', create: () => {
        native = createLslSession({ libraryPath: lsl, source, selector: { property: 'uid', value: selected.id } });
        return native;
      } } },
    });
    const { url, token } = gateway;
    assert.equal((await device.setup({ url, token, streamId: 'inlet', workerUrl })).status, 'ready');
    const timestamp = await outlet.clock();
    await outlet.push({
      source, streamId: sourceId, sequence: 0, sampleRateHz: 0, clockId: publisher.clockId,
      timestamps: Float64Array.of(timestamp), channels: [{ key: 'event', unit: 'code', values: Float32Array.of(12) }],
      native: { bufferedSamples: 0, capacitySamples: 4096, atCapacity: false, droppedSamples: null },
    });
    const before = await device.getEvents();
    assert.equal(before.status, 'ok');
    assert.deepEqual(before.raw.timestamps, Float64Array.of(timestamp));
    assert.deepEqual(before.raw.channels[0].values, Float32Array.of(12));
    assert.deepEqual(await outlet.close(), { forced: false });
    const lost = await device.getEvents();
    assert.equal(lost.status, 'source-error');
    assert.equal(lost.code, 'LSL_-2');
    assert.equal(workers.length, 1);
    assert.ok(workers[0].terminated);
    await workers[0].terminated;
  } finally {
    try { await device.disconnect(); }
    finally {
      try { await gateway?.close(); }
      finally { await outlet.close(); }
    }
  }
  assert.equal(native.closed, true);
});
