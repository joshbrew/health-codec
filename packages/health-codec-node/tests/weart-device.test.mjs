import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { createHealthApi } from 'health-codec/api';
import { connectWeartDevice } from '../src/weart-session.mjs';
import { weartDevice } from '../src/weart-device.mjs';
import { startWeartPeer, json, selected, pro, status, deviceStatus } from './weart-device-fixture.mjs';
const code = value => e => e?.code === value;
async function peer(t, config) { const p = await startWeartPeer(config);t.after(() => p.close());return p; }
async function open(t, extra = {}, config) { const p = await peer(t, config), c = await connectWeartDevice({ ...p.options, ...extra });t.after(() => c.close());return { p, c }; }
async function until(fn) { for (let i = 0; i < 200; i++) { if (fn()) return;await delay(5); }assert.fail('expected state change'); }
test('G1 identity/bootstrap/profile/native hints and status-only workflow', async t => {
  const { p, c } = await open(t);
  assert.deepEqual(c.selected, selected);
  assert.equal(c.snapshot().profile.device.batteryLevel, 77);
  assert.equal(c.snapshot().profile.rawScope, 'endpoint');
  assert.equal(c.stats().ready, true);
  assert.deepEqual(p.writes.map(s => JSON.parse(s).type), ['MW_GET_STATUS', 'DEVICES_GET_STATUS']);
  const r = await c.api.currentNative('DEVICES_STATUS');
  assert.equal(r.frame.message.data.devices[0].thimbles[0].connected, true);
  await assert.rejects(c.output({ holdMs: 5, commands: [] }), code('unsupported'));
  await assert.rejects(c.api.sendControl({ type: 'StartFromClient', tracking: 'DEFAULT' }), code('unsupported'));
});
test('Pro requires Pro status and retains master/button/node/ToF-fault fields', async t => {
  const { p, c } = await open(t, {}, { inventory: [pro] });
  assert.equal(c.snapshot().profile.device.master.buttonPushed, true);
  assert.equal(c.snapshot().profile.device.nodes[0].tofFault, true);
  assert.deepEqual(p.writes.map(s => JSON.parse(s).type), ['WA_GET_STATUS', 'DEVICES_GET_STATUS']);
  await assert.rejects(c.current('temperature'), code('unsupported'));
  await assert.rejects(c.current('force'), code('unsupported'));
});
test('selected hand activity keeps full byte range and full original two-hand raw frame', async t => {
  const { p, c } = await open(t), waiting = c.current('activity');
  p.send('Tracking:255:254:253:252:251:250:249:248~');
  const r = await waiting;
  assert.equal(r.data.handSide, 'LEFT');assert.equal(r.data.index, 250);
  assert.equal(r.data.thumb, 251);
  assert.equal(r.raw.frame.message.data.RIGHT.index, 254);
  assert.equal(r.raw.frame.rawText, 'Tracking:255:254:253:252:251:250:249:248');
  assert.equal(r.raw.rawScope, 'endpoint');
  assert.equal(r.data.thumbAbduction, undefined);
});
test('G1 raw axes,ToF and analog measurements preserve missing/null/zero and native clocks', async t => {
  const { p, c } = await open(t), accel = c.current('accelerometer'), gyro = c.current('gyroscope'), temp = c.current('temperature'), force = c.current('force');
  p.send(json('RAW_DATA', { handSide: 'LEFT', thumb: { accelerometer: { x: 0, y: -2, z: 3 }, gyroscope: null, timeOfFlight: { distance: 123 } } }, 555) + json('RAW_SENSOR_ON_MASK', { handSide: 'LEFT', index: { ntcTemperatureRaw: 0, ntcTemperatureConverted: 28, forceSensingRaw: 456 }, middle: {} }, 556));
  const a = await accel, g = await gyro, f = await force, n = await temp;
  assert.deepEqual(a.data.points.thumb, { x: 0, y: -2, z: 3 });assert.equal(a.data.points.index, undefined);
  assert.equal(g.data.points.thumb, null);
  assert.deepEqual(f.data.points.index, { forceSensingRaw: 456 });assert.equal(f.data.points.middle, undefined);
  assert.deepEqual(n.data.points.index, { ntcTemperatureRaw: 0, ntcTemperatureConverted: 28 });
  assert.equal(a.raw.frame.message.ts, 555);
  assert.equal(a.raw.frame.message.data.thumb.timeOfFlight.distance, 123);
  assert.equal(c.stats().pendingReads, 0);
});
test('Pro wrist/quaternion and all six sensor positions remain native without synthetic analog readings', async t => {
  const { p, c } = await open(t, {}, { inventory: [pro] }), activity = c.current('activity'), gyro = c.current('gyroscope');
  const data = { handSide: 'RIGHT', wrist: { quaternion: { x: 1, y: 2, z: 3, w: 4 } }, pinky: { closure: 0.6, abduction: 0.1 }, extension: 'keep' };
  p.send(json('TRACKING_BENDING_G2', data, 77) + json('RAW_DATA_TD_PRO', { handSide: 'RIGHT', annular: { gyroscope: { x: 7, y: 8, z: 9 } } }));
  assert.deepEqual((await activity).data, data);
  assert.equal((await gyro).data.points.annular.x, 7);
  assert.equal(c.snapshot().latest.temperature, undefined);
});
for (const [name, inventory, options, config] of [
  ['unexpected MAC', [{ ...selected, macAddress: 'OTHER' }], {}, {}],
  ['unexpected hand', [{ ...selected, handSide: 'RIGHT' }], {}, {}],
  ['foreign device', [selected, pro], {}, {}],
  ['missing middleware inventory', [selected], {}, { middleware: { status: 'RUNNING' } }],
  ['wrong model status identity', [selected], {}, { deviceRows: [{ ...deviceStatus(selected), macAddress: 'OTHER' }] }],
]) test('bootstrap rejects ' + name, async t => {
  const p = await peer(t, { inventory, ...config });
  await assert.rejects(connectWeartDevice({ ...p.options, ...selected, ...options }), code('identity'));
});
test('explicit two-hand inventory authorizes raw endpoint data but selected projections stay on their hand', async t => {
  const { p, c } = await open(t, { ...selected, expectedDevices: [selected, pro] }, { inventory: [selected, pro] });
  p.send(json('RAW_DATA_TD_PRO', { handSide: 'RIGHT', thumb: { accelerometer: { x: 8, y: 8, z: 8 } } }));
  await until(() => c.snapshot().latest.events?.data.type === 'RAW_DATA_TD_PRO');
  assert.equal(c.snapshot().latest.accelerometer, undefined);
  assert.equal((await c.api.currentNative('RAW_DATA_TD_PRO')).frame.message.data.handSide, 'RIGHT');
  assert.equal(c.snapshot().profile.expectedDevices.length, 2);
});
test('worker detects inventory drift while a main-thread observer awaits indefinitely', async t => {
  const { p, c } = await open(t, { onRecord: r => r.frame.message.type === 'Tracking' ? new Promise(() => {}) : undefined });
  p.send('Tracking:1:2:3:4:5:6:7:8~');
  await until(() => c.stats().callbackCount >= 2);
  p.send(json('MW_STATUS', status([{ ...selected, macAddress: 'REPLACED' }])));
  await until(() => c.closed);
  const receipt = await c.close();assert.equal(receipt.reason, 'identity');assert.equal(receipt.workerExited, true);
});
test('worker detects identity drift even while the parent CPU is blocked', async t => {
  const { p, c } = await open(t);
  p.send(json('MW_STATUS', status([])));
  const end = performance.now() + 150;while (performance.now() < end) { /* independent worker guard proof */ }
  await until(() => c.closed);
  assert.equal((await c.close()).reason, 'identity');
});
test('wrong model or undeclared hand raw stream terminates before native callback exposure', async t => {
  let leaked = false;
  const { p, c } = await open(t, { onRecord: r => { if (r.frame.message.type === 'RAW_DATA_TD_PRO') leaked = true; } });
  p.send(json('RAW_DATA_TD_PRO', { handSide: 'LEFT', thumb: {} }));
  await until(() => c.closed);assert.equal((await c.close()).reason, 'identity');assert.equal(leaked, false);
});
test('selected native queue overflow is visible and unblocks a stuck observer', async t => {
  const { p, c } = await open(t, { maxQueuedFrames: 2, onRecord: r => r.frame.message.type === 'Tracking' ? new Promise(() => {}) : undefined });
  p.send('Tracking:1:2:3:4:5:6:7:8~');await until(() => c.stats().callbackCount >= 2);
  p.send('Tracking:1:2:3:4:5:6:7:8~'.repeat(4));
  await until(() => c.closed);assert.equal((await c.close()).reason, 'capacity');
});
test('bounded observers reject/timeout without leaving a worker or read waiter alive', async t => {
  const { p, c } = await open(t, { callbackTimeoutMs: 50, onRecord: r => r.frame.message.type === 'Tracking' ? new Promise(() => {}) : undefined });
  const reading = c.current('accelerometer'), rejected = assert.rejects(reading, code('deadline'));
  p.send('Tracking:1:2:3:4:5:6:7:8~');await rejected;
  assert.equal((await c.close()).workerExited, true);assert.equal(c.stats().pendingReads, 0);
});
test('fresh-cache requests support sequence,age,timeout,cancel and bounded concurrency without closing a healthy owner', async t => {
  const { p, c } = await open(t, { maxPendingReads: 2 });
  p.send('Tracking:1:2:3:4:5:6:7:8~');const first = await c.current('activity');
  assert.equal((await c.current('activity')).raw.sequence, first.raw.sequence);
  const life = new AbortController(), a = c.current('activity', { afterSequence: first.raw.sequence, signal: life.signal }), b = c.current('gyroscope', { timeoutMs: 50 });
  const ar = assert.rejects(a, code('aborted')), br = assert.rejects(b, code('deadline'));
  await assert.rejects(c.current('accelerometer'), code('busy'));life.abort();await ar;await br;
  const next = c.current('activity', { afterSequence: first.raw.sequence });p.send('Tracking:2:3:4:5:6:7:8:9~');assert.ok((await next).raw.sequence > first.raw.sequence);
  const fresh = c.current('activity', { maxAgeMs: 0 });p.send('Tracking:3:4:5:6:7:8:9:10~');assert.equal((await fresh).data.thumb, 7);
  await delay(5);await assert.rejects(c.current('activity', { maxAgeMs: 0, timeoutMs: 20 }), code('deadline'));
  assert.equal(c.closed, false);assert.equal(c.stats().pendingReads, 0);
});
test('absent inventory has a finite worker bootstrap deadline', async t => {
  const p = await peer(t, { reports: false });
  await assert.rejects(connectWeartDevice({ ...p.options, discoveryTimeoutMs: 50 }), code('deadline'));
});
test('retained cache source-byte budget closes on an oversized native record', async t => {
  const { p, c } = await open(t, { maxRetainedBytes: 1024 });
  p.send(json('UNKNOWN_NATIVE', { future: 'a'.repeat(2000) }));
  await until(() => c.closed);assert.equal((await c.close()).reason, 'capacity');assert.equal(c.stats().retainedSourceBytes, 0);
});
test('clean EOF drains every final native record through an awaited observer', async t => {
  const records = [], { p, c } = await open(t, { onRecord: async r => { if (r.frame.message.type === 'Tracking') { await delay(15);records.push(r.frame.rawText); } } });
  p.end('Tracking:1:2:3:4:5:6:7:8~'.repeat(4));
  await until(() => c.closed);
  assert.equal(records.length, 4);assert.equal((await c.close()).reason, 'eof');
});
test('common setup is guided/inert and pins host configuration against remote retargeting', async t => {
  const p = await peer(t), api = createHealthApi({ glove: weartDevice(p.options) });
  t.after(() => api.close());
  const setup = await api.devices.glove.setup({ middlewareReady: false });
  assert.equal(setup.status, 'action-required');assert.equal(setup.action.kind, 'bridge');assert.equal(p.peers.size, 0);
  const invalid = await api.devices.glove.setup({ host: '8.8.8.8' });assert.notEqual(invalid.status, 'ready');assert.equal(p.peers.size, 0);
});
test('common typed getters,canonical api and lossless held-credit activity stream use one worker', async t => {
  const p = await peer(t), api = createHealthApi({ glove: weartDevice(p.options) });
  t.after(() => api.close());
  const glove = await api.start('glove', {});
  assert.equal(glove.api.connection().selected.macAddress, selected.macAddress);assert.equal('specific' in glove, false);
  const profile = await glove.getProfile();assert.equal(profile.status, 'ok');assert.equal(profile.data.profile.device.batteryLevel, 77);
  const devices = await glove.getDevices();assert.equal(devices.data.devices[0].charging, false);
  const stream = glove.stream('activity')[Symbol.asyncIterator](), first = stream.next();
  await delay(5);p.send(Array.from({ length: 5 }, (_, i) => `Tracking:${i}:${i}:0:0:${i}:${i}:0:0~`).join(''));
  const results = [await first];for (let i = 1; i < 5; i++) { await delay(5);results.push(await stream.next()); }
  assert.deepEqual(results.map(r => r.value.data.activity.thumb), [0, 1, 2, 3, 4]);
  assert.ok(results.every(r => r.value.raw.frame.rawBytes instanceof Uint8Array));
  await stream.return();
  const cached = await glove.getActivity();assert.equal(cached.data.activity.thumb, 4);
  await glove.disconnect();assert.equal(glove.api.lastCloseResult.workerExited, true);
});
test('Pro common handle omits unsupported analog getter and stream surfaces', async t => {
  const p = await peer(t, { inventory: [pro] }), definition = weartDevice(p.options);
  assert.equal('getForce' in definition, false);assert.equal('getTemperature' in definition, false);assert.equal('force' in definition.streams, false);
});
test('strict selection/options reject implicit raw access,duplicates,unknown/hidden/accessor values', async t => {
  const p = await peer(t);let got = 0;
  const getter = { ...p.options };Object.defineProperty(getter, 'expectedDevices', { enumerable: true, get() { got++;return []; } });
  for (const options of [{ ...p.options, endpointRawAccess: false }, { ...p.options, expectedDevices: [] }, { ...p.options, expectedDevices: [selected, selected] }, { ...p.options, expectedDevices: [{ ...selected, macAddress: 'OTHER' }] }, { ...p.options, maxQueuedBytes: null }, { ...p.options, onRecord: 4 }, getter]) await assert.rejects(connectWeartDevice(options), code('input'));
  assert.equal(got, 0);assert.equal(p.peers.size, 0);
});
test('native observer rejection terminates acquisition and cancels read waiters', async t => {
  const { p, c } = await open(t, { onRecord: r => { if (r.frame.message.type === 'Tracking') throw Error('observer failed'); } });
  const rejected = assert.rejects(c.current('accelerometer'), code('transport'));
  p.send('Tracking:1:2:3:4:5:6:7:8~');await rejected;
  assert.equal((await c.close()).workerExited, true);
});
test('read requests reject accessors,null and malformed fresh constraints without disrupting acquisition', async t => {
  const { c } = await open(t);let accessed = 0;
  const accessor = {};Object.defineProperty(accessor, 'timeoutMs', { enumerable: true, get() { accessed++;return 1; } });
  for (const request of [accessor, null, { timeoutMs: 0 }, { afterSequence: -1 }, { maxAgeMs: null }, { signal: {} }, { afterSequence: undefined }]) await assert.rejects(c.current('activity', request), code('input'));
  await assert.rejects(c.api.currentNative('GET_STATUS'), code('input'));
  assert.equal(accessed, 0);assert.equal(c.closed, false);
});
test('an actively credited batch uses its native read budget,not the queued backlog budget', async t => {
  let count = 0;
  const { p, c } = await open(t, { maxQueuedFrames: 1, onRecord: r => { if (r.frame.message.type === 'Tracking') count++; } });
  await until(() => c.stats().tcp.pendingReads === 1);
  p.send('Tracking:1:2:3:4:5:6:7:8~'.repeat(3));
  await until(() => count === 3);
  assert.equal(c.closed, false);
});
test('pre-inventory sensor records are never attributed to the selected glove or replayed from cache', async t => {
  const { p, c } = await open(t, {}, { initial: 'Tracking:1:2:3:4:5:6:7:8~' });
  assert.equal(c.snapshot().latest.activity, undefined);assert.equal(c.stats().preReadyRecordsSkipped, 1);
  await assert.rejects(c.api.currentNative('Tracking', { timeoutMs: 20 }), code('deadline'));
  const activity = c.current('activity');p.send('Tracking:2:3:4:5:6:7:8:9~');assert.equal((await activity).data.thumb, 6);
});
test('closing through native api wakes a waiting common stream and releases its worker', async t => {
  const p = await peer(t), api = createHealthApi({ glove: weartDevice(p.options) });t.after(() => api.close());
  const glove = await api.start('glove', {}), stream = glove.stream('activity')[Symbol.asyncIterator](), pending = stream.next();
  await delay(5);const result = await glove.api.connection().close();
  assert.equal(result.workerExited, true);
  const read = await pending;assert.ok(read.done || read.value.status !== 'ok');
  await stream.return();
});
