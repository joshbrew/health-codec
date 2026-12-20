import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { createWatchOutbox, watchOutboxLimit } from '../app/lib/watch-outbox.js';
import { receiptFor, isBackgroundReceipt, readBackgroundPacket, backgroundMethod, receiptMethod } from '../app/lib/background-protocol.js';
import { createPhoneQueue } from '../app/lib/phone-queue.js';
import { createCarePhone } from '../app/lib/care-phone.js';
import { careTodayMethod, careActionMethod, careTickMethod } from '../app/lib/care-protocol.js';
import * as careProtocol from '../app/lib/care-protocol.js';
import { snapshot } from './drive-fixture.mjs';
import { splitLiveSnapshot } from '../app/lib/live-delivery.js';
import { isPassiveMetric, phoneSnapshotLimit } from '../app/lib/metric-catalog.js';

const native = n => { const { heartRate, ...value } = snapshot(n);return { ...value, capture: 'background-passive' }; };
const settle = () => new Promise(resolve => setImmediate(resolve));
function memory() {
  let value = null, writable = true, fail = false;
  return { load: () => value, save(text) { if (fail) throw Error('disk-full');if (!writable) return false;value = text;return true; },
    write: text => { value = text; }, writable: next => { writable = next; }, fail: next => { fail = next; } };
}
function outbox(store = memory(), revision = 0) {
  let next = 0;return createWatchOutbox({ store, metrics: ['steps', 'sleep'], revision, nextId: () => 'packet-' + ++next });
}

test('a checkpointed window restarts with exact packet IDs/data and requires a matching durable phone receipt', () => {
  const store = memory(), first = outbox(store);
  first.capture([native()], ['steps', 'sleep'], 0);assert.equal(first.checkpoint(), true);
  const packet = first.peek();first.close();const restored = outbox(store);
  assert.deepEqual(restored.peek(), packet);
  for (const receipt of [{ ...receiptFor(packet.packetId), accepted: 'true' }, { ...receiptFor(packet.packetId), storage: 'memory' }, receiptFor('other'), { ...receiptFor(packet.packetId), extra: 1 }]) {
    assert.equal(restored.acknowledge(receipt), false);assert.equal(restored.count, 1);
  }
  assert.equal(restored.acknowledge(receiptFor(packet.packetId)), true);assert.equal(restored.checkpoint(), true);
  assert.equal(outbox(store).count, 0);
});

test('out-of-order and duplicate receipts never remove the next packet', () => {
  const q = outbox();q.capture([native(1), native(2)], ['steps', 'sleep'], 0);q.checkpoint();
  assert.equal(q.acknowledge(receiptFor('packet-2')), false);
  assert.equal(q.acknowledge(receiptFor('packet-1')), true);
  assert.equal(q.acknowledge(receiptFor('packet-1')), false);assert.equal(q.peek().packetId, 'packet-2');
});

test('failed/deferred checkpoints retain the window; failed receipt removal safely replays after restart', () => {
  const store = memory(), q = outbox(store);q.capture([native()], ['steps', 'sleep'], 0);
  store.writable(false);assert.equal(q.checkpoint(), false);assert.equal(store.load(), null);
  store.writable(true);q.checkpoint();const packet = q.peek();q.acknowledge(receiptFor(packet.packetId));
  store.fail(true);assert.throws(() => q.checkpoint());assert.deepEqual(outbox(store).peek(), packet);
  store.fail(false);q.checkpoint();assert.equal(outbox(store).count, 0);
});

test('pruned payloads get new IDs, ignore stale receipts and preserve observation/fragment identity', () => {
  const q = outbox();q.capture([{ ...native(), part: 3 }], ['steps', 'sleep'], 0);const original = q.peek();
  q.restrict(['steps'], 1);const pruned = q.peek();
  assert.notEqual(pruned.packetId, original.packetId);assert.equal(pruned.payload.sleep, undefined);
  assert.equal(pruned.payload.part, 3);assert.equal(pruned.payload.observedAt, original.payload.observedAt);
  assert.equal(q.acknowledge(receiptFor(original.packetId)), false);
  q.restrict(['steps', 'sleep'], 2);assert.equal(q.peek().payload.sleep, undefined);
});

test('consent changes across stopped sessions invalidate the saved window and malformed state is retained', () => {
  const store = memory(), q = outbox(store);q.capture([native()], ['steps', 'sleep'], 0);q.checkpoint();
  assert.equal(outbox(store, 2).count, 0);
  store.write('{bad');assert.throws(() => outbox(store), /invalid-watch-outbox/);assert.equal(store.load(), '{bad');
});

test('packet validation rejects unwrapped/non-background data and detached payloads keep raw zeros', () => {
  assert.throws(() => readBackgroundPacket(native()));
  assert.throws(() => readBackgroundPacket({ packetId: 'one', payload: snapshot() }));
  const raw = native();const packet = readBackgroundPacket({ packetId: 'one', payload: raw });
  raw.steps.current = 999;assert.equal(packet.payload.steps.current, 0);
  assert.equal(isBackgroundReceipt(receiptFor('one')), true);
});

const fileSource = (await readFile(new URL('../app/lib/watch-file-store.js', import.meta.url), 'utf8')).replace(/^import .*;\r?\n/gm, '').replaceAll('export ', '');
function files() {
  const values = new Map();let writable = true, aod = false, tear = false, writes = 0;
  const scope = { watchOutboxLimit, getSettings: () => ({ screen: { status: writable ? 2 : 1 } }), getScene: () => aod ? 4 : 1, SCENE_AOD: 4,
    statSync: ({ path }) => values.has(path) ? { size: values.get(path).length } : undefined,
    readFileSync: ({ path }) => values.get(path),
    writeFileSync({ path, data }) { writes++;assert.equal(writable || aod, true);values.set(path, tear ? data.slice(0, 20) : data);if (tear) throw Error('power-loss'); },
  };
  runInNewContext(fileSource + '\nglobalThis.make = createWatchFileStore;', scope);
  return { values, make: () => scope.make(), writable: value => { writable = value; }, aod: value => { aod = value; }, tear: value => { tear = value; }, writes: () => writes };
}

test('native journal defers writes with screen on and read-verifies alternate slots when allowed', () => {
  const f = files(), store = f.make();assert.equal(store.load(), null);f.writable(false);
  assert.equal(store.save('first'), false);assert.equal(f.writes(), 0);
  f.writable(true);assert.equal(store.save('first'), true);assert.equal(store.save('second'), true);
  assert.equal(f.values.size, 2);assert.equal(f.make().load(), 'second');
});

test('native journal accepts an explicitly reported AOD scene without forcing the screen off', () => {
  const f = files(), store = f.make();store.load();f.writable(false);f.aod(true);
  assert.equal(store.save('aod-commit'), true);assert.equal(f.make().load(), 'aod-commit');
});

test('a torn newest slot recovers the preceding checked commit and checksum damage is detected', () => {
  const f = files(), store = f.make();store.load();store.save('first');store.save('second');
  f.tear(true);assert.throws(() => store.save('third'));assert.equal(f.make().load(), 'second');
  for (const [path, text] of f.values) f.values.set(path, text.replace('second', 'edited'));
  assert.throws(() => f.make().load(), /invalid-watch-journal/);
});

test('both damaged journal slots block replacement; conflicting equal generations are rejected', () => {
  const f = files();f.values.set('health-codec-outbox-a.json', '{bad');
  const store = f.make();assert.throws(() => store.load(), /invalid-watch-journal/);assert.throws(() => store.save('overwrite'));
  assert.equal(f.writes(), 0);
  const clean = files(), a = clean.make();a.load();a.save('one');
  const first = [...clean.values.values()][0];const b = files(), bs = b.make();bs.load();bs.save('two');
  clean.values.set('health-codec-outbox-b.json', [...b.values.values()][0]);
  assert.notEqual(first, clean.values.get('health-codec-outbox-b.json'));assert.throws(() => clean.make().load(), /ambiguous-watch-journal/);
});

test('actual phone callback emits a receipt only after persistence and replays a lost receipt without duplicating the outbox', async () => {
  const source = await readFile(new URL('../app/app-side/index.js', import.meta.url), 'utf8');
  const values = new Map();let service, fail = true, failReceipt = false;const receipts = [];
  runInNewContext(source.replace(/^import .*;\r?\n/gm, ''), {
    ...careProtocol, AppSideService: value => { service = value; }, BaseSideService: value => value, createPhoneQueue, createCarePhone, careTodayMethod, careActionMethod, careTickMethod,
    backgroundMethod, receiptMethod, readBackgroundPacket, receiptFor,
    BRIDGE: { url: 'https://example.test/snapshots', token: 'a'.repeat(64) },
    settingsLib: { getItem: key => values.get(key), setItem(key, value) { if (fail && key === 'hc_outbox') throw Error('full');values.set(key, value); } },
  });
  service.fetch = async () => ({ status: 503 });service.call = message => {
    assert.equal(JSON.parse(values.get('hc_outbox')).length, 1);if (failReceipt) throw Error('ble-off');receipts.push(message);
  };
  service.onInit();await settle();const packet = { packetId: 'capture-one', payload: native() };
  service.onCall({ method: backgroundMethod, params: packet });assert.equal(receipts.length, 0);
  fail = false;failReceipt = true;service.onCall({ method: backgroundMethod, params: packet });await settle();
  assert.equal(JSON.parse(values.get('hc_outbox')).length, 1);assert.equal(receipts.length, 0);
  failReceipt = false;service.onCall({ method: backgroundMethod, params: packet });await settle();
  assert.equal(JSON.parse(values.get('hc_outbox')).length, 1);assert.equal(receipts.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(receipts[0])), { method: receiptMethod, params: receiptFor(packet.packetId) });
  service.onDestroy();service.onCall({ method: backgroundMethod, params: packet });assert.equal(receipts.length, 1);
});

const collectorSource = (await readFile(new URL('../app/app-service/collector.js', import.meta.url), 'utf8')).replace(/^import .*;\r?\n/gm, '');
function collectorFixture() {
  const store = memory(), listeners = new Set(), sent = [];
  const state = { now: 60_000, reads: 0, consent: { enabled: true, intervalMinutes: 1, metrics: ['steps', 'sleep'], revision: 0 } };
  let service, tick;
  const messaging = { onCall: listener => listeners.add(listener), offOnCall: listener => listeners.delete(listener),
    async call(packet) { sent.push(JSON.parse(JSON.stringify(packet))); } };
  runInNewContext(collectorSource, {
    ...careProtocol,
    AppService: value => { service = value; }, exit() {},
    Time: class { getTime() { return state.now; } onPerMinute(callback) { tick = callback; } },
    readConsent: () => state.consent, readCareConsent: () => false, isPassiveMetric, phoneSnapshotLimit, backgroundMethod, receiptMethod, splitLiveSnapshot,
    filterSnapshot: (value, consent) => Object.fromEntries(Object.entries(value).filter(([key]) => ['schema', 'observedAt', 'capture', 'device'].includes(key) || consent.metrics.includes(key))),
    createWatchFileStore: () => store,
    createWatchOutbox(options) {
      const q = createWatchOutbox({ ...options, metrics: [...options.metrics] }), adapter = Object.create(q);
      adapter.capture = (parts, selection, revision) => q.capture(JSON.parse(JSON.stringify(parts)), [...selection], revision);
      return adapter;
    },
    createSensors: () => ({ snapshot() { state.reads++;return { ...native(), observedAt: state.now }; }, stop() {} }),
    getApp: () => ({ _options: { globalData: { messaging } } }),
  });
  return { service, store, sent, state, listeners, tick: () => { tick(); },
    receipt: receipt => { for (const listener of listeners) listener({ method: receiptMethod, params: receipt }); } };
}

test('actual collector retains transport-successful packets until a phone receipt and retries exact content', async () => {
  const f = collectorFixture();f.service.onInit();f.tick();await settle();
  assert.equal(f.sent.length, 1);assert.equal(f.service.outbox.count, 1);assert.equal(f.state.reads, 1);
  const packet = f.sent[0].params;f.state.now += 60_000;f.tick();await settle();
  assert.deepEqual(f.sent[1].params, packet);assert.equal(f.state.reads, 1);
  f.receipt(receiptFor('other'));assert.equal(f.service.outbox.count, 1);
  f.receipt(receiptFor(packet.packetId));assert.equal(f.service.outbox.count, 0);
  assert.equal(JSON.parse(f.store.load()).packets.length, 0);f.service.onDestroy();assert.equal(f.listeners.size, 0);
});

test('actual collector waits for legal persistence and restarts with the same packet while fencing old listeners', async () => {
  const f = collectorFixture();f.store.writable(false);f.service.onInit();f.tick();await settle();
  assert.equal(f.sent.length, 0);assert.equal(f.store.load(), null);assert.equal(f.service.outbox.count, 1);
  f.store.writable(true);f.state.now += 60_000;f.tick();await settle();assert.equal(f.sent.length, 1);
  const packet = f.sent[0].params, old = [...f.listeners][0];f.service.onDestroy();f.service.onInit();
  f.state.now += 60_000;f.tick();await settle();assert.deepEqual(f.sent[1].params, packet);
  old({ method: receiptMethod, params: receiptFor(packet.packetId) });assert.equal(f.service.outbox.count, 1);
  f.receipt(receiptFor(packet.packetId));assert.equal(f.service.outbox.count, 0);f.service.onDestroy();
});

test('failed receipt checkpoint replays the saved packet after collector restart', async () => {
  const f = collectorFixture();f.service.onInit();f.tick();await settle();const packet = f.sent[0].params;
  f.store.fail(true);f.receipt(receiptFor(packet.packetId));f.service.onDestroy();
  f.store.fail(false);f.service.onInit();f.state.now += 60_000;f.tick();await settle();
  assert.deepEqual(f.sent[1].params, packet);f.service.onDestroy();
});

test('restored/captured packets cannot include metrics outside their retained consent set', () => {
  const store = memory(), q = outbox(store);
  assert.throws(() => q.capture([native()], ['steps'], 0), /invalid-watch-outbox/);assert.equal(store.load(), null);
  q.capture([native()], ['steps', 'sleep'], 0);q.checkpoint();const value = JSON.parse(store.load());value.allowed = ['steps'];
  const text = JSON.stringify(value);store.write(text);assert.throws(() => outbox(store), /invalid-watch-outbox/);assert.equal(store.load(), text);
});
