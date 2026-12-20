import test from 'node:test';
import assert from 'node:assert/strict';
import { createHealthApi } from '../dist/api/index.js';
import { neurosityDevice, connectNeurosity, decodeNeurosityBluetooth, neurosityBluetoothToSignalBlock, neurosityEpochToSignalBlock } from '../dist/local/neurosity.js';
import { SignalProcessor } from '../dist/processing/index.js';
import { createNodeSignalProcessor } from '../dist/node/index.js';
const tick = () => new Promise(resolve => setTimeout(resolve, 0));
const info = () => ({ deviceId: 'crown-1', deviceNickname: 'Synthetic Crown', channelNames: ['C3', 'C4'], channels: 2, samplingRate: 250, manufacturer: 'Neurosity', model: 'Crown', modelName: 'Crown', modelVersion: '3', osVersion: '16.0.0', apiVersion: '1' });
const epoch = () => ({ data: [[0, -1, 2], [3, 4, 5]], info: { channelNames: ['C3', 'C4'], samplingRate: 250, startTime: 1700000000000 } });
function subject(initial) {
  const listeners = new Set();let current = initial;
  return { listeners, subscribe(observer) { listeners.add(observer);if (current !== undefined) observer.next(current);return { unsubscribe() { listeners.delete(observer); } }; }, next(value) { current = value;for (const observer of [...listeners]) observer.next(value); }, error(error) { for (const observer of [...listeners]) observer.error(error); }, complete() { for (const observer of [...listeners]) observer.complete(); } };
}
function fixture(extra = {}) {
  const subjects = new Map(), get = name => { if (!subjects.has(name)) subjects.set(name, subject());return subjects.get(name); };
  const auth = subject({ uid: 'owner' }), device = subject(info()), state = subject({ connected: true, activeMode: 'wifi', streamingMode: 'wifi-only' });
  let disposed = 0, opens = 0, authenticate = 0;
  const sdk = { async selectDevice(select) { return select([info()]); }, async getSelectedDevice() { return info(); }, async getInfo() { return info(); }, async getDevices() { return [info()]; },
    onAuthStateChanged: () => auth, onDeviceChange: () => device, streamingState: () => state,
    brainwaves: name => get(name), ...Object.fromEntries(['accelerometer', 'signalQuality', 'signalQualityV2', 'status', 'settings', 'focus', 'calm', 'osVersion'].map(name => [name, () => get(name)])), nativeOnly: () => 42, ...extra };
  const options = { createClient() { opens++;return sdk; }, async dispose(value) { assert.strictEqual(value, sdk);disposed++; }, async authenticate() { authenticate++; }, deviceId: 'crown-1', expectedUserId: 'owner' };
  return { sdk, options, auth, device, state, get, subjects, get disposed() { return disposed; }, get opens() { return opens; }, get authenticated() { return authenticate; } };
}
test('construction is inert; common rawUnfiltered getter retains native identity and full SDK tools', async () => {
  const f = fixture(), board = createHealthApi({ crown: neurosityDevice(f.options) }).device('crown');
  assert.equal(f.opens, 0);await board.start(f.options);assert.equal(f.authenticated, 1);assert.equal(board.api.connection().sdk.nativeOnly(), 42);
  const pending = board.getEeg();await tick();const raw = epoch();f.get('rawUnfiltered').next(raw);const result = await pending;
  assert.equal(result.status, 'ok');assert.strictEqual(result.data.eeg, raw);assert.strictEqual(result.raw.native, raw);assert.equal(result.raw.kind, 'rawUnfiltered');
  assert.equal(f.get('rawUnfiltered').listeners.size, 0);assert.equal(f.disposed, 0);assert.equal((await board.getSleep()).status, 'unsupported');await board.disconnect();assert.equal(f.disposed, 1);
  assert.equal(f.auth.listeners.size + f.device.listeners.size + f.state.listeners.size, 0);
});
test('PSD and powerByBand are distinct native outputs, not time-domain arrays', async () => {
  for (const label of ['psd', 'powerByBand']) {
    const f = fixture(), board = createHealthApi({ crown: neurosityDevice({ ...f.options, eeg: label }) }).device('crown');await board.start(f.options);
    const raw = label === 'psd' ? { label, psd: [[1, 2], [3, 4]], freqs: [0, 2], info: { ...epoch().info, notchFrequency: '60Hz' } } : { gamma: [0, 1], beta: [0, 1], alpha: [0, 1], theta: [0, 1], delta: [0, 1], info: epoch().info };
    const pending = board.getEeg();await tick();f.get(label).next(raw);assert.strictEqual((await pending).data.eeg, raw);await board.disconnect();
  }
});
test('transport fallback is recorded as observed metadata without relabeling cloud traffic local', async () => {
  const f = fixture(), readings = [], connection = await connectNeurosity({ ...f.options, onReading: r => { readings.push(r); } });connection.start(['raw']);
  f.get('raw').next(epoch());f.state.next({ connected: true, activeMode: 'bluetooth', streamingMode: 'bluetooth-with-wifi-fallback' });f.get('raw').next(epoch());
  assert.equal(readings[0].transport.activeMode, 'wifi');assert.equal(readings[1].transport.activeMode, 'bluetooth');assert.equal(readings[0].kind, 'raw');await connection.close();
});
test('common motion and selected diagnostic event streams retain units, zeros and native fields', async () => {
  const f = fixture(), board = createHealthApi({ crown: neurosityDevice({ ...f.options, events: ['signalQualityV2'] }) }).device('crown');await board.start(f.options);
  const motion = { timestamp: 0, acceleration: 0, inclination: 0, orientation: 0, pitch: 0, roll: 0, x: 0, y: -2, z: 3 };
  const pending = board.getAccelerometer();await tick();f.get('accelerometer').next(motion);assert.strictEqual((await pending).data.accelerometer, motion);
  const quality = { score: 0, standardDeviation: 0, spectrumSlope: -2, status: 'degraded' }, native = { timestamp: 0, overall: quality, byChannel: { C3: quality, C4: quality } };
  const events = board.getEvents();await tick();f.get('signalQualityV2').next(native);assert.strictEqual((await events).data.events.native, native);await board.disconnect();
});
test('explicit device selection rejects no match/duplicate and disposes failed setup', async () => {
  for (const devices of [[], [info(), info()]]) { const f = fixture({ async selectDevice(select) { return select(devices); } });await assert.rejects(connectNeurosity({ ...f.options, onReading() {} }), /identity-changed/);assert.equal(f.disposed, 1); }
});
test('late noncancelable SDK login is fenced then disposed; no device is selected after abort', async () => {
  const f = fixture();let release;f.options.authenticate = () => new Promise(resolve => { release = resolve; });const controller = new AbortController();
  const pending = connectNeurosity({ ...f.options, signal: controller.signal, onReading() {} });await tick();controller.abort();release();
  await assert.rejects(pending, /aborted/);assert.equal(f.disposed, 1);assert.equal(f.auth.listeners.size, 0);
});
test('account/device changes close acquisition, sanitize errors, and ignore callbacks after shutdown', async () => {
  for (const kind of ['auth', 'device']) {
    const f = fixture(), errors = [], readings = [], connection = await connectNeurosity({ ...f.options, onReading: r => { readings.push(r); }, onError: e => errors.push(e) });connection.start(['raw']);
    const stale = [...f.get('raw').listeners][0];f[kind].next(kind === 'auth' ? { uid: 'other-owner' } : { ...info(), deviceId: 'other' });await tick();
    assert.equal(connection.closed, true);assert.equal(f.disposed, 1);assert.equal(errors[0].code, 'identity-changed');stale.next(epoch());assert.equal(readings.length, 0);
  }
});
test('unsupported optional method fails before other streams subscribe; errors/completion close upstream', async () => {
  const f = fixture({ signalQualityV2: undefined }), connection = await connectNeurosity({ ...f.options, onReading() {} });
  assert.throws(() => connection.start(['raw', 'signalQualityV2']), /unsupported/);assert.equal(f.get('raw').listeners.size, 0);await connection.close();
  for (const type of ['error', 'complete']) { const g = fixture(), errors = [], c = await connectNeurosity({ ...g.options, onReading() {}, onError: e => errors.push(e) });c.start(['raw']);g.get('raw')[type](new Error('private-token'));await tick();assert.equal(c.closed, true);assert.equal(errors[0].message.includes('private-token'), false); }
});
test('bounded callback work closes visibly on overload; no silent ring replacement', async () => {
  const f = fixture(), errors = [];let release;const credit = new Promise(resolve => { release = resolve; });
  const connection = await connectNeurosity({ ...f.options, maxBufferedReadings: 1, onReading: () => credit, onError: e => errors.push(e) });connection.start(['raw']);
  f.get('raw').next(epoch());f.get('raw').next(epoch());await tick();assert.equal(connection.closed, true);assert.equal(errors[0].code, 'capacity');assert.equal(f.disposed, 1);release();await tick();assert.equal(connection.stats().pending, 0);
});
test('malformed or misbound outputs fail; unknown finite native extensions survive', async () => {
  for (const mutate of [v => { v.data[0][0] = NaN; }, v => { v.info.samplingRate = 500; }, v => { v.info.channelNames.reverse(); }, v => { v.data[1].pop(); }, v => { Object.defineProperty(v, 'private', { enumerable: true, get() { assert.fail('getter ran'); } }); }]) {
    const f = fixture(), errors = [], c = await connectNeurosity({ ...f.options, onReading() {}, onError: e => errors.push(e) });c.start(['raw']);const raw = epoch();mutate(raw);f.get('raw').next(raw);await tick();assert.equal(c.closed, true);assert.ok(errors.length);
  }
  const f = fixture(), readings = [], c = await connectNeurosity({ ...f.options, onReading: r => { readings.push(r); } });c.start(['raw']);const raw = { ...epoch(), firmwareExtension: { quality: 0 } };f.get('raw').next(raw);assert.strictEqual(readings[0].native, raw);await c.close();
});
test('synchronous subscribe callbacks and observer-factory errors cannot leak guard subscriptions', async () => {
  const f = fixture({ onDeviceChange() { throw Error('secret'); } });await assert.rejects(connectNeurosity({ ...f.options, onReading() {} }), /source-error/);assert.equal(f.auth.listeners.size, 0);assert.equal(f.disposed, 1);
  const g = fixture();g.auth.next(null);await assert.rejects(connectNeurosity({ ...g.options, onReading() {} }), /identity-changed|closed/);assert.equal(g.auth.listeners.size, 0);
});
test('reusing a native SDK is rejected without disposing another owner session', async () => {
  const f = fixture(), c = await connectNeurosity({ ...f.options, onReading() {} });await assert.rejects(connectNeurosity({ ...f.options, onReading() {} }), /sdk-reused/);assert.equal(f.disposed, 0);await c.close();
});
test('failed setup waits for the owned SDK disposer instead of racing an incomplete cleanup', async () => {
  const f = fixture();f.auth.next({ uid: 'other-owner' });let release, settled = false;
  f.options.dispose = () => new Promise(resolve => { release = resolve; });
  const pending = connectNeurosity({ ...f.options, onReading() {} });void pending.catch(() => { settled = true; });
  await tick();assert.equal(settled, false);assert.equal(f.auth.listeners.size, 0);release();await assert.rejects(pending, /identity-changed|closed/);
});
test('common read cancellation releases this SDK and its diagnostic observers once', async () => {
  const f = fixture(), board = createHealthApi({ crown: neurosityDevice(f.options) }).device('crown');await board.start(f.options);
  const controller = new AbortController(), pending = board.getEeg({ signal: controller.signal });await tick();controller.abort();
  assert.equal((await pending).status, 'aborted');await tick();assert.equal(f.disposed, 1);assert.equal(f.get('rawUnfiltered').listeners.size, 0);assert.equal(f.auth.listeners.size, 0);await board.disconnect();assert.equal(f.disposed, 1);
});
test('host-pinned registry setup needs no client login function and rejects identity overrides before SDK creation', async () => {
  const f = fixture(), board = createHealthApi({ crown: neurosityDevice(f.options) }).device('crown');
  assert.equal((await board.setup({ deviceId: 'different-device' })).status, 'source-error');assert.equal(f.opens, 0);
  assert.equal((await board.setup({ expectedUserId: 'different-owner' })).status, 'source-error');assert.equal(f.opens, 0);
  await board.start({ authenticate() { assert.fail('request cannot override host login'); } });assert.equal(f.opens, 1);assert.equal(f.authenticated, 1);await board.disconnect();
});
function packet(times = [1700000000000n, 1700000000004n], markers = [0, 65535]) {
  const bytes = new Uint8Array(26 * times.length), view = new DataView(bytes.buffer);
  times.forEach((time, i) => { const offset = 26 * i;view.setBigUint64(offset, time, false);view.setUint16(offset + 8, markers[i], false);view.setFloat64(offset + 10, -0.5 + i, false);view.setFloat64(offset + 18, 10.25 + i, false); });return bytes;
}
test('binary codec preserves exact large timestamps/marker words and honors DataView offsets', () => {
  const bytes = packet([9007199254740993n, 9007199254740997n]), padded = new Uint8Array(bytes.length + 8);padded.set(bytes, 3);
  const decoded = decodeNeurosityBluetooth(new DataView(padded.buffer, 3, bytes.length), { channelNames: ['C3', 'C4'], sampleRateHz: 250 });
  assert.equal(decoded.timestampsMs[0], 9007199254740993n);assert.deepEqual([...decoded.markers], [0, 65535]);assert.deepEqual([...decoded.channels[0].values], [-0.5, 0.5]);
  assert.throws(() => neurosityBluetoothToSignalBlock(decoded, { source: { targetUserId: 'u', connectionId: 'c', deviceId: 'd', transport: 'bluetooth' }, sequence: 0, unit: 'native' }), /invalid-output/);
});
test('binary codec rejects partial frames, invalid formats, shared buffers and nonfinite samples', () => {
  const options = { channelNames: ['C3', 'C4'], sampleRateHz: 250 };
  for (const bytes of [new Uint8Array(), packet().slice(1), new Uint8Array(new SharedArrayBuffer(26))]) assert.throws(() => decodeNeurosityBluetooth(bytes, options));
  assert.throws(() => decodeNeurosityBluetooth(packet(), { ...options, maxSamples: 1 }), /capacity/);
  const bytes = packet();new DataView(bytes.buffer).setFloat64(10, Infinity, false);assert.throws(() => decodeNeurosityBluetooth(bytes, options));
});
test('DSP conversion makes owned arrays and detects native clock gaps without resampling', () => {
  const source = { targetUserId: 'u', connectionId: 'c', deviceId: 'crown-1', transport: 'neurosity-sdk' };
  const raw = epoch(), block = neurosityEpochToSignalBlock({ kind: 'rawUnfiltered', native: raw, deviceId: 'crown-1' }, { source, sequence: 0, unit: 'native' });
  const result = new SignalProcessor({ channels: { C3: [{ type: 'affine', scale: 2, outputUnit: 'native' }] } }).process(block);
  assert.deepEqual([...result.channels[0].values], [0, -2, 4]);assert.deepEqual(raw.data[0], [0, -1, 2]);
  const decoded = decodeNeurosityBluetooth(packet(), { channelNames: ['C3', 'C4'], sampleRateHz: 250 });
  const dense = neurosityBluetoothToSignalBlock(decoded, { source, sequence: 1, unit: 'native' });assert.notStrictEqual(dense.channels[0].values.buffer, decoded.channels[0].values.buffer);
  decoded.timestampsMs[1] += 100n;assert.throws(() => neurosityBluetoothToSignalBlock(decoded, { source, sequence: 2, unit: 'native' }), /invalid-output/);
});
test('EEG epochs run in an actual dedicated DSP worker while raw data remains untouched', async () => {
  const raw = epoch(), reading = { kind: 'rawUnfiltered', native: raw, deviceId: 'crown-1' };
  const source = { targetUserId: 'u', connectionId: 'c', deviceId: 'crown-1', transport: 'neurosity-sdk' };
  const worker = createNodeSignalProcessor({ channels: { C3: [{ type: 'moving-average', samples: 2 }] } });
  try {
    await worker.ready;const block = neurosityEpochToSignalBlock(reading, { source, sequence: 0, unit: 'native' });
    const pending = worker.process(block, { transfer: true });assert.equal(block.channels[0].values.byteLength, 0);
    assert.deepEqual([...(await pending).channels[0].values], [0, -0.5, 0.5]);assert.deepEqual(raw.data[0], [0, -1, 2]);
  } finally { worker.close(); }
});
