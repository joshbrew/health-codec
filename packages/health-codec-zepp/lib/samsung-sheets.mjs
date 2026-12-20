import { canonicalJson, sha256 } from './data.mjs';
import { createCloudWearableWriter } from './cloud-wearable-writer.mjs';
import { spreadsheetId } from './google-sheets.mjs';
import { commitNativeSheetPage } from './native-sheet-page.mjs';
import { samsungOrigin, samsungSheetChange, samsungSheetMetrics } from './samsung-health-rows.mjs';

export { samsungSheetMetrics, samsungOrigin };
const maxNativePages = 16;

function syncScope(client) {
  if (client?.provider !== 'health-connect' || client.originAppIds?.length !== 1 || client.originAppIds[0] !== samsungOrigin ||
      !client.source?.targetUserId || !client.source.deviceId) throw Error('invalid-samsung-sheet-source');
  return sha256(canonicalJson(['samsung-health', client.source.targetUserId, client.source.deviceId, samsungOrigin]));
}

/** Read the saved backfill date so another foreground session can resume without knowing it in advance. */
export async function readSamsungSheetStart({ client, spreadsheet, getAccessToken, request, signal }) {
  const writer = await createCloudWearableWriter({ spreadsheet: spreadsheetId(spreadsheet), scope: await syncScope(client),
    getAccessToken, request, signal, checkpoint: true });
  const saved = await writer.getCheckpoint();
  if (!saved) return null;
  const state = JSON.parse(saved);
  if (state?.version !== 1 || !Number.isSafeInteger(state.fromTimeMs)) throw Error('invalid-samsung-sheet-checkpoint');
  return state.fromTimeMs;
}

/** One foreground sync at a time. Sheets owns the authoritative opaque checkpoints for this scoped Android source. */
export function createSamsungSheetPublisher({ client, spreadsheet, getAccessToken, request, fromTimeMs, metrics = ['steps', 'heartRate', 'sleep'], clock = Date.now }) {
  const id = spreadsheetId(spreadsheet);
  if (client?.provider !== 'health-connect' || client.originAppIds?.length !== 1 || client.originAppIds[0] !== samsungOrigin ||
      !client.source?.targetUserId || !client.source.deviceId || !Number.isSafeInteger(fromTimeMs) || fromTimeMs < 0 ||
      !Array.isArray(metrics) || !metrics.length || metrics.some(metric => !samsungSheetMetrics.includes(metric)) ||
      new Set(metrics).size !== metrics.length || typeof getAccessToken !== 'function') throw Error('invalid-samsung-sheet-source');
  const selected = [...metrics];
  let busy = false;
  return Object.freeze({
    async sync({ signal, maxPages = 6 } = {}) {
      if (busy) throw Error('samsung-sheet-busy');
      if (!Number.isInteger(maxPages) || maxPages < 1 || maxPages > maxNativePages) throw Error('invalid-samsung-page-budget');
      busy = true;
      try {
        const now = clock();
        if (!Number.isSafeInteger(now) || fromTimeMs >= now) throw Error('invalid-samsung-history-start');
        const scope = await syncScope(client);
        const { readAccess } = await client.readAccess(selected, { signal });
        const missingPermissions = selected.filter(metric => readAccess[metric] !== 'granted');
        if (missingPermissions.length === selected.length) return { pages: 0, written: 0, rows: 0, pending: false, missingPermissions };
        const openWriter = () => createCloudWearableWriter({ spreadsheet: id, scope, getAccessToken, request, signal, checkpoint: true });
        let writer = await openWriter();
        const saved = await writer.getCheckpoint();
        const savedState = saved ? JSON.parse(saved) : { version: 1, fromTimeMs, checkpoints: {} };
        if (savedState?.version !== 1 || savedState.fromTimeMs !== fromTimeMs) throw Error('samsung-sheet-history-start-mismatch');
        const { checkpoints } = savedState;
        if (!checkpoints || typeof checkpoints !== 'object' || Array.isArray(checkpoints) ||
            Object.keys(checkpoints).some(metric => !samsungSheetMetrics.includes(metric))) throw Error('invalid-samsung-sheet-checkpoint');
        let pages = 0, written = 0, rows = 0;
        const pending = new Set(selected.filter(metric => readAccess[metric] === 'granted'));
        while (pending.size && pages < maxPages) {
          for (const metric of pending) {
            if (pages >= maxPages) break;
            let state = checkpoints[metric];
            if (!state) state = { mode: 'history', toTimeMs: now, changes: await client.beginChanges(metric, { signal }) };
            if (!['history', 'changes'].includes(state.mode) || !state.changes) throw Error('invalid-samsung-sheet-checkpoint');
            const history = state.mode === 'history';
            const page = history
              ? await client.historyPage({ metric, fromTimeMs, toTimeMs: state.toTimeMs, cursor: state.history, pageSize: 32, signal })
              : await client.changesPage({ metric, cursor: state.changes, signal });
            if (page.hasMore && !page.nextCursor || !history && !page.nextCursor) throw Error('invalid-samsung-sheet-checkpoint');
            if (page.hasMore && page.nextCursor?.token === (history ? state.history : state.changes)?.token) throw Error('samsung-sheet-cursor-stalled');
            const last = new Map();
            for (const change of page.changes) last.set(change.type === 'delete' ? change.id : change.record.id, change);
            const windows = [];
            for (const change of last.values()) {
              // Keep the configured time floor for late upserts. Always allow a deletion to clear its existing record.
              const record = change.record;
              if (record && record.endTimeMs < fromTimeMs) {
                if (!history) windows.push(await samsungSheetChange({ type: 'delete', id: record.id }, metric, scope));
                continue;
              }
              windows.push(await samsungSheetChange(change, metric, scope));
            }
            checkpoints[metric] = history
              ? page.hasMore ? { ...state, history: page.nextCursor } : { mode: 'changes', changes: state.changes }
              : { mode: 'changes', changes: page.nextCursor };
            // Results and all cursors commit together. Retrying after a lost reply reads the saved native token first.
            const committed = await commitNativeSheetPage(writer, openWriter, windows, canonicalJson(savedState));
            writer = committed.writer;
            pages++;
            written += committed.written;
            rows += committed.rows;
            if (!history && !page.hasMore) pending.delete(metric);
          }
        }
        return { pages, written, rows, pending: pending.size > 0, missingPermissions };
      } finally { busy = false; }
    },
  });
}
