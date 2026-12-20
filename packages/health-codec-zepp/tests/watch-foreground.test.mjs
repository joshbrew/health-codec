import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { foregroundFields, foregroundMetrics, phoneSnapshotLimit } from '../app/lib/metric-catalog.js';
import { groupLiveSnapshots, splitLiveSnapshot } from '../app/lib/live-delivery.js';
import { validateSnapshot, sensorSchema } from '../lib/data.mjs';

async function watch({ needsPermission = false } = {}) {
  const instances = new Map();
  let grant;
  let time = 0;
  class Sensor {
    constructor() { instances.set(this.constructor, this); }
    onChange(callback) { this.callback = callback; }
    offChange(callback) { assert.equal(callback, this.callback); this.callback = undefined; }
    setFreqMode(mode) { this.mode = mode; }
    start() { this.active = true; }
    stop() { this.active = false; }
    getCurrent() { return { x: 0, y: -1, z: 9 }; }
  }
  class Accelerometer extends Sensor {}
  class Gyroscope extends Sensor {}
  class Geolocation extends Sensor {
    getStatus() { return this.status; }
    getLatitude({ format }) { assert.equal(format, 'DD'); return 0; }
    getLongitude({ format }) { assert.equal(format, 'DD'); return -122; }
  }
  class Barometer extends Sensor {
    getAirPressure() { return 1001; }
    getAltitude() { return 50; }
  }
  class Compass extends Sensor {
    getStatus() { return this.calibrated; }
    getDirectionAngle() { return 270; }
  }
  // The GTR 4 API target lacks the optional v4 compass frequency selector.
  Compass.prototype.setFreqMode = undefined;
  const source = await readFile(new URL('../app/lib/foreground.js', import.meta.url), 'utf8');
  const context = {
    Accelerometer, Gyroscope, Geolocation, Barometer, Compass, Time: class { getTime() { return time; } },
    foregroundFields, foregroundMetrics, FREQ_MODE_HIGH: 3, checkSensor: () => true,
    queryPermission: ({ permissions }) => permissions.map(() => needsPermission ? 0 : 2),
    requestPermission: ({ callback }) => { grant = callback; return 0; },
  };
  const sensors = runInNewContext(source.replace(/^import .*;\r?\n/gm, '').replace('export function', 'function') + '\ncreateForegroundSensors()', context);
  return { sensors, Accelerometer, Gyroscope, Geolocation, Barometer, Compass, instances, tick(at, sensor) { time = at; sensor.callback(); }, grant: () => grant([2]) };
}

test('native fastest modes keep independent callback times, report overflow and ignore invalid GPS', async () => {
  const f = await watch();
  assert.equal((await f.sensors.start(foregroundMetrics)).length, 0);
  const [accel, gyro, gps, barometer, compass] = [f.Accelerometer, f.Gyroscope, f.Geolocation, f.Barometer, f.Compass].map(type => f.instances.get(type));
  assert.equal(accel.mode, 3); assert.equal(gyro.mode, 3); assert.equal(gps.mode, undefined);
  for (let n = 0; n <= foregroundFields.accelerometer.limit; n++) f.tick(n, accel);
  f.tick(100, gyro); f.tick(100, gyro);
  gps.status = 'V'; f.tick(200, gps);
  gps.status = 'A'; f.tick(500, gps);
  f.tick(101, barometer);
  f.tick(102, compass); compass.calibrated = true; f.tick(103, compass);
  const reading = JSON.parse(JSON.stringify(f.sensors.take()));
  assert.equal(reading.accelerometer.dropped, 1);
  assert.deepEqual(reading.accelerometer.samples[0], [1, 0, -1, 9]);
  assert.equal(reading.gyroscope.samples.length, 2);
  assert.deepEqual(reading.location.samples, [[500, 0, -122]]);
  assert.deepEqual(reading.barometer.samples, [[101, 1001, 50]]);
  assert.deepEqual(reading.compass.samples, [[103, 270]]);
  const late = accel.callback;
  f.sensors.stop(); late();
  assert.equal(Object.keys(f.sensors.take()).length, 0);
  for (const sensor of f.instances.values()) assert.ok(!sensor.active && sensor.callback === undefined);
});

test('stopping while permission is pending prevents late native acquisition', async () => {
  const f = await watch({ needsPermission: true });
  const starting = f.sensors.start(['location']);
  f.sensors.stop(); f.grant();
  assert.equal((await starting).join(','), 'location');
  assert.equal(f.instances.size, 0);
});

test('oversized windows keep all samples in bounded messages with stable distinct fragments', () => {
  const motion = Array.from({ length: 2048 }, (_, index) => [1000 + index, 123.00000000000001, -123.11111111111111, 1000]);
  const stages = Array.from({ length: 2048 }, (_, index) => ({ model: 1, start: index, stop: index + 1 }));
  const input = { schema: sensorSchema, capture: 'foreground-live', observedAt: 4000,
    accelerometer: { samples: motion, dropped: 6 }, gyroscope: { samples: motion, dropped: 0 }, sleep: { stages },
  };
  const parts = splitLiveSnapshot(input);
  assert.ok(parts.length > 2 && parts.length <= 32);
  assert.equal(new Set(parts.map(part => part.part)).size, parts.length);
  assert.deepEqual(parts.flatMap(part => part.accelerometer?.samples ?? []), motion);
  assert.deepEqual(parts.flatMap(part => part.sleep?.stages ?? []), stages);
  assert.equal(parts.reduce((total, part) => total + (part.accelerometer?.dropped ?? 0), 0), 6);
  for (const part of parts) validateSnapshot(part);
  for (const group of groupLiveSnapshots(parts)) assert.ok(JSON.stringify(group).length <= phoneSnapshotLimit);
  assert.throws(() => validateSnapshot({ ...parts.at(-1), capture: 'background-passive' }), /invalid-foreground-batch/);
});
