import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { createCarePhone } from '../app/lib/care-phone.js';
import * as protocol from '../app/lib/care-protocol.js';
import { watchContext } from './watch-background-fixture.mjs';
import { isPassiveMetric } from '../app/lib/metric-catalog.js';
const now = Date.now(), token = 'a'.repeat(64), hash = 'b'.repeat(64);
const view = () => ({ version: 1, revision: 1, wearerPid: 'wearer', wearer: 'Wearer', updatedAt: new Date(now).toISOString(), points: 10, pendingPoints: 0,
  tasks: [{ id: 'task_01', title: 'Take a walk', dueAt: new Date(now - 60000).toISOString(), remindAt: new Date(now - 60000).toISOString(), remind: true, points: 5, planHash: hash, quickDone: true }],
  messages: [{ id: 'message_01', title: 'Checking in', body: 'How did today feel?' }], concerns: [] });
const action = (id = 'watch_action_01') => ({ id, createdAt: now, command: { kind: 'task-done', taskPid: 'task_01', planHash: hash } });
function phone() {
  const values = new Map([['hc_care_endpoint', 'https://care.example.test'], ['hc_care_token', token]]), sent = [], published = [];
  const storage = { getItem: k => values.get(k), setItem: (k, v) => values.set(k, v) };
  let status = 200, fail = false;
  const options = { storage, now: () => now, publish: async value => published.push(value), fetch: async request => { sent.push(request);if (fail) throw Error('offline');return { status, body: request.method === 'POST' ? { accepted: true } : view() }; } };
  return { values, sent, published, options, queue: createCarePhone(options), status: n => { status = n; }, fail: value => { fail = value; } };
}
test('phone persists before acknowledging and retrying a lost host response uses the original action ID', async () => {
  const f = phone();f.queue.enqueue(action());assert.equal(JSON.parse(f.values.get('hc_care_outbox')).length, 1);
  f.fail(true);await assert.rejects(f.queue.sync(), /offline/);assert.equal(JSON.parse(f.values.get('hc_care_outbox')).length, 1);f.queue.close();
  f.fail(false);const resumed = createCarePhone(f.options);await resumed.sync();assert.equal(JSON.parse(f.values.get('hc_care_outbox')).length, 0);
  const posts = f.sent.filter(s => s.method === 'POST');assert.equal(JSON.parse(posts[0].body).id, JSON.parse(posts[1].body).id);resumed.close();
});
test('new pairing never transmits old wearer actions and old caches do not cross accounts', async () => {
  const f = phone();f.queue.enqueue(action());await f.queue.sync();f.queue.enqueue(action('watch_action_02'));
  f.values.set('hc_care_token', 'c'.repeat(64));await f.queue.sync();assert.equal(f.sent.filter(r => r.method === 'POST').length, 1);
  assert.equal(JSON.parse(f.values.get('hc_care_outbox')).length, 1);f.queue.close();
});
test('rejected actions go to bounded review diagnostics while current Today can still refresh', async () => {
  const f = phone();f.queue.enqueue(action());
  const queue = createCarePhone({ ...f.options, fetch: async request => request.method === 'POST' ? { status: 409, body: { error: 'Task changed. Refresh it.' } } : { status: 200, body: view() } });
  const result = await queue.today();assert.equal(result.failedCount, 1);assert.equal(result.view.wearerPid, 'wearer');assert.equal(JSON.parse(f.values.get('hc_care_outbox')).length, 0);
  assert.equal(JSON.parse(f.values.get('hc_care_failed'))[0].action.id, action().id);queue.close();f.queue.close();
});
test('care protocol and phone queue reject malformed payloads, full queues and corrupt retained data', () => {
  const f = phone();assert.equal(protocol.validCareAction({ ...action(), command: { kind: 'points-review' } }), false);
  for (let i = 0; i < 32; i++) f.queue.enqueue(action('watch_action_' + String(i).padStart(3, '0')));
  assert.throws(() => f.queue.enqueue(action('watch_action_full')), /full/);f.values.set('hc_care_outbox', '{bad');assert.throws(() => f.queue.enqueue(action('watch_action_bad')));f.queue.close();
});
test('actual Care Today page journals a quick action and retains it if the phone is unavailable, with no late UI changes', async () => {
  const source = (await readFile(new URL('../app/page/care.js', import.meta.url), 'utf8')).replace(/^import .*;\r?\n/gm, '');
  let page, resolveRequest, closed = 0;const values = new Map([['careToday', view()]]), widgets = [];
  runInNewContext(source, { ...protocol, BasePage: p => p, Page: p => { page = p; }, getDeviceInfo: () => ({ width: 480 }),
    LocalStorage: class { getItem(k, fallback) { return structuredClone(values.has(k) ? values.get(k) : fallback); } setItem(k, v) { values.set(k, structuredClone(v)); } },
    createCareBackgroundControl: () => ({ toggle() {}, close() { closed++; } }),
    ui: { widget: {}, prop: {}, align: {}, text_style: { WRAP: 1 }, createWidget(_kind, props) { const w = { props, setProperty(_p, update) { Object.assign(props, update); } };widgets.push(w);return w; } },
  });
  page.request = async () => ({ view: view(), cached: false });page.build();await new Promise(resolve => setImmediate(resolve));
  page.request = () => new Promise(resolve => { resolveRequest = resolve; });void page.send(action().command);
  assert.equal(values.get('carePending').length, 1);page.onDestroy();const before = JSON.stringify(widgets.map(w => w.props));
  resolveRequest({ accepted: true });await new Promise(resolve => setImmediate(resolve));
  assert.equal(values.get('carePending').length, 1);assert.equal(JSON.stringify(widgets.map(w => w.props)), before);assert.equal(closed, 1);
});
test('actual collector delivers care reminders with sensors paused and never starts acquisition', async () => {
  const source = (await readFile(new URL('../app/app-service/collector.js', import.meta.url), 'utf8')).replace(/^import .*;\r?\n/gm, '');
  let service, tick, listener, enabled = true, exits = 0, notifications = 0;const sent = [], bus = { onCall: f => { listener = f; }, offOnCall: () => {}, async call(packet) { sent.push(packet); } };
  const context = watchContext({ AppService: v => { service = v; }, readCareConsent: () => enabled,
    readConsent: () => ({ enabled: false, metrics: [], revision: 1 }), isPassiveMetric, Time: class { getTime() { return now; } onPerMinute(f) { tick = f; } },
    createSensors() { assert.fail('Care reminders must not acquire sensors.'); }, exit() { exits++; }, getApp: () => ({ _options: { globalData: { messaging: bus } } }),
  });
  // Use the actual bus for care packets; the sensor test adapter adds synthetic upload receipts only.
  context.getApp = () => ({ _options: { globalData: { messaging: bus } } });context.notify = () => { notifications++;return notifications; };
  runInNewContext(source, context);service.onInit();tick();await Promise.resolve();assert.equal(exits, 0);assert.equal(sent[0].method, protocol.careTickMethod);
  listener({ method: protocol.careViewMethod, params: view() });assert.equal(notifications, 2);
  listener({ method: protocol.careViewMethod, params: view() });assert.equal(notifications, 2);
  enabled = false;tick();assert.equal(exits, 1);service.onDestroy();
});
