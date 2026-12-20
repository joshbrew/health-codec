import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { defaultMetrics, deliverySeconds, metricChoices } from '../app/lib/metric-catalog.js';
import { groupLiveSnapshots, splitLiveSnapshot } from '../app/lib/live-delivery.js';

test('cadence defaults to a minute and preserves a saved background interval', async () => {
  const source = await readFile(new URL('../app/lib/consent.js', import.meta.url), 'utf8');
  let value = {};
  const vm = {
    defaultMetrics, deliverySeconds, metricChoices,
    LocalStorage: class { getItem() { return value; } setItem(_key, next) { value = next; } },
  };
  runInNewContext(source.replace(/^import .*;\r?\n/gm, '').replaceAll('export ', '') + '\nglobalThis.read = readConsent; globalThis.write = writeConsent;', vm);
  assert.equal(vm.read().deliverySeconds, 60);
  assert.equal(vm.read().intervalMinutes, 1);
  value = { enabled: true, intervalMinutes: 5, metrics: ['bloodOxygen'] };
  vm.write({ deliverySeconds: 15 });
  assert.equal(vm.read().deliverySeconds, 15);
  assert.equal(vm.read().intervalMinutes, 5);
  assert.equal(vm.read().metrics.join(','), 'bloodOxygen');
  assert.equal(vm.read().revision, 0);
  vm.write({ enabled: false });assert.equal(vm.read().revision, 1);
  vm.write({ enabled: true });assert.equal(vm.read().revision, 2);
  vm.write({ intervalMinutes: 10 });assert.equal(vm.read().revision, 2);
  vm.write({ metrics: ['steps'] });assert.equal(vm.read().revision, 3);
});

test('foreground timer sends one batch per interval, retries its exact contents, and stops on pause', async () => {
  const source = await readFile(new URL('../app/page/live.js', import.meta.url), 'utf8');
  let page, tick, delay, acknowledge, starts = 0, drains = 0;
  const sent = [];
  const vm = {
    Page: value => { page = value; }, BasePage: value => value,
    getDeviceInfo: () => ({ width: 480 }), push() {},
    ui: { widget: {}, align: {}, prop: {}, createWidget: (_kind, options) => ({ options, setProperty() {} }) },
    readConsent: () => ({ metrics: ['heartRate'], deliverySeconds: 60 }),
    filterSnapshot: value => value,
    createForegroundSensors: () => ({ start: async () => [], stop() {}, take: () => ({}) }),
    groupLiveSnapshots, splitLiveSnapshot,
    defaultMetrics,
    setInterval: (callback, ms) => { tick = callback;delay = ms;return 1; },
    clearInterval: () => { tick = undefined; },
    createSensors: () => ({
      start(metrics) { assert.deepEqual([...metrics], ['heartRate']);starts++; },
      stop() {},
      snapshot: () => ({ heartRate: { current: 70 }, sleep: { info: {} } }),
      takeUpdates: () => ({}),
      takeLive: () => { drains++;return { samples: [{ observedAt: 1, bpm: 70 }], dropped: 0 }; },
      api: { steps: { getCurrent: () => 0 } },
    }),
  };
  runInNewContext(source.replace(/^import .*;\r?\n/gm, ''), vm);
  page.request = ({ params }) => {
    sent.push(params);
    return new Promise(resolve => { acknowledge = resolve; });
  };
  page.build();
  assert.equal(tick, undefined);
  await page.toggleLive();
  assert.equal(delay, 60000);
  assert.equal(starts, 1);
  tick();tick();
  assert.equal(sent.length, 1);
  assert.equal(sent[0].heartRate.samples.length, 1);
  acknowledge({ accepted: false });
  await new Promise(resolve => setImmediate(resolve));
  tick();
  assert.equal(sent[1], sent[0]);
  assert.equal(drains, 1);
  acknowledge({ accepted: true });
  await new Promise(resolve => setImmediate(resolve));
  tick();
  assert.equal(drains, 2);
  acknowledge({ accepted: true });
  await new Promise(resolve => setImmediate(resolve));
  page.toggleLive();
  assert.equal(tick, undefined);
});
