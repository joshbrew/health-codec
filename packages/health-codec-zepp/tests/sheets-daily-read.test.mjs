import test from 'node:test';
import assert from 'node:assert/strict';
import { readWearableSheet, wearableColumns, wearableDayTitle } from '../lib/google-sheets.mjs';
import { sheetsFixture } from './sheets-fixture.mjs';

const midnight = Date.UTC(2026, 10, 29, 8);
function fixture(rows) {
  const sheets = sheetsFixture();sheets.addBook('workbook');
  const book = sheets.books.get('workbook'), title = wearableDayTitle(midnight);
  book.set('Health Codec sync', { properties: { title: 'Health Codec sync', sheetId: 1, gridProperties: { rowCount: 100, columnCount: 7 } },
    rows: [[], ['', '', '', '', title, rows.length + 2]] });
  book.set(title, { properties: { title, sheetId: 2, gridProperties: { rowCount: rows.length + 5, columnCount: wearableColumns.length } },
    rows: [wearableColumns, ...rows.map(row => wearableColumns.map(key => row[key] ?? ''))] });
  const options = { spreadsheet: 'workbook', getAccessToken: () => 'synthetic', request: sheets.request,
    fromTimeMs: midnight - 60_000, toTimeMs: midnight + 3_600_000, provider: 'zepp-os', deviceId: 'watch', metric: 'steps', limit: 2,
    latestPerDayTimezone: 'America/Los_Angeles' };
  return { options, book, title };
}
const row = (id, observedAt, value) => ({ id, observedAt, value, metric: 'steps', unit: 'count', provider: 'zepp-os', deviceId: 'watch', deviceType: 'watch' });

test('daily selection retains the previous local day through dense newer data and preserves raw values', async () => {
  const rows = [row('previous', midnight - 30_000, 7000),
    ...Array.from({ length: 5000 }, (_, index) => row('today-' + index, midnight + index * 500, index))];
  const f = fixture(rows), result = await readWearableSheet(f.options);
  assert.equal(result.matches, 5001);
  assert.deepEqual(result.rows, [rows.at(-1), rows[0]]);
  const normal = await readWearableSheet({ ...f.options, latestPerDayTimezone: undefined });
  assert.deepEqual(normal.rows, [rows.at(-1), rows.at(-2)]);
});

test('daily selection uses deterministic ties and exact source filters', async () => {
  const rows = [row('z', midnight, 3), row('a', midnight, 4), { ...row('other', midnight + 1, 999), deviceId: 'other-watch' }];
  const f = fixture(rows), result = await readWearableSheet(f.options);
  assert.equal(result.rows.length, 1);
  assert.equal(result.rows[0].id, 'a');
  assert.equal(result.matches, 2);
});

test('daily selection rejects invalid timezones or missing exact metric/device/provider filters', async () => {
  const f = fixture([row('a', midnight, 1)]);
  for (const patch of [{ latestPerDayTimezone: 'bad/timezone' }, { deviceId: undefined }, { metric: undefined }, { provider: undefined }]) {
    await assert.rejects(readWearableSheet({ ...f.options, ...patch }), { code: 'invalid-wearable-query' });
  }
});
