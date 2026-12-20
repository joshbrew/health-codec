import assert from 'node:assert/strict';
import test from 'node:test';
import { createHaptxRosHost, haptxRosPublisherId } from '../src/haptx.mjs';
import { runtimeModule, publisherId, binding, runHaptxRosProof } from './haptx-ros-proof.mjs';
const request = { sourceId: 'test', bindings: [binding] };
const noop = { push: async () => {}, fail() {} };
const options = nodeName => ({ runtimeModule, nodeName, graphCheckIntervalMs: 100, startupTimeoutMs: 3000, discoveryTimeoutMs: 300, closeTimeoutMs: 1000 });
test('common handle,graph inspection,exact GID,owned native data,receipt and process exit', runHaptxRosProof);
test('inert import/factory and getter-safe options;configuration is snapshotted', () => {
  let invoked = 0;
  assert.throws(() => createHaptxRosHost({ get nodeName() { invoked++; return 'x'; } }));
  assert.equal(invoked, 0);
  const qos = { depth: 4 };
  const host = createHaptxRosHost({ qos }); qos.depth = 9;
  assert.equal(host.api.runtime.qos.depth, 4);
  assert.equal(host.api.stats().opened, 0);
});
test('GID exact size,nonzero,lowercase,owned subviews and shared-memory rejection', () => {
  assert.equal(publisherId, 'gid:01' + '00'.repeat(23));
  assert.throws(() => haptxRosPublisherId(new Uint8Array(24)));
  assert.throws(() => haptxRosPublisherId([1]));
  const view = new Uint8Array(30).subarray(3, 27); view[0] = 255;
  assert.equal(haptxRosPublisherId(view), 'gid:ff' + '00'.repeat(23));
  assert.throws(() => haptxRosPublisherId(new Uint8Array(new SharedArrayBuffer(24))));
});
test('invalid bounds,topics,QoS,module schemes and publisher labels fail before spawn', async () => {
  for (const value of [{ maxPendingReadings: 0 }, { maxPendingBytes: 900 }, { qos: { reliability: 'automatic' } }, { runtimeModule: 'https://example.org/native.js' }, { nodeName: 'invalid/name' }, { graphCheckIntervalMs: 0 }]) assert.throws(() => createHaptxRosHost(value));
  const host = createHaptxRosHost(options('normal'));
  await assert.rejects(host.open({ ...request, bindings: [{ ...binding, publisherId: 'label' }] }, noop, new AbortController().signal), { code: 'identity' });
  await assert.rejects(host.api.inspectTopics(['/bad topic']));
  assert.equal(host.api.stats().opened, 0);
});
test('all six selected message families retain raw values and typed-array ownership', async () => {
  const names = ['HaptxState', 'BiotacNormalized', 'FingerBrakeState', 'FullHandState', 'TactorState', 'TactorGroupState'];
  const bindings = names.map(type => ({ id: type, type, topic: '/fixture/' + type, publisherId, ...(type === 'HaptxState' ? { frames: 'preserve' } : {}) }));
  const received = [];
  const host = createHaptxRosHost({ ...options('mutate'), maxPendingReadings: 8 });
  let resolve; const done = new Promise(r => { resolve = r; });
  const conn = await host.open({ ...request, bindings }, { push: async record => { received.push(record); if (received.length === 6) resolve(); }, fail: resolve }, new AbortController().signal);
  try { await done; assert.equal(received.length, 6); assert.equal(received.every(r => r.message.fixtureExtra.intact), true); const bio = received.find(r => r.bindingId === 'BiotacNormalized'); assert.equal(Number.isNaN(bio.message.values[0]), true); assert.equal(Object.is(bio.message.values[2], -0), true); }
  finally { assert.equal((await conn.close()).forced, false); }
});
for (const [mode, code] of [['wrong_gid', 'identity'], ['missing_info', 'identity'], ['bad_message', 'format'], ['gap', 'source'], ['graph_loss', 'source'], ['graph_drift', 'identity'], ['exit_after_ready', 'source']]) test(`${mode}:source failure wakes consumer and closes process`, async () => {
  let resolve; const fault = new Promise(r => { resolve = r; });
  const host = createHaptxRosHost(options(mode));
  const conn = await host.open(request, { push: async () => {}, fail: resolve }, new AbortController().signal);
  const error = await fault;
  assert.equal(error.code, code);
  assert.equal(error.message.includes('NATIVE_SECRET'), false);
  const close = await conn.close();
  assert.equal(close.processExited, true);
  assert.equal(close.forced, mode === 'exit_after_ready');
});
test('one cross-process credit;held common callback cannot create an unbounded IPC queue', async () => {
  let release, calls = 0;
  const held = new Promise(r => { release = r; });
  const host = createHaptxRosHost(options('steady'));
  const conn = await host.open(request, { push: async () => { calls++; await held; }, fail() {} }, new AbortController().signal);
  try { await new Promise(r => setTimeout(r, 330)); assert.equal(calls, 1); release(); await new Promise(r => setTimeout(r, 50)); assert.equal(calls, 4); }
  finally { release(); await conn.close(); }
});
test('unpausable native overflow ends acquisition visibly', async () => {
  let resolve; const fault = new Promise(r => { resolve = r; });
  const host = createHaptxRosHost({ ...options('burst'), maxPendingReadings: 2 });
  const conn = await host.open(request, { push: () => new Promise(() => {}), fail: resolve }, new AbortController().signal);
  assert.equal((await fault).code, 'capacity');
  assert.equal((await conn.close()).forced, false);
});
test('host ownership excludes concurrent inspection and acquisition;clean receipt permits reuse', async () => {
  const host = createHaptxRosHost(options('normal'));
  const conn = await host.open(request, noop, new AbortController().signal);
  await assert.rejects(host.open(request, noop, new AbortController().signal), { code: 'ownership' });
  await assert.rejects(host.api.inspectTopics([binding.topic]), { code: 'ownership' });
  assert.equal((await conn.close()).forced, false);
  const next = await host.open(request, noop, new AbortController().signal);
  assert.notEqual(next.descriptor.subscriptionId, conn.descriptor.subscriptionId);
  await next.close();
});
for (const mode of ['hang_close', 'bad_close']) test(`${mode}:uncertain cleanup remains sticky`, async () => {
  const host = createHaptxRosHost({ ...options(mode), closeTimeoutMs: 150 });
  const conn = await host.open(request, noop, new AbortController().signal);
  const result = await conn.close();
  assert.equal(result.forced, true);
  assert.equal(host.api.stats().owned, true);
  await assert.rejects(host.open(request, noop, new AbortController().signal), { code: 'ownership' });
  assert.deepEqual(await conn.close(), result);
});
for (const [mode, code] of [['missing', 'deadline'], ['ambiguous', 'identity']]) test(`${mode}:startup cannot claim a binding without actual unique graph identity`, async () => {
  const host = createHaptxRosHost(options(mode));
  await assert.rejects(host.open(request, noop, new AbortController().signal), e => e.code === code && e.closeResult.forced === false);
  assert.equal(host.api.stats().owned, false);
});
test('unsupported runtime API rejects before native initialization', async () => {
  const host = createHaptxRosHost({ ...options('normal'), runtimeModule: new URL('./haptx-rcl-unsupported-fixture.mjs', import.meta.url).href });
  await assert.rejects(host.open(request, noop, new AbortController().signal), { code: 'unsupported' });
});
test('cancellation during native init awaits cleanup and returns a scoped clean receipt', async () => {
  const host = createHaptxRosHost({ ...options('normal'), runtimeModule: new URL('./haptx-rcl-slow-fixture.mjs', import.meta.url).href });
  const controller = new AbortController();
  const pending = host.open(request, noop, controller.signal);
  setTimeout(() => controller.abort(), 100);
  await assert.rejects(pending, e => e.code === 'aborted' && e.closeResult.forced === false);
  assert.equal(host.api.stats().owned, false);
});
test('pre-cancelled startup never spawns;native exceptions remain sanitized', async () => {
  const host = createHaptxRosHost(options('normal'));
  await assert.rejects(host.open(request, noop, AbortSignal.abort()), { code: 'aborted' });
  assert.equal(host.api.stats().opened, 0);
  const bad = createHaptxRosHost({ ...options('normal'), runtimeModule: new URL('./NATIVE_SECRET_MISSING.mjs', import.meta.url).href });
  await assert.rejects(bad.open(request, noop, new AbortController().signal), e => e.message === 'HaptX ROS backend: source' && e.closeResult.forced === false);
});
test('explicit QoS reaches native constructor unchanged and starts no actuator route', async () => {
  const host = createHaptxRosHost({ ...options('normal'), qos: { depth: 16, reliability: 'reliable', durability: 'transient-local' } });
  let resolve; const first = new Promise(r => { resolve = r; });
  // Advanced IPC reconstruction may restore Object.prototype;binding IDs must never select inherited QoS keys.
  const conn = await host.open({ ...request, bindings: [{ ...binding, id: 'toString' }] }, { push: async record => { resolve(record); }, fail: resolve }, new AbortController().signal);
  try { assert.deepEqual((await first).message.fixtureQos, [1, 16, 1, 1]); }
  finally { await conn.close(); }
});
test('wire byte capacity is independent of callback count', async () => {
  let resolve; const fault = new Promise(r => { resolve = r; });
  const host = createHaptxRosHost({ ...options('normal'), maxPendingBytes: 1024 });
  const conn = await host.open(request, { ...noop, fail: resolve }, new AbortController().signal);
  assert.equal((await fault).code, 'capacity');
  assert.equal((await conn.close()).forced, false);
});
test('rejected application callback is terminal and unsubscribes without forwarding its text', async () => {
  let resolve; const fault = new Promise(r => { resolve = r; });
  const host = createHaptxRosHost(options('normal'));
  const conn = await host.open(request, { push: async () => { throw new Error('APPLICATION_SECRET'); }, fail: resolve }, new AbortController().signal);
  assert.equal((await fault).message, 'HaptX ROS backend: source');
  assert.equal((await conn.close()).forced, false);
});
test('startup deadline waits for actual late native initialization cleanup', async () => {
  const host = createHaptxRosHost({ ...options('normal'), startupTimeoutMs: 150, runtimeModule: new URL('./haptx-rcl-slow-fixture.mjs', import.meta.url).href });
  await assert.rejects(host.open(request, noop, new AbortController().signal), error => error.code === 'deadline' && error.closeResult.forced === false && error.closeResult.native.initialized === true);
  assert.equal(host.api.stats().owned, false);
});
test('lifetime cancellation wakes acquisition and closes owned ROS process', async () => {
  let resolve; const fault = new Promise(r => { resolve = r; });
  const host = createHaptxRosHost(options('silent'));
  const controller = new AbortController();
  const conn = await host.open(request, { ...noop, fail: resolve }, controller.signal);
  controller.abort();
  assert.equal((await fault).code, 'aborted');
  assert.equal((await conn.close()).forced, false);
});
test('selected binding QoS overrides inherit defaults;unused bindings and accessors reject before spawn', async () => {
  let touched = 0;
  assert.throws(() => createHaptxRosHost({ bindingQos: { get pose() { touched++; return {}; } } }));
  assert.equal(touched, 0);
  const unused = createHaptxRosHost({ ...options('normal'), bindingQos: { other: {} } });
  await assert.rejects(unused.open(request, noop, new AbortController().signal), { code: 'input' });
  assert.equal(unused.api.stats().opened, 0);
  const host = createHaptxRosHost({ ...options('normal'), qos: { depth: 12, reliability: 'reliable' }, bindingQos: { pose: { durability: 'transient-local' } } });
  let resolve; const first = new Promise(r => { resolve = r; });
  const conn = await host.open(request, { push: async record => { resolve(record); }, fail: resolve }, new AbortController().signal);
  try { assert.deepEqual((await first).message.fixtureQos, [1, 12, 1, 1]); }
  finally { await conn.close(); }
});
