import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { groupLiveSnapshots, splitLiveSnapshot } from '../app/lib/live-delivery.js';
import { validateSnapshot, sensorSchema } from '../lib/data.mjs';
import { defaultMetrics, isPassiveMetric } from '../app/lib/metric-catalog.js';
import { watchContext } from './watch-background-fixture.mjs';

const pageSource = await readFile(new URL('../app/page/live.js', import.meta.url), 'utf8');
const consentSource = await readFile(new URL('../app/lib/consent.js', import.meta.url), 'utf8');
const filterVm = {};
runInNewContext(consentSource.replace(/^import .*;\r?\n/gm, '').replaceAll('export ', '') + '\nglobalThis.filter = filterSnapshot;', filterVm);
const plain = value => JSON.parse(JSON.stringify(value));
const settle = () => new Promise(resolve => setImmediate(resolve));

function fixture({ metrics = ['heartRate'], native = {}, foreground = {}, stopFailure = () => false } = {}) {
  let page, request;
  let consent = { metrics, deliverySeconds: 60 };
  let drains = 0, foregroundDrains = 0, stops = 0;
  const acquisitions = [], sent = [], timers = new Map(), widgets = [], routes = [];
  const raw = { schema: sensorSchema, observedAt: 4000, heartRate: { last: 70, resting: 60 }, steps: { current: 0 }, sleep: { info: { totalTime: 0 } }, ...native };
  runInNewContext(pageSource.replace(/^import .*;\r?\n/gm, ''), {
    Page: value => { page = value; }, BasePage: value => value, push: route => routes.push(route.url),
    getDeviceInfo: () => ({ width: 480 }), readConsent: () => consent, filterSnapshot: filterVm.filter,
    groupLiveSnapshots, splitLiveSnapshot, defaultMetrics,
    ui: { widget: {}, align: {}, prop: {}, createWidget: (_kind, props) => {
      const widget = { props, setProperty(_key, next) { Object.assign(props, next); } };widgets.push(widget);return widget;
    } },
    setInterval: (callback, interval) => { timers.set(1, { callback, interval });return 1; }, clearInterval: id => timers.delete(id),
    createForegroundSensors: () => ({ start: async () => [], stop() { stops++;if (stopFailure()) throw Error('native-cleanup-failed'); }, take() { foregroundDrains++;return foreground; } }),
    createSensors: () => ({
      start() {}, stop() {}, takeUpdates: () => ({}),
      takeLive() { drains++;return { samples: [{ observedAt: 3000, bpm: 71 }], dropped: 0 }; },
      snapshot(selected) {
        assert.ok(Array.isArray(selected), 'Initial native reads must use the selected metrics');acquisitions.push([...selected]);
        return { schema: raw.schema, observedAt: raw.observedAt, ...Object.fromEntries(selected.filter(key => raw[key]).map(key => [key, structuredClone(raw[key])])) };
      },
      api: { steps: { getCurrent() { assert.fail('Must not query steps outside the selected snapshot'); } } },
    }),
  });
  page.request = input => {
    sent.push({ ...input, wire: plain(input.params) });
    return request ? request(input) : Promise.resolve({ accepted: true, storage: 'queued' });
  };
  page.build();
  return { page, sent, timers, acquisitions, raw, widgets, routes,
    request: callback => { request = callback; }, select: metrics => { consent = { ...consent, metrics }; },
    drains: () => drains, foregroundDrains: () => foregroundDrains, stops: () => stops,
    status: () => page.statusText.props.text,
  };
}

const dense = () => ({ metrics: ['sleep', 'accelerometer'],
  native: { sleep: { info: { totalTime: 420 }, stages: Array.from({ length: 2048 }, (_, i) => ({ model: 1, start: i, stop: i + 1 })) } },
  foreground: { accelerometer: { samples: Array.from({ length: 2048 }, (_, i) => [1000 + i, 123.00000000000001, -123.11111111111111, 1000]), dropped: 6 } },
});

test('live page startup reads only selected sensors and displays real zero readings', () => {
  const onlyHeart = fixture();assert.deepEqual(onlyHeart.acquisitions, [['heartRate']]);
  assert.equal(onlyHeart.page.stepsText.props.text, '--');assert.equal(onlyHeart.page.sleepText.props.text, '--');
  const zero = fixture({ metrics: ['steps', 'sleep'] });assert.deepEqual(zero.acquisitions, [['steps', 'sleep']]);
  assert.equal(zero.page.stepsText.props.text, '0');assert.equal(zero.page.sleepText.props.text, '0h 0m');
  const other = fixture({ metrics: ['battery'], native: { battery: { current: 90 } } });assert.deepEqual(other.acquisitions, [[]]);
});

test('home preview reads only selected displayed metrics without starting foreground sensors or stopping the service', async () => {
  const source = await readFile(new URL('../app/page/index.js', import.meta.url), 'utf8');
  let page, selected, closed = 0;
  runInNewContext(source.replace(/^import .*;\r?\n/gm, ''), {
    Page: value => { page = value; }, getDeviceInfo: () => ({ width: 480 }), push() {}, defaultMetrics,
    readConsent: () => ({ metrics: ['steps', 'battery'] }),
    ui: { widget: {}, align: {}, prop: {}, createWidget: (_kind, props) => ({ props, setProperty(_key, next) { Object.assign(props, next); } }) },
    createBackgroundControl: () => ({ state: () => ({ running: true, enabled: true, intervalMinutes: 1 }), close() { closed++; } }),
    createSensors: () => ({ snapshot(metrics) { selected = [...metrics];return { steps: { current: 0 } }; }, stop() {} }),
  });
  page.build();assert.deepEqual(selected, ['steps']);
  assert.deepEqual(page.values.map(widget => widget.props.text).join('|'), '--|0|--');
  page.onDestroy();assert.equal(closed, 1);
});

test('partial split-batch delivery resumes at the unacknowledged group with exact times, samples and drops', async () => {
  const source = dense(), f = fixture(source), accepted = [];let attempts = 0;
  f.request(async input => {
    attempts++;
    if (attempts === 2) return { accepted: false };
    const wire = plain(input.params);accepted.push(...(Array.isArray(wire) ? wire : [wire]));return { accepted: true, storage: 'queued' };
  });
  await f.page.toggleLive();await f.page.sendSnapshot(true);
  assert.equal(f.sent.length, 2);assert.ok(f.page.pendingSnapshot.length > 1);
  const retry = f.sent[1].params;await f.page.sendSnapshot(true);
  assert.equal(f.sent[2].params, retry);assert.equal(f.page.pendingSnapshot, undefined);
  assert.equal(f.foregroundDrains(), 1);assert.equal(f.acquisitions.length, 2);
  for (const part of accepted) { validateSnapshot(part);assert.equal(part.observedAt, 4000); }
  assert.equal(new Set(accepted.map(part => part.part)).size, accepted.length);
  assert.deepEqual(accepted.flatMap(part => part.sleep?.stages || []), source.native.sleep.stages);
  assert.deepEqual(accepted.flatMap(part => part.accelerometer?.samples || []), source.foreground.accelerometer.samples);
  assert.equal(accepted.reduce((sum, part) => sum + (part.accelerometer?.dropped || 0), 0), 6);
  f.page.pauseLive();assert.equal(f.timers.size, 0);
});

test('a consent change while the first group is pending stops old sensors and fences every remaining group', async () => {
  const f = fixture(dense());let acknowledge;
  f.request(() => new Promise(resolve => { acknowledge = resolve; }));
  await f.page.toggleLive();const pending = f.page.sendSnapshot(true);
  assert.equal(f.sent.length, 1);f.select(['steps']);acknowledge({ accepted: true });await pending;
  assert.equal(f.sent.length, 1);assert.equal(f.page.running, false);assert.equal(f.page.pendingSnapshot, undefined);
  assert.equal(f.timers.size, 0);assert.equal(f.stops(), 1);assert.match(f.status(), /Selection changed/);
  f.request(async () => ({ accepted: true }));await f.page.sendSnapshot();
  assert.deepEqual(Object.keys(f.sent.at(-1).wire).sort(), ['capture', 'observedAt', 'schema', 'steps']);
});

test('an empty selection stops automatic acquisition before any additional native read or request', async () => {
  const f = fixture();await f.page.toggleLive();f.select([]);const reads = f.acquisitions.length;
  await f.page.sendSnapshot(true);
  assert.equal(f.page.running, false);assert.equal(f.acquisitions.length, reads);assert.equal(f.sent.length, 0);
  assert.equal(f.timers.size, 0);assert.match(f.status(), /Choose data/);
});

test('late rejection from a paused session cannot overwrite the paused or restarted session status', async () => {
  for (const restart of [false, true]) {
    const f = fixture();let reject;
    f.request(() => new Promise((_resolve, failure) => { reject = failure; }));
    await f.page.toggleLive();const pending = f.page.sendSnapshot(true);f.page.pauseLive();
    if (restart) await f.page.toggleLive();const status = f.status();
    reject(Error('delayed-disconnect'));await pending;
    assert.equal(f.status(), status);assert.equal(f.page.running, restart);assert.equal(f.page.sending, false);
    assert.equal(f.page.pendingSnapshot, undefined);f.page.onDestroy();
  }
});

test('late acknowledgement after pause or destroy cannot send another fragment or touch the new UI state', async () => {
  for (const destroy of [false, true]) {
    const f = fixture(dense());let acknowledge;
    f.request(() => new Promise(resolve => { acknowledge = resolve; }));
    await f.page.toggleLive();const pending = f.page.sendSnapshot(true);
    if (destroy) f.page.onDestroy();else f.page.pauseLive();const status = f.status();
    acknowledge({ accepted: true });await pending;
    assert.equal(f.sent.length, 1);assert.equal(f.status(), status);assert.equal(f.page.pendingSnapshot, undefined);
  }
});

test('non-boolean companion receipts retain the exact pending request for an explicit retry', async () => {
  for (const accepted of ['false', 'true', 1, null]) {
    const f = fixture();f.request(async () => ({ accepted }));await f.page.sendSnapshot();
    assert.ok(f.page.pendingSnapshot);assert.match(f.status(), /Check companion/);
    f.request(async () => ({ accepted: true, storage: 'queued' }));await f.page.sendSnapshot();
    assert.equal(f.sent[1].params, f.sent[0].params);assert.equal(f.page.pendingSnapshot, undefined);
  }
  await settle();
});

test('consent withdrawal preserves cleanup guidance and navigation waits for an explicit successful release', async () => {
  let fail = true;const f = fixture({ stopFailure: () => fail });await f.page.toggleLive();
  f.select([]);await f.page.sendSnapshot(true);
  assert.equal(f.page.cleanupNeeded, true);assert.equal(f.status(), 'Retry Pause to release sensors');assert.equal(f.timers.size, 0);
  const settings = f.widgets.find(widget => widget.props.text === 'DATA & BACKGROUND ›');
  settings.props.click_func();assert.equal(f.routes.length, 0);assert.equal(f.page.cleanupNeeded, true);
  fail = false;settings.props.click_func();
  assert.equal(f.page.cleanupNeeded, false);assert.deepEqual(f.routes, ['page/privacy']);
});

test('actual background split delivery rechecks consent and omits newly unselected remaining fragments', async () => {
  const source = await readFile(new URL('../app/app-service/collector.js', import.meta.url), 'utf8');
  let service, tick, acknowledge, reads = 0;const sent = [];
  let consent = { enabled: true, metrics: ['sleep', 'steps'], intervalMinutes: 1 };
  runInNewContext(source.replace(/^import .*;\r?\n/gm, ''), watchContext({
    AppService: value => { service = value; }, exit() {},
    Time: class { getTime() { return 60_000; } onPerMinute(callback) { tick = callback; } },
    readConsent: () => consent, filterSnapshot: filterVm.filter, isPassiveMetric, splitLiveSnapshot,
    createSensors: () => ({ snapshot() { reads++;return { schema: sensorSchema, observedAt: 60_000, sleep: dense().native.sleep, steps: { current: 0 } }; }, stop() {} }),
    getApp: () => ({ _options: { globalData: { messaging: { call({ params }) {
      sent.push(plain(params));
      if (sent.length === 1) return new Promise(resolve => { acknowledge = resolve; });
      return Promise.resolve();
    } } } } }),
  }));
  service.onInit();tick();assert.equal(sent.length, 1);assert.ok(sent[0].sleep);
  consent = { ...consent, metrics: ['steps'] };acknowledge();await settle();
  assert.equal(reads, 1);assert.equal(sent.length, 2);assert.equal(sent[1].sleep, undefined);assert.deepEqual(sent[1].steps, { current: 0 });
  for (const part of sent) { validateSnapshot(part);assert.equal(part.observedAt, 60_000); }
  assert.equal(service.outbox.count, 0);assert.equal(service.sending, false);service.onDestroy();
});
