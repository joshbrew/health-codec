import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { stat } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { createHealthApi } from 'health-codec/api';

const rate = 250, batchSamples = 16, capacitySamples = 256;
const source = transport => ({
  targetUserId: 'synthetic-only', connectionId: randomUUID(), deviceId: 'synthetic-' + transport, transport,
});

async function library(name) {
  const path = process.env[name];
  if (!path || !isAbsolute(path) || !(await stat(path).catch(() => null))?.isFile()) {
    throw Error('Set ' + name + ' to an absolute path to the native library');
  }
  return path;
}

async function waitFor(read, name) {
  const until = performance.now() + 4000;
  do {
    const value = await read();
    if (value) return value;
    await delay(15);
  } while (performance.now() < until);
  throw Error('Timed out waiting for ' + name);
}

function verifyBatch(batch) {
  assert.ok(batch.timestamps instanceof Float64Array);
  assert.ok(batch.timestamps.length > 0 && batch.timestamps.length <= batchSamples);
  for (const [index, time] of batch.timestamps.entries()) {
    assert.ok(Number.isFinite(time) && time > 0);
    if (index) assert.ok(time >= batch.timestamps[index - 1]);
  }
  assert.equal(batch.sampleRateHz, rate);
  assert.ok(batch.channels.every(channel => channel.values.length === batch.timestamps.length));
}

async function checkBrainFlow() {
  const libraryPath = await library('HEALTH_CODEC_BRAINFLOW_LIBRARY');
  const { brainFlowDevice } = await import('health-codec-node/brainflow');
  const device = createHealthApi({ board: brainFlowDevice({ eeg: { preset: 0, channels: ['row:1'] } }) }).device('board');
  let report;
  try {
    const ready = await device.setup({ source: source('brainflow'), libraryPath, boardId: -1, batchSamples, capacitySamples });
    assert.equal(ready.status, 'ready', JSON.stringify(ready));
    const session = device.api.connection();
    const { descriptors: [descriptor] } = await session.ready;
    const markerRow = descriptor.metadata.description.marker_channel;
    assert.ok(Number.isInteger(markerRow));
    const marker = 17;
    assert.deepEqual(await session.insertMarker(marker, 0), { inserted: true });
    const reading = await waitFor(async () => {
      const raw = await session.read(0);
      return raw?.channels[markerRow].values.includes(marker) && raw;
    }, 'the BrainFlow software marker');
    verifyBatch(reading);
    assert.ok(reading.timestamps.every(time => time > 1e9));
    const eeg = await device.getEeg();
    assert.equal(eeg.status, 'ok');
    verifyBatch(eeg.raw);
    assert.ok(eeg.data.eeg.channels[0].values.every(Number.isFinite));
    assert.strictEqual(eeg.data.eeg.channels[0].values, eeg.raw.channels[1].values);
    assert.equal(eeg.raw.channels.length, descriptor.channels.length);
    report = { sdk: descriptor.metadata.libraryVersion, rateHz: rate, rawChannels: eeg.raw.channels.length,
      samples: eeg.raw.timestamps.length, clock: 'Unix seconds', markerReceived: true, droppedSamples: eeg.raw.native.droppedSamples };
  } finally {
    await device.disconnect();
  }
  assert.deepEqual(device.api.lastCloseResult, { forced: false });
  return { ...report, gracefulClose: true };
}

async function checkLsl() {
  const libraryPath = await library('HEALTH_CODEC_LSL_LIBRARY');
  const { lslDevice, createLslOutlet, resolveLslStreams } = await import('health-codec-node/lsl');
  const origin = source('liblsl'), sourceId = 'health-codec-preflight-' + randomUUID();
  const makeOutlet = () => createLslOutlet({ libraryPath, source: origin, capacitySamples, outlet: {
    name: 'Health Codec synthetic preflight', type: 'HealthCodecTest', sourceId, format: 'float32',
    sampleRateHz: rate, channels: [{ key: 'signal', label: 'Synthetic signal', unit: 'uV' }],
  } });
  const device = createHealthApi({ inlet: lslDevice(['eeg']) }, { timeoutMs: 6_000 }).device('inlet');
  const discover = (property, value, resolveTimeoutMs = 2000) =>
    resolveLslStreams({ libraryPath, selector: { property, value }, resolveTimeoutMs });
  const setup = (uid, inputSource) => device.setup({ source: inputSource, libraryPath,
    selector: { property: 'uid', value: uid }, includeXml: true, batchSamples, capacitySamples });
  let outlet = makeOutlet();
  async function readFromOutlet(values) {
    const { descriptors: [sent] } = await outlet.ready;
    await waitFor(() => outlet.hasConsumers(), 'the selected LSL inlet');
    const start = await outlet.clock() - 2 / rate;
    const timestamps = new Float64Array([start, start + 1 / rate]);
    const native = { bufferedSamples: 0, capacitySamples, atCapacity: false, droppedSamples: null };
    assert.deepEqual(await outlet.push({ source: origin, streamId: sourceId, sequence: 0, sampleRateHz: rate,
      clockId: sent.clockId, timestamps, channels: [{ key: 'signal', unit: 'uV', values }], native }), { samples: 2 });
    const eeg = await device.getEeg();
    assert.equal(eeg.status, 'ok', JSON.stringify(eeg));
    verifyBatch(eeg.raw);
    assert.deepEqual(eeg.raw.timestamps, timestamps);
    assert.deepEqual(eeg.raw.channels[0].values, values);
    assert.equal(eeg.raw.channels[0].unit, 'uV');
    assert.strictEqual(eeg.data.eeg, eeg.raw);
    return eeg.raw;
  }

  let report, outletClose;
  try {
    await outlet.ready;
    const found = await discover('source_id', sourceId);
    assert.equal(found.length, 1);
    const uid = found[0].id;
    const ready = await setup(uid, origin);
    assert.equal(ready.status, 'ready', JSON.stringify(ready));
    const session = device.api.connection();
    const { descriptors: [descriptor] } = await session.ready;
    assert.match(descriptor.metadata.xml, /<label>Synthetic signal<\/label>/);
    const original = await readFromOutlet(Float32Array.of(1.25, -2.5));
    const correction = await session.clockCorrection();
    assert.equal(correction.sourceClockId, original.clockId);
    assert.ok(Number.isFinite(correction.offsetSeconds));
    assert.ok(Number.isFinite(correction.uncertaintySeconds) && correction.uncertaintySeconds >= 0);

    assert.deepEqual(await outlet.close(), { forced: false });
    outlet = makeOutlet();
    await outlet.ready;
    const lost = await device.getEeg();
    // liblsl reports lsl_lost_error (-2) when recover is disabled.
    assert.equal(lost.status, 'source-error', JSON.stringify(lost));
    assert.equal(lost.code, 'LSL_-2');
    await device.disconnect();
    assert.equal(session.closed, true);

    const replacement = await discover('source_id', sourceId);
    assert.equal(replacement.length, 1);
    const replacementUid = replacement[0].id;
    assert.notEqual(replacementUid, uid);
    assert.deepEqual(await discover('uid', uid, 500), []);
    const newSource = { ...origin, connectionId: randomUUID() };
    assert.equal((await setup(replacementUid, newSource)).status, 'ready');
    const resumed = await readFromOutlet(Float32Array.of(4.5, 8));
    assert.equal(resumed.streamId, replacementUid);
    assert.equal(resumed.sequence, 0);
    assert.notEqual(resumed.clockId, original.clockId);
    assert.deepEqual(resumed.source, newSource);

    report = { sdk: descriptor.metadata.libraryVersion, rateHz: rate, rawChannels: original.channels.length,
      samples: original.timestamps.length, clock: 'Original LSL source seconds', offsetSeconds: correction.offsetSeconds,
      uncertaintySeconds: correction.uncertaintySeconds, droppedSamples: original.native.droppedSamples,
      restart: { lossCode: lost.code, staleUidAbsent: true, explicitReopen: true, newSourceClock: true } };
  } finally {
    try { await device.disconnect(); }
    finally { outletClose = await outlet.close(); }
  }
  assert.deepEqual(device.api.lastCloseResult, { forced: false });
  assert.deepEqual(outletClose, { forced: false });
  return { ...report, gracefulClose: true };
}

const backends = new Map([['lsl', checkLsl], ['brainflow', checkBrainFlow]]);
const selected = process.argv.slice(2);
if (!selected.length || new Set(selected).size !== selected.length || selected.some(name => !backends.has(name))) {
  throw Error('Usage: node examples/research-preflight.mjs lsl | brainflow | lsl brainflow');
}
const checks = {};
for (const name of selected) checks[name] = await backends.get(name)();
console.log(JSON.stringify({ platform: process.platform, architecture: process.arch, source: 'synthetic', checks }, null, 2));
