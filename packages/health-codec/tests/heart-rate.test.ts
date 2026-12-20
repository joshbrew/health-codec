import assert from 'node:assert/strict';
import test from 'node:test';
import { decodeHeartRateMeasurement, connectHeartRate, supportsWebBluetooth } from '../src/local/index';
import type { HeartRateConnectionOptions, HeartRateReading } from '../src/local/index';

const packet = (...bytes: number[]) => new DataView(Uint8Array.from(bytes).buffer);
const pause = <T = void>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};

test('unsigned 8-bit and little-endian 16-bit BPM, including format changes', () => {
  assert.equal(decodeHeartRateMeasurement(packet(0, 180), 100).hr, 180);
  const wide = decodeHeartRateMeasurement(packet(1, 0x58, 2), 200);
  assert.equal(wide.hr, 600);
  assert.equal(wide.timestamp, 200);
  assert.equal(wide.energyExpendedKj, undefined);
  assert.equal(wide.rrIntervalsMs.length, 0);
});

test('all combinations of format, contact, energy and RR flags use the right offsets', () => {
  for (let flags = 0; flags < 32; flags++) {
    const bytes = [flags, 200];
    if (flags & 1) bytes.push(1);
    if (flags & 8) bytes.push(0x34, 0x12);
    if (flags & 16) bytes.push(0, 4, 0, 2);
    const result = decodeHeartRateMeasurement(packet(...bytes), 12);
    assert.equal(result.hr, flags & 1 ? 456 : 200);
    assert.equal(result.energyExpendedKj, flags & 8 ? 0x1234 : undefined);
    assert.deepEqual(Array.from(result.rrIntervalsMs), flags & 16 ? [1000, 500] : []);
    assert.equal(result.sensorContact, flags & 4 ? flags & 2 ? 'detected' : 'not-detected' : 'not-supported');
  }
});

test('RR units are 1/1024 seconds; order, precision and sensor values are preserved', () => {
  const result = decodeHeartRateMeasurement(packet(16, 60, 0, 4, 1, 4, 0, 0, 255, 255));
  assert.deepEqual(Array.from(result.rrIntervalsMs), [1000, 1000.9765625, 0, 63999.0234375]);
  // Zero/implausible intervals remain visible for a later quality pipeline to flag.
});

test('DataView offsets are respected and no raw source buffer is retained', () => {
  const bytes = Uint8Array.from([255, 255, 16, 70, 0, 4, 255]);
  const result = decodeHeartRateMeasurement(new DataView(bytes.buffer, 2, 4));
  bytes.fill(0);
  assert.equal(result.hr, 70);
  assert.deepEqual(Array.from(result.rrIntervalsMs), [1000]);
});

test('truncated or inconsistent packets are rejected before reading optional fields', () => {
  for (const bytes of [[], [0], [1, 60], [8, 60], [8, 60, 1], [16, 60], [16, 60, 1], [16, 60, 1, 2, 3], [0, 60, 1, 2]]) {
    assert.throws(() => decodeHeartRateMeasurement(packet(...bytes)), RangeError);
  }
  assert.throws(() => decodeHeartRateMeasurement(packet(0, 60), NaN), RangeError);
  assert.equal(decodeHeartRateMeasurement(packet(0xe0, 60)).hr, 60);
});

class Characteristic extends EventTarget {
  value?: DataView;
  starts = 0;
  stops = 0;
  listeners = new Set<EventListenerOrEventListenerObject>();
  startEntered = pause();
  startGate?: Promise<void>;
  stopGate?: Promise<void>;
  failStop = false;
  addEventListener(type: string, callback: EventListenerOrEventListenerObject | null, options?: any) {
    if (type === 'characteristicvaluechanged' && callback) this.listeners.add(callback);
    super.addEventListener(type, callback, options);
  }
  removeEventListener(type: string, callback: EventListenerOrEventListenerObject | null, options?: any) {
    if (callback) this.listeners.delete(callback);
    super.removeEventListener(type, callback, options);
  }
  async startNotifications() { this.starts++; this.startEntered.resolve(); await this.startGate; return this; }
  async stopNotifications() { this.stops++; if (this.failStop) throw new Error('stop failed'); await this.stopGate; return this; }
  emit(value: DataView) { this.value = value; this.dispatchEvent(new Event('characteristicvaluechanged')); }
}
class Device extends EventTarget {
  id = 'sensor-1';
  name = 'Test heart sensor';
  characteristic = new Characteristic();
  connectEntered = pause();
  connectGate?: Promise<void>;
  failService = false;
  connects = 0;
  disconnects = 0;
  gatt = {
    connected: false,
    connect: async () => {
      this.connects++; this.connectEntered.resolve(); await this.connectGate;
      this.gatt.connected = true; return this.gatt;
    },
    getPrimaryService: async (uuid: string) => {
      assert.equal(uuid, 'heart_rate');
      if (this.failService) throw new Error('service failed');
      return { getCharacteristic: async (name: string) => { assert.equal(name, 'heart_rate_measurement'); return this.characteristic; } };
    },
    disconnect: () => {
      this.disconnects++; this.gatt.connected = false;
      this.dispatchEvent(new Event('gattserverdisconnected'));
    }
  };
}
function setup(extra: Partial<HeartRateConnectionOptions> = {}) {
  const device = new Device();
  const readings: HeartRateReading[] = [];
  const errors: unknown[] = [];
  const reasons: string[] = [];
  const options: HeartRateConnectionOptions = { device, targetUserId: 'participant-A', connectionId: 'session-A', clock: () => 12345, onMeasurement: row => readings.push(row), onError: error => errors.push(error), onDisconnect: reason => reasons.push(reason), ...extra };
  return { device, readings, errors, reasons, options };
}

test('native adapter routes data to immutable user/source metadata and close is idempotent', async () => {
  const s = setup();
  const connection = await connectHeartRate(s.options);
  s.options.targetUserId = 'participant-B';
  s.device.characteristic.emit(packet(22, 180, 0, 4));
  assert.equal(s.readings[0].source.targetUserId, 'participant-A');
  assert.equal(s.readings[0].source, connection.source);
  assert.equal(Object.isFrozen(connection.source), true);
  assert.equal(s.readings[0].timestamp, 12345);
  const p = connection.close();
  assert.equal(p, connection.close());
  await p;
  s.device.characteristic.emit(packet(0, 70));
  assert.equal(s.readings.length, 1);
  assert.equal(s.device.characteristic.listeners.size, 0);
  assert.equal(s.device.characteristic.stops, 1);
  assert.equal(s.device.disconnects, 1);
  assert.equal(connection.closed, true);
  assert.deepEqual(s.reasons, ['requested']);
});

test('binding is captured before a pending chooser; chooser requests only the heart-rate service', async () => {
  const s = setup();
  const chosen = pause<Device>();
  delete s.options.device;
  let requested = false;
  s.options.bluetooth = { requestDevice: options => {
    assert.deepEqual(options, { filters: [{ services: ['heart_rate'] }] });
    requested = true; return chosen.promise;
  } };
  const pending = connectHeartRate(s.options);
  assert.equal(requested, true);
  s.options.targetUserId = 'participant-B';
  chosen.resolve(s.device);
  const connection = await pending;
  assert.equal(connection.source.targetUserId, 'participant-A');
  await connection.close();
});

test('malformed packets and consumer failures report errors without killing acquisition', async () => {
  const s = setup();
  const connection = await connectHeartRate(s.options);
  s.device.characteristic.emit(packet(16, 60, 1));
  assert.equal(s.errors.length, 1);
  assert.equal(s.readings.length, 0);
  s.device.characteristic.emit(packet(0, 80));
  assert.equal(s.readings.length, 1);
  s.options.onMeasurement = () => { throw new Error('consumer failed'); };
  s.device.characteristic.emit(packet(0, 81));
  assert.equal(s.errors.length, 2);
  await connection.close();
});

test('unexpected disconnection closes the session and listeners; repeated events do not duplicate callbacks', async () => {
  const s = setup();
  const connection = await connectHeartRate(s.options);
  s.device.gatt.disconnect();
  s.device.dispatchEvent(new Event('gattserverdisconnected'));
  await connection.close();
  assert.equal(connection.closed, true);
  assert.equal(s.device.characteristic.listeners.size, 0);
  assert.deepEqual(s.reasons, ['device']);
});

test('cancellation before pairing does not invoke a device chooser', async () => {
  const controller = new AbortController(); controller.abort();
  let requested = false;
  const s = setup({ signal: controller.signal }); delete s.options.device;
  s.options.bluetooth = { requestDevice: async () => { requested = true; return s.device; } };
  await assert.rejects(connectHeartRate(s.options), { name: 'AbortError' });
  assert.equal(requested, false);
});

test('cancellation while chooser is open does not connect a device returned later', async () => {
  const controller = new AbortController();
  const selected = pause<Device>();
  const s = setup({ signal: controller.signal }); delete s.options.device;
  s.options.bluetooth = { requestDevice: () => selected.promise };
  const pending = connectHeartRate(s.options);
  controller.abort(); selected.resolve(s.device);
  await assert.rejects(pending, { name: 'AbortError' });
  assert.equal(s.device.connects, 0);
  assert.deepEqual(s.reasons, ['aborted']);
});

test('cancellation during GATT connect releases a connection that finishes late', async () => {
  const controller = new AbortController();
  const gate = pause();
  const s = setup({ signal: controller.signal }); s.device.connectGate = gate.promise;
  const pending = connectHeartRate(s.options);
  await s.device.connectEntered.promise;
  controller.abort(); gate.resolve();
  await assert.rejects(pending, { name: 'AbortError' });
  assert.equal(s.device.gatt.connected, false);
  assert.equal(s.device.disconnects, 1);
});

test('cancellation during notification setup releases notifications started late', async () => {
  const controller = new AbortController();
  const gate = pause();
  const s = setup({ signal: controller.signal }); s.device.characteristic.startGate = gate.promise;
  const pending = connectHeartRate(s.options);
  await s.device.characteristic.startEntered.promise;
  controller.abort(); gate.resolve();
  await assert.rejects(pending, { name: 'AbortError' });
  assert.equal(s.device.characteristic.stops, 1);
  assert.equal(s.device.characteristic.listeners.size, 0);
  assert.equal(s.device.gatt.connected, false);
});

test('service discovery failures clean up and notification-stop failures still disconnect', async () => {
  const s = setup(); s.device.failService = true;
  await assert.rejects(connectHeartRate(s.options), /service failed/);
  assert.equal(s.device.gatt.connected, false);
  const t = setup(); t.device.characteristic.failStop = true;
  const connection = await connectHeartRate(t.options);
  await connection.close();
  assert.equal(t.device.gatt.connected, false);
  assert.equal(t.errors.length, 1);
});

test('an existing GATT session is not taken over or disconnected', async () => {
  const s = setup(); s.device.gatt.connected = true;
  await assert.rejects(connectHeartRate(s.options), /already connected/);
  assert.equal(s.device.gatt.connected, true);
  assert.equal(s.device.disconnects, 0);
});

test('stalled notification shutdown has a deadline and still disconnects GATT', async () => {
  const s = setup({ shutdownTimeoutMs: 5 });
  s.device.characteristic.stopGate = new Promise(() => {});
  const connection = await connectHeartRate(s.options);
  await connection.close();
  assert.equal(s.device.gatt.connected, false);
  assert.equal(s.device.characteristic.listeners.size, 0);
  assert.match(String(s.errors[0]), /timed out/);
});

test('missing routing information fails before touching hardware and Node import needs no browser globals', async () => {
  const s = setup({ targetUserId: '' });
  await assert.rejects(connectHeartRate(s.options), TypeError);
  assert.equal(s.device.connects, 0);
  assert.equal(supportsWebBluetooth(), false);
});
