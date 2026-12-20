import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { EventEmitter } from 'node:events';
import { BangleFrameDecoder, bangleCrc16, bangleBatchToSignalBlock, bangleStreamMask, bangleStreamsFromMask, bangleStreams, decodeBangleFrame, decodeBangleBatch, decodeBangleControl, encodeBangleCommand, connectBangle, BangleBusyError, BangleCommandError, bangleUuids } from '../src/local/bangle/index';
import type { BangleBatch, BangleFrame, BangleStream, BangleTransport } from '../src/local/bangle/index';
const source = { targetUserId: 'p', connectionId: 'c', deviceId: 'synthetic-watch', transport: 'synthetic' };
const watchSource = readFileSync('watch/healthcodec.app.js', 'utf8');
const gate = <T = void>() => { let resolve!: (value: T) => void; const promise = new Promise<T>(done => { resolve = done; }); return { promise, resolve }; };
const tick = () => new Promise<void>(resolve => setTimeout(resolve, 0));
const events: Record<BangleStream, object> = { ppg: { raw: -100.125, filt: 12.5, bpm: 88.9, confidence: 99.5 }, accelerometer: { x: .125, y: -.25, z: 1.001 }, magnetometer: { x: 100, y: -200, z: 300, dx: 1, dy: -2, dz: 3, heading: 123.45 }, pressure: { temperature: 23.75, pressure: 1001.125, altitude: -10.75 }, heartRate: { bpm: 72.25, confidence: 88.5 } };
function harness(board = 'BANGLEJS2') {
  const context = createContext({}); runInContext(watchSource, context);
  const sensors = Object.assign(new EventEmitter(), { setHRMPower(on: number, app: string) { powers.push(['hrm', on, app]); }, setCompassPower(on: number, app: string) { powers.push(['compass', on, app]); }, setBarometerPower(on: number, app: string) { powers.push(['barometer', on, app]); } });
  const powers: unknown[][] = [], timers = new Map<number, () => void>(), frames: Uint8Array[] = [], commands: string[] = [], status: string[] = [];
  let now = 0, nextTimer = 0, closes = 0, listener: ((bytes: Uint8Array) => void) | undefined, disconnected: ((error?: unknown) => void) | undefined;
  let transform: ((bytes: Uint8Array) => Uint8Array[]) | undefined, writeGate: Promise<void> | undefined, failWrite = false;
  const app = context.HealthCodecBangleCompanion({ Bangle: sensors, board, firmware: '2v29', time: () => 100000 + now / 1000, write(bytes: Uint8Array) { const copy = Uint8Array.from(bytes); frames.push(copy); for (const part of transform?.(copy) ?? [copy]) listener?.(part); }, setInterval(callback: () => void) { const id = ++nextTimer; timers.set(id, callback); return id; }, clearInterval(id: number) { timers.delete(id); }, status(text: string) { status.push(text); } });
  const transport: BangleTransport = { ...source, deviceName: 'Synthetic Bangle', kind: 'synthetic',
    listen(data, failed) { listener = data; disconnected = failed; return () => { listener = disconnected = undefined; }; },
    async write(bytes) { if (failWrite) throw new Error('write failed'); await writeGate; const text = String.fromCharCode(...bytes); commands.push(text); app.receive(text); },
    close() { closes++; app.disconnect(); }
  };
  return { app, sensors, powers, frames, commands, timers, status, transport,
    get closes() { return closes; }, get listener() { return listener; },
    transform(fn: typeof transform) { transform = fn; }, setWriteGate(value?: Promise<void>) { writeGate = value; }, failWrites() { failWrite = true; },
    emit(stream: BangleStream, value: object = events[stream], delta = 40) { now += delta; sensors.emit(bangleStreams[stream].event, value); },
    timer(count = 1) { for (let n = 0; n < count; n++) { now += 100; for (const callback of [...timers.values()]) callback(); } },
    setTime(value: number) { now = value; },
    command(op: 'hello' | 'start' | 'stop' | 'ping' | 'ack', id: number, mask?: number, session = 123) { app.receive(encodeBangleCommand({ op, session, id, mask })); },
    inject(bytes: Uint8Array) { listener?.(bytes); }, drop() { app.disconnect(); disconnected?.(new Error('radio lost')); }
  };
}
async function setup(extra: object = {}, board?: string) {
  const h = harness(board), batches: BangleBatch[] = [], errors: unknown[] = [], reasons: string[] = [];
  const options = { targetUserId: 'p', connectionId: 'c', transport: h.transport, onBatch: (batch: BangleBatch) => { batches.push(batch); }, onError: (error: unknown) => errors.push(error), onDisconnect: (reason: string) => reasons.push(reason), ...extra };
  const client = await connectBangle(options); return { ...h, h, options, client, batches, errors, reasons };
}
function dataFrame(stream: BangleStream = 'ppg', count = 2): BangleFrame {
  const h = harness(); h.command('hello', 1); h.command('start', 2, bangleStreamMask([stream]));
  for (let n = 0; n < count; n++) h.emit(stream); h.timer(3);
  return h.frames.map(bytes => decodeBangleFrame(bytes)).find(frame => frame.type === 2)!;
}
function rewrite(frame: Uint8Array, change: (view: DataView) => void): Uint8Array {
  const copy = frame.slice(); const view = new DataView(copy.buffer); change(view); view.setUint16(copy.length - 2, bangleCrc16(copy.subarray(0, -2)), true); return copy;
}

test('Bangle stream object tree is frozen, masks are explicit, and invalid/duplicate selections reject', () => {
  assert.equal(bangleStreamMask(['ppg', 'accelerometer']), 3); assert.deepEqual(bangleStreamsFromMask(31), ['ppg', 'accelerometer', 'magnetometer', 'pressure', 'heartRate']);
  assert.equal(Object.isFrozen(bangleStreams.ppg.fields), true);
  for (const value of [[], ['ppg', 'ppg'], ['unknown']]) assert.throws(() => bangleStreamMask(value as any)); assert.throws(() => bangleStreamsFromMask(32));
});
test('CRC-16/CCITT-FALSE matches independent standard check value', () => { assert.equal(bangleCrc16(Uint8Array.from(Buffer.from('123456789'))), 0x29b1); });
test('Bangle command encoding is an inert bounded JS comment with no executable program or eval', () => {
  const command = String.fromCharCode(...encodeBangleCommand({ op: 'start', session: 123, id: 2, mask: 3 }));
  assert.ok(command.startsWith('//HC1 ')); assert.ok(command.endsWith('\n')); assert.ok(command.length <= 128); assert.deepEqual(JSON.parse(command.slice(6)), { op: 'start', s: 123, id: 2, mask: 3 });
  assert.throws(() => encodeBangleCommand({ op: 'eval' as any, session: 1, id: 1 })); assert.throws(() => encodeBangleCommand({ op: 'hello', session: 0, id: 1 }));
});
test('watch-generated frames survive every notification split point and concatenation', () => {
  const h = harness(); h.command('hello', 1); h.command('start', 2, 1); for (let n = 0; n < 5; n++) h.emit('ppg');
  const wire = h.frames.find(bytes => bytes[3] === 2)!;
  for (let split = 0; split <= wire.length; split++) { const frames: BangleFrame[] = [], decoder = new BangleFrameDecoder(); decoder.push(wire.subarray(0, split), frame => frames.push(frame)); decoder.push(wire.subarray(split), frame => frames.push(frame)); assert.equal(frames.length, 1); assert.equal(frames[0].count, 5); }
  const all = new Uint8Array(h.frames.reduce((n, bytes) => n + bytes.length, 0)); let at = 0; for (const frame of h.frames) { all.set(frame, at); at += frame.length; }
  const frames: BangleFrame[] = []; new BangleFrameDecoder().push(all, frame => frames.push(frame)); assert.equal(frames.length, 3);
});
test('frame decoding respects byte offsets, owns payload, and validates CRC/header/version', () => {
  const h = harness(); h.command('hello', 1); const wire = h.frames[0], padded = new Uint8Array(wire.length + 4); padded.set(wire, 2);
  const result = decodeBangleFrame(padded.subarray(2, -2)); padded.fill(0); assert.equal(decodeBangleControl(result).op, 'hello');
  for (const offset of [0, 2, 4, 6, wire.length - 1]) { const broken = wire.slice(); broken[offset] ^= 1; assert.throws(() => decodeBangleFrame(broken)); }
});
test('bounded UART framing tolerates console preamble but fails on corruption or unlimited garbage', () => {
  const h = harness(); h.command('hello', 1); const decoder = new BangleFrameDecoder(20), frames: BangleFrame[] = [];
  decoder.push(Uint8Array.from(Buffer.from('>hello\r\n')), frame => frames.push(frame)); decoder.push(h.frames[0], frame => frames.push(frame)); assert.equal(frames.length, 1);
  assert.throws(() => new BangleFrameDecoder(2).push(Uint8Array.of(1, 2, 3), () => {}), /handshake/);
  assert.throws(() => decoder.push(Uint8Array.of(72, 67, 1, 2, 255, 255), () => {}), /header/);
  const corrupt = h.frames[0].slice(); corrupt[10] ^= 1; assert.throws(() => new BangleFrameDecoder().push(corrupt, () => {}), /CRC/);
});
test('all five watch sensor event types retain fractions, fields, source and conservative units', () => {
  for (const stream of Object.keys(events) as BangleStream[]) {
    const batch = decodeBangleBatch(dataFrame(stream), source, 'watch-clock', 1234);
    assert.equal(batch.stream, stream); assert.equal(batch.receivedTimeMs, 1234); assert.equal(batch.source.targetUserId, 'p');
    assert.deepEqual(batch.channels.map(c => c.key), [...bangleStreams[stream].fields]); assert.deepEqual(batch.channels.map(c => c.unit), [...bangleStreams[stream].units]);
    for (const channel of batch.channels) assert.ok(Math.abs(channel.values[0] - (events[stream] as any)[channel.key]) < 1e-12);
    assert.ok(Math.abs(batch.timestampsMs[0] - 40) < .000001); assert.equal('hrv' in batch, false);
  }
});
test('missing/unusable sensor fields remain NaN and count invalid values without manufacturing zeros', () => {
  const h = harness(); h.command('hello', 1); h.command('start', 2, 4); h.emit('magnetometer', { x: 1, y: 2, z: 3 }); h.timer(3);
  const frame = h.frames.map(bytes => decodeBangleFrame(bytes)).find(frame => frame.type === 2)!;
  const batch = decodeBangleBatch(frame, source, 'clock', 1); assert.equal(batch.invalidValues, 4); assert.ok(Number.isNaN(batch.channels[6].values[0]));
});
test('Bangle timing conversion checks timestamps and requires explicit waveform selection and signal sequence', () => {
  const batch = decodeBangleBatch(dataFrame(), source, 'clock', 1);
  const block = bangleBatchToSignalBlock(batch, { sequence: 7, sampleRateHz: 25, toleranceMs: .001, channels: ['raw'] });
  assert.equal(block.sequence, 7); assert.equal(block.channels.length, 1); assert.notEqual(block.channels[0].values.buffer, batch.channels[0].values.buffer);
  assert.throws(() => bangleBatchToSignalBlock(batch, { sequence: 0, sampleRateHz: 50, toleranceMs: 1, channels: ['raw'] }), /timing/);
  assert.throws(() => bangleBatchToSignalBlock(batch, { sequence: 0, sampleRateHz: 25, toleranceMs: 1, channels: ['bpm'] }), /waveform/);
  assert.throws(() => bangleBatchToSignalBlock(batch, { sequence: 0, sampleRateHz: 25, toleranceMs: 1, channels: ['raw', 'raw'] }));
});
test('companion construction and hello do not request sensors or start timers', () => {
  const h = harness(); assert.equal(h.powers.length + h.timers.size, 0); h.command('hello', 1); assert.equal(h.powers.length + h.timers.size, 0);
  assert.equal(decodeBangleControl(decodeBangleFrame(h.frames[0])).mask, 31);
});
test('watch parser handles fragmented/multiple command lines and ignores unrelated traffic without evaluating it', () => {
  const h = harness(), command = encodeBangleCommand({ op: 'hello', session: 123, id: 1 });
  h.app.receive('global.shouldNeverExecute=1;\n'); h.app.receive('x'.repeat(500) + '\n');
  for (const byte of command) h.app.receive(String.fromCharCode(byte)); assert.equal(h.frames.length, 1);
  h.app.receive(String.fromCharCode(...encodeBangleCommand({ op: 'ping', session: 123, id: 2 })) + String.fromCharCode(...encodeBangleCommand({ op: 'stop', session: 123, id: 3 })));
  assert.equal(h.frames.length, 3); assert.equal(h.app.state().mask, 0);
});
test('watch sensor claims are app-scoped and no poll interval, clock or global options are changed', () => {
  const h = harness(); h.command('hello', 1); h.command('start', 2, 31); assert.equal(h.app.state().mask, 31); assert.equal(h.timers.size, 1);
  assert.deepEqual(h.powers, [['hrm', 1, 'health-codec'], ['compass', 1, 'health-codec'], ['barometer', 1, 'health-codec']]);
  h.command('stop', 3); assert.equal(h.timers.size, 0); assert.equal(h.sensors.eventNames().length, 0); assert.equal(h.powers.filter(p => p[1] === 0).length, 3);
  assert.equal(watchSource.includes('setPollInterval('), false); assert.equal(watchSource.includes('setOptions('), false); assert.equal(watchSource.includes('setTime('), false);
});
test('first-generation board does not claim Bangle.js 2 raw PPG compatibility', () => {
  const h = harness('BANGLEJS'); h.command('hello', 1); const info = decodeBangleControl(decodeBangleFrame(h.frames[0])); assert.equal((info.mask as number) & 1, 0);
  h.command('start', 2, 1); assert.equal(h.app.state().mask, 0); assert.equal(decodeBangleControl(decodeBangleFrame(h.frames[1])).code, 3);
});
test('watch credit permits one outstanding data frame, buffers finitely, and reports overflow', () => {
  const h = harness(); h.command('hello', 1); h.command('start', 2, 1); for (let n = 0; n < 5; n++) h.emit('ppg');
  assert.equal(h.app.state().outstanding, 1); for (let n = 0; n < 32; n++) h.emit('ppg'); assert.equal(h.app.state().buffered, 32); assert.equal(h.frames.filter(bytes => bytes[3] === 2).length, 1);
  h.emit('ppg'); assert.equal(h.app.state().mask, 0); assert.equal(h.timers.size, 0); assert.match(String(decodeBangleControl(decodeBangleFrame(h.frames.at(-1)!)).error), /overflow/);
});
test('credit acknowledgements advance queued data and invalid/replayed credits stop the watch', () => {
  const h = harness(); h.command('hello', 1); h.command('start', 2, 1); for (let n = 0; n < 10; n++) h.emit('ppg');
  h.command('ack', 1); assert.equal(h.app.state().outstanding, 2); assert.equal(h.frames.filter(bytes => bytes[3] === 2).length, 2);
  h.command('ack', 1); assert.equal(h.app.state().mask, 0); assert.match(String(decodeBangleControl(decodeBangleFrame(h.frames.at(-1)!)).error), /credit/);
});
test('host lease expires on the watch and releases only owned requests', () => {
  const h = harness(); const other = () => {}; h.sensors.on('HRM-raw', other); h.command('hello', 1); h.command('start', 2, 1); h.timer(50);
  assert.equal(h.app.state().mask, 0); assert.equal(h.timers.size, 0); assert.equal(h.sensors.listeners('HRM-raw')[0], other); assert.match(String(decodeBangleControl(decodeBangleFrame(h.frames.at(-1)!)).error), /lease/);
});
test('partial flush cadence is independent of frequent contact/credit and keeps low-rate streams visible', () => {
  const h = harness(); h.command('hello', 1); h.command('start', 2, 9); h.emit('pressure');
  h.timer(); h.command('ping', 3); h.timer(); h.command('ping', 4); h.timer();
  const data = h.frames.map(bytes => decodeBangleFrame(bytes)).find(frame => frame.type === 2)!; assert.equal(data.streamId, 4); assert.equal(data.count, 1);
});
test('stop reports unsent tail samples and disconnect/destroy remove timers and sensor listeners', () => {
  const h = harness(); h.command('hello', 1); h.command('start', 2, 3); h.emit('ppg'); h.emit('accelerometer'); h.command('stop', 3);
  assert.equal(decodeBangleControl(decodeBangleFrame(h.frames.at(-1)!)).discardedSamples, 2);
  h.command('start', 4, 3); h.app.disconnect(); assert.equal(h.timers.size + h.sensors.eventNames().length, 0);
  h.app.destroy(); const count = h.frames.length; h.command('hello', 1); assert.equal(h.frames.length, count);
});
test('watch system-clock regressions stop acquisition instead of relabeling times', () => {
  const h = harness(); h.command('hello', 1); h.command('start', 2, 1); h.emit('ppg'); h.setTime(0); h.emit('ppg'); assert.equal(h.app.state().mask, 0); assert.match(String(decodeBangleControl(decodeBangleFrame(h.frames.at(-1)!)).error), /clock/);
});
test('client hello validates companion and starts no collection or idle heartbeat', async () => {
  const s = await setup(); assert.deepEqual(s.client.activeStreams, []); assert.equal(s.h.powers.length + s.h.timers.size, 0); assert.equal(s.h.commands.length, 1);
  assert.equal(s.client.capabilities.board, 'BANGLEJS2'); assert.equal(s.client.source.transport, 'synthetic'); assert.equal(Object.isFrozen(s.client.source), true);
  await s.client.close(); await s.client.close(); assert.equal(s.h.closes, 1); assert.equal(s.h.listener, undefined);
});
test('complete watch-source to client roundtrip preserves all selected sensors across tiny BLE fragments', async () => {
  const s = await setup(); s.h.transform(bytes => [...bytes].map(byte => Uint8Array.of(byte))); s.options.targetUserId = 'changed';
  await s.client.start(['ppg','accelerometer','magnetometer','pressure','heartRate']);
  for (const stream of Object.keys(events) as BangleStream[]) s.h.emit(stream); s.h.timer(3); await tick();
  for (let n = 0; n < 5; n++) { s.h.timer(3); await tick(); }
  assert.deepEqual(s.batches.map(batch => batch.stream).sort(), Object.keys(events).sort()); assert.ok(s.batches.every(batch => batch.source.targetUserId === 'p'));
  const stopped = await s.client.stop(); assert.equal(stopped.discardedSamples, 0); await s.client.close(); assert.equal(s.h.timers.size, 0);
});
test('credit is returned after consumer completion, and synchronous next data during ACK is safe', async () => {
  const consumer = gate(), batches: BangleBatch[] = [];
  const s = await setup({ onBatch(batch: BangleBatch) { batches.push(batch); if (batches.length === 1) return consumer.promise; } }); await s.client.start(['ppg']);
  for (let n = 0; n < 10; n++) s.h.emit('ppg'); await tick(); assert.equal(batches.length, 1); assert.equal(s.h.app.state().buffered, 5); assert.equal(s.client.pendingBatches, 1);
  consumer.resolve(); await tick(); await tick(); assert.equal(batches.length, 2); assert.deepEqual(batches.map(batch => batch.sampleSequence), [0, 5]); assert.equal(s.client.closed, false); await s.client.close();
});
test('uncredited or skipped frames are rejected without silently continuing a corrupt stream', async () => {
  for (const mode of ['uncredited','sequence','session','crc']) {
    const consumer = gate(), s = await setup({ onBatch() { return consumer.promise; } }); await s.client.start(['ppg']);
    if (mode !== 'uncredited') s.h.transform(wire => wire[3] !== 2 ? [wire] : [mode === 'crc' ? (() => { const copy = wire.slice(); copy[20] ^= 1; return copy; })() : rewrite(wire, view => { if (mode === 'sequence') view.setUint32(10, 2, true); else view.setUint32(6, 1, true); })]);
    for (let n = 0; n < 5; n++) s.h.emit('ppg'); await tick();
    if (mode === 'uncredited') s.h.inject(s.h.frames.find(bytes => bytes[3] === 2)!);
    assert.equal(s.client.closed, true, mode); assert.equal(s.errors.length, 1, mode); consumer.resolve(); await s.client.close();
  }
});
test('companion fault reaches the host immediately even with a blocked consumer', async () => {
  const consumer = gate(), s = await setup({ onBatch() { return consumer.promise; } }); await s.client.start(['ppg']);
  for (let n = 0; n < 38; n++) s.h.emit('ppg'); await tick(); assert.equal(s.client.closed, true); assert.match(String(s.errors[0]), /overflow/); consumer.resolve(); await s.client.close();
});
test('client rejects unsupported selections and concurrent controls while retaining a usable session', async () => {
  const s = await setup({}, 'BANGLEJS'); await assert.rejects(s.client.start(['ppg']), /not supported/); assert.equal(s.client.closed, false);
  const writing = gate(); s.h.setWriteGate(writing.promise); const pending = s.client.ping();
  await assert.rejects(s.client.ping(), BangleBusyError); await assert.rejects(s.client.start(['accelerometer']), BangleBusyError); assert.equal(s.client.closed, false);
  writing.resolve(); await pending; await s.client.start(['accelerometer']); await assert.rejects(s.client.start(['accelerometer']), /Stop/); await s.client.close();
});
test('client stop returns discarded tail count and restarts with a distinct clock identity', async () => {
  const s = await setup(); await s.client.start(['ppg']); s.h.emit('ppg'); const stopped = await s.client.stop(); assert.equal(stopped.discardedSamples, 1);
  await s.client.start(['ppg']); for (let n = 0; n < 5; n++) s.h.emit('ppg'); await tick(); const clock = s.batches[0].clockId; await s.client.stop();
  await s.client.start(['ppg']); for (let n = 0; n < 5; n++) s.h.emit('ppg'); await tick(); assert.notEqual(s.batches[1].clockId, clock); assert.equal(s.batches[1].sampleSequence, 0); await s.client.close();
});
test('client timeouts and write failures close owned transport without automatic retry', async () => {
  const s = await setup({ timeoutMs: 5 }); s.h.setWriteGate(new Promise(() => {})); await assert.rejects(s.client.ping(), /timed out/); await s.client.close(); assert.equal(s.h.closes, 1);
  const t = await setup(); t.h.failWrites(); await assert.rejects(t.client.ping(), /write failed/); await t.client.close(); assert.equal(t.h.closes, 1);
});
test('client abort and physical disconnect release watch requests and suppress late consumer callbacks', async () => {
  const controller = new AbortController(), s = await setup({ signal: controller.signal }); await s.client.start(['ppg']); controller.abort(); await s.client.close(); assert.deepEqual(s.reasons, ['aborted']); assert.equal(s.h.app.state().mask, 0);
  const t = await setup(); await t.client.start(['accelerometer']); t.h.drop(); await t.client.close(); assert.deepEqual(t.reasons, ['device']); assert.equal(t.h.timers.size, 0);
});
test('throwing/rejected Bangle consumers and observers cannot prevent transport and sensor cleanup', async () => {
  for (const onBatch of [() => { throw Error('consumer'); }, () => Promise.reject(Error('consumer'))]) {
    const s = await setup({ onBatch, onError() { throw Error('observer'); }, onDisconnect() { throw Error('observer'); } }); await s.client.start(['ppg']); for (let n = 0; n < 5; n++) s.h.emit('ppg'); await tick(); assert.equal(s.client.closed, true); await s.client.close(); assert.equal(s.h.timers.size, 0);
  }
});
test('pre-aborted client does not touch an injected transport', async () => {
  const h = harness(), controller = new AbortController(); controller.abort(); await assert.rejects(connectBangle({ targetUserId: 'p', connectionId: 'c', transport: h.transport, signal: controller.signal, onBatch() {} }), { name: 'AbortError' }); assert.equal(h.closes, 0); assert.equal(h.commands.length, 0);
});

function gattHarness() {
  const h = harness(); let startGate: Promise<void> | undefined, connectGate: Promise<void> | undefined, connects = 0, disconnects = 0, failService = false;
  const chunks: Uint8Array[] = []; let withResponse = 0, withoutResponse = 0;
  class Characteristic extends EventTarget {
    value?: DataView; listeners = new Set<EventListenerOrEventListenerObject>(); properties = { writeWithoutResponse: true };
    addEventListener(type: string, callback: EventListenerOrEventListenerObject | null, options?: any) { if (callback) this.listeners.add(callback); super.addEventListener(type, callback, options); }
    removeEventListener(type: string, callback: EventListenerOrEventListenerObject | null, options?: any) { if (callback) this.listeners.delete(callback); super.removeEventListener(type, callback, options); }
    async startNotifications() { await startGate; }
    async writeValueWithoutResponse(bytes: Uint8Array) { withoutResponse++; chunks.push(bytes.slice()); h.app.receive(String.fromCharCode(...bytes)); }
    async writeValueWithResponse(bytes: Uint8Array) { withResponse++; chunks.push(bytes.slice()); h.app.receive(String.fromCharCode(...bytes)); }
    emit(bytes: Uint8Array) { this.value = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); this.dispatchEvent(new Event('characteristicvaluechanged')); }
  }
  const receive = new Characteristic(), transmit = new Characteristic(); h.transport.listen(bytes => receive.emit(bytes), () => {});
  const device = Object.assign(new EventTarget(), { id: 'synthetic-gatt', name: 'Bangle.js synthetic', gatt: {
    connected: false,
    async connect() { connects++; await connectGate; this.connected = true; return this; },
    disconnect() { disconnects++; this.connected = false; h.app.disconnect(); device.dispatchEvent(new Event('gattserverdisconnected')); },
    async getPrimaryService(uuid: string) { assert.equal(uuid, bangleUuids.service); if (failService) throw Error('service failed'); return { async getCharacteristic(id: string) { assert.ok([bangleUuids.receive,bangleUuids.transmit].includes(id)); return id === bangleUuids.receive ? receive : transmit; } }; }
  } });
  return { h, device, receive, transmit, chunks, get connects() { return connects; }, get disconnects() { return disconnects; }, get withResponse() { return withResponse; }, get withoutResponse() { return withoutResponse; }, startGate(value: Promise<void>) { startGate = value; }, connectGate(value: Promise<void>) { connectGate = value; }, failService() { failService = true; } };
}
test('Web Bluetooth bridge writes ordered <=20-byte command chunks and decodes actual watch source notifications', async () => {
  const m = gattHarness(), batches: BangleBatch[] = [];
  const client = await connectBangle({ targetUserId: 'p', connectionId: 'gatt', device: m.device, onBatch(batch) { batches.push(batch); } });
  await client.start(['ppg']); for (let n = 0; n < 5; n++) m.h.emit('ppg'); await tick();
  assert.equal(batches.length, 1); assert.ok(m.chunks.every(bytes => bytes.length <= 20)); assert.ok(m.withoutResponse > 0); assert.equal(m.withResponse, 0);
  assert.equal(client.source.transport, 'web-bluetooth'); await client.close(); assert.equal(m.disconnects, 1); assert.equal(m.receive.listeners.size, 0);
});
test('Web Bluetooth bridge falls back to advertised write-with-response path', async () => {
  const m = gattHarness(); m.transmit.properties.writeWithoutResponse = false;
  const client = await connectBangle({ targetUserId: 'p', connectionId: 'gatt', device: m.device, onBatch() {} }); assert.ok(m.withResponse > 0); assert.equal(m.withoutResponse, 0); await client.close();
});
test('Web Bluetooth pending connect and notification startup aborts clean resources including late results', async () => {
  const m = gattHarness(), connected = gate(), abort = new AbortController(); m.connectGate(connected.promise);
  const pending = connectBangle({ targetUserId: 'p', connectionId: 'gatt', device: m.device, signal: abort.signal, onBatch() {} }); abort.abort(); await assert.rejects(pending, { name: 'AbortError' }); connected.resolve(); await tick(); assert.equal(m.device.gatt.connected, false); assert.equal(m.disconnects, 1);
  const n = gattHarness(), startup = gate(), controller = new AbortController(); n.startGate(startup.promise);
  const starting = connectBangle({ targetUserId: 'p', connectionId: 'gatt', device: n.device, signal: controller.signal, onBatch() {} }); await tick(); controller.abort(); await assert.rejects(starting, { name: 'AbortError' }); startup.resolve(); assert.equal(n.receive.listeners.size, 0); assert.equal(n.disconnects, 1);
});
test('Web Bluetooth failure and existing ownership never leave a foreign GATT disconnected', async () => {
  const m = gattHarness(); m.failService(); await assert.rejects(connectBangle({ targetUserId: 'p', connectionId: 'gatt', device: m.device, onBatch() {} }), /service failed/); assert.equal(m.disconnects, 1);
  const n = gattHarness(); n.device.gatt.connected = true; await assert.rejects(connectBangle({ targetUserId: 'p', connectionId: 'gatt', device: n.device, onBatch() {} }), /already connected/); assert.equal(n.disconnects, 0);
});
test('Bangle chooser is called synchronously and abort does not connect a late selection', async () => {
  const m = gattHarness(), selected = gate<typeof m.device>(), abort = new AbortController(); let choices = 0;
  const pending = connectBangle({ targetUserId: 'p', connectionId: 'gatt', signal: abort.signal, bluetooth: { requestDevice(options) { choices++; assert.deepEqual(options.optionalServices, [bangleUuids.service]); return selected.promise; } }, onBatch() {} });
  assert.equal(choices, 1); abort.abort(); await assert.rejects(pending, { name: 'AbortError' }); selected.resolve(m.device); await tick(); assert.equal(m.connects, 0);
});
test('foreground watch wrapper owns only its listeners and restores its console device on exit', () => {
  const timers = new Map(), powers: unknown[] = [], bangle = Object.assign(new EventEmitter(), { setHRMPower(...args: unknown[]) { powers.push(args); }, setUI(options: any) { ui = options; } });
  let ui: any, consoleName: string | null = 'Bluetooth';
  const bluetooth = Object.assign(new EventEmitter(), { write() {} }), nrf = new EventEmitter(), e = Object.assign(new EventEmitter(), { getConsole() { return consoleName; }, setConsole(value: string | null) { consoleName = value; } });
  const other = () => {}; bluetooth.on('data', other); nrf.on('disconnect', other);
  const g: any = { getWidth: () => 176, wrapString: (text: string) => [text] }; for (const method of ['clear','setFont','setFontAlign','drawString']) g[method] = () => g;
  runInContext(watchSource, createContext({ Bangle: bangle, Bluetooth: bluetooth, NRF: nrf, E: e, g, process: { env: { BOARD: 'BANGLEJS2', VERSION: '2v29' } }, getTime: () => 1000, setInterval: (fn: any) => { timers.set(1, fn); return 1; }, clearInterval: (id: number) => timers.delete(id), load() {} }));
  assert.equal(consoleName, 'Terminal'); assert.equal(bluetooth.listeners('data').length, 2); assert.equal(powers.length + timers.size, 0);
  ui.remove(); e.emit('kill'); assert.equal(consoleName, 'Bluetooth'); assert.deepEqual(bluetooth.listeners('data'), [other]); assert.deepEqual(nrf.listeners('disconnect'), [other]);
});
test('malformed sample lengths and unsafe timing tolerances fail before conversion', () => {
  const frame = dataFrame(); assert.throws(() => decodeBangleBatch({ ...frame, count: 1 }, source, 'clock', 1), /count/);
  const batch = decodeBangleBatch(frame, source, 'clock', 1); assert.throws(() => bangleBatchToSignalBlock(batch, { sequence: 0, sampleRateHz: 25, toleranceMs: 1000, channels: ['raw'] }), /half/);
});

test('GATT abort reports aborted and failed sensor release attempts do not skip other app claims', async () => {
  const m = gattHarness(), controller = new AbortController(), reasons: string[] = [];
  const client = await connectBangle({ targetUserId: 'p', connectionId: 'gatt', device: m.device, signal: controller.signal, onBatch() {}, onDisconnect(reason) { reasons.push(reason); } });
  controller.abort(); await client.close(); assert.deepEqual(reasons, ['aborted']);
  const h = harness(); h.command('hello', 1); h.command('start', 2, 31);
  const original = h.sensors.setHRMPower; h.sensors.setHRMPower = () => { throw Error('release failure'); }; h.command('stop', 3);
  assert.equal(h.app.state().claims, 1); assert.equal(h.app.state().releaseErrors, 1); assert.equal(h.powers.filter(p => p[1] === 0).length, 2);
  h.sensors.setHRMPower = original; h.app.disconnect(); assert.equal(h.app.state().claims, 0);
});
