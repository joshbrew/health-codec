import assert from 'node:assert/strict';
import test from 'node:test';
import fixtures from './fixtures/polar-synthetic.json';
import { connectPolar, decodePolarPacket, decodePolarFeatures, decodePolarSettings, encodePolarStart, decodePolarResponse, PolarCommandError, PolarBusyError, polarUuids } from '../src/local/polar/index';
import type { PolarSignalBlock, PolarMeasurement } from '../src/local/polar/index';
import { SignalProcessor } from '../src/processing/index';
const bytes = (...values: number[]) => new DataView(Uint8Array.from(values).buffer);
const hex = (value: string) => new DataView(Uint8Array.from(value.match(/../g)!.map(b => parseInt(b, 16))).buffer);
const gate = <T = void>() => { let resolve!: (value: T) => void; const promise = new Promise<T>(done => { resolve = done; }); return { promise, resolve }; };
const tick = () => new Promise<void>(resolve => setTimeout(resolve, 0));
function frame(id = 0, time = 599616023171427291n, type = 0, payload = [1, 0, 0, 2, 0, 0]) {
  const result = bytes(id, ...new Array(8).fill(0), type, ...payload); result.setBigUint64(1, time, true); return result;
}
const ecgSettings = [0, 1, 130, 0, 1, 1, 14, 0];
const accSettings = [0, 1, 200, 0, 1, 1, 16, 0, 2, 1, 8, 0, 4, 1, 3];
const ppgSettings = [0, 1, 55, 0, 1, 1, 22, 0, 4, 1, 4];
const selections = { ecg: { measurement: 'ecg' as const, sampleRateHz: 130, resolutionBits: 14 }, accelerometer: { measurement: 'accelerometer' as const, sampleRateHz: 200, resolutionBits: 16, range: 8, channels: 3 }, ppg: { measurement: 'ppg' as const, sampleRateHz: 55, resolutionBits: 22, channels: 4 } };
class Characteristic extends EventTarget {
  value?: DataView; starts = 0;
  listeners = new Set<EventListenerOrEventListenerObject>();
  read = async () => bytes(0x0f, 7, 2);
  write = async (_value: Uint8Array) => {};
  startGate?: Promise<void>;
  addEventListener(type: string, callback: EventListenerOrEventListenerObject | null, options?: any) { if (callback) this.listeners.add(callback); super.addEventListener(type, callback, options); }
  removeEventListener(type: string, callback: EventListenerOrEventListenerObject | null, options?: any) { if (callback) this.listeners.delete(callback); super.removeEventListener(type, callback, options); }
  async startNotifications() { this.starts++; await this.startGate; }
  readValue() { return this.read(); }
  writeValueWithResponse(value: Uint8Array) { return this.write(value); }
  emit(view: DataView) { this.value = view; this.dispatchEvent(new Event('characteristicvaluechanged')); }
}
function mock() {
  const control = new Characteristic(), data = new Characteristic(), writes: number[][] = [];
  let connectGate: Promise<void> | undefined, failDiscovery = false, disconnects = 0, connects = 0;
  const device = Object.assign(new EventTarget(), { id: 'polar-test', name: 'Polar synthetic', gatt: {
    connected: false,
    async connect() { connects++; await connectGate; this.connected = true; return this; },
    disconnect() { disconnects++; this.connected = false; device.dispatchEvent(new Event('gattserverdisconnected')); },
    async getPrimaryService(uuid: string) { assert.equal(uuid, polarUuids.service); if (failDiscovery) throw new Error('discovery failed'); return { async getCharacteristic(id: string) { return id === polarUuids.control ? control : data; } }; }
  } });
  const acknowledge = (value: Uint8Array) => { const [op, type] = value; control.emit(bytes(0xf0, op, type, 0, 0, ...(op === 1 ? [ecgSettings, ppgSettings, accSettings][type] : []))); };
  control.write = async value => { writes.push([...value]); acknowledge(value); };
  return { device, control, data, writes, acknowledge, get connects() { return connects; }, get disconnects() { return disconnects; }, setConnectGate(promise: Promise<void>) { connectGate = promise; }, failDiscovery() { failDiscovery = true; } };
}
async function setup(extra: object = {}) {
  const m = mock(), blocks: PolarSignalBlock[] = [], errors: unknown[] = [], reasons: string[] = [];
  const options = { targetUserId: 'p1', connectionId: 'c1', device: m.device, onBlock: (block: PolarSignalBlock) => { blocks.push(block); }, onError: (error: unknown) => errors.push(error), onDisconnect: (reason: string) => reasons.push(reason), ...extra };
  const connection = await connectPolar(options);
  return { ...m, m, connection, blocks, errors, reasons, options };
}

test('Polar capability discovery preserves unsupported types and never assumes every model has raw streams', () => {
  const features = decodePolarFeatures(bytes(15, 0x0d, 2));
  assert.deepEqual(features.measurements, ['ecg', 'accelerometer']); assert.equal(features.sdkModeSupported, true); assert.equal(features.ppiSupported, true); assert.deepEqual(features.unhandledTypes, []); assert.ok(Object.isFrozen(features.measurements));
  assert.deepEqual(decodePolarFeatures(bytes(15, 0, 0)).measurements, []);
  for (const view of [bytes(), bytes(15, 1), bytes(1, 7, 0)]) assert.throws(() => decodePolarFeatures(view));
});
test('Polar TLV parsing handles unsigned widths and float factors and rejects ambiguous settings', () => {
  const settings = decodePolarSettings(bytes(...accSettings, 3, 1, 0, 0, 0, 128, 5, 1, 0, 0, 0, 63));
  assert.deepEqual(settings.rangeMilliunit, [2147483648]); assert.deepEqual(settings.factor, [.5]); assert.ok(Object.isFrozen(settings.sampleRateHz));
  for (const value of [[0], [0, 0], [0, 1, 1], [99, 1, 0], [0, 1, 1, 0, 0, 1, 2, 0], [5, 1, 0, 0, 128, 127]]) assert.throws(() => decodePolarSettings(bytes(...value)));
});
test('Polar start commands require explicit supported settings without choosing maximum rates', () => {
  assert.deepEqual([...encodePolarStart(selections.accelerometer, decodePolarSettings(bytes(...accSettings)))], [2, 2, ...accSettings]);
  assert.throws(() => encodePolarStart({ measurement: 'ecg', sampleRateHz: 130 }, decodePolarSettings(bytes(...ecgSettings))), /Select/);
  assert.throws(() => encodePolarStart({ ...selections.ecg, sampleRateHz: 250 }, decodePolarSettings(bytes(...ecgSettings))), /not advertised/);
  assert.throws(() => encodePolarStart({ ...selections.ppg, channels: 17 }, decodePolarSettings(bytes(...ppgSettings))), /not advertised/);
});
test('Polar control responses retain explicit device errors and continuation flags', () => {
  assert.equal(decodePolarResponse(bytes(240, 1, 2, 0, 1, 3)).more, true);
  assert.throws(() => decodePolarResponse(bytes(240, 2, 2, 6)), (error: unknown) => error instanceof PolarCommandError && error.status === 6 && error.measurementType === 2);
  for (const view of [bytes(240), bytes(0, 1, 2, 0, 0), bytes(240, 1, 2, 0), bytes(240, 1, 2, 0, 2)]) assert.throws(() => decodePolarResponse(view));
});
test('independent Python fixtures verify raw and multi-block delta ECG, ACC and PPG including 32-bit boundaries', () => {
  for (const fixture of fixtures.cases) {
    const decoded = decodePolarPacket(hex(fixture.hex), { factor: fixture.factor });
    assert.equal(decoded.deviceTimeNs, BigInt(fixtures.deviceTimeNs), fixture.name);
    assert.deepEqual(decoded.channels.map(c => [...c.values]), fixture.expected, fixture.name);
  }
});
test('Polar decoders respect DataView offsets and own output without retaining packet storage', () => {
  const wire = hex(fixtures.cases[0].hex), padded = new Uint8Array(wire.byteLength + 6); padded.set(new Uint8Array(wire.buffer), 3);
  const decoded = decodePolarPacket(new DataView(padded.buffer, 3, wire.byteLength)); padded.fill(0);
  assert.deepEqual([...decoded.channels[0].values], [-8388608, -1, 0, 8388607]); assert.equal(decoded.channels[0].unit, 'uV');
});
test('Polar malformed frames and amplification/point budgets fail before emitting partial data', () => {
  for (const view of [bytes(), frame(9), frame(0, 1n, 4), frame(1, 1n, 7), frame(2, 1n, 0x82), frame(0, 1n, 0, [1, 2]), frame(2, 1n, 0x81, [1, 0, 2, 0, 3, 0, 33, 1, 0]), frame(2, 1n, 0x81, [1, 0, 2, 0, 3, 0, 1, 0]), frame(2, 1n, 0x81, [1, 0, 2, 0, 3, 0, 32, 255, 0])]) assert.throws(() => decodePolarPacket(view));
  assert.throws(() => decodePolarPacket(hex(fixtures.cases[5].hex), { maxSamples: 2 }), /budget/);
  assert.throws(() => decodePolarPacket(frame(), { factor: NaN }));
  const overflow = frame(2, 1n, 0x81, [1, 0, 0, 0, 0, 0, 32, 1, 255, 255, 255, 127, ...new Array(8).fill(0)]);
  assert.throws(() => decodePolarPacket(overflow), /accumulator/);
});
test('Polar connection reads features and subscribes without starting acquisition; close is idempotent', async () => {
  const s = await setup(); assert.equal(s.writes.length, 0); assert.deepEqual(s.connection.activeStreams, []); assert.equal(s.control.starts + s.data.starts, 2);
  assert.equal(s.connection.source.targetUserId, 'p1'); assert.equal(Object.isFrozen(s.connection.source), true);
  await s.connection.close(); await s.connection.close(); assert.equal(s.m.disconnects, 1); assert.equal(s.connection.closed, true); assert.deepEqual(s.reasons, ['requested']); assert.equal(s.control.listeners.size + s.data.listeners.size, 0);
});
test('explicit Polar acquisition negotiates settings and sends owned SignalBlocks directly through DSP', async () => {
  const s = await setup({ clock: () => 1234 }); s.options.targetUserId = 'changed';
  await s.connection.start(selections.ecg); s.data.emit(frame());
  const block = s.blocks[0]; assert.equal(block.source.targetUserId, 'p1'); assert.equal(block.sampleRateHz, 130); assert.equal(block.sequence, 0); assert.equal(block.polar.receivedTimeMs, 1234);
  assert.equal(block.polar.deviceTimeNs, 599616023171427291n); assert.equal(block.startTimeMs, -1000 / 130); assert.ok(!block.clockId.includes('unix'));
  const processor = new SignalProcessor({ channels: { ecg: [{ type: 'affine', scale: 2, outputUnit: 'uV' }] } });
  assert.deepEqual([...processor.process(block).channels[0].values], [2, 4]);
  s.data.emit(frame(0, block.polar.deviceTimeNs + 15384615n)); assert.equal(s.blocks[1].sequence, 1); assert.equal(processor.process(s.blocks[1]).processing.resetReason, undefined);
  s.data.emit(frame(0, block.polar.deviceTimeNs + 200000000n)); assert.equal(processor.process(s.blocks[2]).processing.resetReason, 'clock-gap');
  await s.connection.close();
});
test('Polar streams keep sample rates, channel units and sequences separate', async () => {
  const s = await setup(); await s.connection.start(selections.ecg); await s.connection.start(selections.accelerometer);
  s.data.emit(frame()); s.data.emit(frame(2, 599616023171427301n, 1, [1, 0, 2, 0, 3, 0]));
  assert.equal(s.connection.activeStreams.length, 2); assert.deepEqual(s.blocks.map(b => b.sequence), [0, 0]); assert.deepEqual(s.blocks.map(b => b.sampleRateHz), [130, 200]); assert.equal(s.blocks[1].channels[0].unit, 'mg');
  await s.connection.close();
});
test('Polar settings fragments may split a TLV and control calls never build an unbounded queue', async () => {
  const s = await setup(); const entered = gate(), reply = gate();
  s.control.write = async value => { entered.resolve(); await reply.promise; s.control.emit(bytes(240, value[0], value[1], 0, 1, ...ecgSettings.slice(0, 3))); s.control.emit(bytes(240, value[0], value[1], 0, 0, ...ecgSettings.slice(3))); };
  const pending = s.connection.settings('ecg'); await entered.promise;
  await assert.rejects(s.connection.settings('ecg'), PolarBusyError); reply.resolve(); assert.deepEqual((await pending).sampleRateHz, [130]); await s.connection.close();
});
test('early notifications wait for start FACTOR and retain receipt time and owned bytes', async () => {
  let now = 1; const s = await setup({ clock: () => now });
  s.control.write = async value => {
    if (value[0] === 1) { s.acknowledge(value); return; }
    const early = hex(fixtures.cases[7].hex); s.data.emit(early); new Uint8Array(early.buffer).fill(0); now = 9;
    assert.equal(s.blocks.length, 0); s.control.emit(bytes(240, 2, 1, 0, 0, 5, 1, 0, 0, 224, 63));
  };
  await s.connection.start(selections.ppg); assert.equal(s.blocks[0].polar.receivedTimeMs, 1); assert.deepEqual(s.blocks[0].channels.map(c => [...c.values]), fixtures.cases[7].expected); await s.connection.close();
});
test('acknowledged Polar rejections do not adopt an existing stream or disconnect an otherwise valid session', async () => {
  const s = await setup(); s.control.write = async value => { if (value[0] === 2) s.control.emit(bytes(240, 2, value[1], 6)); else s.acknowledge(value); };
  await assert.rejects(s.connection.start(selections.ecg), PolarCommandError); assert.equal(s.connection.closed, false); assert.equal(s.connection.activeStreams.length, 0);
  s.control.write = async value => { s.acknowledge(value); }; await s.connection.start(selections.ecg); await s.connection.close();
});
test('stop is explicit and idempotent; restart resets DSP clock identity while keeping monotonic packet sequences', async () => {
  const s = await setup(); await s.connection.start(selections.ecg); s.data.emit(frame());
  await s.connection.stop('ecg'); const count = s.writes.length; await s.connection.stop('ecg'); assert.equal(s.writes.length, count); s.data.emit(frame(0, 10n)); assert.equal(s.blocks.length, 1);
  await s.connection.start(selections.ecg); s.data.emit(frame()); assert.equal(s.blocks[1].sequence, 1); assert.notEqual(s.blocks[0].clockId, s.blocks[1].clockId); await s.connection.close();
});
test('slow asynchronous consumers have a bounded queue and overflow closes without silent data drops', async () => {
  const consumer = gate(), delivered: PolarSignalBlock[] = [];
  const s = await setup({ maxPendingBlocks: 2, onBlock(block: PolarSignalBlock) { delivered.push(block); return consumer.promise; } }); await s.connection.start(selections.ecg);
  for (let i = 0; i < 3; i++) s.data.emit(frame(0, 1000000000n + BigInt(i) * 20000000n));
  assert.equal(delivered.length, 1); assert.equal(s.connection.pendingBlocks, 3); assert.equal(s.connection.closed, false);
  s.data.emit(frame(0, 1100000000n)); assert.equal(s.connection.closed, true); assert.match(String(s.errors[0]), /queue full/);
  consumer.resolve(); await tick(); assert.equal(delivered.length, 1); assert.equal(s.connection.pendingBlocks, 0);
});
test('asynchronous consumer completion drains queued blocks in receive order', async () => {
  const consumer = gate(), seen: number[] = [];
  const s = await setup({ onBlock(block: PolarSignalBlock) { seen.push(block.sequence); if (seen.length === 1) return consumer.promise; } }); await s.connection.start(selections.ecg);
  for (let i = 0; i < 3; i++) s.data.emit(frame(0, 1000000000n + BigInt(i) * 20000000n));
  assert.deepEqual(seen, [0]); consumer.resolve(); await tick(); assert.deepEqual(seen, [0, 1, 2]); await s.connection.close();
});
test('Polar command timeout closes the link so late responses cannot acknowledge a subsequent request', async () => {
  const s = await setup({ operationTimeoutMs: 5 }); s.control.write = async () => {};
  await assert.rejects(s.connection.settings('ecg'), /timed out/); assert.equal(s.connection.closed, true); assert.equal(s.m.disconnects, 1);
  s.control.emit(bytes(240, 1, 0, 0, 0, ...ecgSettings)); await assert.rejects(s.connection.settings('ecg'), { name: 'AbortError' });
});
test('mismatched or malformed Polar control responses close a session rather than corrupting negotiation', async () => {
  for (const response of [bytes(240, 1, 2, 0, 0), bytes(240, 1, 0, 0), bytes(240, 1, 0, 0, 2)]) {
    const s = await setup(); s.control.write = async () => { s.control.emit(response); }; await assert.rejects(s.connection.settings('ecg')); assert.equal(s.connection.closed, true);
  }
});
test('malformed or regressing active Polar data is surfaced and closes acquisition', async () => {
  for (const invalid of [frame(0, 1n, 4), frame(0, 0n)]) {
    const s = await setup(); await s.connection.start(selections.ecg); s.data.emit(frame()); s.data.emit(invalid); assert.equal(s.connection.closed, true); assert.equal(s.errors.length, 1); assert.equal(s.blocks.length, 1);
  }
});
test('aborting a pending connection releases it when native GATT resolves late', async () => {
  const m = mock(), connect = gate(), controller = new AbortController(); m.setConnectGate(connect.promise);
  const pending = connectPolar({ targetUserId: 'p1', connectionId: 'c', device: m.device, signal: controller.signal, onBlock() {} });
  controller.abort(); await assert.rejects(pending, { name: 'AbortError' }); connect.resolve(); await tick(); assert.equal(m.device.gatt.connected, false); assert.equal(m.disconnects, 1);
});
test('pre-aborted and already-owned Polar devices do not acquire or disconnect another session', async () => {
  const m = mock(), controller = new AbortController(); controller.abort();
  await assert.rejects(connectPolar({ targetUserId: 'p', connectionId: 'c', device: m.device, onBlock() {}, signal: controller.signal }), { name: 'AbortError' }); assert.equal(m.connects, 0);
  m.device.gatt.connected = true; await assert.rejects(connectPolar({ targetUserId: 'p', connectionId: 'c', device: m.device, onBlock() {} }), /already connected/); assert.equal(m.disconnects, 0);
});
test('Polar setup failures and notification startup aborts clean listeners and owned GATT', async () => {
  const m = mock(); m.failDiscovery(); await assert.rejects(connectPolar({ targetUserId: 'p', connectionId: 'c', device: m.device, onBlock() {} }), /discovery failed/); assert.equal(m.disconnects, 1);
  const n = mock(), startup = gate(), controller = new AbortController(); n.data.startGate = startup.promise;
  const pending = connectPolar({ targetUserId: 'p', connectionId: 'c', device: n.device, onBlock() {}, signal: controller.signal }); await tick(); controller.abort(); await assert.rejects(pending, { name: 'AbortError' }); startup.resolve(); assert.equal(n.control.listeners.size + n.data.listeners.size, 0); assert.equal(n.disconnects, 1);
});
test('throwing or rejected consumers close Polar acquisition and observer failures cannot prevent cleanup', async () => {
  for (const onBlock of [() => { throw new Error('consumer failed'); }, () => Promise.reject(new Error('consumer failed'))]) {
    const s = await setup({ onBlock, onDisconnect() { throw new Error('observer failed'); } }); await s.connection.start(selections.ecg); s.data.emit(frame()); await tick(); assert.equal(s.connection.closed, true); assert.equal(s.m.disconnects, 1);
  }
});

test('Polar startup buffering shares the queue budget and cannot grow while an acknowledgement is delayed', async () => {
  const s = await setup({ maxPendingBlocks: 2 });
  s.control.write = async value => {
    if (value[0] === 1) { s.acknowledge(value); return; }
    for (let i = 0; i < 3; i++) s.data.emit(frame(0, 1000000000n + BigInt(i)));
  };
  await assert.rejects(s.connection.start(selections.ecg), /queue full/);
  assert.equal(s.connection.closed, true); assert.equal(s.blocks.length, 0); assert.match(String(s.errors[0]), /queue full/);
});
test('continuation floods and failed writes close ambiguous Polar command sessions', async () => {
  const s = await setup(); s.control.write = async () => { for (let n = 0; n < 65; n++) s.control.emit(bytes(240, 1, 0, 0, 1)); };
  await assert.rejects(s.connection.settings('ecg'), /budget/); assert.equal(s.connection.closed, true);
  const t = await setup(); t.control.write = async value => { t.acknowledge(value); throw Error('GATT write failed'); };
  await assert.rejects(t.connection.start(selections.ecg), /write failed/); assert.equal(t.connection.closed, true);
});
test('aborting a chooser returns promptly and never connects its later selection', async () => {
  const m = mock(), selected = gate<typeof m.device>(), controller = new AbortController();
  const pending = connectPolar({ targetUserId: 'p', connectionId: 'c', signal: controller.signal, bluetooth: { requestDevice: () => selected.promise }, onBlock() {} });
  controller.abort(); await assert.rejects(pending, { name: 'AbortError' }); selected.resolve(m.device); await tick(); assert.equal(m.connects, 0);
});


