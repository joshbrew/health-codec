import assert from 'node:assert/strict';
import test from 'node:test';
import fixtures from './fixtures/standard-fitness.json';
import { decodeSfloat16, decodeBloodPressure, decodeCuffPressure, decodeWeight, decodeOximetrySpot, decodeOximetryContinuous, decodeBloodPressureFeatures, decodeWeightFeatures, decodeOximetryFeatures, decodeFitnessMachineFeatures, decodeFitnessMachineData, FitnessRecordAssembler, currentGssLayout, legacyFitnessLayout, standardBleProfiles, createFitnessMachineProfile, connectStandardBle } from '../src/local/standard/index.js';
import type { FitnessMachineKind, StandardBleOptions, StandardBleReading, StandardBleProfile } from '../src/local/standard/index.js';

const packet = (...bytes: number[]) => new DataView(Uint8Array.from(bytes).buffer);
const word = (n: number) => [n & 255, n >>> 8 & 255];
const date = [0xe8, 7, 2, 29, 23, 59, 58];
const defer = <T = void>() => { let resolve!: (value: T) => void; let reject!: (e: unknown) => void; const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };
const tick = () => new Promise<void>(resolve => setTimeout(resolve, 0));

test('SFLOAT signed mantissa/exponent, every special word and raw preservation are JSON safe', () => {
  assert.equal(decodeSfloat16(0xf07b).value, 12.3);
  assert.equal(decodeSfloat16(0xff85).value, -12.3);
  assert.equal(decodeSfloat16(0x207b).value, 12300);
  for (const [raw, status] of [[0x7ff, 'nan'], [0x800, 'not-at-resolution'], [0x7fe, 'positive-infinity'], [0x802, 'negative-infinity'], [0x801, 'reserved']] as const) {
    assert.deepEqual(decodeSfloat16(raw), { raw, value: null, status });
  }
  for (let raw = 0; raw <= 65535; raw++) {
    const value = decodeSfloat16(raw); assert.equal(value.raw, raw);
    assert.equal(value.value === null || Number.isFinite(value.value), true);
  }
  for (const raw of [-1, 65536, NaN, 1.5]) assert.throws(() => decodeSfloat16(raw), RangeError);
});
test('all 32 pressure flag combinations preserve units, optional order, local calendar and device slot', () => {
  for (let flags = 0; flags < 32; flags++) {
    const bytes = [flags, ...word(120), ...word(80), ...word(93), ...(flags & 2 ? date : []), ...(flags & 4 ? word(72) : []), ...(flags & 8 ? [255] : []), ...(flags & 16 ? word(0x9235) : [])];
    const value = decodeBloodPressure(packet(...bytes), 100);
    assert.equal(value.systolic.value, 120); assert.equal(value.diastolic.value, 80); assert.equal(value.meanArterial.value, 93);
    assert.equal(value.unit, flags & 1 ? 'kPa' : 'mmHg'); assert.equal(value.receivedTimeMs, 100);
    assert.equal(value.deviceUserId, flags & 8 ? 255 : undefined);
    assert.equal(value.pulseRateBpm?.value, flags & 4 ? 72 : undefined);
    assert.equal(value.measurementStatus, flags & 16 ? 0x9235 : undefined);
    assert.equal(value.deviceTime?.clock, flags & 2 ? 'device-local-unspecified' : undefined);
    for (let size = 0; size < bytes.length; size++) assert.throws(() => decodeBloodPressure(packet(...bytes.slice(0, size))), RangeError);
  }
});
test('cuff pressure never labels unused compound slots as diastolic/MAP', () => {
  const value = decodeCuffPressure(packet(0, ...word(145), ...word(0x7ff), ...word(0x802)));
  assert.equal(value.cuffPressure.value, 145); assert.deepEqual(value.unusedCompoundWords, [0x7ff, 0x802]);
  assert.equal('diastolic' in value, false);
});
test('weight flags, fixed SI/imperial scales and unsuccessful sentinel', () => {
  for (let flags = 0; flags < 16; flags++) {
    const bytes = [flags, ...word(14000), ...(flags & 2 ? date : []), ...(flags & 4 ? [255] : []), ...(flags & 8 ? [...word(234), ...word(1750)] : [])];
    const value = decodeWeight(packet(...bytes), 123);
    assert.equal(value.weight.value, flags & 1 ? 140 : 70); assert.equal(value.weight.unit, flags & 1 ? 'lb' : 'kg');
    assert.equal(value.bmi?.value, flags & 8 ? 23.400000000000002 : undefined);
    assert.equal(value.height?.value, flags & 8 ? flags & 1 ? 175 : 1.75 : undefined);
    for (let size = 0; size < bytes.length; size++) assert.throws(() => decodeWeight(packet(...bytes.slice(0, size))), RangeError);
  }
  assert.equal(decodeWeight(packet(0, 255, 255)).weight.value, null);
  assert.throws(() => decodeWeight(packet(8, 255, 255, 0, 0, 0, 0)), /Unsuccessful/);
});
test('PLX spot flags preserve clock-not-set, full status masks and SFLOAT specials', () => {
  for (let flags = 0; flags < 32; flags++) {
    const bytes = [flags, ...word(98), ...word(72), ...(flags & 1 ? date : []), ...(flags & 2 ? word(0xa123) : []), ...(flags & 4 ? [0x12, 0x34, 0x80] : []), ...(flags & 8 ? word(0xf07b) : [])];
    const value = decodeOximetrySpot(packet(...bytes));
    assert.equal(value.normal.spo2Percent.value, 98); assert.equal(value.normal.pulseRateBpm.value, 72);
    assert.equal(value.deviceClockNotSet, Boolean(flags & 16)); assert.equal(value.deviceSensorStatus, flags & 4 ? 0x803412 : undefined);
    assert.equal(value.measurementStatus, flags & 2 ? 0xa123 : undefined); assert.equal(value.pulseAmplitudeIndexPercent?.value, flags & 8 ? 12.3 : undefined);
    for (let size = 0; size < bytes.length; size++) assert.throws(() => decodeOximetrySpot(packet(...bytes.slice(0, size))), RangeError);
  }
  assert.equal(decodeOximetrySpot(packet(0, 255, 7, 0, 8)).normal.spo2Percent.status, 'nan');
});
test('PLX continuous fast/slow channels are separate; all optional combinations and truncations', () => {
  for (let flags = 0; flags < 32; flags++) {
    const bytes = [flags, ...word(98), ...word(72), ...(flags & 1 ? [...word(97), ...word(73)] : []), ...(flags & 2 ? [...word(99), ...word(71)] : []), ...(flags & 4 ? word(0xa000) : []), ...(flags & 8 ? [0x12, 0x34, 0x80] : []), ...(flags & 16 ? word(5) : [])];
    const value = decodeOximetryContinuous(packet(...bytes));
    assert.equal(value.fast?.spo2Percent.value, flags & 1 ? 97 : undefined); assert.equal(value.slow?.pulseRateBpm.value, flags & 2 ? 71 : undefined);
    assert.equal(value.deviceSensorStatus, flags & 8 ? 0x803412 : undefined); assert.equal('deviceTime' in value, false);
    for (let size = 0; size < bytes.length; size++) assert.throws(() => decodeOximetryContinuous(packet(...bytes.slice(0, size))), RangeError);
  }
});
test('device calendar components never become assumed UTC; invalid dates and RFU/trailing data fail', () => {
  const unknown = decodeBloodPressure(packet(2, 1, 0, 2, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0));
  assert.equal(unknown.deviceTime?.year, 0); assert.equal('timestamp' in unknown.deviceTime!, false);
  assert.throws(() => decodeBloodPressure(packet(2, 1, 0, 2, 0, 3, 0, 0xe7, 7, 2, 29, 0, 0, 0)), /calendar/);
  for (const decode of [decodeBloodPressure, decodeCuffPressure, decodeWeight, decodeOximetrySpot, decodeOximetryContinuous]) {
    assert.throws(() => decode(packet(128, ...Array(30).fill(0))), /Unsupported/);
    assert.throws(() => decode(packet(...Array(513).fill(0))), RangeError);
    assert.throws(() => decode(packet(...Array(20).fill(0)), Infinity), RangeError);
  }
});
test('feature bitfields preserve unsigned masks; optional support lengths and exact sizes validated', () => {
  assert.equal(decodeBloodPressureFeatures(packet(255, 128)).supported, 0x80ff);
  const weight = decodeWeightFeatures(packet(255, 255, 255, 255));
  assert.equal(weight.supported, 0xffffffff); assert.equal(weight.weightResolutionCode, 15); assert.equal(weight.heightResolutionCode, 7);
  const ox = decodeOximetryFeatures(packet(3, 0, 0x23, 0x81, 0x12, 0x34, 0x80));
  assert.equal(ox.measurementStatusSupport, 0x8123); assert.equal(ox.deviceSensorStatusSupport, 0x803412);
  assert.deepEqual(decodeFitnessMachineFeatures(packet(255,255,255,255,0,0,0,128)), { kind: 'fitness-machine', supported: 0xffffffff, targetSettings: 0x80000000 });
  assert.throws(() => decodeOximetryFeatures(packet(3, 0, 1, 0)), RangeError);
  assert.throws(() => decodeWeightFeatures(packet(0,0,0,0,0)), RangeError);
});
for (const fixture of fixtures) test(`independent Python packet: ${fixture.machine} / ${fixture.layout}`, () => {
  const layout = fixture.layout === 'current' ? currentGssLayout : legacyFitnessLayout;
  const value = decodeFitnessMachineData(fixture.machine as FitnessMachineKind, packet(...fixture.bytes), layout, 1000);
  assert.equal(value.moreData, false);
  for (const [key, [expected, unit]] of Object.entries(fixture.expected)) {
    const field = value.fields[key as keyof typeof value.fields]!;
    assert.ok(Math.abs(field.value! - Number(expected)) < 1e-10, `${key}: ${field?.value} != ${expected}`); assert.equal(field.unit, unit);
  }
  if (fixture.machine === 'cross-trainer') assert.equal(value.movementDirection, 'backward');
  for (let size = 0; size < fixture.bytes.length; size++) assert.throws(() => decodeFitnessMachineData(fixture.machine as FitnessMachineKind, packet(...fixture.bytes.slice(0, size)), layout), RangeError);
  assert.throws(() => decodeFitnessMachineData(fixture.machine as FitnessMachineKind, packet(...fixture.bytes, 0), layout), /trailing/);
});
test('fitness layouts are explicit and snapshotted; unavailable energy/pulse are not plausible numbers', () => {
  assert.throws(() => decodeFitnessMachineData('indoor-bike', packet(0,0,0,0), undefined as any), /layout/);
  assert.throws(() => decodeFitnessMachineData('treadmill', packet(0,128,0,0), currentGssLayout), /flags/);
  const value = decodeFitnessMachineData('indoor-bike', packet(0,3,0,0,255,255,255,255,255,255), currentGssLayout);
  assert.equal(value.fields.totalEnergy?.value, null); assert.equal(value.fields.energyPerHour?.value, null); assert.equal(value.fields.energyPerMinute?.value, null); assert.equal(value.fields.heartRate?.value, null);
  const config = { ...legacyFitnessLayout }, profile = createFitnessMachineProfile('indoor-bike', config); config.resistance = 'uint8';
  assert.equal(profile.decode(packet(32,0,0,0,...word(-75))).fields.resistance?.value, -7.5);
});
test('every fitness optional field alone and mixed subsets use independent wire lengths in both layouts', () => {
  for (const layout of [currentGssLayout, legacyFitnessLayout]) {
    const resistance = layout.resistance === 'uint8' ? 1 : 2, pace = layout.treadmillPace === 'uint16-seconds-per-500m' ? 2 : 1;
    const sizes: Record<FitnessMachineKind, number[][]> = {
      'indoor-bike': [[2], [2], [2], [2], [3], [resistance], [2], [2], [5], [1], [1], [2], [2]],
      treadmill: [[2], [2], [3], [4], [4], [pace], [pace], [5], [1], [1], [2], [2], [4]],
      'cross-trainer': [[2], [2], [3], [4], [2], [4], [4], [resistance], [2], [2], [5], [1], [1], [2], [2], [0]],
      rower: [[3], [1], [3], [2], [2], [2], [2], [resistance], [5], [1], [1], [2], [2]],
      'stair-climber': [[2], [2], [2], [2], [2], [5], [1], [1], [2], [2]],
      'step-climber': [[4], [2], [2], [2], [5], [1], [1], [2], [2]]
    };
    for (const [machine, lengths] of Object.entries(sizes)) {
      const masks = [0, 1, ...lengths.map((_, bit) => 2 ** bit), ...Array.from({ length: 128 }, (_, n) => (Math.imul(n + 1, 2654435761) >>> 0) & (2 ** lengths.length - 1))];
      for (const flags of masks) {
        const flagBytes = machine === 'cross-trainer' ? [...word(flags), flags >>> 16] : word(flags);
        const bytes = [...flagBytes];
        lengths.forEach(([size], bit) => { if (bit === 0 ? !(flags & 1) : flags & 2 ** bit) bytes.push(...Array(size).fill(0)); });
        const decoded = decodeFitnessMachineData(machine as FitnessMachineKind, packet(...bytes), layout);
        assert.equal(decoded.flags, flags); assert.equal(decoded.moreData, Boolean(flags & 1));
      }
    }
  }
});
test('standard decoders honor DataView slices and do not retain source buffers', () => {
  const bytes = Uint8Array.from([9,9,0,120,0,80,0,93,0,9]);
  const pressure = decodeBloodPressure(new DataView(bytes.buffer, 2, 7)); bytes.fill(0);
  assert.equal(pressure.systolic.value, 120); assert.equal(pressure.diastolic.value, 80);
  const fixture = fixtures[0], raw = Uint8Array.from([9, ...fixture.bytes, 9]);
  const fitness = decodeFitnessMachineData('indoor-bike', new DataView(raw.buffer, 1, fixture.bytes.length), currentGssLayout); raw.fill(0); assert.equal(fitness.fields.power?.value, -234);
});
test('fitness record fragments bounded by elapsed-time identity, duplicate fields and receipt span', () => {
  const a = () => decodeFitnessMachineData('indoor-bike', packet(1,8,...word(100)), currentGssLayout, 10);
  const b = () => decodeFitnessMachineData('indoor-bike', packet(0,8,...word(1234),...word(100)), currentGssLayout, 20);
  const assembler = new FitnessRecordAssembler(); assert.equal(assembler.push(a()), null);
  const full = assembler.push(b())!; assert.equal(full.fragments.length, 2); assert.equal(full.fields.speed?.value, 12.34); assert.equal(full.firstReceivedTimeMs, 10);
  assert.equal(assembler.push(b())!.fragments.length, 1);
  assembler.push(a()); assert.throws(() => assembler.push({ ...b(), receivedTimeMs: 3000 }), /span/);
  assembler.push(a()); assert.throws(() => assembler.push({ ...b(), fields: { ...b().fields, elapsedTime: { ...b().fields.elapsedTime!, raw: 101 } } }), /duplicate/);
  assert.throws(() => assembler.push(decodeFitnessMachineData('indoor-bike', packet(1,0), currentGssLayout)), /elapsed/);
  const bounded = new FitnessRecordAssembler(2); bounded.push(a()); bounded.push(a()); assert.throws(() => bounded.push(b()), /budget/);
});

class Characteristic extends EventTarget {
  value?: DataView;
  reads = 0; starts = 0; stops = 0;
  startGate?: Promise<unknown>; stopGate?: Promise<unknown>;
  startEntered = defer();
  duringStart?: () => void;
  constructor(readonly feature = packet(0,0)) { super(); }
  async readValue() { this.reads++; return this.feature; }
  async startNotifications() { this.starts++; this.startEntered.resolve(); this.duringStart?.(); return this.startGate; }
  async stopNotifications() { this.stops++; return this.stopGate; }
  emit(data: DataView) { this.value = data; this.dispatchEvent(new Event('characteristicvaluechanged')); }
}
let deviceCounter = 0;
class Device extends EventTarget {
  id = `standard-test-${deviceCounter++}`; name = 'Synthetic standard sensor';
  chars = new Map<string, Characteristic>();
  connects = 0; disconnects = 0; connectGate?: Promise<unknown>; connectEntered = defer();
  serviceFailure = false;
  gatt = {
    connected: false,
    connect: async () => { this.connects++; this.connectEntered.resolve(); await this.connectGate; this.gatt.connected = true; return this.gatt; },
    getPrimaryService: async (_: string) => {
      if (this.serviceFailure) throw new Error('service failed');
      return { getCharacteristic: async (uuid: string) => { const characteristic = this.chars.get(uuid); if (!characteristic) throw new Error('Characteristic unavailable'); return characteristic; } };
    },
    disconnect: () => { this.disconnects++; this.gatt.connected = false; this.dispatchEvent(new Event('gattserverdisconnected')); }
  };
}
function setup(profiles: StandardBleProfile[] = [standardBleProfiles.bloodPressure]) {
  const device = new Device(), readings: StandardBleReading[] = [], errors: unknown[] = [], reasons: string[] = [];
  for (const profile of profiles) {
    device.chars.set(profile.feature.characteristic, new Characteristic(profile.id === 'weight' ? packet(0,0,0,0) : packet(0,0)));
    device.chars.set(profile.characteristic, new Characteristic());
  }
  const options: StandardBleOptions = { device, profiles, targetUserId: 'A', connectionId: 'session-A', clock: () => 123, onMeasurement: value => { readings.push(value); }, onError: e => { errors.push(e); }, onDisconnect: reason => { reasons.push(reason); } };
  return { device, readings, errors, reasons, options, char: device.chars.get(profiles[0].characteristic)! };
}
const bp = () => packet(8,...word(120),...word(80),...word(93),255);
test('one connection for BP+cuff; mandatory features read once; immutable routing separate from device user', async () => {
  const s = setup([standardBleProfiles.bloodPressure, standardBleProfiles.cuffPressure]);
  const connection = await connectStandardBle(s.options); s.options.targetUserId = 'B';
  s.char.emit(bp()); s.device.chars.get(standardBleProfiles.cuffPressure.characteristic)!.emit(packet(0,...word(123),0,0,0,0));
  assert.equal(s.device.connects, 1); assert.equal(s.readings.length, 2); assert.equal(s.readings[0].source.targetUserId, 'A');
  assert.equal((s.readings[0].measurement as any).deviceUserId, 255); assert.equal(Object.isFrozen(connection.source), true);
  assert.equal(s.device.chars.get(standardBleProfiles.bloodPressure.feature.characteristic)!.reads, 1);
  assert.equal(connection.features['blood-pressure'], connection.features['cuff-pressure']);
  assert.equal(Object.isFrozen(connection.features['blood-pressure']), true);
  const closed = connection.close(); assert.equal(closed, connection.close()); await closed;
  assert.equal(s.device.disconnects, 1); assert.equal(s.char.stops, 1); assert.equal(connection.closed, true); assert.deepEqual(s.reasons, ['requested']);
  s.char.emit(bp()); assert.equal(s.readings.length, 2);
});
test('chooser keeps activation and snapshots configuration before await', async () => {
  const s = setup(), chosen = defer<Device>(); delete s.options.device; let requested = false;
  s.options.bluetooth = { requestDevice: config => { requested = true; assert.deepEqual(config.filters, [{ services: [standardBleProfiles.bloodPressure.service] }]); return chosen.promise; } };
  const pending = connectStandardBle(s.options); assert.equal(requested, true); s.options.targetUserId = 'B'; s.options.profiles = [];
  chosen.resolve(s.device); const connection = await pending; assert.equal(connection.source.targetUserId, 'A'); await connection.close();
});
test('async callbacks serialize with independent owned readings and finite overflow', async () => {
  const s = setup(), gate = defer(); s.options.maxPendingReadings = 2;
  let active = 0, peak = 0;
  s.options.onMeasurement = async value => { active++; peak = Math.max(peak, active); s.readings.push(value); await gate.promise; active--; };
  const connection = await connectStandardBle(s.options); s.char.emit(bp()); s.char.emit(bp()); s.char.emit(bp());
  assert.equal(s.readings.length, 1); assert.equal(peak, 1);
  s.char.emit(bp()); assert.equal(connection.closed, true); await connection.close(); gate.resolve(); await tick();
  assert.equal(s.readings.length, 1); assert.match(String(s.errors[0]), /queue full/); assert.deepEqual(s.reasons, ['error']);
});
test('async callbacks drain in sequence; platform reusing a DataView cannot corrupt queued readings', async () => {
  const s = setup(), gate = defer();
  s.options.onMeasurement = async value => { s.readings.push(value); if (s.readings.length === 1) await gate.promise; };
  const connection = await connectStandardBle(s.options), data = bp(); s.char.emit(data); data.setUint16(1, 130, true); s.char.emit(data); data.setUint16(1, 999, true);
  gate.resolve(); await tick(); await tick(); assert.equal((s.readings[1].measurement as any).systolic.value, 130); assert.equal(s.readings[1].sequence, 1); await connection.close();
});
test('malformed packets report errors and create sequence gaps without emitting invented data', async () => {
  const s = setup(), connection = await connectStandardBle(s.options); s.char.emit(packet(0)); s.char.emit(bp());
  assert.equal(s.errors.length, 1); assert.equal(s.readings[0].sequence, 1); assert.equal(connection.closed, false); await connection.close();
});
test('consumer rejection closes the connection and no queued callback runs after close', async () => {
  const s = setup(), gate = defer(); s.options.onMeasurement = async value => { s.readings.push(value); await gate.promise; };
  const connection = await connectStandardBle(s.options); s.char.emit(bp()); s.char.emit(bp()); gate.reject(new Error('consumer failed')); await tick(); await connection.close();
  assert.equal(s.readings.length, 1); assert.equal(connection.closed, true); assert.match(String(s.errors[0]), /consumer failed/);
});
test('early subscription notifications are delivered only after all profiles initialized', async () => {
  const s = setup([standardBleProfiles.bloodPressure, standardBleProfiles.cuffPressure]);
  const second = s.device.chars.get(standardBleProfiles.cuffPressure.characteristic)!, gate = defer(); second.startGate = gate.promise;
  s.char.duringStart = () => s.char.emit(bp()); const pending = connectStandardBle(s.options); await second.startEntered.promise;
  assert.equal(s.readings.length, 0); gate.resolve(); const connection = await pending; assert.equal(s.readings.length, 1); await connection.close();
});
test('startup failure cleans partial subscriptions, and unexpected disconnection stops delivery', async () => {
  const s = setup([standardBleProfiles.bloodPressure, standardBleProfiles.cuffPressure]); s.device.chars.delete(standardBleProfiles.cuffPressure.characteristic);
  await assert.rejects(connectStandardBle(s.options), /unavailable/); assert.equal(s.char.stops, 1); assert.equal(s.device.disconnects, 1);
  const t = setup(), connection = await connectStandardBle(t.options); t.device.gatt.disconnect(); t.char.emit(bp()); await connection.close();
  assert.equal(t.readings.length, 0); assert.deepEqual(t.reasons, ['device']);
});
test('pending GATT connect ownership blocks simultaneous claims and releases only after late connect cleanup', async () => {
  const s = setup(), gate = defer(), controller = new AbortController(); s.options.signal = controller.signal; s.device.connectGate = gate.promise;
  const pending = connectStandardBle(s.options); await s.device.connectEntered.promise;
  await assert.rejects(connectStandardBle({ ...s.options, signal: undefined }), /owned/);
  controller.abort(); await assert.rejects(pending, { name: 'AbortError' });
  await assert.rejects(connectStandardBle({ ...s.options, signal: undefined }), /owned/);
  gate.resolve(); await tick(); assert.equal(s.device.gatt.connected, false);
  const next = await connectStandardBle({ ...s.options, signal: undefined }); await next.close();
});
test('abort and deadline during subscription reject promptly; late notifications are stopped', async () => {
  for (const useAbort of [true, false]) {
    const s = setup(), gate = defer(), controller = new AbortController(); s.char.startGate = gate.promise;
    s.options.signal = controller.signal; s.options.operationTimeoutMs = useAbort ? 1000 : 10;
    const pending = connectStandardBle(s.options); await s.char.startEntered.promise; if (useAbort) controller.abort();
    await assert.rejects(pending, useAbort ? { name: 'AbortError' } : /timed out/);
    gate.resolve(); await tick(); assert.equal(s.char.stops, 1); assert.equal(s.device.gatt.connected, false);
  }
});
test('cancelled chooser resolves promptly and does not connect a selection that arrives later', async () => {
  const s = setup(), chosen = defer<Device>(), controller = new AbortController(); delete s.options.device;
  s.options.signal = controller.signal; s.options.bluetooth = { requestDevice: () => chosen.promise };
  const pending = connectStandardBle(s.options); controller.abort(); await assert.rejects(pending, { name: 'AbortError' });
  chosen.resolve(s.device); await tick(); assert.equal(s.device.connects, 0);
});
test('late connect after deadline cannot leak GATT or be taken over; pre-aborted calls touch no device', async () => {
  const s = setup(), gate = defer(); s.device.connectGate = gate.promise; s.options.operationTimeoutMs = 5;
  await assert.rejects(connectStandardBle(s.options), /timed out/); assert.equal(s.device.gatt.connected, false);
  await assert.rejects(connectStandardBle(s.options), /owned/); gate.resolve(); await tick(); assert.equal(s.device.gatt.connected, false);
  const next = await connectStandardBle(s.options); await next.close();
  const t = setup(), controller = new AbortController(); controller.abort(); t.options.signal = controller.signal;
  await assert.rejects(connectStandardBle(t.options), { name: 'AbortError' }); assert.equal(t.device.connects, 0);
});
test('stalled stop keeps ownership quarantined until native completion, then permits a clean new session', async () => {
  const s = setup(), gate = defer(); s.char.stopGate = gate.promise; s.options.shutdownTimeoutMs = 5;
  const connection = await connectStandardBle(s.options); await connection.close();
  await assert.rejects(connectStandardBle(s.options), /owned/); gate.resolve(); await tick();
  const next = await connectStandardBle(s.options); await next.close();
});
test('stalled shutdown is bounded, existing sessions stay owned by their caller, invalid config fails before chooser', async () => {
  const s = setup(); s.char.stopGate = new Promise(() => {}); s.options.shutdownTimeoutMs = 5;
  const connection = await connectStandardBle(s.options); await connection.close(); assert.equal(s.device.gatt.connected, false); assert.match(String(s.errors[0]), /shutdown timed out/);
  const t = setup(); t.device.gatt.connected = true; await assert.rejects(connectStandardBle(t.options), /connected/); assert.equal(t.device.disconnects, 0);
  const u = setup(); u.options.targetUserId = ''; await assert.rejects(connectStandardBle(u.options), TypeError); assert.equal(u.device.connects, 0);
  const v = setup(); v.options.profiles = [standardBleProfiles.weight, standardBleProfiles.weight]; await assert.rejects(connectStandardBle(v.options), /Duplicate/); assert.equal(v.device.connects, 0);
});
