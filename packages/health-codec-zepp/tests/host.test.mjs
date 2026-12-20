import test from 'node:test';
import assert from 'node:assert/strict';
import { request as httpRequest } from 'node:http';
import { startGoogleHost } from '../server/google-host.mjs';
import { driveFixture, snapshot } from './drive-fixture.mjs';
import { createPhoneQueue } from '../app/lib/phone-queue.js';
import { driveBatchRows, parseDriveBatch } from '../lib/google-drive.mjs';
import { readWearableSheet, wearableDayTitle } from '../lib/google-sheets.mjs';
import { sheetsFixture } from './sheets-fixture.mjs';
import { DriveError } from '../lib/google-drive.mjs';
import { createEncryptedStateFile } from '../server/state-store.mjs';
import { mkdtemp, rm } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';

async function setup(t, connected = true, googleHealth, options = {}) {
  const fixture = options.fixture ?? driveFixture();
  const sheets = options.sheets ?? sheetsFixture();
  const session = { configured: true, async profile() { return connected ? { sub: 'synthetic' } : null; }, async accessToken() { if (!connected) throw Error('google-sign-in-required');return 'synthetic-google-secret'; }, async begin() { return 'https://accounts.google.com/synthetic'; }, async complete() { options.onComplete?.();connected = true; }, async disconnect() { connected = false; } };
  const host = await startGoogleHost({ port: 0, session, googleHealth, stateKey: options.stateKey, dataDirectory: options.dataDirectory, flushIntervalMs: options.flushIntervalMs,
    rotateAtBatches: options.rotateAtBatches, maxWorkbookCells: options.maxWorkbookCells, request: async input => {
    const override = await options.request?.(input);
    if (override !== undefined) return override;
    if (new URL(input.url).hostname === 'sheets.googleapis.com') return sheets.request(input);
    const result = await fixture.request(input);
    if (input.method === 'POST' && result.data?.mimeType === 'application/vnd.google-apps.spreadsheet') sheets.addBook(result.data.id);
    return result;
  } });
  if (!options.manualClose) t.after(() => host.close());
  const root = await fetch(host.dashboardUrl);const cookie = root.headers.get('set-cookie').split(';')[0];await root.text();
  const status = await (await fetch(host.dashboardUrl + '/api/status', { headers: { cookie } })).json();
  const post = (action, body = {}, override = {}) => fetch(host.dashboardUrl + '/api/' + action, { method: 'POST', headers: { cookie, origin: host.dashboardUrl, 'content-type': 'application/json', 'x-health-codec-csrf': status.csrf, ...override }, body: JSON.stringify(body) });
  return { fixture, sheets, host, cookie, status, post };
}

test('automatic manifest/workbook rotation preserves the original reader link and resumes after durable restart', async t => {
  const dataDirectory = await mkdtemp(join(tmpdir(), 'health-codec-host-rotation-')), stateKey = randomBytes(32);
  let f, reopened;
  try {
    f = await setup(t, true, undefined, { stateKey, dataDirectory, manualClose: true, rotateAtBatches: 1, maxWorkbookCells: 50000 });
    await f.post('dataset');const { id } = await (await f.post('sheets', { enabled: true })).json();
    const push = async n => { await f.host.acceptSnapshots([snapshot(n)]);assert.equal((await f.post('flush')).status, 200); };
    await push(1);assert.equal((await f.post('sheets-sync')).status, 200);
    f.sheets.books.get(id).get('Sheet1').properties.gridProperties.rowCount = 2000;
    await push(2);assert.equal((await f.post('sheets-sync')).status, 200);
    const status = await f.host.status();assert.equal(status.sheets.id, id);assert.equal(status.freshness.received, 2);
    const manifest = await (await f.post('manifest')).json();assert.equal(manifest.batches.length, 1);assert.ok(manifest.previous);
    const settings = await createEncryptedStateFile(join(dataDirectory, 'settings.bin'), stateKey).load();
    assert.equal(settings.workbookParts.length, 2);assert.equal(settings.historyDone.length, 1);
    await f.host.close();reopened = await setup(t, true, undefined, { stateKey, dataDirectory, manualClose: true, fixture: f.fixture, sheets: f.sheets, rotateAtBatches: 1, maxWorkbookCells: 50000 });
    await reopened.host.acceptSnapshots([snapshot(0)]);assert.equal((await reopened.post('flush')).status, 200);
    assert.equal((await reopened.post('sheets-sync')).status, 200);
    const result = await readWearableSheet({ spreadsheet: id, provider: 'zepp-os', metric: 'steps', getAccessToken: () => 'synthetic', request: f.sheets.request,
      fromTimeMs: 1700000000000, toTimeMs: 1700000060000 });
    assert.equal(result.matches, 3);assert.equal(result.rows.length, 3);assert.equal(new Set(result.rows.map(row => row.id)).size, 3);
    assert.equal((await reopened.host.status()).freshness.received, 3);
  } finally {
    await f?.host.close();await reopened?.host.close();const target = resolve(dataDirectory);
    assert.equal(dirname(target), resolve(tmpdir()));assert.ok(basename(target).startsWith('health-codec-host-rotation-'));await rm(target, { recursive: true, force: true });
  }
});

test('uncertain prepared commit settles before rotating its manifest page', async t => {
  const f = await setup(t, true, undefined, { rotateAtBatches: 1 });await f.post('dataset');
  await f.host.acceptSnapshots([snapshot(1)]);f.fixture.state.failIndexOnce = true;
  assert.equal((await f.post('flush')).status, 400);
  assert.equal((await f.host.status()).pending.retryPrepared, true);
  assert.equal((await f.post('flush')).status, 200);
  const root = await (await f.post('manifest')).json();assert.equal(root.batches.length, 1);assert.equal(root.previous, undefined);
});

test('transient Google startup outage retains a reconnect deadline; explicit disconnect cancels it', async t => {
  let failing = true;
  const f = await setup(t, true, undefined, { request: async input => { if (failing && input.url.includes('/drive/v3/about')) throw new DriveError('temporary', 503); } });
  let status = await f.host.status();assert.equal(status.connected, false);assert.equal(status.connection.state, 'retrying');assert.ok(status.connection.dueAtMs > Date.now());
  failing = false;assert.equal((await f.post('reconnect')).status, 200);assert.equal((await f.host.status()).connected, true);
  await f.post('disconnect');status = await f.host.status();assert.equal(status.connected, false);assert.equal(status.connection.state, 'paused');assert.equal(status.connection.dueAtMs, undefined);
});

for (const callback of ['/oauth/callback', '/oauth/google-health/callback']) test('contended ' + callback + ' preserves the paired connection and can retry after the upload settles', async t => {
  let release, entered, completing = 0;
  const gate = new Promise(resolve => { release = resolve; }), uploading = new Promise(resolve => { entered = resolve; });
  const f = await setup(t, true, { publisher: { async sync() { return { rows: 0 }; } }, async complete() { completing++; } }, { onComplete: () => { completing++; }, request: async input => {
    if (new URL(input.url).pathname === '/upload/drive/v3/files' && input.body.includes('"healthCodecHash"')) { entered();await gate; }
  } });
  await f.post('dataset');
  await fetch(f.host.url, { method: 'POST', headers: { authorization: 'Bearer ' + f.host.token, 'content-type': 'application/json' }, body: JSON.stringify(snapshot()) });
  const flushing = f.post('flush');
  try {
    await uploading;
    const response = await fetch(f.host.dashboardUrl + callback + '?code=synthetic&state=synthetic', { headers: { cookie: f.cookie }, redirect: 'manual' });
    assert.equal(response.status, 409);assert.equal((await response.json()).error, 'busy');assert.equal(completing, 0);
    const status = await (await fetch(f.host.dashboardUrl + '/api/status', { headers: { cookie: f.cookie } })).json();
    assert.equal(status.connected, true);assert.equal(status.drive.state, 'running');assert.equal(status.googleHealth.error, '');
  } finally { release();await flushing; }
  assert.equal((await (await f.post('manifest')).json()).batches.length, 1);
  const retry = await fetch(f.host.dashboardUrl + callback + '?code=synthetic&state=synthetic', { headers: { cookie: f.cookie }, redirect: 'manual' });
  assert.equal(retry.status, 303);assert.equal(completing, 1);
});

test('failed listener startup aborts the already-bound archive before returning the listen error', async t => {
  const f = await setup(t);const signals = [];
  await assert.rejects(startGoogleHost({ port: Number(new URL(f.host.url).port),
    session: { configured: true, profile: () => ({ sub: 'synthetic' }), accessToken: () => 'token' },
    request: async input => { signals.push(input.signal);return f.fixture.request(input); },
  }), { code: 'EADDRINUSE' });
  assert.ok(signals.length);assert.ok(signals.every(signal => signal?.aborted));
});

test('shutdown drains a scheduled upload and restart resumes the exact retained immutable plan', async t => {
  const dataDirectory = await mkdtemp(join(tmpdir(), 'health-codec-host-shutdown-')), stateKey = randomBytes(32);
  let f, reopened, release, entered, uploadSignal;
  const gate = new Promise(resolve => { release = resolve; }), uploading = new Promise(resolve => { entered = resolve; });
  try {
    f = await setup(t, true, undefined, { stateKey, dataDirectory, manualClose: true, flushIntervalMs: 100, request: async input => {
      if (new URL(input.url).pathname === '/upload/drive/v3/files' && input.body.includes('"healthCodecHash"')) { uploadSignal = input.signal;entered();await gate; }
    } });
    await f.post('dataset');
    await fetch(f.host.url, { method: 'POST', headers: { authorization: 'Bearer ' + f.host.token, 'content-type': 'application/json' }, body: JSON.stringify(snapshot()) });
    await uploading;
    let settled = false;
    const closing = f.host.close().then(() => { settled = true; });
    try {
      await new Promise(resolve => setImmediate(resolve));
      assert.equal(settled, false);assert.equal(uploadSignal?.aborted, true);
    } finally { release();await closing; }
    await f.host.close(); // Shutdown is idempotent.
    const store = createEncryptedStateFile(join(dataDirectory, 'outbox.bin'), stateKey), retained = await store.load();
    assert.equal(retained.pending.length, 1);assert.ok(retained.prepared);
    reopened = await setup(t, true, undefined, { fixture: f.fixture, sheets: f.sheets, stateKey, dataDirectory, manualClose: true });
    assert.equal((await reopened.post('flush')).status, 200);
    const manifest = await (await reopened.post('manifest')).json();
    assert.equal(manifest.batches.length, 1);assert.equal(manifest.batches[0].fileId, retained.prepared.batch.fileId);
    assert.equal(manifest.batches[0].sha256, retained.prepared.batch.sha256);
    const restored = await store.load();assert.equal(restored.pending.length, 0);assert.equal(restored.prepared, null);
  } finally {
    release();
    try { if (f) await f.host.close();if (reopened) await reopened.host.close(); }
    finally { const target = resolve(dataDirectory);assert.equal(dirname(target), resolve(tmpdir()));assert.ok(basename(target).startsWith('health-codec-host-shutdown-'));await rm(target, { recursive: true, force: true }); }
  }
});

test('damaged durable queue metadata reports an integrity error, remains retained, and resumes after explicit repair', async t => {
  const dataDirectory = await mkdtemp(join(tmpdir(), 'health-codec-host-recovery-')), stateKey = randomBytes(32);
  let f;
  try {
    f = await setup(t, true, undefined, { stateKey, dataDirectory, manualClose: true });await f.post('dataset');
    await fetch(f.host.url, { method: 'POST', headers: { authorization: 'Bearer ' + f.host.token, 'content-type': 'application/json' }, body: JSON.stringify(snapshot()) });
    const store = createEncryptedStateFile(join(dataDirectory, 'outbox.bin'), stateKey), original = await store.load();
    const damaged = structuredClone(original);damaged.pending[0].id = 'invalid';await store.save(damaged);
    const calls = f.fixture.calls.length;
    const getStatus = async () => (await fetch(f.host.dashboardUrl + '/api/status', { headers: { cookie: f.cookie } })).json();
    assert.deepEqual((await getStatus()).pending, { error: 'invalid-queue-state' });assert.equal(f.fixture.calls.length, calls);
    const failed = await f.post('flush');assert.equal((await failed.json()).error, 'invalid-queue-state');
    const status = await getStatus();assert.equal(status.drive.state, 'blocked');assert.equal(status.drive.code, 'invalid-queue-state');
    assert.equal(status.drive.dueAtMs, undefined);assert.deepEqual(await store.load(), damaged);assert.equal(f.fixture.calls.length, calls);
    await store.save(original);assert.equal((await f.post('flush')).status, 200);
    assert.equal((await getStatus()).pending.pending, 0);assert.equal((await getStatus()).drive.state, 'idle');
  } finally {
    try { if (f) await f.host.close(); }
    finally { const target = resolve(dataDirectory);assert.equal(dirname(target), resolve(tmpdir()));assert.ok(basename(target).startsWith('health-codec-host-recovery-'));await rm(target, { recursive: true, force: true }); }
  }
});

test('manual Drive quota waits schedule recovery and block repeated HTTP flushes while accepting new queued samples', async t => {
  let blocked = false, calls = 0;
  const { host, cookie, post } = await setup(t, true, undefined, { request: async () => {
    if (blocked) { calls++;throw new DriveError('quota', 429, 180000); }
  } });
  await post('dataset');
  const ingest = data => fetch(host.url, { method: 'POST', headers: { authorization: 'Bearer ' + host.token, 'content-type': 'application/json' }, body: JSON.stringify(data) });
  assert.equal((await ingest(snapshot())).status, 202);blocked = true;
  const first = await post('flush');assert.equal(first.status, 400);assert.equal((await first.json()).error, 'quota');
  const before = await (await fetch(host.dashboardUrl + '/api/status', { headers: { cookie } })).json();
  assert.equal(before.drive.state, 'retrying');assert.equal(before.drive.failures, 1);assert.equal(before.pending.pending, 1);
  assert.ok(before.drive.dueAtMs > Date.now() + 170000);
  const repeated = await post('flush'), body = await repeated.json();
  assert.equal(body.error, 'quota');assert.ok(body.retryAfterMs > 170000);assert.equal(calls, 1);
  assert.ok(Number(repeated.headers.get('retry-after')) >= 170);
  assert.equal((await ingest(snapshot(2))).status, 202);
  const after = await (await fetch(host.dashboardUrl + '/api/status', { headers: { cookie } })).json();
  assert.equal(after.pending.pending, 2);assert.equal(after.drive.dueAtMs, before.drive.dueAtMs);assert.equal(calls, 1);
});

test('manual Sheets failure schedules automatic retry and explicit non-quota recovery cancels the stale deadline', async t => {
  let blocked = false;
  const { host, cookie, post } = await setup(t, true, undefined, { request: async input => {
    if (blocked && new URL(input.url).hostname === 'sheets.googleapis.com') throw new DriveError('temporary', 503);
  } });
  await post('dataset');await post('sheets', { enabled: true });assert.equal((await post('sheets-sync')).status, 200);
  blocked = true;assert.equal((await post('sheets-sync')).status, 400);
  let status = await (await fetch(host.dashboardUrl + '/api/status', { headers: { cookie } })).json();
  assert.equal(status.sheets.retry.state, 'retrying');assert.equal(status.sheets.error, 'temporary');assert.ok(status.sheets.retry.dueAtMs > Date.now() + 50000);
  blocked = false;assert.equal((await post('sheets-sync')).status, 200);
  status = await (await fetch(host.dashboardUrl + '/api/status', { headers: { cookie } })).json();
  assert.equal(status.sheets.retry.state, 'idle');assert.equal(status.sheets.retry.dueAtMs, undefined);assert.equal(status.sheets.error, '');
});

test('damaged Sheets data blocks publishing until an explicit repair and retry, preserving Drive uploads', async t => {
  const { host, sheets, cookie, post } = await setup(t);
  await post('dataset');await post('sheets', { enabled: true });
  const ingest = data => fetch(host.url, { method: 'POST', headers: { authorization: 'Bearer ' + host.token, 'content-type': 'application/json' }, body: JSON.stringify(data) });
  await ingest(snapshot());await post('flush');
  assert.equal((await post('sheets-sync')).status, 200);
  const book = [...sheets.books.values()][0], day = book.get(wearableDayTitle(snapshot().observedAt));
  const original = day.rows[0][0];day.rows[0][0] = 'edited';
  await ingest(snapshot(2));assert.equal((await post('flush')).status, 200);
  const before = structuredClone([...book]);
  const failed = await post('sheets-sync');assert.equal(failed.status, 400);
  assert.equal((await failed.json()).error, 'invalid-wearable-sheet');
  const status = await (await fetch(host.dashboardUrl + '/api/status', { headers: { cookie } })).json();
  assert.equal(status.sheets.retry.state, 'blocked');assert.equal(status.sheets.error, 'invalid-wearable-sheet');
  assert.equal(status.sheets.retry.dueAtMs, undefined);assert.deepEqual([...book], before);
  day.rows[0][0] = original;
  assert.equal((await post('sheets-sync')).status, 200);assert.equal(day.rows.length, 7);
});

test('Google Health publishing quota waits survive pause/enable without blocking independent Drive uploads', async t => {
  let calls = 0;
  const { host, cookie, post } = await setup(t, true, { publisher: { async sync() { calls++;throw new DriveError('quota', 429, 180000); } } });
  await post('google-health-sheets', { enabled: true });assert.equal((await post('google-health-sync')).status, 400);
  const first = await (await fetch(host.dashboardUrl + '/api/status', { headers: { cookie } })).json();
  assert.equal(first.googleHealth.retry.state, 'retrying');assert.equal(calls, 1);
  await post('google-health-sheets', { enabled: false });await post('google-health-sheets', { enabled: true });
  const retry = await post('google-health-sync');assert.equal((await retry.json()).error, 'quota');assert.equal(calls, 1);
  await post('dataset');
  assert.equal((await fetch(host.url, { method: 'POST', headers: { authorization: 'Bearer ' + host.token, 'content-type': 'application/json' }, body: JSON.stringify(snapshot()) })).status, 202);
  assert.equal((await post('flush')).status, 200);
  const status = await (await fetch(host.dashboardUrl + '/api/status', { headers: { cookie } })).json();
  assert.equal(status.pending.pending, 0);assert.equal(status.drive.state, 'idle');
  assert.equal(status.googleHealth.retry.dueAtMs, first.googleHealth.retry.dueAtMs);
});

test('OAuth callback reconnect restores a pending Drive outbox schedule without requiring another sensor upload', async t => {
  const { host, cookie, post } = await setup(t);await post('dataset');
  await fetch(host.url, { method: 'POST', headers: { authorization: 'Bearer ' + host.token, 'content-type': 'application/json' }, body: JSON.stringify(snapshot()) });
  await post('disconnect');
  const callback = await fetch(host.dashboardUrl + '/oauth/callback?code=synthetic&state=synthetic', { headers: { cookie }, redirect: 'manual' });
  assert.equal(callback.status, 303);
  const status = await (await fetch(host.dashboardUrl + '/api/status', { headers: { cookie } })).json();
  assert.equal(status.connected, true);assert.equal(status.pending.pending, 1);assert.equal(status.drive.state, 'scheduled');
  assert.ok(status.drive.dueAtMs >= Date.now());assert.equal((await post('flush')).status, 200);
});
test('Google Health uses its own workbook, starts on consent and pauses when sharing changes', async t => {
  const calls = [];
  const { fixture, post } = await setup(t, true, { publisher: { async sync({ spreadsheet }) { calls.push(spreadsheet);return { rows: 0 }; } } });
  assert.equal((await post('google-health-sync')).status, 400);
  const { id } = await (await post('google-health-sheets', { enabled: true })).json();
  assert.equal(fixture.files.get(id).metadata.parents, undefined);
  assert.equal((await post('google-health-sync')).status, 200);
  fixture.permissions.get(id).push({ type: 'anyone', role: 'reader' });
  const shared = await post('google-health-sync');
  assert.equal((await shared.json()).error, 'google-health-spreadsheet-shared');
  assert.deepEqual(calls, [id]);
  assert.equal((await post('google-health-sheets', { enabled: false })).status, 200);
});
test('Google Health host status exposes polling diagnostics without credentials or provider identities', async t => {
  let accountState = 'active';
  const { host, cookie, status } = await setup(t, true, {
    publisher: { async sync() { return { rows: 0 }; } },
    async status() {
      return { connected: accountState === 'active', accountState, providerUserId: 'private-subject', metrics: ['steps', 'nutrition-log'], acquisition: [
        { metric: 'steps', state: 'retrying', dueAtMs: 1794500000000, code: 'rate-limited', raw: 'fixture-secret' },
        { metric: 'nutrition-log', state: 'missing-grant', code: 'fixture-private-error' },
        { metric: 'not-configured', state: 'scheduled' },
      ] };
    },
  });
  assert.deepEqual(status.googleHealth.acquisition, [
    { metric: 'steps', state: 'retrying', dueAtMs: 1794500000000, code: 'rate-limited' },
    { metric: 'nutrition-log', state: 'missing-grant' },
  ]);
  assert.doesNotMatch(JSON.stringify(status), /private-subject|fixture-secret|fixture-private-error/);
  accountState = 'reauthorization-required';
  const response = await fetch(host.dashboardUrl + '/api/status', { headers: { cookie } });
  const health = (await response.json()).googleHealth;
  assert.equal(health.connected, false);
  assert.equal(health.accountState, 'reauthorization-required');
});
test('Sheets sync resumes after a committed request loses its reply, includes late readings and preserves provenance', async t => {
  const { host, fixture, sheets, post } = await setup(t);
  const dataset = await (await post('dataset')).json();
  const { id } = await (await post('sheets', { enabled: true })).json();
  assert.equal(fixture.files.get(id).metadata.parents[0], dataset.folderId);
  const write = async data => {
    const response = await fetch(host.url, { method: 'POST', headers: { authorization: 'Bearer ' + host.token, 'content-type': 'application/json' }, body: JSON.stringify(data) });
    assert.equal(response.status, 202);
    assert.equal((await post('flush')).status, 200);
  };
  const day = Date.UTC(2026, 10, 12);
  const device = { sourceCode: 7930112 };
  await write({ schema: snapshot().schema, observedAt: day + 99000, capture: 'foreground-live', device,
    heartRate: { samples: [{ observedAt: day + 98000, bpm: 71 }] } });
  sheets.loseNextWriteReply(body => body.data.some(entry => entry.range.startsWith("'Readings ")));
  assert.equal((await post('sheets-sync')).status, 400);
  assert.equal((await (await post('sheets-sync')).json()).rows, 0);
  await write({ schema: snapshot().schema, observedAt: day + 99999, capture: 'foreground-live', device,
    location: { samples: [[day + 3000, 0, -122]], dropped: 0 }, steps: { updates: [{ observedAt: day + 5000, current: 0 }] } });
  assert.equal((await (await post('sheets-sync')).json()).rows, 2);
  assert.equal((await (await post('sheets-sync')).json()).rows, 0);
  const read = options => readWearableSheet({ spreadsheet: id, fromTimeMs: day, toTimeMs: day + 100000,
    getAccessToken: () => 'synthetic-reader', request: sheets.request, ...options });
  const results = await read();
  assert.deepEqual(results.rows.map(row => [row.metric, row.observedAt]), [['heartRate', day + 98000], ['steps', day + 5000], ['location', day + 3000]]);
  assert.ok(results.rows.every(row => row.provider === 'zepp-os' && row.deviceType === 'watch' && row.deviceModel === 'Amazfit GTR 4'));
  assert.equal(results.rows[1].value, 0);
  assert.equal(results.rows[2].latitude, 0);
  assert.equal(results.rows[2].value, undefined);
  assert.equal((await read({ metric: 'steps', provider: 'zepp-os' })).matches, 1);
  assert.equal((await read({ fromTimeMs: day + 4000, toTimeMs: day + 98000 })).matches, 1);
  assert.equal(sheets.books.get(id).get('Health Codec sync').properties.hidden, true);
  assert.equal((await post('sheets', { enabled: false })).status, 200);
});
test('dashboard protects commands with browser session, origin and CSRF; secrets stay server-side', async t => {
  const { host, post, status } = await setup(t);
  assert.equal(status.connected, true);assert.equal(JSON.stringify(status).includes('synthetic-google-secret'), false);assert.equal(JSON.stringify(status).includes(host.token), false);
  assert.equal((await (await post('login')).json()).url, 'https://accounts.google.com/synthetic');
  assert.equal((await fetch(host.dashboardUrl + '/api/status')).status, 403);
  assert.equal((await post('dataset', {}, { origin: 'https://attacker.test' })).status, 403);
  assert.equal((await post('dataset', {}, { 'x-health-codec-csrf': 'wrong' })).status, 403);
  assert.equal((await post('dataset', {}, { cookie: '' })).status, 403);
});
test('pairing token grants ingest only, and acknowledgement precedes Drive flush', async t => {
  const { host, fixture, post } = await setup(t);await post('dataset');
  assert.equal((await fetch(host.dashboardUrl + '/api/public', { method: 'POST', headers: { authorization: `Bearer ${host.token}`, 'content-type': 'application/json' }, body: '{"enabled":true}' })).status, 403);
  const response = await fetch(host.url, { method: 'POST', headers: { authorization: `Bearer ${host.token}`, 'content-type': 'application/json' }, body: JSON.stringify(snapshot()) });
  assert.equal(response.status, 202);assert.equal((await response.json()).storage, 'queued');assert.equal(fixture.files.size, 2);
  const flushed = await (await post('flush')).json();assert.equal(flushed.uploaded, 1);assert.equal(fixture.files.size, 3);
  assert.equal((await (await post('manifest')).json()).batches.length, 1);
});
test('one phone request preserves the ordered heart-rate batch and optional sensors through Drive', async t => {
  const { host, fixture, post } = await setup(t);
  await post('dataset');
  const state = new Map();
  let uploads = 0;
  const phone = createPhoneQueue({
    storage: { getItem: key => state.get(key), setItem: (key, value) => state.set(key, value) },
    fallback: host,
    async fetch({ url, method, headers, body }) {
      uploads++;
      const response = await fetch(url, { method, headers, body });
      return { status: response.status, body: await response.json() };
    },
  });
  const heartRate = { current: 71, samples: [{ observedAt: 1, bpm: 0 }, { observedAt: 2, bpm: 71 }], dropped: 4 };
  phone.enqueue({ ...snapshot(), capture: 'foreground-live', heartRate, bloodOxygen: { value: 0, time: 18, retCode: 2 } });
  assert.equal((await phone.flush()).storage, 'queued');
  assert.equal(uploads, 1);
  assert.equal((await (await post('flush')).json()).uploaded, 1);
  const [descriptor] = (await (await post('manifest')).json()).batches;
  const file = fixture.files.get(descriptor.fileId);
  const batch = await parseDriveBatch(file.text, descriptor.sha256);
  assert.deepEqual(batch.records[0].data.heartRate, heartRate);
  assert.deepEqual(batch.records[0].data.bloodOxygen, { value: 0, time: 18, retCode: 2 });
  assert.equal(batch.records[0].summary.heartRate.sampleCount, 2);
  assert.equal(batch.records[0].summary.heartRate.samples, undefined);
});
test('phone batches sparse fragments in one request and projects stable rows from verified Drive data', async t => {
  const { host, fixture, post } = await setup(t); await post('dataset');
  const state = new Map();
  let uploads = 0;
  const phone = createPhoneQueue({
    storage: { getItem: key => state.get(key), setItem: (key, value) => state.set(key, value) }, fallback: host,
    async fetch({ url, method, headers, body }) {
      uploads++;
      assert.equal(JSON.parse(body).length, 2);
      const response = await fetch(url, { method, headers, body });
      return { status: response.status, body: await response.json() };
    },
  });
  const { schema, observedAt } = snapshot();
  const base = { schema, observedAt, capture: 'foreground-live' };
  const motion = { ...base, part: 0, accelerometer: { samples: [[20, 0, 1, 2], [20, 0, 1, 2]], dropped: 2 } };
  const gps = { ...base, part: 1, location: { samples: [[10, 0, -122]], dropped: 0 }, steps: { updates: [{ observedAt: 15, current: 0 }] } };
  const bad = await fetch(host.url, { method: 'POST', headers: { authorization: `Bearer ${host.token}`, 'content-type': 'application/json' },
    body: JSON.stringify([motion, { ...gps, capture: 'background-passive' }]) });
  assert.equal(bad.status, 400);
  assert.equal(host.size(), 0);
  assert.equal((await (await post('flush')).json()).uploaded, 0);
  phone.enqueueBatch([motion, gps]); phone.enqueueBatch([motion, gps]);
  assert.equal((await phone.flush()).storage, 'queued'); assert.equal(uploads, 1);
  assert.equal((await (await post('flush')).json()).uploaded, 2);
  const [descriptor] = (await (await post('manifest')).json()).batches;
  const batch = await parseDriveBatch(fixture.files.get(descriptor.fileId).text, descriptor.sha256);
  const rows = driveBatchRows(batch);
  assert.deepEqual(rows.map(row => row.observedAt), [10, 15, 20, 20, observedAt]);
  assert.deepEqual(rows.map(row => row.metric), ['location', 'steps', 'accelerometer', 'accelerometer', 'accelerometer']);
  assert.equal(rows[0].latitude, 0);
  assert.equal(rows[1].nativeJson, '{"current":0}');
  assert.equal(rows[2].x, 0);
  assert.equal(rows.at(-1).dropped, 2);
  assert.equal(new Set(rows.map(row => row.id)).size, rows.length);
  assert.deepEqual(driveBatchRows(batch), rows);
});

test('sharing requires an explicit authenticated action; disconnect stops acceptance without removing owner files', async t => {
  const { host, fixture, post } = await setup(t);const dataset = await (await post('dataset')).json();
  await post('dataset');assert.equal(fixture.files.size, 2);assert.equal(fixture.permissions.get(dataset.folderId).length, 1);
  await post('share', { email: 'support@example.test', role: 'reader' });await post('public', { enabled: true });
  assert.equal(fixture.permissions.get(dataset.folderId).length, 3);
  await post('disconnect');
  assert.equal((await fetch(host.url, { method: 'POST', headers: { authorization: `Bearer ${host.token}`, 'content-type': 'application/json' }, body: JSON.stringify(snapshot()) })).status, 400);
  assert.equal(fixture.files.size, 2);assert.equal(fixture.permissions.get(dataset.folderId).length, 3);
});
test('ingest refuses wrong tokens, browser origins and oversized bodies', async t => {
  const { host, post } = await setup(t);await post('dataset');
  const send = (body, extra = {}) => fetch(host.url, { method: 'POST', headers: { authorization: `Bearer ${host.token}`, 'content-type': 'application/json', ...extra }, body });
  assert.equal((await send('{}', { authorization: 'Bearer bad' })).status, 401);
  assert.equal((await send('{}', { origin: 'https://attacker.test' })).status, 403);
  assert.equal((await send('x'.repeat(132000))).status, 413);
});
test('loopback host rejects DNS rebinding Host headers', async t => {
  const { host } = await setup(t);
  const status = await new Promise((resolve, reject) => { const request = httpRequest(host.dashboardUrl, { headers: { host: 'attacker.test' } }, response => { response.resume();resolve(response.statusCode); });request.on('error', reject);request.end(); });
  assert.equal(status, 403);
});
