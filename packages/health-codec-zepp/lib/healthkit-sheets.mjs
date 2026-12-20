import { canonicalJson, sha256 } from './data.mjs';
import { createCloudWearableWriter } from './cloud-wearable-writer.mjs';
import { spreadsheetId } from './google-sheets.mjs';
import { healthKitSheetChange } from './healthkit-sheet-rows.mjs';
import { commitNativeSheetPage } from './native-sheet-page.mjs';

export const healthKitSheetMetrics = Object.freeze([
  'steps', 'heartRate', 'sleep', 'restingHeartRate', 'bloodOxygen', 'respiratoryRate', 'hrvSdnn', 'activeEnergy', 'bodyMass', 'nutrition',
]);
const defaultMetrics = ['steps', 'heartRate', 'sleep'];
const activeWorkbooks = new Set();
const validStart = value => Number.isSafeInteger(value) && value >= 0 && value < 253402300800000;

function syncScope(client) {
  if (client?.provider !== 'healthkit' || !Array.isArray(client.originAppIds) ||
      !client.source?.targetUserId || !client.source.deviceId) throw Error('invalid-healthkit-sheet-source');
  return sha256(canonicalJson(['healthkit', client.source.targetUserId, client.source.deviceId, client.originAppIds]));
}

function readState(saved) {
  if (!saved) return null;
  const state = JSON.parse(saved);
  if (state?.version !== 1 || !validStart(state.fromTimeMs) || !state.anchors ||
      typeof state.anchors !== 'object' || Array.isArray(state.anchors) ||
      Object.entries(state.anchors).some(([metric, anchor]) => !healthKitSheetMetrics.includes(metric) ||
        anchor?.kind !== 'changes' || anchor.metric !== metric || anchor.fromTimeMs !== state.fromTimeMs || typeof anchor.token !== 'string' || !anchor.token)) {
    throw Error('invalid-healthkit-sheet-checkpoint');
  }
  return state;
}

/** Read the workbook's original lower bound, or null when no page has been committed. */
export async function readHealthKitSheetStart({ client, spreadsheet, getAccessToken, request, signal }) {
  const writer = await createCloudWearableWriter({ spreadsheet: spreadsheetId(spreadsheet), scope: await syncScope(client),
    getAccessToken, request, signal, checkpoint: true });
  return readState(await writer.getCheckpoint())?.fromTimeMs ?? null;
}

/** Publish foreground HealthKit anchor pages to a dedicated, owner-only workbook. */
export function createHealthKitSheetPublisher({ client, spreadsheet, getAccessToken, request, fromTimeMs, metrics = defaultMetrics, clock = Date.now }) {
  const id = spreadsheetId(spreadsheet);
  if (!validStart(fromTimeMs) || typeof getAccessToken !== 'function' || !Array.isArray(metrics) || !metrics.length ||
      metrics.some(metric => !healthKitSheetMetrics.includes(metric)) || new Set(metrics).size !== metrics.length) {
    throw Error('invalid-healthkit-sheet-options');
  }
  const selected = [...metrics];
  // Rotate within this instance if a caller picks a page budget smaller than the number of metrics.
  let nextMetric = 0;
  return Object.freeze({
    async sync({ signal, maxPages = Math.max(6, selected.length) } = {}) {
      if (activeWorkbooks.has(id)) throw Error('healthkit-sheet-busy');
      if (!Number.isInteger(maxPages) || maxPages < 1 || maxPages > 16) throw Error('invalid-healthkit-page-budget');
      activeWorkbooks.add(id);
      try {
        const now = clock();
        if (!validStart(now) || fromTimeMs >= now) throw Error('invalid-healthkit-history-start');
        const scope = await syncScope(client);
        const openWriter = () => createCloudWearableWriter({ spreadsheet: id, scope, getAccessToken, request, signal, checkpoint: true });
        let writer = await openWriter();
        const saved = readState(await writer.getCheckpoint());
        const state = saved ?? { version: 1, fromTimeMs, anchors: {} };
        // A partial first page must bind the date even when its advancing anchor cannot be committed yet.
        let splitCheckpoint = saved ? undefined : canonicalJson(state);
        if (state.fromTimeMs !== fromTimeMs) throw Error('healthkit-sheet-history-start-mismatch');
        const pending = new Set(selected);
        const changed = new Set();
        const emptyMetrics = [];
        let pages = 0, written = 0, rows = 0;
        while (pending.size && pages < maxPages) {
          const metric = selected[nextMetric];
          nextMetric = (nextMetric + 1) % selected.length;
          if (!pending.has(metric)) continue;
          const cursor = state.anchors[metric];
          const page = await client.changesPage({ metric, fromTimeMs, cursor, pageSize: 32, signal });
          pages++;
          if (!page.changes.length) {
            if (page.hasMore) throw Error('healthkit-sheet-cursor-stalled');
            // HealthKit hides read grants. An empty query must not establish or advance an anchor.
            if (!changed.has(metric)) emptyMetrics.push(metric);
            pending.delete(metric);
            continue;
          }
          if (!page.nextCursor?.token || page.nextCursor.token === cursor?.token) throw Error('healthkit-sheet-cursor-stalled');
          changed.add(metric);
          const last = new Map();
          for (const change of page.changes) last.set(change.type === 'delete' ? change.id : change.record.id, change);
          const windows = await Promise.all([...last.values()].map(change => healthKitSheetChange(change, metric, scope)));
          state.anchors[metric] = page.nextCursor;
          const committed = await commitNativeSheetPage(writer, openWriter, windows, canonicalJson(state), splitCheckpoint);
          splitCheckpoint = undefined;
          writer = committed.writer;
          written += committed.written;
          rows += committed.rows;
          if (!page.hasMore) pending.delete(metric);
        }
        return { pages, written, rows, pending: pending.size > 0, emptyMetrics };
      } finally { activeWorkbooks.delete(id); }
    },
  });
}
