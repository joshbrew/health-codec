import test from 'node:test';
import assert from 'node:assert/strict';
import { createHealthApi } from 'health-codec/api';
import { zeppSnapshotDevice } from 'health-codec-zepp/device';
import { parseDriveBatch, readGoogleDriveFile, readPublicDriveFile } from '../lib/google-drive.mjs';
import { driveFixture, snapshot } from './drive-fixture.mjs';

const board = client => createHealthApi({ watch: zeppSnapshotDevice(client) }).device('watch');
test('inert construction, exact native API, selected native getters and coherent single acquisition', async () => {
  let reads = 0;
  const client = { nativeOnly() { return 17; }, readSnapshot({ metrics, signal }) { reads++;assert.equal(signal.aborted, false);assert.deepEqual(metrics, ['heartRate', 'steps', 'sleep']);return snapshot(); } };
  const watch = board(client);assert.equal(reads, 0);assert.equal(watch.api, client);assert.equal(watch.api.nativeOnly(), 17);
  assert.equal((await watch.getSleep()).status, 'setup-required');
  await watch.start();assert.equal(reads, 0);
  const hr = await watch.getHeartRate();assert.equal(hr.status, 'ok');assert.deepEqual(hr.data.heartRate, { current: 0, last: 70, resting: null });
  const steps = await watch.getSteps();assert.equal(steps.data.steps.current, 0);
  const sleep = await watch.getSleep();assert.equal(sleep.data.sleep.info.totalTime, 420);assert.equal(sleep.raw.observedAt, snapshot().observedAt);
  const all = await watch.command('snapshot');assert.equal(all.status, 'ok');assert.equal(reads, 4);assert.equal(all.data.schema, snapshot().schema);
  await watch.disconnect();assert.equal((await watch.getSteps()).status, 'setup-required');
});
test('setup selection reaches acquisition and removes unselected data including raw', async () => {
  let reads = 0, metrics;
  const watch = board({ readSnapshot(request) { reads++;metrics = request.metrics;return snapshot(); } });
  const selection = ['steps'];await watch.start({ metrics: selection });selection.push('sleep');
  assert.equal((await watch.getSleep()).code, 'metric-not-selected');assert.equal(reads, 0);
  const result = await watch.getSteps();assert.deepEqual(metrics, ['steps']);assert.deepEqual(Object.keys(result.raw).sort(), ['observedAt', 'schema', 'steps']);
  assert.equal(result.data.steps.current, 0);await watch.disconnect();
});
test('missing snapshot and missing metric stay explicit; malformed snapshots never become valid empty data', async () => {
  let value = null;const watch = board({ readSnapshot() { return value; } });await watch.start();
  assert.equal((await watch.getSteps()).code, 'snapshot-unavailable');
  value = { schema: snapshot().schema, observedAt: 0, steps: { current: 0 } };
  assert.equal((await watch.getSleep()).code, 'metric-unavailable');assert.equal((await watch.getSteps()).raw.observedAt, 0);
  value = { ...snapshot(), credentials: 'never-return-this' };assert.equal((await watch.getSteps()).status, 'source-error');
  value = { ...snapshot(), heartRate: { current: NaN } };assert.equal((await watch.getSteps()).status, 'source-error');
  await watch.disconnect();
});
test('invalid setup and request fields/accessors are rejected without starting acquisition', async () => {
  assert.throws(() => zeppSnapshotDevice({}));let reads = 0;
  const watch = board({ readSnapshot() { reads++;return snapshot(); } });
  for (const input of [{ metrics: [] }, { metrics: null }, { metrics: ['ppg'] }, { metrics: ['sleep', 'sleep'] }, { accessToken: 'not-allowed' }, null]) assert.equal((await watch.setup(input)).status, 'source-error');
  let accessed = false;const input = {};Object.defineProperty(input, 'metrics', { enumerable: true, get() { accessed = true;return ['steps']; } });
  assert.equal((await watch.setup(input)).status, 'source-error');assert.equal(accessed, false);assert.equal(reads, 0);
  await watch.start();assert.equal((await watch.getSteps({ since: 0 })).status, 'source-error');assert.equal(reads, 0);
  await watch.disconnect();
});
test('cancellation reaches host read and disconnect fences late results while retaining host ownership', async () => {
  let finish, signal, reads = 0;
  const client = { close() { assert.fail('Host-owned source must not be closed'); }, readSnapshot(request) { reads++;signal = request.signal;return new Promise(resolve => { finish = resolve; }); } };
  const watch = board(client);await watch.start();
  const pending = watch.getSleep();await new Promise(resolve => setTimeout(resolve, 0));await watch.disconnect();
  assert.equal(signal.aborted, true);assert.equal((await pending).status, 'closed');finish(snapshot());
  await watch.start();const controller = new AbortController();controller.abort();
  assert.equal((await watch.getSleep({ signal: controller.signal })).status, 'aborted');assert.equal(reads, 1);
  await watch.disconnect();
});
test('a verified Drive batch supplies the same getters through public and recipient-owned readers', async () => {
  const f = driveFixture(), dataset = await f.dataset();
  const batch = await f.archive.prepareBatch(dataset, [snapshot()], { deviceId: 'watch-1', receivedAt: [0] });
  const descriptor = await f.archive.commitBatch(dataset, batch);
  for (const access of ['public', 'recipient']) {
    let header;
    const request = async input => { header = input.headers;return f.request(input); };
    const client = {
      archive: f.archive,
      async readSnapshot({ signal }) {
        assert.equal(signal.aborted, false);
        const input = { fileId: descriptor.fileId, resourceKey: descriptor.resourceKey, signal, request };
        const text = access === 'public' ? await readPublicDriveFile({ ...input, apiKey: 'public-key' }) : await readGoogleDriveFile({ ...input, accessToken: 'recipient-token' });
        const decoded = await parseDriveBatch(text, descriptor.sha256);
        if (decoded.datasetId !== dataset.datasetId) throw Error('dataset-mismatch');
        return decoded.records[0].data;
      },
    };
    const watch = board(client);await watch.start({ metrics: ['sleep'] });
    const result = await watch.getSleep();assert.equal(result.status, 'ok');assert.equal(result.data.sleep.info.totalTime, 420);assert.equal(result.raw.heartRate, undefined);
    assert.equal(watch.api.archive, f.archive);
    assert.equal(header?.authorization, access === 'recipient' ? 'Bearer recipient-token' : undefined);
    await watch.disconnect();
  }
  await assert.rejects(parseDriveBatch(batch.text + ' ', descriptor.sha256));
});
