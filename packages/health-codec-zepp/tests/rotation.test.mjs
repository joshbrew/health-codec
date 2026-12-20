import test from 'node:test';
import assert from 'node:assert/strict';
import { driveFixture, snapshot } from './drive-fixture.mjs';
import { sheetsFixture } from './sheets-fixture.mjs';
import { walkDriveManifests } from '../lib/google-drive.mjs';
import { syncZeppSheet } from '../lib/zepp-sheets-sync.mjs';
import { readWearableSheet } from '../lib/google-sheets.mjs';
import { publishWorkbookCatalog, openWorkbookExtent, seedWorkbookCheckpoint, workbookExtent } from '../lib/workbook-family.mjs';

test('rotation retains dataset identity, immutable history, original batch IDs and inherited parent location', async () => {
  const f = driveFixture(), dataset = await f.dataset();
  const first = await f.archive.prepareBatch(dataset, [snapshot()], { deviceId: 'watch' });await f.archive.commitBatch(dataset, first);
  const plan = await f.archive.prepareRotation(dataset);f.state.failIndexOnce = true;
  await assert.rejects(f.archive.commitRotation(dataset, plan));await f.archive.commitRotation(dataset, plan);
  const second = await f.archive.prepareBatch(dataset, [snapshot(2)], { deviceId: 'watch' });await f.archive.commitBatch(dataset, second);
  const root = await f.archive.getManifest(dataset), pages = [];
  for await (const page of walkDriveManifests({ manifest: root, readPage: page => f.files.get(page.fileId).text })) pages.push(page);
  assert.equal(pages.length, 2);assert.ok(pages.every(page => page.datasetId === dataset.datasetId));
  assert.equal(root.previous.resourceKey, 'resource-key');
  assert.equal(pages[0].batches[0].fileId, second.fileId);assert.equal(pages[1].batches[0].fileId, first.fileId);
  assert.deepEqual(f.files.get(plan.fileId).metadata.parents, [dataset.folderId]);
  assert.equal([...f.files.values()].filter(file => file.metadata.appProperties?.healthCodecManifestHash).length, 1);
  await assert.rejects(f.archive.commitRotation(dataset, { ...plan, text: plan.text + ' ' }), /rotation-mismatch/);
});

test('retrying an interrupted workbook seed with fewer files removes stale offsets and refuses a foreign binding', async () => {
  const f = driveFixture(), sheets = sheetsFixture(), dataset = await f.dataset();sheets.addBook('root');sheets.addBook('part1');
  const manifest = await f.archive.getManifest(dataset), options = { getAccessToken: () => 'token', request: sheets.request };
  for (let n = 0; n < 3; n++) manifest.batches.push(await f.archive.commitBatch(dataset, await f.archive.prepareBatch(dataset, [snapshot(n)], { deviceId: 'watch' })));
  await syncZeppSheet({ spreadsheet: 'root', manifest, readBatch: batch => f.files.get(batch.fileId).text, ...options });
  const seed = fileIds => seedWorkbookCheckpoint({ from: 'root', to: 'part1', datasetId: dataset.datasetId, fileIds, ...options });
  await seed(new Set(manifest.batches.map(batch => batch.fileId)));
  sheets.loseNextWriteReply(body => body.data.some(entry => entry.range.endsWith('!A2:G100')));
  await assert.rejects(seed(new Set([manifest.batches[1].fileId])), /temporary/);
  await seed(new Set([manifest.batches[1].fileId]));
  const rows = sheets.books.get('part1').get('Health Codec sync').rows;
  assert.deepEqual(rows.slice(1).filter(row => row[0]).map(row => row[0]), [manifest.batches[1].fileId]);
  const selected = { ...manifest, batches: [manifest.batches[1]] };
  assert.equal((await syncZeppSheet({ spreadsheet: 'part1', manifest: selected, readBatch: () => { throw Error('already completed'); }, ...options })).pending, 0);
  rows[0][6] = 'another-dataset';const before = structuredClone(rows);
  await assert.rejects(seed(new Set()), /sheet-binding-mismatch/);assert.deepEqual(rows, before);
});

test('history traversal rejects an over-budget page before fetching it', async () => {
  const f = driveFixture(), dataset = await f.dataset();
  await f.archive.commitBatch(dataset, await f.archive.prepareBatch(dataset, [snapshot()], { deviceId: 'watch' }));
  await f.archive.commitRotation(dataset, await f.archive.prepareRotation(dataset));
  let reads = 0;
  await assert.rejects(async () => { for await (const page of walkDriveManifests({ manifest: await f.archive.getManifest(dataset), maxPages: 1, readPage: () => { reads++;return ''; } })) void page; }, /history-limit/);
  assert.equal(reads, 0);
});

test('a stale rotation plan cannot discard a newly committed batch', async () => {
  const f = driveFixture(), dataset = await f.dataset();
  const add = async n => f.archive.commitBatch(dataset, await f.archive.prepareBatch(dataset, [snapshot(n)], { deviceId: 'watch' }));
  await add(1);const plan = await f.archive.prepareRotation(dataset);await add(2);
  await assert.rejects(f.archive.commitRotation(dataset, plan), /rotation-conflict/);assert.equal((await f.archive.getManifest(dataset)).batches.length, 2);
});

test('root workbook link merges rotated parts, including late rows, without duplicating observations', async () => {
  const f = driveFixture(), sheets = sheetsFixture(), dataset = await f.dataset();
  sheets.addBook('root');sheets.addBook('part1');
  const options = { getAccessToken: () => 'token', request: sheets.request };
  const manifest = await f.archive.getManifest(dataset);
  const add = async n => { const batch = await f.archive.prepareBatch(dataset, [snapshot(n)], { deviceId: 'watch' });manifest.batches.push(await f.archive.commitBatch(dataset, batch)); };
  const sync = spreadsheet => syncZeppSheet({ spreadsheet, manifest, readBatch: batch => f.files.get(batch.fileId).text, ...options });
  await add(1);await sync('root');
  await seedWorkbookCheckpoint({ from: 'root', to: 'part1', datasetId: dataset.datasetId, fileIds: new Set(manifest.batches.map(batch => batch.fileId)), ...options });
  await add(0);await add(2);await sync('part1');
  const rootTabs = await (await import('../lib/google-sheets.mjs')).wearableSheetClient({ id: 'root', ...options }).metadata();
  await publishWorkbookCatalog({ root: 'root', parts: [{ id: 'root', part: 0, datasetId: dataset.datasetId, ...workbookExtent(rootTabs) },
    { id: 'part1', part: 1, datasetId: dataset.datasetId, ...openWorkbookExtent }], ...options });
  const result = await readWearableSheet({ spreadsheet: 'root', fromTimeMs: 1700000000000, toTimeMs: 1700000060000, metric: 'steps', deviceId: 'watch', provider: 'zepp-os', ...options });
  assert.equal(result.rows.length, 3);assert.equal(result.matches, 3);assert.deepEqual(result.rows.map(row => row.observedAt), [snapshot(2).observedAt, snapshot(1).observedAt, snapshot(0).observedAt]);
  assert.equal(sheets.books.get('part1').get('Readings 2023-11-14').rows.length, 7);
});
