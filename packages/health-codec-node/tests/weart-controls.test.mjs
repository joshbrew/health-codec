import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { createHealthApi } from 'health-codec/api';
import { connectWeartDevice, weartEndpointState, recoverWeartEndpoint } from '../src/weart-session.mjs';
import { connectWeartTcp } from '../src/weart.mjs';
import { weartDevice } from '../src/weart-device.mjs';
import { startWeartControlPeer } from './weart-control-peer.mjs';
import { selected, pro, json, status, deviceStatus } from './weart-device-fixture.mjs';
import { WeartControlOwner } from '../src/integrations/weart/control-owner.mjs';
import { Worker } from 'node:worker_threads';
import { once } from 'node:events';
const code = c => e => e?.code === c;
export const policy = { exclusiveEndpoint: true, maxStatusAgeMs: 1000, statusPollMs: 100, keepaliveTimeoutMs: 1000,
  output: { maxHoldMs: 1000, force: { maxAbs: [1, 1, 1] }, temperature: { minLevel: 0.2, maxLevel: 0.7 }, texture: { materials: [0, 5, 255], maxAbsVelocity: [1, 1, 1], maxVolume: 80 } },
  globalCommands: ['StartFromClient', 'StartCalibration', 'RAW_DATA_ON'],
};
const force = (holdMs = 300, point = 'THUMB') => ({ holdMs, commands: [{ type: 'force', point, force: [0.3, 0, 0] }] });
async function open(t, extra = {}, config = {}) {
  const p = await startWeartControlPeer(config);let c;
  try { c = await connectWeartDevice({ ...p.options, controls: policy, ...extra }); } catch (e) { await p.close();throw e; }
  t.after(async () => { await c.close();await p.close(); });return { p, c };
}
async function until(fn) { for (let i = 0; i < 500; i++) { if (fn()) return;await delay(5); }assert.fail('expected control state'); }
const wire = p => p.writes.map(r => r.text);
test('full native vectors,thermal levels and texture fields have one finite lease with paired per-channel stops', async t => {
  const { p, c } = await open(t);
  const request = { holdMs: 60, commands: [{ type: 'force', point: 'THUMB', force: [-0, 0.1, -0.1] }, { type: 'temperature', point: 'THUMB', level: 0.25 }, { type: 'texture', point: 'THUMB', index: 5, velocity: [0.5, -0.1, 0.2], volume: 30 }] };
  const receipt = await c.output(request);
  assert.equal(receipt.acknowledgement, 'local-tcp-write-only');assert.equal(receipt.physicalConfirmation, 'not-reported');
  assert.equal(Object.is(receipt.commands[0].force[0], -0), true);
  await until(() => c.api.controlState()?.lastStop?.reason === 'hold-expired');
  await until(() => wire(p).filter(s => s.startsWith('stop')).length === 3);
  assert.deepEqual(wire(p).filter(s => !s.startsWith('{')), ['force:-0:0.1:-0.1:LEFT:THUMB', 'temperature:0.25:LEFT:THUMB', 'texture:5:0.5:-0.1:0.2:30:LEFT:THUMB', 'stopForce:LEFT:THUMB', 'stopTemperature:LEFT:THUMB', 'stopTexture:LEFT:THUMB']);
  assert.equal((await c.close()).quarantine, null);
});
test('worker sends stop on time while parent CPU is blocked', async t => {
  const { p, c } = await open(t);
  await c.output(force(50));
  const end = performance.now() + 220;while (performance.now() < end) { /* independent actuator worker proof */ }
  await until(() => wire(p).includes('stopForce:LEFT:THUMB'));
  const a = p.writes.find(r => r.text.startsWith('force:')), b = p.writes.find(r => r.text.startsWith('stopForce:'));
  assert.ok(b.timeMs - a.timeMs < 180, `stop delayed ${b.timeMs - a.timeMs}ms`);
  assert.equal(c.api.controlState().outputOwned, false);
});
test('overlapping output/global commands reject busy;explicit stop permits a new finite cue', async t => {
  const { p, c } = await open(t);await c.output(force());
  await assert.rejects(c.output(force()), code('busy'));
  await assert.rejects(c.api.sendControl({ type: 'RAW_DATA_ON', ts: 1 }), code('busy'));
  assert.equal((await c.stop()).outcome, 'local-stop-written');
  assert.equal((await c.stop()).outcome, 'not-needed');
  await c.output(force());await c.stop();
  await until(() => wire(p).filter(s => s.startsWith('force:')).length === 2);
  assert.equal(wire(p).filter(s => s.startsWith('force:')).length, 2);
});
test('policy/model/input limits reject before native writes and do not close a healthy source', async t => {
  const { p, c } = await open(t);let invoked = 0;
  const getter = {};Object.defineProperty(getter, 'holdMs', { enumerable: true, get() { invoked++;return 5; } });
  for (const request of [getter, { ...force(), holdMs: 0 }, { ...force(), holdMs: 1001 }, { holdMs: 10, commands: [] }, { holdMs: 10, commands: [...force().commands, ...force().commands] }, force(10, 'ANNULAR'), { holdMs: 10, commands: [{ type: 'force', point: 'THUMB', handSide: 'RIGHT', force: [0, 0, 0] }] }, { holdMs: 10, commands: [{ type: 'force', point: 'THUMB', force: [2, 0, 0] }] }, { holdMs: 10, commands: [{ type: 'temperature', point: 'THUMB', level: 0.8 }] }, { holdMs: 10, commands: [{ type: 'texture', point: 'THUMB', index: 4, velocity: [0, 0, 0], volume: 1 }] }, { holdMs: 10, commands: [{ type: 'texture', point: 'THUMB', index: 5, velocity: [2, 0, 0], volume: 1 }] }]) await assert.rejects(c.output(request), code('input'));
  assert.equal(invoked, 0);assert.equal(c.closed, false);assert.equal(wire(p).some(s => s.startsWith('force:')), false);
});
test('missing channel permission or connected point cannot be bypassed', async t => {
  const { c } = await open(t, { controls: { ...policy, output: { maxHoldMs: 100, temperature: policy.output.temperature } } });
  await assert.rejects(c.output(force(10)), code('unsupported'));
  await assert.rejects(c.output({ holdMs: 10, commands: [{ type: 'temperature', point: 'INDEX', level: 0.5 }] }), code('unsupported'));
  assert.equal(c.closed, false);
});
test('Pro uses its exact selected hand and connected node,without treating its always-present ToF fault as a sensor', async t => {
  const { p, c } = await open(t, {}, { inventory: [pro], deviceRows: [{ ...deviceStatus(pro), nodes: [{ id: 'Pinky', connected: true, imuFault: false, adcFault: false, tofFault: true }] }] });
  await c.output(force(30, 'PINKY'));await c.stop();
  await until(() => wire(p).includes('stopForce:RIGHT:PINKY'));
  assert.ok(wire(p).includes('force:0.3:0:0:RIGHT:PINKY'));assert.ok(wire(p).includes('stopForce:RIGHT:PINKY'));
});
test('middleware actuation flag is required before an output', async t => {
  const { c } = await open(t, {}, { middleware: { actuationsEnabled: false } });
  await assert.rejects(c.output(force()), code('state'));assert.equal(c.closed, false);
});
test('global permissions preserve explicit client identity and clean up only owned paired commands', async t => {
  const { p, c } = await open(t);
  await assert.rejects(c.api.sendControl({ type: 'exit' }), code('unsupported'));
  await c.api.sendControl({ type: 'StartFromClient', tracking: 'WEART_HAND', clientType: 'health-codec-test', clientVersion: '0.1' });
  await c.api.sendControl({ type: 'StartCalibration' });
  await c.api.sendControl({ type: 'RAW_DATA_ON', ts: 123 });
  const receipt = await c.close();
  assert.equal(receipt.control.globalOwned.length, 0);assert.equal(receipt.quarantine, null);
  await until(() => wire(p).includes('StopCalibration') && wire(p).some(s => s.startsWith('{') && JSON.parse(s).type === 'RAW_DATA_OFF'));
  const texts = wire(p);assert.ok(texts.includes('StartFromClient:health-codec-test:0.1:TrackType1'));
  assert.ok(texts.includes('StopFromClient'));assert.ok(texts.includes('StopCalibration'));assert.ok(texts.some(s => s.startsWith('{') && JSON.parse(s).type === 'RAW_DATA_OFF'));
});
test('raw/global owned state has a worker watchdog when the parent stops sending keepalives', async t => {
  const { p, c } = await open(t, { controls: { ...policy, keepaliveTimeoutMs: 100, statusPollMs: 25 } });
  await c.api.sendControl({ type: 'RAW_DATA_ON', ts: 1 });
  const end = performance.now() + 250;while (performance.now() < end) { /* worker must undo global feed without parent timer */ }
  await until(() => c.closed);
  const r = await c.close();assert.equal(r.reason, 'deadline');assert.deepEqual(r.control.globalOwned, []);
  const a = p.writes.find(r => r.text.includes('RAW_DATA_ON')), b = p.writes.find(r => r.text.includes('RAW_DATA_OFF'));
  assert.ok(b.timeMs - a.timeMs < 200);
});
test('guardian polls only while ownership is active and stale inventory stops/quarantines output', async t => {
  const { p, c } = await open(t, { controls: { ...policy, maxStatusAgeMs: 150, statusPollMs: 25 } });
  await delay(55);assert.equal(p.writes.length, 2);
  await c.output(force(800));await p.set({ reports: false });
  await until(() => c.closed);
  const r = await c.close();assert.equal(r.reason, 'state');assert.ok(r.quarantine);assert.equal(r.control.uncertain, true);
  assert.ok(wire(p).includes('stopForce:LEFT:THUMB'));
});
test('identity drift while active triggers best-effort stop and quarantine even if local stop bytes were written', async t => {
  const { p, c } = await open(t);await c.output(force());
  await p.send(json('MW_STATUS', { ...status([{ ...selected, macAddress: 'REPLACED' }]), actuationsEnabled: true }));
  await until(() => c.closed);const r = await c.close();assert.equal(r.reason, 'identity');assert.ok(r.quarantine);
  assert.equal(r.control.uncertain, true);
});
test('connection loss blocks controlled reopen until matched external recovery;read-only inspection remains available', async t => {
  const { p, c } = await open(t, {}, { resetOnOutput: true });
  await c.output(force()).catch(() => {});await until(() => c.closed);const closed = await c.close();
  assert.ok(closed.quarantine);const endpoint = { port: p.port }, incident = weartEndpointState(endpoint).quarantine;
  await assert.rejects(connectWeartDevice({ ...p.options, controls: policy }), code('quarantined'));
  await p.set({ resetOnOutput: false });const reader = await connectWeartTcp({ port: p.port, source: p.options.source });
  assert.throws(() => recoverWeartEndpoint({ ...endpoint, quarantineId: incident.id, externalResetConfirmed: true }), code('busy'));
  await reader.close();
  assert.throws(() => recoverWeartEndpoint({ ...endpoint, quarantineId: 'stale-id', externalResetConfirmed: true }), code('state'));
  assert.throws(() => recoverWeartEndpoint({ ...endpoint, quarantineId: incident.id, externalResetConfirmed: false }), code('input'));
  const r = recoverWeartEndpoint({ ...endpoint, quarantineId: incident.id, externalResetConfirmed: true });assert.equal(r.confirmation, 'host-asserted-external-reset');
  const next = await connectWeartDevice({ ...p.options, controls: policy });await next.output(force());await next.stop();await next.close();
  assert.equal(weartEndpointState(endpoint).quarantine, null);
});
test('explicit close stops an owned cue and does not send unowned global stops', async t => {
  const { p, c } = await open(t);await c.output(force(900));const r = await c.close();
  await until(() => wire(p).includes('stopForce:LEFT:THUMB'));
  assert.equal(r.control.outputOwned, false);assert.equal(r.quarantine, null);assert.ok(wire(p).includes('stopForce:LEFT:THUMB'));
  assert.equal(wire(p).includes('StopFromClient'), false);
});
test('abort cancels an operation/session and prevents an IPC-queued late positive output', async t => {
  const { p, c } = await open(t), life = new AbortController(), output = c.output(force(900), life.signal), rejected = assert.rejects(output, code('aborted'));
  life.abort();await rejected;const r = await c.close();assert.equal(r.workerExited, true);
  const texts = wire(p);assert.ok(!texts.some(s => s.startsWith('force:')) || texts.includes('stopForce:LEFT:THUMB'));
});
test('common command surface uses the same controller and host permission policy', async t => {
  const p = await startWeartControlPeer(), api = createHealthApi({ glove: weartDevice({ ...p.options, controls: policy }) });
  t.after(async () => { await api.close();await p.close(); });
  const h = await api.start('glove', {}), result = await h.command('output', force(800));
  assert.equal(result.status, 'ok');assert.equal(result.data.acknowledgement, 'local-tcp-write-only');
  const stopped = await h.command('stop', {});assert.equal(stopped.status, 'ok');
  assert.equal(h.api.controlState().outputOwned, false);
});
test('failed local stop is retained as uncertain by the worker owner', async () => {
  let failed = false;
  const guard = { policy: { selected }, ready: true, fresh: () => true, remaining: () => 1000, middleware: { message: { data: { status: 'RUNNING', actuationsEnabled: true } } }, selectedDevice: () => deviceStatus(selected) },
    controller = new WeartControlOwner({ policy, guard, cancelled: () => false, notify() {}, fatal() {}, write: async (_b, _t, cleanup) => { if (cleanup) throw { code: 'transport' };return { acknowledgement: 'local-tcp-write-only' }; } });
  await controller.output(force(900));
  try { await controller.stop(); } catch { failed = true; }
  assert.equal(failed, true);await controller.cleanup('transport', 1);assert.equal(controller.state().uncertain, true);
});
test('worker boundary independently validates budgets,permissions,expiry and shared cancellation', async t => {
  const p = await startWeartControlPeer(), life = new SharedArrayBuffer(4),
    w = new Worker(new URL('../src/integrations/weart/worker.mjs', import.meta.url), { workerData: { connection: { port: p.port, source: p.options.source }, lifetime: life,
      selection: { selected, expectedDevices: [selected], endpointRawAccess: true }, controls: { ...policy, globalCommands: [] } } });
  t.after(async () => { await w.terminate();await p.close(); });
  assert.equal((await once(w, 'message'))[0].type, 'ready');
  async function call(id, method, request, expiresAtMs = Date.now() + 1000) {
    const reply = once(w, 'message');w.postMessage({ id, method, request, expiresAtMs });return (await reply)[0];
  }
  assert.equal((await call(1, 'output', { holdMs: 100, commands: [{ type: 'force', point: 'THUMB', force: [9, 0, 0] }] })).code, 'input');
  assert.equal((await call(2, 'global', { type: 'RAW_DATA_ON', ts: 1 })).code, 'unsupported');
  assert.equal((await call(3, 'output', force(), Date.now() - 1)).code, 'deadline');
  Atomics.store(new Int32Array(life), 0, 1);
  assert.equal((await call(4, 'output', force())).code, 'deadline');
  assert.equal(wire(p).some(s => s.startsWith('force:')), false);
  const exited = once(w, 'exit');w.postMessage({ id: 5, method: 'close' });await exited;
});
test('a completed priority stop cancels an in-flight cue receipt without poisoning a clean owner', async () => {
  let completeApply;const fatal = [], guard = { policy: { selected }, ready: true, fresh: () => true, remaining: () => 1000, middleware: { message: { data: { status: 'RUNNING', actuationsEnabled: true } } }, selectedDevice: () => deviceStatus(selected) },
    controller = new WeartControlOwner({ policy, guard, cancelled: () => false, notify() {}, fatal: c => fatal.push(c), write: (_b, _t, cleanup) => cleanup ? Promise.resolve({ acknowledgement: 'local-tcp-write-only' }) : new Promise(r => { completeApply = r; }) });
  const applying = controller.output(force(900)), aborted = assert.rejects(applying, code('aborted'));
  await controller.stop();completeApply({ acknowledgement: 'local-tcp-write-only' });await aborted;
  assert.deepEqual(fatal, []);assert.equal(controller.state().outputOwned, false);await controller.cleanup('closed', 1);
});
test('invalid host control policies reject before opening any device workflow', async () => {
  for (const controls of [{ ...policy, exclusiveEndpoint: false }, { exclusiveEndpoint: true }, { ...policy, statusPollMs: 1000, maxStatusAgeMs: 100 }, { ...policy, globalCommands: ['RAW_DATA_ON', 'RAW_DATA_ON'] }, { ...policy, output: { maxHoldMs: 100, temperature: { minLevel: 0.8, maxLevel: 0.2 } } }, { ...policy, output: { maxHoldMs: 100, force: { maxAbs: [-1, 0, 0] } } }]) assert.throws(() => weartDevice({ source: { targetUserId: 'u', connectionId: 'c', deviceId: 'd' }, ...selected, endpointRawAccess: true, controls }), code('input'));
});
test('healthy high-frequency status traffic cannot starve the parent keepalive timer', async t => {
  const { c } = await open(t, { controls: { ...policy, keepaliveTimeoutMs: 150, statusPollMs: 25 } });
  await c.api.sendControl({ type: 'RAW_DATA_ON', ts: 1 });
  await delay(450);assert.equal(c.closed, false);
  await c.api.sendControl({ type: 'RAW_DATA_OFF', ts: 2 });
  assert.deepEqual(c.api.controlState().globalOwned, []);assert.equal((await c.close()).quarantine, null);
});
