import { canonicalJson, sha256 } from './data.mjs';
import { DriveError } from './google-drive.mjs';
import { cloudDayTitle, cloudSyncTab, wearableColumns, wearableLastColumn, wearableSheetClient } from './google-sheets.mjs';

const hiddenHeader = ['windowId', 'revision', 'blocks', 'scope', 'schema', 'utcDay', 'nextSheetRow'];
const version = 'health-codec.cloud.sheets.v1';
const limit = 1000000;
const cells = wearableColumns.length;
const a1 = (title, range) => "'" + title + "'!" + range;
const hex = /^[a-f0-9]{64}$/;
const grid = (title, columnCount, rowCount) => ({ title, gridProperties: { columnCount, rowCount, frozenRowCount: 1 } });
const emptyRow = Array(cells).fill('');
const fail = code => { throw new DriveError(code); };

function parseState(values, scope) {
  const header = values[0];
  if (!hiddenHeader.every((field, index) => header?.[index] === field) || header[7] !== version || header[8] !== scope) fail('cloud-sheet-binding-mismatch');
  const windows = new Map(), days = new Map();
  let nextWindow = 2, nextDay = 2;
  for (let i = 1; i < values.length; i++) {
    const [id, revision, rawBlocks, , , day, tail] = values[i];
    if (id) {
      const blocks = JSON.parse(rawBlocks);
      if (!hex.test(id) || !hex.test(revision) || windows.has(id) || !Array.isArray(blocks) || blocks.length > 14 ||
          blocks.some(b => !Array.isArray(b) || b.length !== 3 || !/^Cloud Readings \d{4}-\d{2}-\d{2}$/.test(b[0]) ||
            !Number.isSafeInteger(b[1]) || b[1] < 2 || !Number.isSafeInteger(b[2]) || b[2] < 1 || b[2] > 5000)) fail('invalid-cloud-sheet-state');
      windows.set(id, { index: i + 1, revision, blocks });
      nextWindow = i + 2;
    }
    if (day) {
      if (!/^Cloud Readings \d{4}-\d{2}-\d{2}$/.test(day) || !Number.isSafeInteger(tail) || tail < 2 || tail > 400001 || days.has(day)) fail('invalid-cloud-sheet-state');
      days.set(day, { index: i + 1, tail });
      nextDay = i + 2;
    }
  }
  return { windows, days, nextWindow, nextDay };
}

/** One serialized writer per workbook. Every complete cloud window replaces its earlier snapshot atomically. */
export async function createCloudWearableWriter({ spreadsheet, scope, getAccessToken, request, signal, checkpoint = false }) {
  if (!hex.test(scope)) fail('invalid-cloud-sheet-scope');
  const client = wearableSheetClient({ id: spreadsheet, getAccessToken, request, signal });
  let tabs = await client.metadata(), stateTab = tabs.get(cloudSyncTab);
  if (!stateTab) {
    const ids = new Set([...tabs.values()].map(tab => tab.sheetId));
    let sheetId = 1024002;
    while (ids.has(sheetId)) sheetId++;
    await client.structure([
      { addSheet: { properties: { sheetId, ...grid(cloudSyncTab, checkpoint ? 10 : 9, 100), hidden: true } } },
      { updateCells: { start: { sheetId, rowIndex: 0, columnIndex: 0 },
        rows: [{ values: [...hiddenHeader, version, scope].map(stringValue => ({ userEnteredValue: { stringValue } })) }],
        fields: 'userEnteredValue' } },
    ]);
    stateTab = { sheetId, gridProperties: { rowCount: 100, columnCount: checkpoint ? 10 : 9 } };
  }
  const state = parseState(await client.values(a1(cloudSyncTab, 'A1:I')), scope);
  if (checkpoint && stateTab.gridProperties.columnCount !== 10) fail('cloud-sheet-binding-mismatch');
  let busy = false, poisoned = false;
  return {
    has(windowId) { return state.windows.has(windowId); },
    async getCheckpoint() {
      if (!checkpoint) fail('cloud-sheet-checkpoint-disabled');
      return (await client.values(a1(cloudSyncTab, 'J1:J1')))[0]?.[0] || null;
    },
    async replace({ windowId, rows }) {
      const [result] = await this.replaceMany([{ windowId, rows }]);
      return result;
    },
    async replaceMany(windows, nextCheckpoint) {
      if (busy || poisoned) fail('cloud-sheet-reopen-required');
      if (!Array.isArray(windows) || windows.length > 128 || new Set(windows.map(window => window.windowId)).size !== windows.length) fail('cloud-sheet-window-limit');
      if (nextCheckpoint !== undefined && (!checkpoint || typeof nextCheckpoint !== 'string' || nextCheckpoint.length > 49000)) fail('cloud-sheet-checkpoint-limit');
      busy = true;
      try {
        const results = [], data = [], newTabs = new Map(), targets = new Map(), dayUpdates = new Map();
        let stateRows = 1;
        for (const { windowId, rows } of windows) {
          if (!hex.test(windowId) || !Array.isArray(rows) || rows.length > 5000) fail('cloud-sheet-window-limit');
          const groups = new Map();
          const ids = new Set();
          for (const row of rows) {
            if (!hex.test(row.id) || ids.has(row.id) || !Number.isSafeInteger(row.observedAt) || row.observedAt < 0 ||
                row.observedAt >= 253402300800000 || [row.metric, row.provider, row.deviceId, row.deviceType].some(value => typeof value !== 'string' || !value)) fail('invalid-cloud-sheet-row');
            ids.add(row.id);
            const title = cloudDayTitle(row.observedAt);
            if (!groups.has(title)) groups.set(title, []);
            groups.get(title).push(wearableColumns.map(key => row[key] ?? ''));
          }
          const ordered = [...groups.entries()].sort(([left], [right]) => left.localeCompare(right));
          for (const [, values] of ordered) values.sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]));
          if (groups.size > 14) fail('cloud-sheet-window-limit');
          const revision = await sha256(JSON.stringify(ordered));
          const old = state.windows.get(windowId);
          if (old?.revision === revision || !old && !rows.length) { results.push({ unchanged: true, rows: rows.length }); continue; }
          const index = old?.index ?? state.nextWindow++;
          const previous = new Map((old?.blocks ?? []).map(block => [block[0], block]));
          const blocks = [];
          stateRows = Math.max(stateRows, index);
          for (const title of new Set([...ordered.map(([day]) => day), ...previous.keys()])) {
            const values = groups.get(title) ?? [];
            const oldBlock = previous.get(title);
            const day = state.days.get(title) ?? { index: state.nextDay++, tail: 2 };
            const tab = tabs.get(title);
            if (!tab && !newTabs.has(title) && day.tail !== 2 || oldBlock && oldBlock[1] + oldBlock[2] > day.tail) fail('invalid-cloud-sheet-state');
            const reuse = oldBlock && values.length <= oldBlock[2];
            const first = reuse ? oldBlock[1] : day.tail;
            const tail = reuse || !values.length ? day.tail : day.tail + values.length;
            if (tail > 400001) fail('cloud-sheet-day-full');
            (tab ? targets : newTabs).set(title, tail - 1);
            if (values.length) {
              const insertHeader = day.tail === 2;
              const padded = reuse ? [...values, ...Array(oldBlock[2] - values.length).fill(emptyRow)] : values;
              data.push({ range: a1(title, 'A' + (insertHeader ? 1 : first) + ':' + wearableLastColumn + (first + padded.length - 1)),
                values: insertHeader ? [wearableColumns, ...padded] : padded });
              blocks.push([title, first, values.length]);
            }
            if (oldBlock && (!reuse || !values.length)) {
              data.push({ range: a1(title, 'A' + oldBlock[1] + ':' + wearableLastColumn + (oldBlock[1] + oldBlock[2] - 1)),
                values: Array(oldBlock[2]).fill(emptyRow) });
            }
            if (!state.days.has(title) || tail !== day.tail) {
            dayUpdates.set(day.index, [title, tail]);
              state.days.set(title, { index: day.index, tail });
              stateRows = Math.max(stateRows, day.index);
            }
          }
          data.push({ range: a1(cloudSyncTab, 'A' + index + ':C' + index), values: [[windowId, revision, canonicalJson(blocks)]] });
          state.windows.set(windowId, { index, revision, blocks });
          results.push({ unchanged: false, rows: rows.length });
        }
        for (const [index, row] of dayUpdates) data.push({ range: a1(cloudSyncTab, 'F' + index + ':G' + index), values: [row] });
        if (nextCheckpoint !== undefined) data.push({ range: a1(cloudSyncTab, 'J1:J1'), values: [[nextCheckpoint]] });
        if (!data.length) return results;
        if (new TextEncoder().encode(JSON.stringify(data)).length > limit) fail('cloud-sheet-window-limit');
        const structure = [...newTabs].map(([title, last]) => ({ addSheet: { properties: grid(title, cells, Math.ceil(last / 250) * 250) } }));
        targets.set(cloudSyncTab, stateRows);
        for (const [title, target] of targets) {
          const tab = title === cloudSyncTab ? stateTab : tabs.get(title);
          if (tab.gridProperties.rowCount < target) structure.push({ appendDimension: {
            sheetId: tab.sheetId, dimension: 'ROWS', length: Math.ceil((target - tab.gridProperties.rowCount) / 250) * 250,
          } });
        }
        if (structure.length) {
          await client.structure(structure);
          tabs = await client.metadata();
          stateTab = tabs.get(cloudSyncTab);
        }
        await client.write(data);
        return results;
      } catch (error) {
        // Reopen after ambiguous I/O so the remote revision, allocation and retry remain authoritative.
        poisoned = true;
        throw error;
      } finally { busy = false; }
    },
  };
}
