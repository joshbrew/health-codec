import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Worker } from 'node:worker_threads';
import { createHealthApi } from '../dist/api/index.js';
import { createBitalinoDecoder, decodeBitalinoState, connectBitalino, bitalinoDevice, bitalinoBatchToSignalBlock, openBitalinoSerialPort } from '../dist/local/bitalino.js';
const fixtures = JSON.parse(await readFile(new URL('./fixtures/bitalino.json', import.meta.url), 'utf8'));
const source = { targetUserId: 'synthetic', connectionId: 'fixture', deviceId: 'bitalino-fixture', transport: 'test-byte-port' };
const bytes = hex => Uint8Array.from(Buffer.from(hex, 'hex'));
const frames = (channels, sequences) => sequences.map(sequence => fixtures.frames.find(f => JSON.stringify(f.channels) === JSON.stringify(channels) && f.sequence === sequence));
const wire = list => Uint8Array.from(Buffer.concat(list.map(f => Buffer.from(f.hex, 'hex'))));
const tick = () => new Promise(resolve => setTimeout(resolve, 0));
function fakePort(packets = []) {
  let closed = false, waiting, closes = 0;const queue = [...packets], writes = [], times = [];
  const port = { ready: Promise.resolve(), get closed() { return closed; },
    async read() { if (closed) throw Error('closed');if (!queue.length) return new Promise((resolve, reject) => { waiting = { resolve, reject }; });return { bytes: queue.shift(), receivedTimeMs: 12345 }; },
    async write(input) { if (closed) throw Error('closed');writes.push([...input]);times.push(Date.now()); },
    async close() { closes++;closed = true;waiting?.reject(Error('closed'));waiting = undefined;return { forced: false }; },
  };
  return { port, writes, times, get closes() { return closes; }, push(data) { if (waiting) { waiting.resolve({ bytes: data, receivedTimeMs: 12345 });waiting = undefined; } else queue.push(data); } };
}
const options = f => ({ source, model: 'bitalino-2', channels: [0, 1], sampleRateHz: 1000, batchSamples: 2, openPort: () => f.port });
test('independent CRC/bit decoder matches 1,008 official-reference-verified vectors for all 63 masks', () => {
  assert.equal(fixtures.frames.length, 1008);
  for (const expected of fixtures.frames) {
    const decoder = createBitalinoDecoder(expected.channels), frame = decoder.decodeFrame(bytes(expected.hex));
    assert.equal(frame.sequence, expected.sequence);assert.deepEqual(frame.digital, expected.digital);assert.deepEqual(frame.analog.map(c => c.count), expected.values);
    assert.deepEqual(frame.analog.map(c => c.resolutionBits), expected.channels.map((_, i) => i < 4 ? 10 : 6));assert.deepEqual([...frame.raw], [...bytes(expected.hex)]);
  }
});
test('every single-bit mutation is rejected for a full frame; view offsets and raw ownership are exact', () => {
  const item = frames([0, 1, 2, 3, 4, 5], [9])[0], raw = bytes(item.hex), decoder = createBitalinoDecoder(item.channels);
  for (let bit = 0; bit < raw.length * 8; bit++) { const broken = raw.slice();broken[Math.floor(bit / 8)] ^= 1 << bit % 8;assert.throws(() => decoder.decodeFrame(broken), /crc/); }
  const padded = new Uint8Array(raw.length + 10);padded.set(raw, 3);const decoded = decoder.decodeFrame(padded.subarray(3, 3 + raw.length));padded.fill(0);assert.deepEqual([...decoded.raw], [...raw]);
  assert.throws(() => decoder.decodeFrame(raw.subarray(1)));assert.throws(() => createBitalinoDecoder([0, 0]));
});
test('idle state formats match the official 2.0 and 5.2 responses, including the unedited extra byte', () => {
  for (const item of fixtures.states) { const state = decodeBitalinoState(bytes(item.hex), item.model);assert.deepEqual([...state.analogChannels], item.analog);assert.equal(state.battery, item.battery);assert.equal(state.batteryThreshold, item.threshold);assert.deepEqual(state.digitalChannels, item.digital);assert.deepEqual([...state.extra], item.extra); }
});
test('fragmented/coalesced reads preserve raw channels/digital/counters and pace startup writes', async () => {
  const expected = frames([0, 1], [15, 0]), input = wire(expected), f = fakePort([input.subarray(0, 1), input.subarray(1, 5), input.subarray(5)]);
  const connection = await connectBitalino(options(f));assert.equal(f.writes.length, 0);const batch = await connection.read();
  assert.deepEqual(f.writes, [[195], [13]]);assert.ok(f.times[1] - f.times[0] >= 95);assert.deepEqual([...batch.sequences], [15, 0]);assert.equal(batch.counter.discontinuities, 0);assert.equal(batch.receivedTimeMs, 12345);
  assert.deepEqual([...batch.analog[0].counts], expected.map(e => e.values[0]));assert.deepEqual([...batch.raw], [...input]);assert.equal(batch.firstReceivedSampleIndex, 0);
  assert.deepEqual(await connection.close(), { forced: false, stopCommandSent: true });assert.deepEqual(f.writes.at(-1), [0]);assert.equal(connection.state, 'closed');
});
test('common getters map only explicit sensor channels while raw retains every selected signal', async () => {
  const f = fakePort([wire(frames([0, 1], [0, 1, 2, 3]))]);
  const board = createHealthApi({ sensor: bitalinoDevice('bitalino-2', { ecg: [0], emg: [1] }, { sampleRateHz: 1000, source, openPort: () => f.port, batchSamples: 2 }) }).device('sensor');
  await board.start({});assert.equal(f.writes.length, 0);const first = await board.getEcg();assert.equal(first.status, 'ok');assert.equal(first.data.ecg.analog.length, 1);assert.equal(first.raw.analog.length, 2);assert.strictEqual(first.data.ecg.analog[0].counts, first.raw.analog[0].counts);
  const snapshot = first.raw.analog[0].counts.slice(), second = await board.getEmg();assert.equal(second.raw.firstReceivedSampleIndex, 2);assert.deepEqual(first.raw.analog[0].counts, snapshot);assert.equal((await board.getSleep()).status, 'unsupported');await board.disconnect();assert.deepEqual(board.api.lastCloseResult, { forced: false, stopCommandSent: true });
});
test('CRC and counter discontinuities fail closed without speculative resynchronization', async () => {
  for (const type of ['crc', 'counter']) {
    const raw = wire(frames([0, 1], type === 'counter' ? [0, 2] : [0, 1]));if (type === 'crc') raw[0] ^= 1;
    const f = fakePort([raw]), connection = await connectBitalino(options(f));await assert.rejects(connection.read(), new RegExp(type === 'crc' ? 'crc' : 'discontinuity'));assert.equal(connection.closed, true);assert.equal(f.closes, 1);
  }
});
test('report mode retains ambiguous loss evidence and refuses dense DSP after a session gap', async () => {
  const f = fakePort([wire(frames([0, 1], [0, 2, 3, 4]))]), connection = await connectBitalino({ ...options(f), discontinuity: 'report' });
  const batch = await connection.read();assert.equal(batch.counter.minimumMissingSamples, 1);assert.equal(batch.counter.exactDroppedSamples, null);assert.throws(() => bitalinoBatchToSignalBlock(batch), /discontinuity/);
  const next = await connection.read();assert.equal(next.counter.discontinuities, 0);assert.equal(next.counter.totalDiscontinuities, 1);assert.throws(() => bitalinoBatchToSignalBlock(next));await connection.close();
});
test('initial native state/version preserve bytes; model1 never exposes unsupported native methods', async () => {
  const f = fakePort([new TextEncoder().encode('BITalino synthetic v2\r\n'), bytes(fixtures.states[0].hex)]), connection = await connectBitalino(options(f));
  assert.equal((await connection.version()).text, 'BITalino synthetic v2');assert.equal((await connection.getState()).battery, fixtures.states[0].battery);assert.deepEqual(f.writes, [[7], [11]]);await connection.close();
  const g = fakePort(), legacy = await connectBitalino({ ...options(g), model: 'bitalino-1' });assert.equal('getState' in legacy, false);assert.equal('setPwm' in legacy, false);await legacy.close();
});
test('explicit output commands use native byte shapes and reject invalid PWM before writing a prefix', async () => {
  const f = fakePort(), connection = await connectBitalino(options(f));await connection.setBatteryThreshold(42);await connection.setDigitalOutputs([1, 0]);await connection.setPwm(123);
  assert.deepEqual(f.writes, [[168], [183], [163], [123]]);assert.deepEqual(await connection.close(), { forced: false, stopCommandSent: false });
  const g = fakePort(), bad = await connectBitalino(options(g));await assert.rejects(bad.setPwm(999), /input/);assert.equal(g.writes.length, 0);
});
test('bounded read/close cancellation wakes pending operations and preserves exclusive port ownership', async () => {
  const f = fakePort(), controller = new AbortController(), connection = await connectBitalino({ ...options(f), signal: controller.signal });
  await assert.rejects(connectBitalino(options(f)), /ownership/);assert.equal(f.closes, 0);
  const read = connection.read();await new Promise(resolve => setTimeout(resolve, 120));controller.abort();await assert.rejects(read, /aborted|closed/);assert.equal(f.closes, 1);
});
test('late port opening and slow-loris version replies are fenced by a total operation deadline', async () => {
  const f = fakePort();let release;
  const pending = connectBitalino({ ...options(f), timeoutMs: 20, openPort: () => new Promise(resolve => { release = resolve; }) });await assert.rejects(pending, /deadline/);release(f.port);await tick();assert.equal(f.port.closed, true);
  const g = fakePort([Uint8Array.of(66)]), connection = await connectBitalino({ ...options(g), timeoutMs: 30 });await assert.rejects(connection.version(), /deadline/);assert.equal(g.port.closed, true);
});
test('calibration uses explicit new arrays with a sample clock and leaves native ADC data unchanged', async () => {
  const f = fakePort([wire(frames([0, 1], [0, 1]))]), connection = await connectBitalino(options(f)), batch = await connection.read();
  const block = bitalinoBatchToSignalBlock(batch, { channels: [0], calibration: { 0: { scale: 0.01, offset: -1, unit: 'test-unit' } } });
  assert.equal(block.startTimeMs, 0);assert.match(block.clockId, /nominal-received-samples/);assert.equal(block.channels[0].values[0], -1);assert.equal(batch.analog[0].counts[0], 0);assert.equal(block.channels[0].unit, 'test-unit');await connection.close();
});
function serialFixture() {
  let controller;const writes = [], native = { readable: null, writable: null, async open(config) { this.config = config;this.readable = new ReadableStream({ start(c) { controller = c; } });this.writable = new WritableStream({ write(value) { writes.push([...value]); } }); }, async close() { this.readable = null;this.writable = null; } };
  return { native, writes, push(value) { controller.enqueue(value); } };
}
test('Web Serial/RFCOMM adapter owns configured port I/O and releases reader/writer locks', async () => {
  const f = serialFixture(), port = openBitalinoSerialPort(f.native);await port.ready;assert.equal(f.native.config.baudRate, 115200);assert.throws(() => openBitalinoSerialPort(f.native), /ownership/);
  const pending = port.read();f.push(Uint8Array.of(1, 2, 3));assert.deepEqual([...(await pending).bytes], [1, 2, 3]);await port.write(Uint8Array.of(7));assert.deepEqual(f.writes, [[7]]);
  assert.deepEqual(await port.close(), { forced: false });assert.equal(f.native.readable, null);assert.equal(f.native.writable, null);
});
test('a pending serial read is canceled during close; late native opens remain quarantined', async () => {
  const f = serialFixture(), port = openBitalinoSerialPort(f.native);await port.ready;const read = port.read();void read.catch(() => {});await tick();assert.deepEqual(await port.close(), { forced: false });await assert.rejects(read, /closed/);
  const g = serialFixture();let release;const original = g.native.open.bind(g.native);g.native.open = config => new Promise(resolve => { release = async () => { await original(config);resolve(); }; });
  const late = openBitalinoSerialPort(g.native, { timeoutMs: 20, closeTimeoutMs: 20 });await assert.rejects(late.ready, /deadline/);assert.throws(() => openBitalinoSerialPort(g.native), /ownership/);await release();await tick();assert.equal(g.native.readable, null);
});
test('exact acquisition, CRC parsing and DSP run together in an actual worker', async () => {
  const selected = frames([0, 1], [0, 1]);
  const worker = new Worker(new URL('./fixtures/bitalino-worker.mjs', import.meta.url), { workerData: { hex: Buffer.from(wire(selected)).toString('hex') } });
  try {
    const result = await new Promise((resolve, reject) => { worker.once('message', resolve);worker.once('error', reject);worker.once('exit', code => { if (code) reject(Error('worker failed')); }); });
    assert.ok(result.threadId > 0);assert.deepEqual([...result.raw.analog[0].counts], selected.map(f => f.values[0]));assert.deepEqual([...result.processed.channels[0].values], [0, selected[1].values[0] / 2]);assert.deepEqual(result.close, { forced: false, stopCommandSent: true });
  } finally { await worker.terminate(); }
});
