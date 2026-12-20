import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { createPhoneQueue } from '../app/lib/phone-queue.js';
import { defaultMetrics, isPassiveMetric } from '../app/lib/metric-catalog.js';
import { splitLiveSnapshot } from '../app/lib/live-delivery.js';
import { snapshot } from './drive-fixture.mjs';
import { watchContext } from './watch-background-fixture.mjs';

test('actual service samples selected metrics only, bounds in-flight work, stops on consent withdrawal', async () => {
  const source = await readFile(new URL('../app/app-service/collector.js', import.meta.url), 'utf8');
  let service, tick, now = 300000, sends = 0, exits = 0, resolveSend;
  let consent = { enabled: true, metrics: ['steps', 'accelerometer', 'location'], intervalMinutes: 5 };
  runInNewContext(source.replace(/^import .*;\r?\n/gm, ''), watchContext({
    AppService: options => { service = options; }, exit: () => { exits++; },
    Time: class { getTime() { return now; } onPerMinute(callback) { tick = callback; } },
    readConsent: () => consent, filterSnapshot: value => value, isPassiveMetric, splitLiveSnapshot,
    createSensors: () => ({ snapshot(metrics) { assert.deepEqual([...metrics], ['steps']);return { schema: snapshot().schema, observedAt: now, steps: { current: 0 } }; }, stop() {} }),
    getApp: () => ({ _options: { globalData: { messaging: { call() { sends++;return new Promise(resolve => { resolveSend = resolve; }); } } } } }),
  }));
  service.onInit();tick();tick();await Promise.resolve();assert.equal(sends, 1);
  now += 300000;tick();assert.equal(sends, 1);resolveSend();await new Promise(resolve => setTimeout(resolve, 0));
  now += 300000;tick();await Promise.resolve();assert.equal(sends, 2);resolveSend();
  consent = { ...consent, enabled: false };tick();assert.equal(exits, 1);
  service.onDestroy();now += 300000;tick();assert.equal(sends, 2);
});
test('background service is inert until enabled; corrupt phone queues are retained and rejected', async () => {
  const source = await readFile(new URL('../app/app-service/collector.js', import.meta.url), 'utf8');let service, exited = false;
  runInNewContext(source.replace(/^import .*;\r?\n/gm, ''), { AppService: options => { service = options; }, exit() { exited = true; }, readConsent: () => ({ enabled: false }) });
  service.onInit();assert.equal(exited, true);
  const values = new Map([['hc_outbox', '{"corrupt":true}']]);
  const queue = createPhoneQueue({ storage: { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) }, fallback: { url: 'http://127.0.0.1:8789/snapshots', token: 'a'.repeat(64) }, fetch() { assert.fail('must not send corrupt data'); } });
  assert.throws(() => queue.enqueue(snapshot()), /invalid-phone-queue/);
  assert.equal((await queue.flush()).accepted, false);assert.equal(values.get('hc_outbox'), '{"corrupt":true}');
});

test('background retries one failed snapshot with original time and recovers from unavailable startup messaging', async () => {
  const source = await readFile(new URL('../app/app-service/collector.js', import.meta.url), 'utf8');
  let service, tick, now = 60_000, available = false, reads = 0, fail = true;
  const sent = [];
  runInNewContext(source.replace(/^import .*;\r?\n/gm, ''), watchContext({
    AppService: options => { service = options; }, exit() {},
    Time: class { getTime() { return now; } onPerMinute(callback) { tick = callback; } },
    readConsent: () => ({ enabled: true, metrics: ['steps'], intervalMinutes: 1 }),
    filterSnapshot: value => value, isPassiveMetric, splitLiveSnapshot,
    createSensors: () => ({ snapshot() { reads++;return { schema: snapshot().schema, observedAt: now, steps: { current: 12 } }; }, stop() {} }),
    getApp() {
      if (!available) throw Error('app-still-starting');
      return { _options: { globalData: { messaging: { async call({ params }) {
        sent.push(params);
        if (fail) throw Error('ble-disconnected');
      } } } } };
    },
  }));
  service.onInit();tick();
  assert.equal(reads, 0);
  available = true;now += 60_000;tick();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(reads, 1);
  assert.equal(service.sending, false);
  fail = false;now += 60_000;tick();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(reads, 1);
  assert.equal(sent.length, 2);
  assert.equal(sent[0].observedAt, 120_000);
  assert.equal(sent[1].observedAt, 120_000);
  assert.equal(service.outbox.count, 0);
  service.onDestroy();now += 60_000;tick();
  assert.equal(sent.length, 2);
});

test('leaving the simplified home screen closes its UI control without stopping background sync', async () => {
  const source = await readFile(new URL('../app/page/index.js', import.meta.url), 'utf8');
  let page, closed = 0, toggles = 0;
  const routes = [];
  const widgets = [];
  runInNewContext(source.replace(/^import .*;\r?\n/gm, ''), {
    Page: options => { page = options; }, getDeviceInfo: () => ({ width: 480 }),
    defaultMetrics, readConsent: () => ({ metrics: defaultMetrics }),
    push: route => routes.push(route.url),
    ui: { widget: {}, align: {}, prop: {}, createWidget(_kind, props) {
      const widget = { props, setProperty(_key, next) { Object.assign(props, next); } };
      widgets.push(widget);return widget;
    } },
    createBackgroundControl: () => ({
      state: () => ({ running: true, enabled: true, intervalMinutes: 1 }),
      toggle() { toggles++; }, close() { closed++; },
    }),
    createSensors: () => ({ snapshot: () => ({}), stop() {} }),
  });
  page.build();
  assert.ok(widgets.some(widget => widget.props.text === 'Sync is running'));
  page.toggle.props.click_func();assert.equal(toggles, 1);
  widgets.find(widget => widget.props.text === 'Live sensor session').props.click_func();
  assert.deepEqual(routes, ['page/live']);
  page.onDestroy();assert.equal(closed, 1);
});
