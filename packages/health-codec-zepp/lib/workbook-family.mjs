import { DriveError } from './google-drive.mjs';
import { wearableSheetClient } from './google-sheets.mjs';
import { workbookCatalogTitle, parseWorkbookCatalog } from './workbook-catalog.mjs';
const header = ['spreadsheetId', 'fromTimeMs', 'toTimeMs', 'part', 'datasetId'];
const maxTime = 253402300800000;
export async function publishWorkbookCatalog({ root, parts, getAccessToken, request, signal }) {
  const values = [header, ...parts.map(part => [part.id, part.fromTimeMs, part.toTimeMs, part.part, part.datasetId])];
  parseWorkbookCatalog(values, root);
  const client = wearableSheetClient({ id: root, getAccessToken, request, signal });const tabs = await client.metadata();
  if (!tabs.has(workbookCatalogTitle)) await client.structure([{ addSheet: { properties: { title: workbookCatalogTitle, hidden: true, gridProperties: { rowCount: 257, columnCount: 5 } } } }]);
  else {
    const grid = tabs.get(workbookCatalogTitle).gridProperties;
    if (grid?.rowCount < 257 || grid?.columnCount < 5) throw new DriveError('invalid-workbook-catalog');
    const old = await client.values("'" + workbookCatalogTitle + "'!A1:E257");
    if (old.length) {
      const previous = parseWorkbookCatalog(old, root);
      if (previous.length > parts.length || previous.some((part, i) => part.id !== parts[i].id || part.datasetId !== parts[i].datasetId)) throw new DriveError('workbook-catalog-conflict');
      if (JSON.stringify(old) === JSON.stringify(values)) return;
    }
  }
  await client.write([{ range: "'" + workbookCatalogTitle + "'!A1:E" + values.length, values }]);
}

export function workbookExtent(tabs) {
  const dates = [...tabs.keys()].filter(title => /^Readings \d{4}-\d{2}-\d{2}$/.test(title)).map(title => Date.parse(title.slice(9))).filter(Number.isFinite);
  return dates.length ? { fromTimeMs: Math.min(...dates), toTimeMs: Math.max(...dates) + 86400000 } : { fromTimeMs: 0, toTimeMs: 1 };
}
export const openWorkbookExtent = { fromTimeMs: 0, toTimeMs: maxTime };

/** Seed only currently relevant file offsets, never the old workbook's day-row tails. */
export async function seedWorkbookCheckpoint({ from, to, datasetId, fileIds, getAccessToken, request, signal }) {
  const source = wearableSheetClient({ id: from, getAccessToken, request, signal });
  const target = wearableSheetClient({ id: to, getAccessToken, request, signal });
  const title = 'Health Codec sync', sourceTabs = await source.metadata(), targetTabs = await target.metadata();
  if ([...targetTabs.keys()].some(name => /^Readings /.test(name))) throw new DriveError('workbook-rotation-conflict');
  const sourceState = sourceTabs.get(title);if (!sourceState) return;
  if (!Number.isSafeInteger(sourceState.gridProperties?.rowCount) || sourceState.gridProperties.rowCount < 1 || sourceState.gridProperties.columnCount < 7) throw new DriveError('invalid-sheet-checkpoint');
  const expectedHeader = ['fileId', 'sha256', 'nextRow', 'complete', 'utcDay', 'nextSheetRow', datasetId];
  const savedHeader = (await source.values("'" + title + "'!A1:G1"))[0];
  if (!expectedHeader.every((value, i) => savedHeader?.[i] === value)) throw new DriveError('sheet-binding-mismatch');
  const selected = [], seen = new Set();
  for (let first = 2; first <= sourceState.gridProperties.rowCount; first += 1000) {
    const rows = await source.values("'" + title + "'!A" + first + ':D' + Math.min(first + 999, sourceState.gridProperties.rowCount));
    for (const row of rows) if (row[0] !== undefined && row[0] !== '') {
      if (typeof row[0] !== 'string' || !/^[A-Za-z0-9_-]{1,256}$/.test(row[0]) || !/^[a-f0-9]{64}$/.test(row[1]) || !Number.isSafeInteger(row[2]) || row[2] < 0 || typeof row[3] !== 'boolean' || seen.has(row[0])) throw new DriveError('invalid-sheet-checkpoint');
      seen.add(row[0]);if (fileIds.has(row[0]) || row[3] === false) selected.push(row);
    } else if (row.slice(1).some(value => value !== undefined && value !== '')) throw new DriveError('invalid-sheet-checkpoint');
  }
  if (selected.length > 10000) throw new DriveError('workbook-checkpoint-limit');
  const previousTarget = targetTabs.get(title);
  let targetRows = previousTarget?.gridProperties?.rowCount ?? Math.max(100, selected.length + 1);
  if (previousTarget) {
    if (!Number.isSafeInteger(targetRows) || targetRows < 1 || targetRows > 10001 || previousTarget.gridProperties.columnCount < 7) throw new DriveError('invalid-sheet-checkpoint');
    const oldHeader = (await target.values("'" + title + "'!A1:G1"))[0];
    if (oldHeader?.some(value => value !== '') && !expectedHeader.every((value, i) => oldHeader[i] === value)) throw new DriveError('sheet-binding-mismatch');
  }
  if (!previousTarget) await target.structure([{ addSheet: { properties: { title, hidden: true, gridProperties: { rowCount: targetRows, columnCount: 7 } } } }]);
  else if (targetRows < selected.length + 1) {
    targetRows = selected.length + 1;
    await target.structure([{ updateSheetProperties: { properties: { sheetId: previousTarget.sheetId, gridProperties: { rowCount: targetRows } }, fields: 'gridProperties.rowCount' } }]);
  }
  // The target has no readings yet. Clear an interrupted seed before replay so a shorter
  // selection cannot leave duplicate/stale file offsets below the new checkpoint.
  for (let first = 2; first <= targetRows; first += 1000) {
    const last = Math.min(first + 999, targetRows);
    await target.write([{ range: "'" + title + "'!A" + first + ':G' + last, values: Array.from({ length: last - first + 1 }, () => ['', '', '', '', '', '', '']) }]);
  }
  const header = ['fileId', 'sha256', 'nextRow', 'complete', 'utcDay', 'nextSheetRow', datasetId];
  await target.write([{ range: "'" + title + "'!A1:G1", values: [header] }]);
  for (let i = 0; i < selected.length; i += 1000) {
    const rows = selected.slice(i, i + 1000);
    await target.write([{ range: "'" + title + "'!A" + (i + 2) + ':D' + (i + rows.length + 1), values: rows }]);
  }
}
