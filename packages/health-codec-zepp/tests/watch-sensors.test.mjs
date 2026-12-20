import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { liveSampleLimit, passiveFields, updateMetrics, updateSampleLimit } from '../app/lib/metric-catalog.js';
import { validateSnapshot as validatePortableSnapshot } from '../lib/data.mjs';

// Actual BLE messages cross a JSON boundary; detach VM realm prototypes the same way.
const validateSnapshot = value => validatePortableSnapshot(JSON.parse(JSON.stringify(value)));

async function fixture(callbacks = {}, initial = {}) {
  const state = { hr: [], steps: [], removed: [], currentReads: 0, now: 0, failHrOff: false, failStepOff: false, failStepOn: false,
    constructors: { heartRate: 0, steps: 0, sleep: 0, time: 0, battery: 0 }, ...initial };
  const construct = key => { state.constructors[key]++;if (state.failConstructor === key) throw Error('native-constructor-detail'); };
  const source = await readFile(new URL('../app/lib/sensors.js', import.meta.url), 'utf8');
  const scope = {
    HeartRate: class {
      constructor() { construct('heartRate'); }
      onCurrentChange(fn) { state.hr.push(fn); }
      offCurrentChange(fn) { state.removed.push(['hr', fn]);if (state.failHrOff) throw Error('native-error'); }
      getCurrent() { state.currentReads++;if (state.failCurrent) throw Error('permission-denied');return state.hrValue ?? 72; } getLast() { if (state.failLast) throw Error('permission-denied');return 0; } getResting() { return null; }
    },
    Step: class {
      constructor() { construct('steps'); }
      onChange(fn) { state.steps.push(fn);if (state.failStepOn) throw Error('native-error'); }
      offChange(fn) { state.removed.push(['steps', fn]);if (state.failStepOff) throw Error('native-error'); }
      getCurrent() { if (state.failStepsCurrent) throw Error('permission-denied');return 0; } getTarget() { return 5000; }
    },
    Sleep: class { constructor() { construct('sleep'); } getInfo() { return { totalTime: 0, startTime: 0 }; } getStage() { return []; } getStageConstantObj() { return {}; } },
    Time: class { constructor() { construct('time'); } getTime() { if (state.failTime) throw Error('native-clock-detail');return state.now; } },
    Battery: class { constructor() { construct('battery'); } getCurrent() { return 0; } },
    getDeviceInfo() { if (state.failDeviceInfo) throw Error('device-info-permission');return state.deviceInfo ?? { width: 480, height: 480 }; },
    liveSampleLimit, passiveFields, updateMetrics, updateSampleLimit,
    BloodOxygen: class {
      getCurrent() { return { value: 0, time: 12 }; }
      onChange(callback) { state.oxygen = callback; }
      offChange(callback) { assert.equal(state.oxygen, callback); state.oxygen = undefined; }
      start() { assert.fail('Subscribing must not start an optical measurement'); }
    },
  };
  runInNewContext(source.replace(/^import .*;\r?\n/gm, '').replace('export function', 'function') + '\nglobalThis.make = createSensors;', scope);
  return { state, sensors: scope.make(callbacks.heart ?? (() => {}), callbacks.steps ?? (() => {})) };
}
test('selected passive readings retain native zero and clock without starting sensors', async () => {
  const { sensors, state } = await fixture();
  const raw = sensors.snapshot(['bloodOxygen', 'skinTemperature']);
  assert.equal(raw.bloodOxygen.value, 0);
  assert.equal(raw.bloodOxygen.time, 12);
  assert.equal(raw.skinTemperature, undefined);
  assert.equal(raw.heartRate, undefined);
  assert.equal(state.hr.length, 0);
});

test('a revoked heart-rate permission preserves other selected background readings', async () => {
  const { sensors, state } = await fixture();
  state.failLast = true;
  const raw = sensors.snapshot(['heartRate', 'steps', 'sleep']);
  assert.equal(raw.heartRate, undefined);
  assert.equal(raw.steps.current, 0);
  assert.equal(raw.sleep.info.totalTime, 0);
  assert.equal(state.hr.length, 0);
});
test('foreground heart callbacks buffer a bounded ordered batch and count overflow', async () => {
  const { state, sensors } = await fixture();
  sensors.start(['heartRate']);
  assert.equal(state.steps.length, 0);
  for (let i = 1; i <= liveSampleLimit + 3; i++) {
    state.now = i;
    state.hr[0]();
  }
  const { samples, dropped } = sensors.takeLive();
  assert.equal(samples.length, liveSampleLimit);
  assert.equal(samples[0].observedAt, 4);
  assert.equal(samples.at(-1).observedAt, liveSampleLimit + 3);
  assert.equal(dropped, 3);
  assert.equal(sensors.takeLive().samples.length, 0);
  sensors.stop();
});
test('selected native change callbacks keep their own times without forcing a measurement', async () => {
  const { sensors, state } = await fixture();
  sensors.start(['steps', 'bloodOxygen']);
  state.now = 5; state.steps[0]();
  state.now = 35; state.oxygen();
  assert.deepEqual(JSON.parse(JSON.stringify(sensors.takeUpdates())), {
    steps: { updates: [{ observedAt: 5, current: 0 }], dropped: 0 },
    bloodOxygen: { updates: [{ observedAt: 35, value: 0, time: 12 }], dropped: 0 },
  });
  const late = state.oxygen;
  sensors.stop(); late();
  assert.equal(state.oxygen, undefined);
  assert.equal(Object.keys(sensors.takeUpdates()).length, 0);
});
test('passive snapshots do not subscribe or read callback-only current; native zeros and clocks survive', async () => {
  const { state, sensors } = await fixture();const raw = sensors.snapshot();
  assert.equal(state.hr.length, 0);assert.equal(state.steps.length, 0);assert.equal(state.currentReads, 0);
  assert.equal(raw.heartRate.current, null);assert.equal(raw.heartRate.last, 0);assert.equal(raw.steps.current, 0);assert.equal(raw.sleep.info.startTime, 0);assert.equal(raw.observedAt, 0);
  sensors.stop();assert.equal(state.removed.length, 0);
});
test('stop/restart fences old callbacks before native reads or host callbacks and clears stale live values', async () => {
  const values = [];const { state, sensors } = await fixture({ heart: value => values.push(value) });
  sensors.start();sensors.start();assert.equal(state.hr.length, 1);state.hr[0]();assert.equal(sensors.snapshot().heartRate.current, 72);
  sensors.stop();assert.equal(sensors.snapshot().heartRate.current, null);state.hr[0]();assert.equal(state.currentReads, 1);
  sensors.start();state.hr[0]();assert.equal(state.currentReads, 1);state.hr[1]();assert.equal(state.currentReads, 2);assert.deepEqual(values, [72, 72]);sensors.stop();
});
test('partial native startup rolls back both registrations including an install-then-throw failure', async () => {
  const { state, sensors } = await fixture();state.failStepOn = true;
  assert.throws(() => sensors.start(), /sensor-start-failed/);assert.equal(state.removed.length, 2);
  state.hr[0]();assert.equal(state.currentReads, 0);
  state.failStepOn = false;sensors.start();sensors.stop();assert.equal(state.removed.length, 4);
});
test('cleanup attempts both removals and blocks restart until failed unregister is retried', async () => {
  const { state, sensors } = await fixture();sensors.start();state.failHrOff = true;state.failStepOff = true;
  assert.throws(() => sensors.stop(), /sensor-cleanup-failed/);assert.equal(state.removed.length, 2);
  assert.throws(() => sensors.start(), /sensor-cleanup-required/);state.hr[0]();assert.equal(state.currentReads, 0);
  state.failHrOff = false;state.failStepOff = false;sensors.stop();assert.equal(state.removed.length, 4);sensors.start();sensors.stop();
});
test('a synchronous host callback failure rolls back listeners and does not expose its error text', async () => {
  const { state, sensors } = await fixture({ steps() { throw Error('private-provider-detail'); } });
  assert.throws(() => sensors.start(), error => error.message === 'sensor-start-failed');assert.equal(state.removed.length, 2);
  state.hr[0]();assert.equal(state.currentReads, 0);
});
test('host callback may synchronously stop a registration without starting further sensors', async () => {
  const f = await fixture();const original = f.sensors.api.heartRate.onCurrentChange;
  f.sensors.api.heartRate.onCurrentChange = function(fn) { original.call(this, fn);f.sensors.stop(); };
  f.sensors.start();assert.equal(f.state.steps.length, 0);f.state.hr[0]();assert.equal(f.state.currentReads, 0);
});

test('constructing the coordinator and inspecting API names allocate no native sensors', async () => {
  const f = await fixture();assert.deepEqual(Object.keys(f.sensors.api), ['heartRate', 'steps', 'sleep']);
  assert.deepEqual(f.state.constructors, { heartRate: 0, steps: 0, sleep: 0, time: 0, battery: 0 });
  f.sensors.stop();assert.equal(f.state.removed.length, 0);
});

for (const [unavailable, selected] of [['heartRate', 'steps'], ['steps', 'sleep'], ['sleep', 'heartRate']]) {
  test('selecting ' + selected + ' does not construct unavailable ' + unavailable, async () => {
    const f = await fixture({}, { failConstructor: unavailable });
    const raw = validateSnapshot(f.sensors.snapshot([selected]));
    assert.ok(raw[selected]);assert.equal(raw[unavailable], undefined);assert.equal(f.state.constructors[unavailable], 0);
    assert.equal(f.state.constructors[selected], 1);f.sensors.snapshot([selected]);assert.equal(f.state.constructors[selected], 1);
  });
}

test('failed selected constructors omit only that passive metric and can recover on a later read', async () => {
  const f = await fixture({}, { failConstructor: 'heartRate' });
  const first = validateSnapshot(f.sensors.snapshot(['heartRate', 'steps']));assert.equal(first.heartRate, undefined);assert.equal(first.steps.current, 0);
  f.state.failConstructor = undefined;
  const second = validateSnapshot(f.sensors.snapshot(['heartRate', 'steps']));assert.equal(second.heartRate.last, 0);
  assert.equal(f.state.constructors.heartRate, 2);assert.equal(f.state.constructors.steps, 1);
});

test('native API handles resolve lazily, preserve native methods and retain identity through stop', async () => {
  const f = await fixture();const native = f.sensors.api.steps;
  assert.equal(native.getCurrent(), 0);assert.equal(f.sensors.api.steps, native);f.sensors.stop();assert.equal(f.sensors.api.steps, native);
  assert.equal(f.state.constructors.steps, 1);assert.equal(f.state.constructors.heartRate, 0);assert.equal(f.state.constructors.sleep, 0);
});

test('a steps-only live session starts without constructing an unavailable heart-rate sensor', async () => {
  const f = await fixture({}, { failConstructor: 'heartRate' });f.sensors.start(['steps']);
  f.state.now = 50;f.state.steps[0]();assert.equal(f.sensors.takeUpdates().steps.updates[0].observedAt, 50);
  assert.equal(f.state.constructors.heartRate, 0);assert.equal(f.state.constructors.sleep, 0);f.sensors.stop();assert.equal(f.state.removed.length, 1);
});

test('selected constructor failure rolls back already registered live sensors without inventing a cleanup', async () => {
  const f = await fixture({}, { failConstructor: 'steps' });
  assert.throws(() => f.sensors.start(), { message: 'sensor-start-failed' });
  assert.equal(f.state.removed.length, 1);assert.equal(f.state.removed[0][0], 'hr');f.state.hr[0]();assert.equal(f.state.currentReads, 0);
  f.state.failConstructor = undefined;f.sensors.start();f.sensors.stop();assert.equal(f.state.removed.length, 3);
});

test('an optional-only snapshot needs no core health sensor', async () => {
  const f = await fixture({}, { failConstructor: 'heartRate' });
  assert.equal(validateSnapshot(f.sensors.snapshot(['battery'])).battery.current, 0);
  assert.deepEqual(f.state.constructors, { heartRate: 0, steps: 0, sleep: 0, time: 1, battery: 1 });
});

test('a failed clock constructor is retried instead of breaking coordinator creation', async () => {
  const f = await fixture({}, { failConstructor: 'time' });
  assert.throws(() => f.sensors.snapshot(['steps']));f.state.failConstructor = undefined;
  assert.equal(f.sensors.snapshot(['steps']).observedAt, 0);assert.equal(f.state.constructors.time, 2);
});

test('unavailable device metadata does not discard selected readings or manufacture device identity', async () => {
  const f = await fixture({}, { failDeviceInfo: true });
  const raw = validateSnapshot(f.sensors.snapshot(['steps']));assert.equal(raw.steps.current, 0);assert.equal(raw.device, undefined);
  f.state.failDeviceInfo = false;f.state.deviceInfo = { width: NaN, height: 480, deviceSource: 7930112 };
  assert.deepEqual(validateSnapshot(f.sensors.snapshot(['steps'])).device, { height: 480, sourceCode: 7930112 });
});

test('native live read and clock failures stay isolated and invalid clock samples never enter buffers', async () => {
  const heart = [], steps = [];const f = await fixture({ heart: value => heart.push(value), steps: value => steps.push(value) });
  f.sensors.start();const initialSteps = steps.length;
  f.state.failCurrent = true;assert.doesNotThrow(() => f.state.hr[0]());f.state.failCurrent = false;
  f.state.failStepsCurrent = true;assert.doesNotThrow(() => f.state.steps[0]());f.state.failStepsCurrent = false;
  f.state.failTime = true;assert.doesNotThrow(() => f.state.hr[0]());assert.doesNotThrow(() => f.state.steps[0]());f.state.failTime = false;
  for (const now of [NaN, -1, Infinity, 8.64e15 + 1]) { f.state.now = now;f.state.hr[0]();f.state.steps[0](); }
  assert.equal(f.sensors.takeLive().samples.length, 0);assert.equal(Object.keys(f.sensors.takeUpdates()).length, 0);
  assert.equal(heart.length, 0);assert.equal(steps.length, initialSteps);
  f.state.now = 0;f.state.hr[0]();f.state.steps[0]();assert.equal(f.sensors.takeLive().samples[0].observedAt, 0);
  assert.equal(f.sensors.takeUpdates().steps.updates[0].observedAt, 0);f.sensors.stop();
});
