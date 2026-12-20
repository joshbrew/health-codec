import { DriveError, driveBatchRows, parseDriveBatch, validateManifest } from './google-drive.mjs';
import { wearableColumns, wearableLastColumn, wearableDayTitle, wearableRowFromCells, wearableSheetClient, wearableSyncTab } from './google-sheets.mjs';

const stateTitle = wearableSyncTab;
const stateHeader = ['fileId', 'sha256', 'nextRow', 'complete', 'utcDay', 'nextSheetRow'];
const stateRange = "'" + stateTitle + "'!";
const maxGridRows = 400000;
const range = (title, first, count) => "'" + title + "'!A" + first + ':' + wearableLastColumn + (first + count - 1);
const budget = 750000;
const normalized = {
  heartRate: [r => r.bpm ?? r.native?.current ?? r.native?.last, 'bpm'],
  steps: [r => r.native?.current, 'count'],
  sleep: [r => r.native?.info?.totalTime, 'min'],
  calories: [r => r.native?.current, 'kcal'],
  standing: [r => r.native?.current, 'h'],
  fatBurning: [r => r.native?.current, 'min'],
  pai: [r => r.native?.total, 'score'],
  bloodOxygen: [r => r.native?.value, '%'],
  stress: [r => r.native?.value, 'score'],
  battery: [r => r.native?.current, '%'],
  compass: [r => r.headingDegrees, 'deg'],
  barometer: [r => r.pressureHpa, 'hPa'],
  accelerometer: [() => undefined, 'cm/s²'],
  gyroscope: [() => undefined, 'deg/s'],
  location: [() => undefined, 'deg'],
};

function cellsFor(row) {
  const [read, unit] = normalized[row.metric] || [];
  const native = row.nativeJson && JSON.parse(row.nativeJson);
  const value = read?.({ ...row, native });
  return wearableColumns.map(key => {
    if (key === 'value') return Number.isFinite(value) ? value : '';
    if (key === 'unit') return unit ?? '';
    if (key === 'nativeJson' && row.nativeJson?.length > 49000) return '';
    return row[key] ?? '';
  });
}

function sheetLedger(values, datasetId) {
  const header = values[0];
  if (!stateHeader.every((name, index) => header?.[index] === name) || header[6] !== datasetId) throw new DriveError('sheet-binding-mismatch');
  const files = new Map(), days = new Map();
  let nextFile = 2, nextDay = 2;
  for (let i = 1; i < values.length; i++) {
    const [fileId, hash, offset, done, day, tail] = values[i];
    const present = value => value !== undefined && value !== '';
    if (!present(fileId) && [hash, offset, done].some(present) || !present(day) && present(tail) || values[i].slice(6).some(present)) throw new DriveError('invalid-sheet-sync-state');
    if (present(fileId)) {
      if (typeof fileId !== 'string' || typeof hash !== 'string' || !/^[A-Za-z0-9_-]{1,256}$/.test(fileId) || !/^[a-f0-9]{64}$/.test(hash) ||
          !Number.isSafeInteger(offset) || offset < 0 || ![true, false].includes(done) || files.has(fileId)) throw new DriveError('invalid-sheet-sync-state');
      files.set(fileId, { index: i + 1, hash, offset, done });
      nextFile = i + 2;
    }
    if (present(day)) {
      if (typeof day !== 'string' || !/^Readings \d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(day.slice(9))) || wearableDayTitle(Date.parse(day.slice(9))) !== day || !Number.isSafeInteger(tail) ||
          tail < 2 || tail > maxGridRows + 1 || days.has(day)) throw new DriveError('invalid-sheet-sync-state');
      days.set(day, { index: i + 1, tail });
      nextDay = i + 2;
    }
  }
  return { files, days, nextFile, nextDay };
}

/** One serialized writer per spreadsheet. Commits each row block and its independent checkpoint atomically. */
export async function syncZeppSheet({ spreadsheet, manifest, readBatch, getAccessToken, request, signal, maxWrites = 3 }) {
  if (!Number.isInteger(maxWrites) || maxWrites < 1 || maxWrites > 8) throw new DriveError('invalid-sheet-write-budget');
  validateManifest(manifest);
  manifest = { ...manifest, batches: manifest.batches.map(batch => Object.freeze({ ...batch })) };
  const client = wearableSheetClient({ id: spreadsheet, getAccessToken, request, signal });
  const tabs = await client.metadata();
  const properties = (title, columnCount, rowCount, hidden) => ({ title, ...(hidden ? { hidden } : {}),
    gridProperties: { columnCount, rowCount, frozenRowCount: 1 } });
  let state = tabs.get(stateTitle);
  if (!state) {
    if ([...tabs.keys()].some(title => /^Readings \d{4}-\d{2}-\d{2}$/.test(title))) throw new DriveError('sheet-sync-state-missing');
    const ids = new Set([...tabs.values()].map(tab => tab.sheetId));
    let sheetId = 1024001;
    while (ids.has(sheetId)) sheetId++;
    await client.structure([
      { addSheet: { properties: { sheetId, ...properties(stateTitle, 7, 100, true) } } },
      { updateCells: { start: { sheetId, rowIndex: 0, columnIndex: 0 },
        rows: [{ values: [...stateHeader, manifest.datasetId].map(stringValue => ({ userEnteredValue: { stringValue } })) }],
        fields: 'userEnteredValue' } },
    ]);
    state = { sheetId, gridProperties: { rowCount: 100, columnCount: 7 } };
  }
  const validGrid = (tab, columns, rows) => Number.isSafeInteger(tab?.gridProperties?.rowCount) && tab.gridProperties.rowCount >= rows &&
    Number.isSafeInteger(tab.gridProperties.columnCount) && tab.gridProperties.columnCount >= columns;
  if (!validGrid(state, 7, 1)) throw new DriveError('invalid-sheet-sync-state');
  const ledger = sheetLedger(await client.values(stateRange + 'A1:G'), manifest.datasetId);
  const checkedDays = new Set();
  for (const batch of manifest.batches) {
    const previous = ledger.files.get(batch.fileId);
    if (previous && previous.hash !== batch.sha256) throw new DriveError('sheet-batch-changed');
  }
  const pending = manifest.batches.filter(batch => !ledger.files.get(batch.fileId)?.done);
  let writes = 0, count = 0, completed = 0;
  for (const batch of pending) {
    if (writes >= maxWrites) break;
    const decoded = await parseDriveBatch(await readBatch(batch), batch.sha256);
    if (decoded.datasetId !== manifest.datasetId || decoded.records.length !== batch.count ||
        Math.min(...decoded.records.map(row => row.observedAt)) !== batch.startTimeMs || Math.max(...decoded.records.map(row => row.observedAt)) !== batch.endTimeMs) throw new DriveError('batch-mismatch');
    // Stable row order is used only as an offset within this immutable, hash-verified batch.
    const rows = [...new Map(driveBatchRows(decoded).map(row => [row.id, row])).values()];
    const checkpoint = ledger.files.get(batch.fileId) ?? { index: ledger.nextFile++, offset: 0 };
    if (checkpoint.offset > rows.length) throw new DriveError('invalid-sheet-sync-state');
    while (writes < maxWrites) {
      let next = checkpoint.offset;
      let bytes = 0;
      const groups = new Map();
      for (; next < rows.length && next < checkpoint.offset + 500; next++) {
        const row = rows[next];
        if (row.observedAt >= 253402300800000) throw new DriveError('sheet-date-out-of-range');
        const day = wearableDayTitle(row.observedAt);
        const cells = cellsFor(row);
        bytes += new TextEncoder().encode(JSON.stringify(cells)).length;
        if (next > checkpoint.offset && (bytes > budget || !groups.has(day) && groups.size >= 8)) break;
        if (!groups.has(day)) groups.set(day, []);
        groups.get(day).push(cells);
      }
      const done = next === rows.length;
      const data = [{ range: stateRange + 'A' + checkpoint.index + ':D' + checkpoint.index,
        values: [[batch.fileId, batch.sha256, next, done]] }];
      const structure = [];
      let stateRows = checkpoint.index;
      for (const [title, cells] of groups) {
        const day = ledger.days.get(title) ?? { index: ledger.nextDay++, tail: 2 };
        let tab = tabs.get(title);
        if (!tab && day.tail !== 2) throw new DriveError('sheet-tab-missing');
        if (tab && !checkedDays.has(title)) {
          if (!validGrid(tab, wearableColumns.length, day.tail - 1)) throw new DriveError('invalid-wearable-sheet');
          if (day.tail === 2) {
            // An empty tab can survive structural creation followed by a failed values write.
            // Nonempty cells without a checkpoint must never be overwritten as a fresh day.
            if ((await client.values(range(title, 1, tab.gridProperties.rowCount))).length) throw new DriveError('sheet-untracked-data');
          } else {
            const [header, boundary] = await client.valuesMany([range(title, 1, 1), range(title, day.tail - 1, 1)]);
            if (!wearableColumns.every((name, i) => header[0]?.[i] === name) || !wearableRowFromCells(boundary[0]) ||
                wearableDayTitle(boundary[0][1]) !== title) throw new DriveError('invalid-wearable-sheet');
          }
          checkedDays.add(title);
        }
        const target = day.tail + cells.length - 1;
        if (target > maxGridRows) throw new DriveError('sheet-day-full');
        if (!tab) {
          // The known namespace is managed by this writer. IDs are assigned by Google.
          structure.push({ addSheet: { properties: properties(title, wearableColumns.length, Math.ceil(target / 250) * 250) } });
        } else if (tab.gridProperties.rowCount < target) {
          structure.push({ appendDimension: { sheetId: tab.sheetId, dimension: 'ROWS', length: Math.ceil((target - tab.gridProperties.rowCount) / 250) * 250 } });
        }
        const first = day.tail === 2 ? 1 : day.tail;
        const values = first === 1 ? [wearableColumns, ...cells] : cells;
        data.push({ range: range(title, first, values.length), values });
        data.push({ range: stateRange + 'E' + day.index + ':F' + day.index, values: [[title, target + 1]] });
        stateRows = Math.max(stateRows, day.index);
        ledger.days.set(title, { index: day.index, tail: target + 1 });
      }
      if (state.gridProperties.rowCount < stateRows) {
        structure.push({ appendDimension: { sheetId: state.sheetId, dimension: 'ROWS', length: Math.ceil((stateRows - state.gridProperties.rowCount) / 100) * 100 } });
      }
      if (structure.length) {
        await client.structure(structure);
        const updated = await client.metadata();
        for (const [title, tab] of updated) tabs.set(title, tab);
        state = tabs.get(stateTitle);
      }
      await client.write(data);
      for (const title of groups.keys()) checkedDays.add(title);
      count += next - checkpoint.offset;
      checkpoint.offset = next;
      writes++;
      if (done) { completed++; break; }
    }
  }
  return { rows: count, completed, pending: pending.length - completed };
}
