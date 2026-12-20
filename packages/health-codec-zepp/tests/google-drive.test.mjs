import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, dirname, basename } from 'node:path';
import { randomBytes } from 'node:crypto';
import { createGoogleDriveArchive, createDriveFetchRequest, parseDriveBatch, readPublicDriveFile, readGoogleDriveFile, validateManifest } from '../lib/google-drive.mjs';
import { validateSnapshot, selectSnapshot, canonicalJson, sha256 } from '../lib/data.mjs';
import { createSensorDriveQueue } from '../lib/queue.mjs';
import { createMemoryState, createEncryptedStateFile } from '../server/state-store.mjs';
import { createPhoneQueue } from '../app/lib/phone-queue.js';
import { driveFixture, snapshot } from './drive-fixture.mjs';

test('snapshot selection removes unselected metrics including raw; zeros and native sleep units survive', () => {
  const data = selectSnapshot(snapshot(), ['steps']);assert.deepEqual(data.steps, { current: 0, target: 5000 });assert.equal(data.heartRate, undefined);assert.equal(data.sleep, undefined);
  assert.equal(validateSnapshot(snapshot()).heartRate.current, 0);
  assert.throws(() => validateSnapshot({ ...snapshot(), profile: { email: 'private' } }));
  assert.throws(() => validateSnapshot({ ...snapshot(), heartRate: { access_token: 'secret' } }));
  assert.throws(() => validateSnapshot({ ...snapshot(), heartRate: { current: NaN } }));
  assert.throws(() => selectSnapshot(snapshot(), []));
});
test('portable JSON canonicalization rejects accessors and bounds depth', () => {
  const input = {};Object.defineProperty(input, 'token', { enumerable: true, get() { throw Error('must-not-run'); } });
  assert.throws(() => canonicalJson(input), /invalid-json/);
  assert.equal(canonicalJson({ b: 1, a: null }), '{"a":null,"b":1}');
});
test('dataset creation uses preallocated IDs and preserves existing dataset on retry', async () => {
  const f = driveFixture(), plan = await f.archive.prepareDataset();await f.archive.createDataset(plan);await f.archive.createDataset(plan);
  assert.equal(f.files.size, 2);assert.equal((await f.archive.getManifest(plan)).batches.length, 0);
  const acl = f.permissions.get(plan.folderId);assert.equal(acl.length, 1);assert.equal(acl[0].role, 'owner');
});
test('batches have stable record IDs, exact native payloads, hashes and separate receipt times', async () => {
  const f = driveFixture(), dataset = await f.dataset();
  const batch = await f.archive.prepareBatch(dataset, [snapshot(), snapshot(2)], { deviceId: 'watch-1', receivedAt: [10, 20] });
  const decoded = await parseDriveBatch(batch.text, batch.sha256);
  assert.deepEqual(decoded.records.map(row => row.receivedAt), [10, 20]);assert.deepEqual(decoded.records[0].data, validateSnapshot(snapshot()));
  assert.equal(decoded.records[0].summary.sleep.totalMinutes, 420);
  const descriptor = await f.archive.commitBatch(dataset, batch);assert.equal(descriptor.count, 2);assert.equal(descriptor.resourceKey, 'resource-key');
  assert.equal((await f.archive.getManifest(dataset)).batches.length, 1);
  await f.archive.commitBatch(dataset, batch);assert.equal(f.files.size, 3);
  await assert.rejects(parseDriveBatch(batch.text + ' ', batch.sha256), /batch-hash-mismatch/);
});
test('immutable upload and manifest ambiguity recover through the same saved batch IDs', async () => {
  for (const failure of ['failUploadOnce', 'failIndexOnce']) {
    const f = driveFixture(), dataset = await f.dataset(), batch = await f.archive.prepareBatch(dataset, [snapshot()], { deviceId: 'watch-1' });
    f.state[failure] = true;await assert.rejects(f.archive.commitBatch(dataset, batch));
    await f.archive.commitBatch(dataset, batch);assert.equal(f.files.size, 3);assert.equal((await f.archive.getManifest(dataset)).batches.length, 1);
  }
});
test('wrong account, tampered binding and descriptor changes fail before file upload', async () => {
  const f = driveFixture(), dataset = await f.dataset(), batch = await f.archive.prepareBatch(dataset, [snapshot()], { deviceId: 'watch-1' });
  await assert.rejects(f.archive.commitBatch(dataset, { ...batch, count: 9 }), /batch-mismatch/);
  f.state.owner = 'other';await assert.rejects(f.archive.commitBatch(dataset, batch), /owner-mismatch/);assert.equal(f.files.size, 2);
});
test('named ACLs upsert without duplicates; public reader is opt-in; revocation preserves owner/named roles', async () => {
  const f = driveFixture(), dataset = await f.dataset();
  await f.archive.shareWith(dataset, { email: 'reader@example.test' });await f.archive.shareWith(dataset, { email: 'reader@example.test', role: 'writer' });
  assert.equal(f.permissions.get(dataset.folderId).length, 2);
  await f.archive.setPublic(dataset, true);await f.archive.setPublic(dataset, true);
  assert.equal(f.permissions.get(dataset.folderId).filter(row => row.type === 'anyone').length, 1);
  assert.equal(f.permissions.get(dataset.folderId).find(row => row.type === 'anyone').allowFileDiscovery, false);
  await f.archive.setPublic(dataset, false);assert.equal(f.permissions.get(dataset.folderId).length, 2);
  await assert.rejects(f.archive.revokeRecipient(dataset, 'owner-1'), /permission-not-removable/);
});
test('public reads contain no OAuth header; signed-in reads use recipient credentials and resource keys', async () => {
  const calls = [], request = async input => { calls.push(input);return { data: '{}' }; };
  await readPublicDriveFile({ fileId: 'public-id', apiKey: 'synthetic-key', resourceKey: 'rk', request });
  assert.equal(calls[0].headers.authorization, undefined);assert.equal(calls[0].headers['X-Goog-Drive-Resource-Keys'], 'public-id/rk');
  await readGoogleDriveFile({ fileId: 'shared-id', accessToken: 'recipient-token', request });assert.equal(calls[1].headers.authorization, 'Bearer recipient-token');
  await assert.rejects(readPublicDriveFile({ fileId: '../bad', apiKey: 'x', request }));
});
test('queue commits exact prepared IDs across persistence/restart and retains work on quota failures', async () => {
  const f = driveFixture(), dataset = await f.dataset(), store = createMemoryState();
  const queue = createSensorDriveQueue({ archive: f.archive, dataset, deviceId: 'watch-1', store });
  await queue.enqueue(snapshot());assert.equal((await queue.enqueue(snapshot())).duplicate, true);
  f.state.failUploadOnce = true;await assert.rejects(queue.flush());const before = await store.load();assert.ok(before.prepared);
  const recovered = createSensorDriveQueue({ archive: f.archive, dataset, deviceId: 'watch-1', store });await recovered.flush();
  assert.equal((await recovered.status()).pending, 0);assert.equal(f.files.size, 3);
});
test('queue refuses capacity overflow and cannot be restored under another owner dataset/device', async () => {
  const f = driveFixture(), dataset = await f.dataset(), store = createMemoryState();
  const queue = createSensorDriveQueue({ archive: f.archive, dataset, deviceId: 'watch-1', store, maxPending: 1 });
  await queue.enqueue(snapshot());await assert.rejects(queue.enqueue(snapshot(2)), /queue-full/);
  const wrong = createSensorDriveQueue({ archive: f.archive, dataset, deviceId: 'watch-2', store });await assert.rejects(wrong.status(), /queue-binding-mismatch/);
});
test('dense foreground windows drain over multiple Drive files without losing accepted fragments', async () => {
  const f = driveFixture(), dataset = await f.dataset(), store = createMemoryState();
  const queue = createSensorDriveQueue({ archive: f.archive, dataset, deviceId: 'watch-1', store });
  const { schema, observedAt } = snapshot();
  const samples = Array.from({ length: 256 }, (_, index) => [observedAt + index, 0, 1, 2]);
  const fragments = Array.from({ length: 32 }, (_, part) => ({ schema, observedAt, part, capture: 'foreground-live',
    accelerometer: { samples, dropped: 0 },
  }));
  assert.equal((await queue.enqueueBatch(fragments)).pending, 32);
  const first = await queue.flush();
  assert.ok(first.uploaded > 0 && first.pending > 0);
  const second = await queue.flush();
  assert.equal(first.uploaded + second.uploaded, 32);
  assert.equal(second.pending, 0);
  const { batches } = await f.archive.getManifest(dataset);
  const records = await Promise.all(batches.map(descriptor => parseDriveBatch(f.files.get(descriptor.fileId).text, descriptor.sha256)));
  assert.deepEqual(records.flatMap(batch => batch.records.map(record => record.data.part)), fragments.map(fragment => fragment.part));
});
test('encrypted state is authenticated, atomic, bounded and does not contain plaintext tokens or samples', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'health-codec-zepp-'));
  try {
    const path = join(dir, 'state.bin'), key = randomBytes(32), store = createEncryptedStateFile(path, key);
    await store.save({ refresh_token: 'synthetic-secret', sample: snapshot() });
    assert.equal((await store.load()).refresh_token, 'synthetic-secret');assert.ok(!(await readFile(path)).includes(Buffer.from('synthetic-secret')));
    await assert.rejects(createEncryptedStateFile(path, randomBytes(32)).load(), /state-unavailable/);
  } finally { const target = resolve(dir);assert.equal(dirname(target), resolve(tmpdir()));assert.ok(basename(target).startsWith('health-codec-zepp-'));await rm(target, { recursive: true, force: true }); }
});
test('fetch transport pins Google origins, rejects redirects, bounds bodies and sanitizes quota errors', async () => {
  let options;
  const request = createDriveFetchRequest({ maxBytes: 1000, fetch: async (_url, input) => { options = input;return new Response(JSON.stringify({ error: { errors: [{ reason: 'userRateLimitExceeded' }], message: 'must-never-escape' } }), { status: 403, headers: { 'retry-after': '60' } }); } });
  await assert.rejects(request({ url: 'https://www.googleapis.com/drive/v3/about' }), error => error.code === 'quota' && error.retryAfterMs === 60000 && !error.message.includes('must-never'));
  assert.equal(options.redirect, 'error');assert.equal(options.credentials, 'omit');
  await assert.rejects(request({ url: 'https://attacker.test/drive/v3/about' }), /invalid-google-origin/);
  const bounded = createDriveFetchRequest({ maxBytes: 5, fetch: async () => new Response('way too large') });await assert.rejects(bounded({ url: 'https://www.googleapis.com/drive/v3/about' }), /response-limit/);
  const unavailable = createDriveFetchRequest({ fetch: async () => { throw Error('network response with a secret'); } });
  await assert.rejects(unavailable({ url: 'https://www.googleapis.com/drive/v3/about' }), error => error.code === 'temporary' && !error.message.includes('secret'));
});
test('closed archive fences delayed requests', async () => {
  let release;
  const archive = createGoogleDriveArchive({ expectedPermissionId: 'owner-1', getAccessToken: async () => 'synthetic', request: () => new Promise(resolve => { release = resolve; }) });
  const pending = archive.getAccount();await new Promise(resolve => setTimeout(resolve, 0));archive.close();release({ data: { user: { permissionId: 'owner-1' } } });
  await assert.rejects(pending, /closed/);
});

test('closing an archive aborts its transport and prevents additional requests', async () => {
  let entered, signal, calls = 0;
  const started = new Promise(resolve => { entered = resolve; });
  const request = createDriveFetchRequest({ fetch: async (_url, options) => {
    calls++;signal = options.signal;entered();
    return new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(Error('cancelled')), { once: true }));
  } });
  const archive = createGoogleDriveArchive({ expectedPermissionId: 'owner-1', getAccessToken: async () => 'token', request });
  const pending = archive.getAccount();await started;assert.equal(signal.aborted, false);
  archive.close();archive.close();
  await assert.rejects(pending, { code: 'aborted' });assert.equal(signal.aborted, true);
  await assert.rejects(archive.getAccount(), { code: 'closed' });assert.equal(calls, 1);
});
test('phone outbox persists before network and cannot route old data to a new pairing', async () => {
  const map = new Map(), storage = { getItem: key => map.get(key), setItem: (key, value) => map.set(key, value) };
  const fallback = { url: 'http://127.0.0.1:8789/snapshots', token: 'a'.repeat(64) };let calls = 0;
  const queue = createPhoneQueue({ storage, fallback, fetch: async () => { calls++;assert.equal(JSON.parse(map.get('hc_outbox')).length, 1);return { status: 202, body: '{"accepted":true,"storage":"queued"}' }; } });
  queue.enqueue(snapshot());await queue.flush();assert.equal(calls, 1);assert.equal(map.get('hc_outbox'), '[]');
  queue.enqueue(snapshot(2));storage.setItem('hc_pairing', 'b'.repeat(64));await queue.flush();assert.equal(calls, 1);assert.equal(JSON.parse(map.get('hc_outbox')).length, 1);
});
test('an incomplete pairing never borrows the development token and damaged retained bindings remain blocked', async () => {
  const map = new Map([['hc_endpoint', 'https://example.test/snapshots']]);
  const storage = { getItem: key => map.get(key), setItem: (key, value) => map.set(key, value) };
  const queue = createPhoneQueue({
    storage, fallback: { url: 'http://127.0.0.1:8789/snapshots', token: 'a'.repeat(64) },
    async fetch() { assert.fail('An unbound retained record must not be routed using current credentials'); },
  });
  assert.throws(() => queue.enqueue(snapshot()), /pairing-required/);
  assert.equal(map.has('hc_outbox'), false);
  map.set('hc_pairing', 'b'.repeat(64));
  const unbound = { payload: snapshot(2), endpoint: 'http://127.0.0.1:8789/snapshots', pairing: '' };
  map.set('hc_outbox', JSON.stringify([unbound]));
  assert.throws(() => queue.enqueue(snapshot()), /invalid-phone-queue/);
  assert.equal((await queue.flush()).accepted, false);
  assert.deepEqual(JSON.parse(map.get('hc_outbox')), [unbound]);
});
test('manifest and batch readers reject invalid descriptors and record identity', async () => {
  assert.throws(() => validateManifest({ schema: 'health-codec.drive.dataset.v1', datasetId: 'x', folderId: 'x', batches: [{ fileId: '../bad' }] }));
  const f = driveFixture(), dataset = await f.dataset(), batch = await f.archive.prepareBatch(dataset, [snapshot()], { deviceId: 'watch-1' });
  const body = JSON.parse(batch.text);body.records[0].id = '0'.repeat(64);const text = canonicalJson(body);await assert.rejects(parseDriveBatch(text, await sha256(text)), /record-id-mismatch/);
});
