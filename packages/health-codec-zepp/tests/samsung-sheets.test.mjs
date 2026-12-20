import test from 'node:test';
import assert from 'node:assert/strict';
import { createHealthConnect } from 'health-codec/local/health';
import { createSamsungSheetPublisher, samsungOrigin } from '../lib/samsung-sheets.mjs';
import { readWearableSheet } from '../lib/google-sheets.mjs';
import { sheetsFixture } from './sheets-fixture.mjs';

const from = Date.UTC(2026, 10, 12);
const response = (changes, nextToken, hasMore = false) => ({
  provider: 'health-connect', originAppIds: [samsungOrigin], changes, hasMore, ...(nextToken ? { nextToken } : {}),
});
const upsert = record => ({ type: 'upsert', record });

test('Samsung Health retains timestamps and device metadata, resumes history, then applies late changes and deletions', async () => {
  const sheets = sheetsFixture();
  sheets.addBook('samsung');
  const requests = [];
  const metric = 'heartRate';
  const original = {
    kind: 'series', id: 'native-a', metric, nativeType: 'HeartRateRecord', unit: 'bpm', startTimeMs: from + 1000,
    endTimeMs: from + 5000, origin: { appId: samsungOrigin, deviceType: 1, manufacturer: 'Samsung', model: 'Galaxy Watch' },
    timestampsMs: [from + 2000, from + 2000, from + 3000], values: [75, 76, 74],
  };
  const late = { ...original, id: 'native-b', startTimeMs: from, timestampsMs: [from + 500], values: [62] };
  const bridge = {
    async availability() { return { provider: 'health-connect', platform: 'android', availability: 'available', metrics: [metric],
      originFiltering: { version: 1, appIds: true, history: true, changes: true } }; },
    async readAccess() { return { provider: 'health-connect', readAccess: { [metric]: 'granted' } }; },
    async beginChanges(request) { requests.push(['begin', request.originAppIds]); return { provider: 'health-connect', originAppIds: [samsungOrigin], token: 'before-backfill' }; },
    async readHistory(request) {
      requests.push(['history', request.token, request.toTimeMs]);
      return request.token ? response([]) : response([upsert(original)], 'history-next', true);
    },
    async readChanges(request) {
      requests.push(['changes', request.token]);
      if (request.token === 'before-backfill') return response([upsert(late), upsert({ ...late, id: 'native-c', values: [0] })], 'first-pass');
      if (request.token === 'first-pass') return response([{ type: 'delete', id: original.id }], 'after-delete');
      return response([], 'finished');
    },
    async cancel() {},
  };
  const client = createHealthConnect({ bridge, targetUserId: 'owner', deviceId: 'phone', connectionId: 'link', originAppIds: [samsungOrigin] });
  const options = { spreadsheet: 'samsung', getAccessToken: () => 'fixture-access', request: sheets.request };
  const makePublisher = () => createSamsungSheetPublisher({ ...options, client, metrics: [metric], fromTimeMs: from, clock: () => from + 86400000 });
  const read = () => readWearableSheet({ ...options, fromTimeMs: from, toTimeMs: from + 86400000 });
  try {
    const publisher = makePublisher();
    sheets.loseNextWriteReply();
    await assert.rejects(publisher.sync({ maxPages: 1 }), /temporary/);
    assert.equal((await read()).rows.length, 3);
    const resumed = await makePublisher().sync({ maxPages: 2 });
    assert.equal(resumed.rows, 2);
    assert.equal(resumed.pending, false);
    assert.deepEqual(requests, [['begin', [samsungOrigin]], ['history', undefined, from + 86400000],
      ['history', 'history-next', from + 86400000], ['changes', 'before-backfill']]);
    const rows = (await read()).rows;
    assert.equal(new Set(rows.map(row => row.id)).size, 5);
    assert.ok(rows.every(row => row.provider === 'samsung-health' && row.deviceModel === 'Galaxy Watch' && row.deviceType === 'watch'));
    assert.equal(rows.at(-1).observedAt, from + 500);
    assert.deepEqual(rows.slice(-2).map(row => row.value).sort((a, b) => a - b), [0, 62]);
    assert.equal((await publisher.sync()).written, 1);
    assert.deepEqual((await read()).rows.map(row => row.value).sort((a, b) => a - b), [0, 62]);
    assert.equal(sheets.books.get('samsung').get('Health Codec cloud sync').properties.hidden, true);
  } finally { client.close(); }
});
