import test from 'node:test';
import assert from 'node:assert/strict';
import { syncZeppSheet } from '../lib/zepp-sheets-sync.mjs';
import { wearableDayTitle, wearableSheetClient, wearableSyncTab } from '../lib/google-sheets.mjs';
import { driveFixture, snapshot } from './drive-fixture.mjs';
import { sheetsFixture } from './sheets-fixture.mjs';

async function setup() {
  const drive = driveFixture(), sheets = sheetsFixture(), dataset = await drive.dataset();
  sheets.addBook('workbook');
  const manifest = await drive.archive.getManifest(dataset);
  const add = async n => {
    const batch = await drive.archive.prepareBatch(dataset, [snapshot(n)], { deviceId: 'watch-1' });
    const descriptor = await drive.archive.commitBatch(dataset, batch);
    manifest.batches.push(descriptor);
    return descriptor;
  };
  await add(1);
  let calls = [];
  const request = input => { calls.push(input);return sheets.request(input); };
  const options = { spreadsheet: 'workbook', manifest, readBatch: batch => drive.files.get(batch.fileId).text,
    getAccessToken: () => 'synthetic-token', request };
  const book = sheets.books.get('workbook');
  const title = wearableDayTitle(snapshot().observedAt);
  return { drive, sheets, manifest, add, options, book, title, calls, sync: overrides => syncZeppSheet({ ...options, ...overrides }) };
}

for (const damage of ['header', 'boundary', 'grid', 'columns', 'state', 'offset', 'orphan', 'day']) {
  test('edited workbook stops before a write: ' + damage, async () => {
    const f = await setup();
    await f.sync();await f.add(2);
    const tab = f.book.get(f.title), state = f.book.get(wearableSyncTab);
    if (damage === 'header') tab.rows[0][0] = 'user data';
    if (damage === 'boundary') tab.rows.pop();
    if (damage === 'grid') tab.properties.gridProperties.rowCount = 2;
    if (damage === 'columns') tab.properties.gridProperties.columnCount = 3;
    if (damage === 'state') f.book.delete(wearableSyncTab);
    if (damage === 'offset') state.rows[1][2] = Number.MAX_SAFE_INTEGER + 1;
    if (damage === 'orphan') state.rows.push(['', 'not a checkpoint']);
    if (damage === 'day') state.rows[1][4] = 'Readings 2023-02-30';
    const before = structuredClone([...f.book]);
    f.calls.length = 0;
    await assert.rejects(f.sync(), error => /invalid-|sheet-sync-state-missing/.test(error.code));
    assert.deepEqual([...f.book], before);
    assert.ok(f.calls.every(call => (call.method ?? 'GET') === 'GET'));
  });
}

test('untracked existing data is preserved instead of overwritten', async () => {
  const f = await setup();
  await f.sync();await f.add(2);
  const row = f.book.get(wearableSyncTab).rows[1];row[4] = '';row[5] = '';
  const before = structuredClone([...f.book]);
  await assert.rejects(f.sync(), { code: 'sheet-untracked-data' });
  assert.deepEqual([...f.book], before);
});

test('empty tab left after structural commit recovers on the next pass', async () => {
  const f = await setup();let fail = true;
  await assert.rejects(f.sync({ request: input => {
    if (fail && new URL(input.url).pathname.endsWith('/values:batchUpdate')) { fail = false;throw Error('interrupted'); }
    return f.options.request(input);
  } }), /interrupted/);
  assert.equal(f.book.get(f.title).rows.length, 0);
  const result = await f.sync();
  assert.deepEqual(result, { rows: 3, completed: 1, pending: 0 });
  assert.equal(f.book.get(f.title).rows.length, 4);
});

test('committed write with lost reply resumes without duplicating rows, including late uploads', async () => {
  const f = await setup();f.sheets.loseNextWriteReply();
  await assert.rejects(f.sync(), { code: 'temporary' });
  assert.deepEqual(await f.sync(), { rows: 0, completed: 0, pending: 0 });
  await f.add(0);await f.add(2);
  assert.deepEqual(await f.sync({ maxWrites: 1 }), { rows: 3, completed: 1, pending: 1 });
  assert.deepEqual(await f.sync({ maxWrites: 1 }), { rows: 3, completed: 1, pending: 0 });
  const rows = f.book.get(f.title).rows.slice(1);
  assert.equal(rows.length, 9);assert.equal(new Set(rows.map(row => row[0])).size, 9);
  assert.equal(rows[3][1], snapshot(0).observedAt);
  const reads = f.calls.filter(call => new URL(call.url).pathname.endsWith('/values:batchGet'));
  assert.equal(reads.length, 2);
  assert.ok(reads.every(call => new URL(call.url).searchParams.getAll('ranges').length === 2));
});

test('manifest is validated before access and routing is captured before asynchronous work', async () => {
  const f = await setup();
  await assert.rejects(f.sync({ manifest: { ...f.manifest, source: 'other' } }), { code: 'invalid-manifest' });
  assert.equal(f.calls.length, 0);
  let changed = false;
  assert.equal((await f.sync({ request: input => {
    if (!changed) { changed = true;f.manifest.batches[0].fileId = 'changed';f.manifest.datasetId = 'changed'; }
    return f.options.request(input);
  } })).completed, 1);
});

test('descriptor timestamps must match the hash-verified source before any reading write', async () => {
  const f = await setup();f.manifest.batches[0].endTimeMs++;
  await assert.rejects(f.sync(), { code: 'batch-mismatch' });
  assert.equal(f.book.has(f.title), false);
  assert.equal(f.book.get(wearableSyncTab).rows.length, 1);
});

test('batched range reads preserve requested order and reject malformed response rows', async () => {
  const ranges = ["'first'!A1:V1", "'second'!A2:V2"];
  let response = { valueRanges: [{ values: [[1]] }, {}] };
  const client = wearableSheetClient({ id: 'workbook', getAccessToken: () => 'token', request: async input => {
    const query = new URL(input.url).searchParams;
    assert.deepEqual(query.getAll('ranges'), ranges);
    assert.equal(query.get('majorDimension'), 'ROWS');
    assert.equal(query.get('valueRenderOption'), 'UNFORMATTED_VALUE');
    return { data: response };
  } });
  assert.deepEqual(await client.valuesMany(ranges), [[[1]], []]);
  response = { valueRanges: [{}] };
  await assert.rejects(client.valuesMany(ranges), { code: 'invalid-spreadsheet' });
  response = { valueRanges: [{ values: [1] }, {}] };
  await assert.rejects(client.valuesMany(ranges), { code: 'invalid-spreadsheet' });
  await assert.rejects(client.valuesMany([]), { code: 'invalid-sheet-ranges' });
});
