import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { createPhoneQueue } from '../app/lib/phone-queue.js';
import { createCarePhone } from '../app/lib/care-phone.js';
import { careTodayMethod, careActionMethod, careTickMethod, careReceiptMethod } from '../app/lib/care-protocol.js';
import { snapshot } from './drive-fixture.mjs';
import { validateSnapshot, canonicalJson } from '../lib/data.mjs';
import { validateSnapshot as sharedValidate, canonicalJson as sharedCanonical } from '../app/lib/snapshot.js';
import { backgroundMethod, receiptMethod, readBackgroundPacket, receiptFor } from '../app/lib/background-protocol.js';

function fixture({ fetch, onStatus, failWrite = () => false } = {}) {
  const values = new Map();let calls = 0, time = 1_000_000;
  const storage = { getItem: key => values.get(key), setItem(key, value) {
    if (failWrite(key, value)) throw Error('simulated-storage-failure');values.set(key, value);
  } };
  const fallback = { url: 'https://example.test/snapshots', token: 'a'.repeat(64) };
  const queue = createPhoneQueue({ storage, fallback, now: () => time, onStatus,
    fetch: async request => { calls++;return fetch ? fetch(request) : { status: 202, body: { accepted: true, storage: 'queued' } }; } });
  return { queue, values, storage, fallback, calls: () => calls, advance: ms => { time += ms; }, now: () => time,
    pending: () => JSON.parse(values.get('hc_outbox') || '[]') };
}

test('phone and archive boundaries use the same validator and canonical JSON implementation', () => {
  assert.equal(validateSnapshot, sharedValidate);assert.equal(canonicalJson, sharedCanonical);
});

test('delivery status write and observer failures cannot invalidate a durable enqueue or acknowledgement', async () => {
  const f = fixture({ failWrite: key => ['hc_delivery', 'hc_pending'].includes(key), onStatus() { throw Error('observer-failed'); } });
  assert.doesNotThrow(() => f.queue.enqueue(snapshot()));assert.equal(f.pending().length, 1);
  assert.equal((await f.queue.flush()).accepted, true);assert.equal(f.calls(), 1);assert.equal(f.pending().length, 0);
});

test('a failed outbox write after host acceptance retains the data and never rejects the flush', async () => {
  let fail = false;
  const f = fixture({ failWrite: key => key === 'hc_outbox' && fail, onStatus() { throw Error('observer-failed'); } });
  f.queue.enqueue(snapshot());fail = true;
  assert.equal((await f.queue.flush()).storage, 'queued');assert.equal(f.pending().length, 1);
  fail = false;f.advance(60_000);await f.queue.flush();assert.equal(f.pending().length, 0);
});

test('failed queue persistence never acknowledges a new snapshot', () => {
  const f = fixture({ failWrite: key => key === 'hc_outbox' });
  assert.throws(() => f.queue.enqueue(snapshot()), /storage-failure/);assert.equal(f.calls(), 0);assert.equal(f.pending().length, 0);
});

test('pause and an empty restarted outbox report the real pending count without a network request', async () => {
  const f = fixture();f.values.set('hc_pending', '42');await f.queue.flush();
  assert.equal(f.values.get('hc_pending'), '0');assert.equal(f.values.get('hc_delivery'), 'Phone queue empty');
  f.queue.enqueue(snapshot());f.values.set('hc_paused', 'true');await f.queue.flush();
  assert.equal(f.calls(), 0);assert.equal(f.values.get('hc_pending'), '1');assert.equal(f.values.get('hc_delivery'), 'Uploads paused on phone');
});

test('network failures back off across sensor wakes and new enqueues without timers', async () => {
  let fail = true;
  const f = fixture({ fetch: async () => { if (fail) throw Error('network error containing private details');return { status: 202, body: { accepted: true, storage: 'queued' } }; } });
  f.queue.enqueue(snapshot());await f.queue.flush();assert.equal(f.calls(), 1);
  assert.doesNotMatch(f.values.get('hc_delivery'), /private details/);
  f.queue.enqueue(snapshot(2));f.advance(59_999);await f.queue.flush();assert.equal(f.calls(), 1);
  f.advance(1);await f.queue.flush();assert.equal(f.calls(), 2);
  f.advance(60_000);await f.queue.flush();assert.equal(f.calls(), 2);
  fail = false;f.advance(60_000);await f.queue.flush();assert.equal(f.calls(), 3);assert.equal(f.pending().length, 0);
  // A successful acknowledgement resets the next failure to a one-minute wait.
  fail = true;f.queue.enqueue(snapshot(3));await f.queue.flush();assert.equal(f.calls(), 4);
  fail = false;f.advance(60_000);await f.queue.flush();assert.equal(f.calls(), 5);assert.equal(f.pending().length, 0);
});

test('persistent temporary host errors reach a bounded fifteen-minute retry interval', async () => {
  const f = fixture({ fetch: async () => ({ status: 503 }) });f.queue.enqueue(snapshot());await f.queue.flush();
  for (const wait of [60_000, 120_000, 240_000, 480_000, 900_000, 900_000]) {
    const calls = f.calls();f.advance(wait - 1);await f.queue.flush();assert.equal(f.calls(), calls);
    f.advance(1);await f.queue.flush();assert.equal(f.calls(), calls + 1);assert.equal(f.pending().length, 1);
  }
});

test('host Retry-After supports case-insensitive numeric and HTTP-date headers with a 24-hour bound', async () => {
  for (const [header, wait] of [['180', 180_000], [new Date(1_000_000 + 180_000).toUTCString(), 180_000],
    ['9'.repeat(400), 86400000], ['bad', 60_000], ['-1', 60_000]]) {
    let accepted = false;
    const f = fixture({ fetch: async () => accepted ? { status: 202, body: { accepted: true } } :
      { status: 429, headers: { 'ReTrY-AfTeR': header } } });
    f.queue.enqueue(snapshot());await f.queue.flush();f.advance(wait - 1);accepted = true;
    await f.queue.flush();assert.equal(f.calls(), 1, header);
    f.advance(1);await f.queue.flush();assert.equal(f.calls(), 2, header);assert.equal(f.pending().length, 0);
  }
});

test('pairing rejection waits five minutes and retry state never crosses a pairing boundary', async () => {
  let rejectOld = true;const requests = [];
  const f = fixture({ fetch: async request => {
    requests.push(request.headers.Authorization);
    return rejectOld && request.headers.Authorization.endsWith('a'.repeat(64)) ? { status: 401 } : { status: 202, body: { accepted: true } };
  } });
  f.queue.enqueue(snapshot());await f.queue.flush();assert.match(f.values.get('hc_delivery'), /Pairing rejected/);
  f.values.set('hc_endpoint', f.fallback.url);f.values.set('hc_pairing', 'b'.repeat(64));f.queue.enqueue(snapshot(2));
  await f.queue.flush();assert.equal(f.calls(), 2);assert.equal(f.pending().length, 1);
  assert.equal(f.pending()[0].pairing, 'a'.repeat(64));
  f.values.set('hc_pairing', f.fallback.token);rejectOld = false;f.advance(299_999);
  await f.queue.flush();assert.equal(f.calls(), 2);
  f.advance(1);await f.queue.flush();assert.equal(f.calls(), 3);assert.equal(f.pending().length, 0);
  assert.deepEqual(requests, ['a', 'b', 'a'].map(value => 'Bearer ' + value.repeat(64)));
  assert.doesNotMatch(f.values.get('hc_delivery'), /aaaaaaaa|bbbbbbbb/);
});

test('invalid acknowledgement values and bodies retain the entire selected batch', async () => {
  for (const body of [{ accepted: false }, { accepted: 'false' }, { accepted: 1 }, null, '{']) {
    const f = fixture({ fetch: async () => ({ status: 202, body }) });
    f.queue.enqueueBatch([snapshot(), snapshot(2)]);await f.queue.flush();
    assert.equal(f.pending().length, 2);assert.equal(f.calls(), 1);
  }
});

test('concurrent flush wakes never overlap and acknowledgement preserves newly queued records', async () => {
  const releases = [];
  const f = fixture({ fetch: () => new Promise(resolve => releases.push(resolve)) });
  f.queue.enqueue(snapshot());const first = f.queue.flush();
  await f.queue.flush();assert.equal(f.calls(), 1);
  f.queue.enqueue(snapshot(2));releases.shift()({ status: 202, body: { accepted: true } });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(f.calls(), 2);assert.equal(f.pending().length, 1);assert.equal(f.pending()[0].payload.observedAt, snapshot(2).observedAt);
  releases.shift()({ status: 202, body: { accepted: true } });await first;assert.equal(f.pending().length, 0);
});

test('closing during a host request retains uncommitted data and suppresses late status callbacks', async () => {
  let release;const statuses = [];
  const f = fixture({ onStatus: state => statuses.push(state), fetch: () => new Promise(resolve => { release = resolve; }) });
  f.queue.enqueue(snapshot());const flush = f.queue.flush();f.queue.close();const count = statuses.length;
  release({ status: 202, body: { accepted: true } });await flush;
  assert.equal(f.pending().length, 1);assert.equal(statuses.length, count);await f.queue.flush();assert.equal(f.calls(), 1);
});

test('corrupt persisted data is retained even if reporting its failure also throws', async () => {
  const f = fixture({ failWrite: key => key !== 'hc_outbox', onStatus() { throw Error('observer'); } });
  f.values.set('hc_outbox', '{bad');const result = await f.queue.flush();
  assert.equal(result.accepted, false);assert.equal(f.values.get('hc_outbox'), '{bad');assert.equal(f.calls(), 0);
});

test('a full phone outbox drains in at most four bounded requests without a timer or eviction', async () => {
  const batches = [];
  const f = fixture({ fetch: async request => { const rows = JSON.parse(request.body);assert.ok(Array.isArray(rows));batches.push(rows.length);return { status: 202, body: { accepted: true } }; } });
  for (let group = 0; group < 4; group++) f.queue.enqueueBatch(Array.from({ length: 32 }, (_, i) => snapshot(group * 32 + i)));
  assert.throws(() => f.queue.enqueue(snapshot(999)), /queue-full/);assert.equal(f.pending().length, 128);
  await f.queue.flush();assert.deepEqual(batches, [32, 32, 32, 32]);assert.equal(f.pending().length, 0);
});

test('actual companion callbacks handle failed data/status storage without a false acknowledgement or thrown call', async () => {
  let service, calls = 0;
  const source = await readFile(new URL('../app/app-side/index.js', import.meta.url), 'utf8');
  runInNewContext(source.replace(/^import .*;\r?\n/gm, ''), {
    AppSideService: value => { service = value; }, BaseSideService: value => value, createPhoneQueue, createCarePhone, careTodayMethod, careActionMethod, careTickMethod, careReceiptMethod,
    backgroundMethod, receiptMethod, readBackgroundPacket, receiptFor,
    BRIDGE: { url: 'https://example.test/snapshots', token: 'a'.repeat(64) },
    settingsLib: { getItem() {}, setItem() { throw Error('phone-storage-full'); } },
  });
  service.fetch = async () => { calls++;return { status: 202, body: { accepted: true } }; };
  assert.doesNotThrow(() => service.onInit());
  assert.doesNotThrow(() => service.onCall({ method: 'HEALTH_CODEC_BACKGROUND', params: snapshot() }));
  const replies = [];
  service.onRequest({ method: 'HEALTH_CODEC_SNAPSHOT', params: snapshot() }, (_error, value) => replies.push(value.accepted));
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(replies, [false]);assert.equal(calls, 0);service.onDestroy();
});

test('phone acceptance rejects malformed sensor data atomically before persistence or network', () => {
  const invalid = [
    { ...snapshot(), observedAt: -1 },
    { ...snapshot(), heartRate: { current: '72' } },
    { ...snapshot(), heartRate: { current: NaN } },
    { ...snapshot(), device: { ownerEmail: 'not-device-metadata' } },
    { ...snapshot(), steps: { current: 1, access_token: 'not-allowed' } },
    { schema: snapshot().schema, observedAt: 0 },
    { ...snapshot(), capture: 'background-passive', accelerometer: { samples: [[0, 1, 2, 3]], dropped: 0 } },
  ];
  for (const payload of invalid) {
    const f = fixture();f.queue.enqueue(snapshot());const original = f.values.get('hc_outbox');
    assert.throws(() => f.queue.enqueueBatch([snapshot(2), payload]));
    assert.equal(f.values.get('hc_outbox'), original);assert.equal(f.calls(), 0);
  }
});

test('invalid retained row shapes and bindings stay untouched and never reach a host', async () => {
  const f = fixture();f.queue.enqueue(snapshot());const valid = f.pending()[0];
  for (const value of ['', JSON.stringify([{ ...valid, extra: true }]), JSON.stringify([{ ...valid, pairing: 'bad' }]),
    JSON.stringify([{ ...valid, endpoint: 'http://remote.test/snapshots' }]),
    JSON.stringify([{ ...valid, payload: { ...snapshot(), heartRate: { current: 'bad' } } }]),
    JSON.stringify([{ ...valid, payload: { ...snapshot(), sleep: { stages: 'bad' } } }])]) {
    f.values.set('hc_outbox', value);
    assert.equal((await f.queue.flush()).accepted, false);
    assert.equal(f.values.get('hc_outbox'), value);assert.equal(f.calls(), 0);
    assert.throws(() => f.queue.enqueue(snapshot(3)), /invalid-phone-queue/);
  }
});

test('canonical JSON input is detached and accessor/toJSON hooks cannot rewrite an accepted reading', () => {
  const f = fixture();const payload = snapshot();
  payload.toJSON = () => snapshot(999);
  assert.throws(() => f.queue.enqueue(payload));assert.equal(f.pending().length, 0);
  let read = false;const accessor = { ...snapshot() };
  Object.defineProperty(accessor, 'heartRate', { enumerable: true, get() { read = true;return { current: 72 }; } });
  assert.throws(() => f.queue.enqueue(accessor));assert.equal(read, false);
  const native = snapshot();f.queue.enqueue(native);native.steps.current = 800;
  assert.equal(f.pending()[0].payload.steps.current, 0);
});

test('validated cache cannot be changed by failed enqueue persistence or a changed stored string', async () => {
  let fail = false;
  const f = fixture({ failWrite: key => key === 'hc_outbox' && fail });
  f.queue.enqueue(snapshot());fail = true;assert.throws(() => f.queue.enqueue(snapshot(2)));
  fail = false;await f.queue.flush();assert.equal(f.pending().length, 0);assert.equal(f.calls(), 1);
  f.queue.enqueue(snapshot(3));const damaged = f.pending();damaged[0].payload.observedAt = 'corrupt';
  const text = JSON.stringify(damaged);f.values.set('hc_outbox', text);
  assert.equal((await f.queue.flush()).accepted, false);assert.equal(f.calls(), 1);assert.equal(f.values.get('hc_outbox'), text);
});

test('semantic duplicate field ordering uses one retained canonical reading', () => {
  const f = fixture();const raw = snapshot();f.queue.enqueue(raw);
  f.queue.enqueue({ sleep: raw.sleep, steps: raw.steps, heartRate: raw.heartRate, observedAt: raw.observedAt, schema: raw.schema });
  assert.equal(f.pending().length, 1);
});

test('already retained duplicate observations remain available until the host acknowledges them', async () => {
  let release;
  const f = fixture({ fetch: request => {
    assert.equal(JSON.parse(request.body).length, 2);
    return new Promise(resolve => { release = resolve; });
  } });
  f.queue.enqueue(snapshot());const rows = f.pending();f.values.set('hc_outbox', JSON.stringify([rows[0], rows[0]]));
  const pending = f.queue.flush();assert.equal(f.pending().length, 2);
  release({ status: 202, body: { accepted: true } });await pending;assert.equal(f.pending().length, 0);
});

test('pairing switch during a request removes only acknowledged old-bound rows and retains the new pairing', async () => {
  let release;const requests = [];
  const f = fixture({ fetch: request => { requests.push(request);return new Promise(resolve => { release = resolve; }); } });
  f.queue.enqueue(snapshot());const pending = f.queue.flush();
  f.values.set('hc_endpoint', 'https://other.test/snapshots');f.values.set('hc_pairing', 'b'.repeat(64));f.queue.enqueue(snapshot(2));
  release({ status: 202, body: { accepted: true } });await pending;
  assert.equal(requests.length, 1);assert.equal(f.pending().length, 1);assert.equal(f.pending()[0].pairing, 'b'.repeat(64));
  assert.equal(f.pending()[0].endpoint, 'https://other.test/snapshots');
});
