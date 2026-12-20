import test from 'node:test';
import assert from 'node:assert/strict';
import { createSensorDriveQueue } from '../lib/queue.mjs';
import { createMemoryState } from '../server/state-store.mjs';
import { driveFixture, snapshot } from './drive-fixture.mjs';
import { canonicalJson, sha256 } from '../lib/data.mjs';

async function fixture({ shared = false, batchSize = 1 } = {}) {
  const drive = driveFixture(), dataset = await drive.dataset();
  let value = null, fail = false;
  const store = shared ? { load: async () => value, save: async next => { if (fail) throw Error('save-failed');value = next; } } : createMemoryState();
  const options = { archive: drive.archive, dataset, deviceId: 'watch-1', store, batchSize };
  return { drive, dataset, store, options, queue: createSensorDriveQueue(options), fail: next => { fail = next; } };
}

test('a failed enqueue cannot change a store that returns its retained object by reference', async () => {
  const f = await fixture({ shared: true });await f.queue.enqueue(snapshot());
  const before = structuredClone(await f.store.load());f.fail(true);
  await assert.rejects(f.queue.enqueue(snapshot(2)), /save-failed/);
  assert.deepEqual(await f.store.load(), before);
});

test('a failed local commit after Drive success retains the prepared recovery plan and all pending records', async () => {
  const f = await fixture({ shared: true });await f.queue.enqueue(snapshot());
  f.drive.state.failUploadOnce = true;await assert.rejects(f.queue.flush());
  const before = structuredClone(await f.store.load());assert.ok(before.prepared);f.fail(true);
  await assert.rejects(f.queue.flush(), /save-failed/);assert.deepEqual(await f.store.load(), before);
  f.fail(false);const recovered = createSensorDriveQueue(f.options);assert.equal((await recovered.flush()).uploaded, 1);
  assert.equal((await recovered.status()).pending, 0);assert.equal((await f.drive.archive.getManifest(f.dataset)).batches.length, 1);
});

test('a failed prepared-plan save leaves the existing outbox intact and uploads no file', async () => {
  const f = await fixture({ shared: true });await f.queue.enqueue(snapshot());const before = structuredClone(await f.store.load());
  const uploads = () => f.drive.calls.filter(input => new URL(input.url).pathname === '/upload/drive/v3/files').length;
  const beforeUploads = uploads();
  f.fail(true);await assert.rejects(f.queue.flush(), /save-failed/);
  assert.deepEqual(await f.store.load(), before);assert.equal(f.drive.files.size, 2);
  assert.equal(uploads(), beforeUploads);
  f.fail(false);assert.equal((await f.queue.flush()).uploaded, 1);
});

test('a restored prepared ID list cannot remove an unuploaded pending record', async () => {
  const f = await fixture();await f.queue.enqueueBatch([snapshot(), snapshot(2)]);
  f.drive.state.failUploadOnce = true;await assert.rejects(f.queue.flush());
  const state = await f.store.load();state.prepared.ids = [state.pending[1].id];await f.store.save(state);
  const before = structuredClone(await f.store.load()), calls = f.drive.calls.length;
  const recovered = createSensorDriveQueue(f.options);
  await assert.rejects(recovered.flush(), { code: 'invalid-prepared-batch' });
  assert.equal(f.drive.calls.length, calls);assert.deepEqual(await f.store.load(), before);
});

test('restored queue metadata rejects malformed or overlapping IDs and receipts without resetting stored data', async () => {
  const f = await fixture();await f.queue.enqueue(snapshot());const original = await f.store.load();
  const cases = [false, 0, '', [], { ...original, prepared: undefined },
    { ...original, pending: [{ ...original.pending[0], id: 'bad' }] },
    { ...original, pending: [original.pending[0], original.pending[0]] },
    { ...original, sent: [original.pending[0].id] }, { ...original, sent: ['a'.repeat(64), 'a'.repeat(64)] },
    { ...original, pending: [{ ...original.pending[0], receivedAt: -1 }] },
    { ...original, pending: [{ ...original.pending[0], receivedAt: 1.5 }] }];
  for (const value of cases) {
    await f.store.save(value);const before = structuredClone(value), calls = f.drive.calls.length;
    const recovered = createSensorDriveQueue(f.options);
    await assert.rejects(recovered.status(), /queue-binding-mismatch|invalid-queue-state|invalid-prepared-batch/);
    await assert.rejects(recovered.enqueue(snapshot(2)));assert.deepEqual(await f.store.load(), before);assert.equal(f.drive.calls.length, calls);
  }
});

test('invalid selected snapshot bodies and content IDs stop before allocating or uploading a batch', async () => {
  const f = await fixture();await f.queue.enqueue(snapshot());const original = await f.store.load();
  for (const patch of [{ id: 'f'.repeat(64) }, { raw: { ...snapshot(), unrecognizedMetric: {} } },
    { raw: { ...snapshot(), heartRate: { last: 999 } } }]) {
    const value = structuredClone(original);Object.assign(value.pending[0], patch);await f.store.save(value);
    const calls = f.drive.calls.length;await assert.rejects(createSensorDriveQueue(f.options).flush(), /invalid-queue-state/);
    assert.deepEqual(await f.store.load(), value);assert.equal(f.drive.calls.length, calls);
  }
});

test('a restored pending ID cannot make an incoming valid snapshot look like a duplicate of different data', async () => {
  const f = await fixture();await f.queue.enqueue(snapshot());
  const value = await f.store.load();value.pending[0].raw.steps.current = 999;await f.store.save(value);
  await assert.rejects(createSensorDriveQueue(f.options).enqueue(snapshot()), /invalid-queue-state/);
  assert.deepEqual(await f.store.load(), value);
});

test('prepared payload, receipt, shape and ordering corruption fail before any resumed Drive request', async () => {
  const f = await fixture({ batchSize: 2 });await f.queue.enqueueBatch([snapshot(), snapshot(2)]);
  f.drive.state.failUploadOnce = true;await assert.rejects(f.queue.flush());const original = await f.store.load();
  const corrupt = [
    value => { value.prepared.ids.reverse(); },
    value => { value.prepared.ids.push(value.prepared.ids[0]); },
    value => { value.prepared.batch.text = value.prepared.batch.text.replace('"current":0', '"current":999'); },
    value => { value.prepared.batch.sha256 = '0'.repeat(64); },
    value => { value.prepared.batch.count = 1; },
    value => { value.prepared.batch.startTimeMs++; },
    value => { value.prepared.batch.fileId = '../unsafe'; },
    value => { value.pending[0].receivedAt++; },
    value => { value.pending[0].raw.steps.current++; },
    value => { value.prepared = { ids: [], batch: value.prepared.batch }; },
  ];
  for (const change of corrupt) {
    const value = structuredClone(original);change(value);await f.store.save(value);const calls = f.drive.calls.length;
    await assert.rejects(createSensorDriveQueue(f.options).flush(), /invalid-prepared-batch/);
    assert.equal(f.drive.calls.length, calls);assert.deepEqual(await f.store.load(), value);
  }
});

test('a valid foreign-device batch cannot be substituted for this queue prepared work', async () => {
  const f = await fixture();await f.queue.enqueue(snapshot());const value = await f.store.load();
  const batch = await f.drive.archive.prepareBatch(f.dataset, [snapshot()], { deviceId: 'another-watch', receivedAt: value.pending[0].receivedAt });
  const decoded = JSON.parse(batch.text);value.pending[0].id = decoded.records[0].id;
  value.prepared = { ids: [decoded.records[0].id], batch };await f.store.save(value);const calls = f.drive.calls.length;
  await assert.rejects(createSensorDriveQueue(f.options).flush(), /invalid-prepared-batch/);
  assert.equal(f.drive.calls.length, calls);assert.deepEqual(await f.store.load(), value);
});

test('a rehashed prepared batch still rejects fields outside the canonical envelope and source schemas', async () => {
  const f = await fixture();await f.queue.enqueue(snapshot());f.drive.state.failUploadOnce = true;await assert.rejects(f.queue.flush());
  const original = await f.store.load();
  for (const add of [body => { body.extra = 'unexpected'; }, body => { body.records[0].extra = 'unexpected'; }, body => { body.records[0].source.extra = 'unexpected'; }]) {
    const value = structuredClone(original), body = JSON.parse(value.prepared.batch.text);add(body);
    value.prepared.batch.text = canonicalJson(body);value.prepared.batch.sha256 = await sha256(value.prepared.batch.text);
    await f.store.save(value);const calls = f.drive.calls.length;
    await assert.rejects(createSensorDriveQueue(f.options).flush(), { code: 'invalid-prepared-batch' });
    assert.equal(f.drive.calls.length, calls);assert.deepEqual(await f.store.load(), value);
  }
});

test('invalid archive commit metadata retains the prepared plan until a valid acknowledgement', async () => {
  const f = await fixture();await f.queue.enqueue(snapshot());
  const bad = { ...f.drive.archive, commitBatch: async (...args) => ({ ...await f.drive.archive.commitBatch(...args), count: 2 }) };
  await assert.rejects(createSensorDriveQueue({ ...f.options, archive: bad }).flush(), /invalid-committed-batch/);
  const retained = await f.store.load();assert.equal(retained.pending.length, 1);assert.equal(retained.sent.length, 0);assert.ok(retained.prepared);
  assert.equal((await createSensorDriveQueue(f.options).flush()).uploaded, 1);
  assert.equal((await f.drive.archive.getManifest(f.dataset)).batches.length, 1);
});

test('configured dataset routing is captured once and cannot be changed through the caller object', async () => {
  const f = await fixture();const binding = { ...f.dataset };
  f.dataset.datasetId = 'changed';f.dataset.folderId = 'different-folder';f.dataset.manifestId = 'different-manifest';
  await f.queue.enqueue(snapshot());assert.equal((await f.store.load()).datasetId, binding.datasetId);
  assert.equal((await f.queue.flush()).uploaded, 1);assert.equal((await f.drive.archive.getManifest(binding)).batches.length, 1);
});

test('restart preserves original zero receipt time and an existing plan despite a smaller new batch size', async () => {
  const f = await fixture({ batchSize: 2 });await f.queue.enqueueBatch([snapshot(), snapshot(2)]);
  const value = await f.store.load();value.pending.forEach(row => { row.receivedAt = 0; });await f.store.save(value);
  f.drive.state.failUploadOnce = true;await assert.rejects(f.queue.flush());const retained = await f.store.load();
  const result = await createSensorDriveQueue({ ...f.options, batchSize: 1 }).flush();assert.equal(result.uploaded, 2);
  const body = JSON.parse(f.drive.files.get(result.descriptor.fileId).text);
  assert.deepEqual(body.records.map(row => row.receivedAt), [0, 0]);assert.equal(result.descriptor.fileId, retained.prepared.batch.fileId);
});

test('a matching immutable batch already in Drive can acknowledge a different preallocated file ID', async () => {
  const f = await fixture();await f.queue.enqueue(snapshot());const value = await f.store.load();value.pending[0].receivedAt = 0;
  await f.store.save(value);const first = await f.queue.flush();
  // Simulate replay after the bounded sent-ID window has expired, preserving the original receipt.
  await f.store.save({ ...value, sent: [], prepared: null });const result = await createSensorDriveQueue(f.options).flush();
  assert.equal(result.descriptor.fileId, first.descriptor.fileId);assert.equal(f.drive.files.size, 3);
  assert.equal((await f.store.load()).pending.length, 0);
});
