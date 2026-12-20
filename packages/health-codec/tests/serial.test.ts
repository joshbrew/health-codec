import assert from 'node:assert/strict';
import test from 'node:test';
import { interleavedProfile } from '../src/transports/serial/profile';
import { createSerialSession, matchSerialPort } from '../src/transports/serial/session';
import { connectSerial, supportsWebSerial } from '../src/local/serial';
import type { SerialWorkerConfig } from '../src/transports/serial/options';
import type { ProcessedBlock } from '../src/processing/processor';
const pause = <T = void>() => { let resolve!: (value: T) => void; const promise = new Promise<T>(yes => { resolve = yes; }); return { promise, resolve }; };
const info = { usbVendorId: 1234, usbProductId: 99 };
function encoded(values: number[]) { const bytes = new Uint8Array(values.length * 2), view = new DataView(bytes.buffer); values.forEach((v, i) => view.setInt16(i * 2, v, true)); return bytes; }
class Port {
  opened = false; opens = 0; closes = 0; reads = 0; cancels = 0; openGate?: Promise<void>; openEntered = pause(); closeGate?: Promise<void>;
  failOpen = false;
  stream: ReadableStream<Uint8Array>;
  constructor(chunks: Uint8Array[], readonly identifiers = info, stalled = false) {
    let at = 0;
    this.stream = new ReadableStream({ pull: c => { this.reads++; if (at < chunks.length) c.enqueue(chunks[at++]); else if (!stalled) c.close(); }, cancel: () => { this.cancels++; } }, { highWaterMark: 0 });
  }
  getInfo() { return this.identifiers; }
  get readable() { return this.opened ? this.stream : null; }
  async open() { this.opens++; this.openEntered.resolve(); await this.openGate; if (this.failOpen) throw new Error('Port busy'); this.opened = true; }
  async close() { assert.equal(this.stream.locked, false, 'release reader lock before port close'); await this.closeGate; this.closes++; this.opened = false; }
}
const config = (changes: Partial<SerialWorkerConfig> = {}): SerialWorkerConfig => ({
  source: { targetUserId: 'p1', connectionId: 'c1', deviceId: 'logical-device', transport: 'web-serial' }, selection: info,
  open: { baudRate: 115200 }, profile: 'interleaved', settings: { sampleRateHz: 100, channels: [{ key: 'x', unit: 'count' }], format: 'int16', littleEndian: true }, batchSamples: 3, ...changes
});
function harness(ports: Port[], autoAck = true, registry?: Parameters<typeof createSerialSession>[1]) {
  const messages: any[] = [], waits: (() => void)[] = [];
  const session = createSerialSession({ getPorts: async () => ports, now: () => 1000, post(message: any, transfer = []) {
    const received = structuredClone(message, { transfer }); messages.push(received);
    while (waits.length) waits.shift()!();
    if (autoAck && received.type === 'block') queueMicrotask(() => session.handle({ type: 'ack', id: received.id }));
  } }, registry);
  return { session, messages, async wait(type: string, count = 1) { while (messages.filter(m => m.type === type).length < count) await new Promise<void>(done => waits.push(done)); return messages.filter(m => m.type === type)[count - 1]; } };
}
test('raw serial codecs decode int16/int24/float32 with explicit endian order and DataView bounds', () => {
  for (const [format, bytes, expected] of [['int16', [0, 128, 255, 127], [-32768, 32767]], ['int24', [0, 0, 128, 255, 255, 127], [-8388608, 8388607]], ['float32', [0, 0, 192, 63, 0, 0, 16, 192], [1.5, -2.25]]] as const) {
    const codec = interleavedProfile.create({ sampleRateHz: 100, channels: [{ key: 'x', unit: 'count' }, { key: 'y', unit: 'count' }], format, littleEndian: true });
    const input = Uint8Array.from([99, ...bytes, 99]), output = [new Float64Array(1), new Float64Array(1)];
    codec.decodeFrame(new DataView(input.buffer, 1, bytes.length), 0, output, 0); assert.deepEqual(output.map(c => c[0]), [...expected]);
  }
  const codec = interleavedProfile.create({ sampleRateHz: 100, channels: [{ key: 'x', unit: 'count' }], format: 'int16', littleEndian: false }); const output = [new Float64Array(1)]; codec.decodeFrame(new DataView(Uint8Array.from([0x12, 0x34]).buffer), 0, output, 0); assert.equal(output[0][0], 0x1234);
});
test('serial reads preserve arbitrary byte splits, channel layout, partial batches and estimated clocks', { timeout: 2000 }, async () => {
  const raw = encoded([1, 10, 2, 20, 3, 30, 4, 40]);
  // Include views with a nonzero offset in the incoming backing buffer.
  const backing = Uint8Array.from([99, ...raw, 99]); const chunks = [backing.subarray(1, 2), backing.subarray(2, 6), backing.subarray(6, 9), backing.subarray(9, 17)];
  const port = new Port(chunks), h = harness([port]); const settings = { sampleRateHz: 100, channels: [{ key: 'x', unit: 'count' }, { key: 'y', unit: 'count' }], format: 'int16', littleEndian: true };
  h.session.handle({ type: 'start', config: config({ settings }) }); await h.wait('closed');
  const blocks = h.messages.filter(m => m.type === 'block').map(m => m.block as ProcessedBlock);
  assert.deepEqual(blocks.map(b => [...b.channels[0].values]), [[1, 2, 3], [4]]); assert.deepEqual(blocks.map(b => [...b.channels[1].values]), [[10, 20, 30], [40]]);
  assert.deepEqual(blocks.map(b => [b.sequence, b.startTimeMs]), [[0, 1000], [1, 1030]]); assert.equal(blocks[0].clockId, 'host-estimated:c1');
  assert.equal(h.messages.at(-1).reason, 'ended'); assert.equal(port.closes, 1); assert.equal(port.opened, false);
});
test('DSP runs in the acquisition session and carries state between emitted blocks', { timeout: 2000 }, async () => {
  const port = new Port([encoded([1, 2, 3, 4, 5])]), h = harness([port]);
  h.session.handle({ type: 'start', config: config({ batchSamples: 2, processing: { channels: { x: [{ type: 'moving-average', samples: 3 }] } } }) }); await h.wait('closed');
  assert.deepEqual(h.messages.filter(m => m.type === 'block').flatMap(m => [...m.block.channels[0].values]), [1, 1.5, 2, 3, 4]);
});
test('outstanding batches stop acquisition progress until a consumer acknowledgment', { timeout: 2000 }, async () => {
  const port = new Port([encoded([1, 2, 3, 4, 5])]), h = harness([port], false);
  h.session.handle({ type: 'start', config: config({ maxInFlight: 1, batchSamples: 1 }) });
  await h.wait('block'); await Promise.resolve(); await Promise.resolve();
  assert.equal(h.messages.filter(m => m.type === 'block').length, 1); assert.equal(port.reads, 1);
  h.session.handle({ type: 'ack', id: 12345 }); await Promise.resolve(); assert.equal(h.messages.filter(m => m.type === 'block').length, 1);
  h.session.handle({ type: 'ack', id: 0 }); await h.wait('block', 2);
  h.session.handle({ type: 'close' }); await h.wait('closed'); assert.equal(port.closes, 1);
});
test('ambiguous/unavailable ports fail without opening or taking over an existing session', { timeout: 2000 }, async () => {
  const a = new Port([]), b = new Port([]);
  assert.throws(() => matchSerialPort([a, b], info), /Ambiguous/); assert.throws(() => matchSerialPort([], info), /unavailable/);
  const h = harness([a, b]); h.session.handle({ type: 'start', config: config() }); await h.wait('closed'); assert.equal(a.opens + b.opens, 0);
  const c = new Port([]); c.opened = true; const t = harness([c]); t.session.handle({ type: 'start', config: config() }); await t.wait('closed'); assert.equal(c.closes, 0); assert.equal(c.opened, true);
});
test('late port opens are closed after cancellation; blocked reads are cancelled before releasing locks', { timeout: 2000 }, async () => {
  const port = new Port([], info, true), gate = pause(); port.openGate = gate.promise;
  const h = harness([port]); h.session.handle({ type: 'start', config: config() }); await port.openEntered.promise;
  h.session.handle({ type: 'close' }); gate.resolve(); await h.wait('closed'); assert.equal(port.closes, 1); assert.equal(h.messages.some(m => m.type === 'ready'), false);
  const other = new Port([], info, true), t = harness([other]); t.session.handle({ type: 'start', config: config() }); await t.wait('ready'); t.session.handle({ type: 'close' }); await t.wait('closed'); assert.equal(other.closes, 1); assert.equal(other.cancels, 1);
});
test('invalid filters/codecs fail before opening; byte budgets and truncated frames close cleanly', { timeout: 2000 }, async () => {
  for (const change of [{ profile: 'missing' }, { processing: { channels: { x: [{ type: 'lowpass', frequencyHz: 100 }] } } }, { batchSamples: 0 }]) {
    const p = new Port([]), h = harness([p]); h.session.handle({ type: 'start', config: config(change as any) }); await h.wait('closed'); assert.equal(p.opens, 0); assert.equal(h.messages.some(m => m.type === 'error'), true);
  }
  for (const [chunks, changes, pattern] of [[[new Uint8Array([1])], {}, /truncated/], [[encoded([1, 2])], { maxReadBytes: 2 }, /byte budget/]] as const) {
    const port = new Port([...chunks]), h = harness([port]); h.session.handle({ type: 'start', config: config(changes) }); await h.wait('closed'); assert.match(h.messages.find(m => m.type === 'error').error.message, pattern); assert.equal(port.closes, 1);
  }
});
test('custom codec object modules plug into the same acquisition/processing route', { timeout: 2000 }, async () => {
  const port = new Port([new Uint8Array([0xaa, 10, 0xaa, 20])]);
  const h = harness([port], true, { custom: { create: () => ({ frameBytes: 2, sampleRateHz: 50, channels: [{ key: 'x', unit: 'V' }], decodeFrame(view, at, out, i) { assert.equal(view.getUint8(at), 0xaa); out[0][i] = view.getUint8(at + 1) / 10; } }) } });
  h.session.handle({ type: 'start', config: config({ profile: 'custom' }) }); await h.wait('closed'); assert.deepEqual([...h.messages.find(m => m.type === 'block').block.channels[0].values], [1, 2]);
});

class WorkerDouble extends EventTarget {
  terminated = 0; config?: SerialWorkerConfig; session: ReturnType<typeof createSerialSession>;
  constructor(port: Port) { super(); this.session = createSerialSession({ getPorts: async () => [port], now: () => 1000, post: (message, transfer = []) => { const data = structuredClone(message, { transfer }); queueMicrotask(() => this.dispatchEvent(new MessageEvent('message', { data }))); } }); }
  postMessage(message: any) { if (message.type === 'start') this.config = structuredClone(message.config); queueMicrotask(() => this.session.handle(structuredClone(message))); }
  terminate() { this.terminated++; this.session.handle({ type: 'close' }); }
}
test('frontend captures binding, waits for async consumer before ack, and closes idempotently', { timeout: 2000 }, async () => {
  const port = new Port([encoded([1, 2, 3])], info, true), worker = new WorkerDouble(port), gate = pause(), entered = pause(), reasons: string[] = [], blocks: ProcessedBlock[] = [];
  const c = config();
  const connection = await connectSerial({ ...c.source, open: c.open, profile: c.profile, settings: c.settings, port, workerFactory: () => worker, maxInFlight: 1, batchSamples: 1,
    async onBlock(b) { blocks.push(b); entered.resolve(); await gate.promise; }, onDisconnect: reason => reasons.push(reason) });
  await entered.promise; await Promise.resolve(); assert.equal(blocks.length, 1); assert.equal(Object.isFrozen(blocks[0].source), true);
  const closing = connection.close(); assert.equal(connection.closed, true); assert.equal(connection.close(), closing); await closing; gate.resolve();
  assert.deepEqual(reasons, ['requested']); assert.equal(port.closes, 1); assert.equal(worker.terminated, 1);
});
test('chooser cancellation never creates a worker or opens a returned port', { timeout: 2000 }, async () => {
  const controller = new AbortController(), selection = pause<Port>(), port = new Port([]); let created = 0; const c = config();
  const pending = connectSerial({ ...c.source, open: c.open, profile: c.profile, settings: c.settings, serial: { requestPort: () => selection.promise }, signal: controller.signal, workerFactory: () => { created++; return new WorkerDouble(port); }, onBlock() {} });
  controller.abort(); selection.resolve(port); await assert.rejects(pending, { name: 'AbortError' }); assert.equal(created, 0); assert.equal(port.opens, 0);
});
test('binding and settings are captured before an asynchronous chooser resolves', { timeout: 2000 }, async () => {
  const selected = pause<Port>(), port = new Port([], info, true), worker = new WorkerDouble(port), c = config();
  const options = { ...c.source, open: c.open, profile: c.profile, settings: c.settings as any, serial: { requestPort: () => selected.promise }, workerFactory: () => worker, onBlock() {} };
  const pending = connectSerial(options); options.targetUserId = 'p2'; options.settings.sampleRateHz = 200; selected.resolve(port);
  const connection = await pending; assert.equal(connection.source.targetUserId, 'p1'); assert.equal((worker.config!.settings as any).sampleRateHz, 100); await connection.close();
});
test('abort during worker construction cleans up before start without a shutdown timeout', { timeout: 2000 }, async () => {
  const controller = new AbortController(), port = new Port([]), worker = new WorkerDouble(port), c = config(), reasons: string[] = [], ended = pause();
  const pending = connectSerial({ ...c.source, open: c.open, profile: c.profile, settings: c.settings, port, signal: controller.signal,
    workerFactory: () => { controller.abort(); return worker; }, onBlock() {}, onDisconnect(reason) { reasons.push(reason); ended.resolve(); } });
  await assert.rejects(pending, { name: 'AbortError' }); await ended.promise; assert.deepEqual(reasons, ['aborted']); assert.equal(port.opens, 0); assert.equal(worker.terminated, 1);
});
test('frontend consumer failure reports once and shuts down acquisition', { timeout: 2000 }, async () => {
  const port = new Port([encoded([1, 2])], info, true), worker = new WorkerDouble(port), c = config(), ended = pause<string>(), errors: unknown[] = [];
  const connection = await connectSerial({ ...c.source, open: c.open, profile: c.profile, settings: c.settings, port, workerFactory: () => worker, batchSamples: 1, onBlock() { throw new Error('consumer failed'); }, onError: e => errors.push(e), onDisconnect: ended.resolve });
  assert.equal(await ended.promise, 'error'); assert.equal(connection.closed, true); assert.match(String(errors[0]), /consumer failed/); assert.equal(port.closes, 1);
});
test('frontend validates before chooser, imports in Node safely and bounds shutdown of stalled workers', { timeout: 2000 }, async () => {
  assert.equal(supportsWebSerial(), false); let chosen = false; const c = config();
  await assert.rejects(connectSerial({ ...c.source, open: { baudRate: 0 }, profile: c.profile, settings: c.settings, serial: { requestPort: async () => { chosen = true; return new Port([]); } }, onBlock() {} })); assert.equal(chosen, false);
  class Stalled extends EventTarget { terminated = 0; postMessage(message: any) { if (message.type === 'start') queueMicrotask(() => this.dispatchEvent(new MessageEvent('message', { data: { type: 'ready' } }))); } terminate() { this.terminated++; } }
  const worker = new Stalled(), errors: unknown[] = [];
  const connection = await connectSerial({ ...c.source, open: c.open, profile: c.profile, settings: c.settings, port: new Port([]), workerFactory: () => worker, onBlock() {}, onError: e => errors.push(e), shutdownTimeoutMs: 5 }); await connection.close(); assert.equal(worker.terminated, 1); assert.match(String(errors[0]), /shutdown timed out/);
});
