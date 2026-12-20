import { createDriveFetchRequest, DriveError } from './google-drive.mjs';
import { workbookCatalogTitle, parseWorkbookCatalog } from './workbook-catalog.mjs';

export const wearableColumns = Object.freeze([
  'id', 'observedAt', 'metric', 'value', 'unit', 'provider', 'deviceId', 'deviceType', 'deviceModel', 'deviceCode',
  'capture', 'recordId', 'x', 'y', 'z', 'latitude', 'longitude', 'pressureHpa', 'altitudeM', 'headingDegrees', 'dropped', 'nativeJson',
]);
export const wearableLastColumn = 'V';
export const wearableSyncTab = 'Health Codec sync';
export const cloudSyncTab = 'Health Codec cloud sync';
const numericFields = ['value', 'deviceCode', 'x', 'y', 'z', 'latitude', 'longitude', 'pressureHpa', 'altitudeM', 'headingDegrees', 'dropped'];
const textFields = ['unit', 'deviceModel', 'capture', 'recordId', 'nativeJson'];
const sheetOrigin = 'https://sheets.googleapis.com/v4/spreadsheets/';
const dayMs = 86400000;
export const wearableDayTitle = time => 'Readings ' + new Date(time).toISOString().slice(0, 10);
export const cloudDayTitle = time => 'Cloud ' + wearableDayTitle(time);

export function spreadsheetId(input) {
  const value = String(input ?? '').trim();
  if (/^[A-Za-z0-9_-]{1,256}$/.test(value)) return value;
  const match = /^https:\/\/docs\.google\.com\/spreadsheets\/d\/([A-Za-z0-9_-]{1,256})(?:[/?#]|$)/.exec(value);
  if (!match) throw new DriveError('invalid-spreadsheet-id');
  return match[1];
}

export function wearableSheetClient({ id, getAccessToken, request = createDriveFetchRequest({ sheets: true }), signal }) {
  const url = sheetOrigin + spreadsheetId(id);
  const send = async (path, body) => {
    if (signal?.aborted) throw new DriveError('aborted');
    const token = await getAccessToken();
    if (signal?.aborted) throw new DriveError('aborted');
    if (typeof token !== 'string' || !token || /[\r\n]/.test(token)) throw new DriveError('sign-in-required');
    const headers = { authorization: 'Bearer ' + token };
    if (body) headers['content-type'] = 'application/json';
    const result = await request({ url: url + path, method: body ? 'POST' : 'GET', headers,
      ...(body ? { body: JSON.stringify(body) } : {}), signal });
    if (signal?.aborted) throw new DriveError('aborted');
    return result.data;
  };
  async function describe(includeTitle = false) {
    const fields = (includeTitle ? 'properties(title),' : '') + 'sheets(properties(sheetId,title,hidden,gridProperties(rowCount,columnCount)))';
    const result = await send('?fields=' + encodeURIComponent(fields));
    if (!Array.isArray(result?.sheets)) throw new DriveError('invalid-spreadsheet');
    const tabs = new Map(result.sheets.map(sheet => [sheet.properties.title, sheet.properties]));
    const title = typeof result.properties?.title === 'string' ? result.properties.title.trim().slice(0, 256) : '';
    return { tabs, title };
  }
  const cells = result => {
    if (!result || result.values !== undefined && (!Array.isArray(result.values) || !result.values.every(Array.isArray))) throw new DriveError('invalid-spreadsheet');
    return result.values ?? [];
  };
  return {
    describe,
    metadata: async () => (await describe()).tabs,
    values: async range => {
      const result = await send('/values/' + encodeURIComponent(range) + '?valueRenderOption=UNFORMATTED_VALUE');
      return cells(result);
    },
    valuesMany: async ranges => {
      if (!Array.isArray(ranges) || !ranges.length || ranges.some(range => typeof range !== 'string' || !range)) throw new DriveError('invalid-sheet-ranges');
      const query = new URLSearchParams({ valueRenderOption: 'UNFORMATTED_VALUE', majorDimension: 'ROWS' });
      for (const range of ranges) query.append('ranges', range);
      const result = await send('/values:batchGet?' + query);
      if (!Array.isArray(result?.valueRanges) || result.valueRanges.length !== ranges.length) throw new DriveError('invalid-spreadsheet');
      return result.valueRanges.map(cells);
    },
    structure: requests => send(':batchUpdate', { requests }),
    write: data => send('/values:batchUpdate', { valueInputOption: 'RAW', data }),
  };
}

export function wearableRowFromCells(cells) {
  if (!Array.isArray(cells) || !cells.length || cells.every(value => value === '')) return null;
  const row = Object.fromEntries(wearableColumns.flatMap((field, index) => cells[index] === undefined || cells[index] === '' ? [] : [[field, cells[index]]]));
  if (['id', 'metric', 'provider', 'deviceId', 'deviceType'].some(field => typeof row[field] !== 'string' || !row[field]) ||
      numericFields.some(field => row[field] !== undefined && !Number.isFinite(row[field])) ||
      textFields.some(field => row[field] !== undefined && typeof row[field] !== 'string') ||
      !Number.isSafeInteger(row.observedAt) || row.observedAt < 0 || row.observedAt > 8.64e15) throw new DriveError('invalid-wearable-row');
  return row;
}

/** Reads only the UTC day tabs overlapping the selected interval. Times use a half-open range. */
export async function readWearableSheet({ spreadsheet, getAccessToken, request, signal, fromTimeMs, toTimeMs, metric, deviceId, provider, limit = 250, latestPerDayTimezone }) {
  if (![fromTimeMs, toTimeMs].every(Number.isSafeInteger) || fromTimeMs < 0 || toTimeMs <= fromTimeMs ||
      toTimeMs - fromTimeMs > dayMs * 7 + 3600000 || toTimeMs > 253402300800000 ||
      !Number.isInteger(limit) || limit < 1 || limit > 2000) throw new DriveError('invalid-wearable-query');
  let dayFormat;
  if (latestPerDayTimezone !== undefined) {
    if (typeof latestPerDayTimezone !== 'string' || !latestPerDayTimezone || !metric || !deviceId || !provider) throw new DriveError('invalid-wearable-query');
    try { dayFormat = new Intl.DateTimeFormat('en-US', { timeZone: latestPerDayTimezone, calendar: 'gregory', numberingSystem: 'latn', year: 'numeric', month: '2-digit', day: '2-digit' }); }
    catch { throw new DriveError('invalid-wearable-query'); }
  }
  const rootId = spreadsheetId(spreadsheet);
  const rootClient = wearableSheetClient({ id: rootId, getAccessToken, request, signal });
  const description = await rootClient.describe(true);
  const family = description.tabs.has(workbookCatalogTitle)
    ? parseWorkbookCatalog(await rootClient.values("'" + workbookCatalogTitle + "'!A1:E257"), rootId) : null;
  const parts = family ? family.filter(part => part.fromTimeMs < toTimeMs && part.toTimeMs > fromTimeMs) : [{ id: rootId }];
  const selected = [];
  const latestDays = new Map();
  const metrics = new Set();
  const sources = new Map();
  let matches = 0;
  const seen = new Set();
  const days = [];
  for (let day = Math.floor(fromTimeMs / dayMs) * dayMs; day < toTimeMs; day += dayMs) days.push(wearableDayTitle(day), cloudDayTitle(day));
  for (const part of parts) {
    const client = part.id === rootId ? rootClient : wearableSheetClient({ id: part.id, getAccessToken, request, signal });
    let tabs = part.id === rootId ? description.tabs : await client.metadata();
    if (family && !tabs.has(wearableSyncTab)) {
      if (tabs.has(cloudSyncTab)) throw new DriveError('sheet-binding-mismatch');
      continue; // Catalog registration intentionally precedes the first reading write.
    }
    if (family && (await client.values("'" + wearableSyncTab + "'!A1:G1"))[0]?.[6] !== part.datasetId) throw new DriveError('sheet-binding-mismatch');
    const indexes = [[wearableSyncTab, 'E2:F'], [cloudSyncTab, 'F2:G']].filter(([title]) => tabs.has(title));
    if (!indexes.length) throw new DriveError('invalid-wearable-sheet');
    const lastRows = new Map();
    for (const [title, columns] of indexes) {
      for (const [day, tail] of await client.values("'" + title + "'!" + columns)) {
        if (typeof day === 'string' && Number.isSafeInteger(tail)) lastRows.set(day, tail - 1);
      }
    }
    if ([...lastRows].some(([day, last]) => !tabs.has(day) || last > tabs.get(day).gridProperties?.rowCount)) tabs = await client.metadata();
  
    for (const title of days) {
      const tab = tabs.get(title), last = lastRows.get(title);
      if (!last) continue;
      if (!tab || tab.gridProperties?.columnCount < wearableColumns.length || last > tab.gridProperties?.rowCount) throw new DriveError('invalid-wearable-sheet');
      let pageSize = 4000;
      for (let first = 1; first <= last;) {
        let cells;
        try { cells = await client.values("'" + title + "'!A" + first + ':' + wearableLastColumn + Math.min(first + pageSize - 1, last)); }
        catch (error) {
          if (error.code !== 'response-limit' || pageSize === 1) throw error;
          pageSize = Math.floor(pageSize / 2);
          continue;
        }
        if (first === 1) {
          const header = cells.shift();
          if (!wearableColumns.every((column, i) => header?.[i] === column)) throw new DriveError('invalid-wearable-sheet');
        }
        if (!title.startsWith('Cloud ') && cells.length < Math.min(pageSize, last - first + 1) - (first === 1 ? 1 : 0)) throw new DriveError('invalid-wearable-sheet');
        for (const entry of cells) {
          const row = wearableRowFromCells(entry);
          if (!row || row.observedAt < fromTimeMs || row.observedAt >= toTimeMs) continue;
          metrics.add(row.metric);
          const sourceKey = JSON.stringify([row.provider, row.deviceId]);
          if (!sources.has(sourceKey) || row.deviceModel) sources.set(sourceKey, { provider: row.provider, deviceId: row.deviceId, deviceType: row.deviceType, deviceModel: row.deviceModel });
          if (metric && row.metric !== metric || deviceId && row.deviceId !== deviceId || provider && row.provider !== provider) continue;
          const readingKey = JSON.stringify([row.provider, row.deviceId, row.id]);
          if (seen.has(readingKey)) continue;
          seen.add(readingKey);
          matches++;
          if (dayFormat) {
            const day = dayFormat.format(row.observedAt);
            const previous = latestDays.get(day);
            if (!previous || compareNewest(row, previous) < 0) latestDays.set(day, row);
          } else selected.push(row);
        }
        if (selected.length > limit * 2) {
          selected.sort(compareNewest);
          selected.length = limit;
        }
        first += pageSize;
      }
    }
  
  }
  return { rows: (dayFormat ? [...latestDays.values()] : selected).sort(compareNewest).slice(0, limit), matches, metrics: [...metrics].sort(), sources: [...sources.values()],
    ...(description.title ? { title: description.title } : {}) };
}
const compareNewest = (a, b) => b.observedAt - a.observedAt || a.provider.localeCompare(b.provider) ||
  a.deviceId.localeCompare(b.deviceId) || a.id.localeCompare(b.id);
