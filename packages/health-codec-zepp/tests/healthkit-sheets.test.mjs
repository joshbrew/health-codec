import test from 'node:test';
import assert from 'node:assert/strict';
import { createHealthKit } from 'health-codec/local/health';
import { createHealthKitSheetPublisher, readHealthKitSheetStart } from '../lib/healthkit-sheets.mjs';
import { readWearableSheet } from '../lib/google-sheets.mjs';
import { commitNativeSheetPage } from '../lib/native-sheet-page.mjs';
import { driveFixture } from './drive-fixture.mjs';
import { sheetsFixture } from './sheets-fixture.mjs';

const from = Date.UTC(2026, 10, 12);
const to = from + 86400000;
const origins = ['com.example.wearable'];
const upsert = record => ({ type: 'upsert', record });
const apple = { appId: origins[0], manufacturer: 'Apple', model: 'Apple Watch' };
const heart = { kind: 'quantity', id: 'native-a', metric: 'heartRate', nativeType: 'HKQuantityTypeIdentifierHeartRate',
  unit: 'bpm', value: 72, origin: apple, startTimeMs: from + 8000.25, endTimeMs: from + 8000.25 };
const respond = (changes, nextToken, hasMore = false) => ({ provider: 'healthkit', originAppIds: origins, changes, nextToken, hasMore });
function setup(readChanges) {
  const sheets = sheetsFixture();
  sheets.addBook('apple');
  const bridge = {
    async availability() { return { provider: 'healthkit', availability: 'available', platform: 'ios', metrics: ['heartRate', 'sleep', 'nutrition'],
      originFiltering: { version: 1, appIds: true, history: true, changes: true } }; },
    async readAccess({ metrics }) { return { provider: 'healthkit', readAccess: Object.fromEntries(metrics.map(metric => [metric, 'unknown'])) }; },
    readChanges,
    async cancel() {},
  };
  const makeClient = (deviceId = 'phone') => createHealthKit({ bridge, targetUserId: 'owner', deviceId, connectionId: crypto.randomUUID(), originAppIds: origins });
  const client = makeClient();
  const options = { client, spreadsheet: 'apple', getAccessToken: () => 'fixture-access', request: sheets.request };
  const publisher = (metrics, more) => createHealthKitSheetPublisher({ ...options, metrics, fromTimeMs: from, clock: () => to, ...more });
  const read = async () => (await readWearableSheet({ ...options, fromTimeMs: from, toTimeMs: to })).rows;
  return { sheets, options, client, makeClient, publisher, read };
}

test('HealthKit leaves empty first reads resumable and recovers a lost reply, late record, deletion and source scope', async t => {
  let readable = false;
  const tokens = [];
  const fixture = setup(async request => {
    const { token, metric, fromTimeMs, pageSize, originAppIds } = request;
    assert.deepEqual([metric, fromTimeMs, pageSize, originAppIds], ['heartRate', from, 32, origins]);
    tokens.push(token);
    if (!readable) return respond([], 'empty-anchor');
    if (!token) return respond([upsert(heart)], 'initial', true);
    if (token === 'initial') return respond([upsert({ ...heart, id: 'native-late', value: 0, startTimeMs: from + 2 })], 'late');
    if (token === 'late') return respond([{ type: 'delete', id: heart.id }], 'deleted');
    return respond([], 'later-empty-anchor');
  });
  const { sheets, options, client, makeClient, publisher, read } = fixture;
  t.after(() => client.close());
  assert.equal((await client.readAccess(['heartRate'])).readAccess.heartRate, 'unknown');
  assert.deepEqual((await publisher(['heartRate']).sync()).emptyMetrics, ['heartRate']);
  assert.equal(await readHealthKitSheetStart(options), null);
  readable = true;
  sheets.loseNextWriteReply();
  await assert.rejects(publisher(['heartRate']).sync(), /temporary/);
  assert.equal(await readHealthKitSheetStart(options), from);
  const [original] = await read();
  assert.equal(original.deviceType, 'watch');
  assert.equal(original.observedAt, from + 8000);
  assert.equal(JSON.parse(original.nativeJson).startTimeMs, from + 8000.25);
  assert.ok(!original.nativeJson.includes(heart.id));
  const resumedClient = makeClient();
  t.after(() => resumedClient.close());
  assert.equal((await publisher(['heartRate'], { client: resumedClient }).sync()).rows, 1);
  assert.deepEqual((await read()).map(row => row.value), [72, 0]);
  assert.equal((await publisher(['heartRate']).sync()).written, 1);
  assert.deepEqual((await read()).map(row => row.value), [0]);
  await publisher(['heartRate']).sync();
  await publisher(['heartRate']).sync();
  assert.deepEqual(tokens, [undefined, undefined, 'initial', 'late', 'deleted', 'deleted']);
  assert.equal(sheets.books.get('apple').get('Health Codec cloud sync').properties.hidden, true);
  const otherClient = makeClient('different-phone');
  t.after(() => otherClient.close());
  await assert.rejects(publisher(['heartRate'], { client: otherClient }).sync(), error => error.code === 'cloud-sheet-binding-mismatch');
  await assert.rejects(publisher(['heartRate'], { fromTimeMs: from + 1 }).sync(), /history-start-mismatch/);
});

test('HealthKit retains independent sleep categories and sparse nutrition details with fair page scheduling', async t => {
  const sleep = { ...heart, id: 'native-sleep', kind: 'sleep', metric: 'sleep', nativeType: 'HKCategoryTypeIdentifierSleepAnalysis',
    startTimeMs: from, endTimeMs: from + 120000,
    stages: [{ stage: 'in-bed', nativeStage: 0, startTimeMs: from, endTimeMs: from + 120000 }] };
  const food = { ...heart, id: 'native-food', kind: 'nutrition', metric: 'nutrition', nativeType: 'HKCorrelationTypeIdentifierFood',
    origin: { appId: origins[0] }, nutrients: [{ name: 'protein', value: 0, unit: 'g', id: 'private-component-id' }] };
  const calls = [];
  const { client, publisher, read } = setup(async ({ metric, token }) => {
    calls.push(metric);
    return token ? respond([], token) : respond([upsert(metric === 'sleep' ? sleep : food)], 'done');
  });
  t.after(() => client.close());
  const syncer = publisher(['sleep', 'nutrition']);
  assert.equal((await syncer.sync({ maxPages: 1 })).pending, true);
  assert.equal((await syncer.sync({ maxPages: 1 })).rows, 1);
  assert.deepEqual(calls, ['sleep', 'nutrition']);
  const rows = await read();
  const stage = rows.find(row => row.metric === 'sleepStage');
  assert.equal(stage.value, 2);
  assert.equal(JSON.parse(stage.nativeJson).stages[0].stage, 'in-bed');
  const nutrition = rows.find(row => row.metric === 'nutrition');
  assert.equal(nutrition.value, undefined);
  assert.equal(nutrition.deviceType, 'unknown');
  assert.deepEqual(JSON.parse(nutrition.nativeJson).nutrients, [{ name: 'protein', unit: 'g', value: 0 }]);
});

test('Apple Health gets a dedicated owner-only Drive workbook', async t => {
  const { archive, files, permissions } = driveFixture();
  t.after(() => archive.close());
  const id = await archive.privateWearableSpreadsheet('healthkit', { create: true });
  assert.equal(await archive.privateWearableSpreadsheet('healthkit'), id);
  assert.equal(files.get(id).metadata.appProperties.healthCodecAppleHealth, 'v1');
  assert.equal(files.get(id).metadata.parents, undefined);
  permissions.get(id).push({ id: 'public', type: 'anyone', role: 'reader' });
  await assert.rejects(archive.privateWearableSpreadsheet('healthkit', { id }), error => error.code === 'healthkit-spreadsheet-shared');
});

test('splitting a first native page binds the initial date before advancing the anchor', async () => {
  const commits = [];
  const open = async () => ({
    async replaceMany(windows, checkpoint) {
      if (windows.length > 1) throw Object.assign(Error(), { code: 'cloud-sheet-window-limit' });
      commits.push([windows[0].windowId, checkpoint]);
      return [{ unchanged: false, rows: 1 }];
    },
  });
  const result = await commitNativeSheetPage(await open(), open, ['a', 'b', 'c'].map(windowId => ({ windowId })), 'next-anchor', 'date-only');
  assert.deepEqual(commits, [['a', 'date-only'], ['b', 'date-only'], ['c', 'next-anchor']]);
  assert.deepEqual([result.written, result.rows], [3, 3]);
});
