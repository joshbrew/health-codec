import { canonicalJson, sha256 } from './data.mjs';
import { DriveError } from './google-drive.mjs';
import { spreadsheetId } from './google-sheets.mjs';
import { googleHealthSheetMetrics, projectGoogleHealthWindow } from './google-health-rows.mjs';
import { createCloudWearableWriter } from './cloud-wearable-writer.mjs';

export { googleHealthSheetMetrics, projectGoogleHealthWindow };
const validId = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:@-]{0,127}$/.test(value);
const fail = code => { throw new DriveError(code); };
const quarterHour = 15 * 60 * 1000;
const denseMetrics = new Set(['heart-rate', 'heart-rate-variability', 'oxygen-saturation']);

async function publicationBlocks(window, projected, writer) {
  if (!denseMetrics.has(window.dataType)) return [projected];
  const start = Date.parse(window.range?.start), end = Date.parse(window.range?.end);
  if (window.range?.clock !== 'physical' || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end - start !== 86400000) fail('invalid-google-health-window');
  const groups = new Map();
  for (const row of projected.rows) {
    if (row.observedAt < start || row.observedAt >= end) fail('google-health-point-outside-window');
    const slot = Math.floor((row.observedAt - start) / quarterHour);
    if (!groups.has(slot)) groups.set(slot, []);
    groups.get(slot).push(row);
  }
  const ids = await Promise.all(Array.from({ length: 96 }, (_, slot) => sha256(canonicalJson([window.windowId, slot]))));
  return ids.flatMap((windowId, slot) => groups.has(slot) || writer.has(windowId) ? [{ windowId, rows: groups.get(slot) ?? [] }] : []);
}

/** Reuse an already configured CloudEngine. Calling sync is the only action that reads/writes. */
export function createGoogleHealthSheetPublisher({ engine, principalId, accountId, ownerId, targetUserId, metrics, store,
  scopesByMetric = {}, assembleWindows = async records => (await import('health-codec/cloud/google-health')).assembleGoogleHealthWindows(records) }) {
  if (![principalId, accountId, ownerId, targetUserId].every(validId) || !Array.isArray(metrics) || !metrics.length ||
      metrics.some(metric => !googleHealthSheetMetrics.includes(metric)) || new Set(metrics).size !== metrics.length ||
      typeof engine?.read !== 'function' || typeof engine.status !== 'function' ||
      typeof store?.load !== 'function' || typeof store.save !== 'function') fail('invalid-google-health-publisher');
  const selected = [...metrics];
  const auth = { principalId, accountId };
  let running = false;
  return Object.freeze({
    async sync({ spreadsheet, getAccessToken, request, signal, maxWindows = 12 }) {
      if (running) fail('cloud-sheet-busy');
      if (!Number.isInteger(maxWindows) || maxWindows < 1 || maxWindows > 32) fail('invalid-cloud-sheet-budget');
      running = true;
      try {
        const active = async () => {
          if (signal?.aborted) fail('aborted');
          const { account } = await engine.status(auth);
          if (account.providerId !== 'google-health' || account.id !== accountId || account.ownerId !== ownerId ||
              account.targetUserId !== targetUserId || account.status !== 'active') fail('google-health-account-mismatch');
          if (account.refreshPending || account.verificationPending) fail('temporary');
          return account;
        };
        const account = await active();
        const scope = await sha256(canonicalJson([ownerId, targetUserId, accountId, account.providerUserId]));
        const checkAccount = async () => {
          const current = await active();
          if (current.generation !== account.generation || current.providerUserId !== account.providerUserId) fail('google-health-account-changed');
        };
        spreadsheet = spreadsheetId(spreadsheet);
        const binding = await sha256(canonicalJson([scope, spreadsheet]));
        let state = await store.load() ?? { schema: 'health-codec.google-health.sheet-cursors.v1', binding, after: {}, work: {} };
        if (state.schema !== 'health-codec.google-health.sheet-cursors.v1' || state.binding !== binding || !state.after || !state.work) fail('cloud-sheet-binding-mismatch');
        state = structuredClone(state);
        let writer, written = 0, unchanged = 0, processed = 0, rows = 0, missingClock = 0, pending = false, waitingForPages = false;
        for (const metric of selected) {
          if (scopesByMetric[metric] && !account.scopes.includes(scopesByMetric[metric])) continue;
          const after = state.after[metric] ?? 0;
          if (!Number.isSafeInteger(after) || after < 0) fail('invalid-cloud-sheet-cursor');
          const scan = async (start, take) => {
            let cursor = start, count = 0;
            for (let page = 0; page < 256; page++) {
              const part = await engine.read({ ...auth, metric, after: cursor, limit: 250 });
              if (!part.records.length) return cursor;
              count += part.records.length;
              if (part.after <= cursor || count > 20000) fail('cloud-sheet-history-limit');
              for (const record of part.records) if (!record.deleted && record.source.generation === account.generation) take(record);
              cursor = part.after;
            }
            fail('cloud-sheet-history-limit');
          };
          const dirty = new Set(), delta = [];
          const cursor = await scan(after, record => {
            if (typeof record.data?.windowId !== 'string') fail('invalid-google-health-window');
            dirty.add(record.data.windowId);
            if (!after) delta.push(record);
          });
          if (cursor === after) continue;
          if (processed >= maxWindows && dirty.size) { pending = true; break; }
          // Updated records get a new store sequence. Read unchanged pages only for windows touched since the checkpoint.
          const records = delta;
          if (after && dirty.size) await scan(0, record => { if (dirty.has(record.data?.windowId)) records.push(record); });
          const windows = await assembleWindows(records);
          const incomplete = windows.length < dirty.size || windows.some(window => window.status === 'updating');
          if (incomplete) waitingForPages = true;
          const complete = windows.filter(window => window.status === 'complete').sort((a, b) => a.windowId.localeCompare(b.windowId));
          // A retry can skip already processed windows only while the store watermark is unchanged.
          const completed = new Set(state.work[metric]?.watermark === cursor ? state.work[metric].completed : []);
          const carried = state.work[metric]?.watermark === cursor ? state.work[metric].blocks ?? {} : {};
          for (const window of complete) {
            if (completed.has(window.windowId)) continue;
            if (processed >= maxWindows || written >= maxWindows) { pending = true; break; }
            if (window.dataType !== metric) fail('invalid-google-health-window');
            const projected = await projectGoogleHealthWindow(window, scope);
            await checkAccount();
            writer ??= await createCloudWearableWriter({ spreadsheet, scope, getAccessToken, request, signal });
            const blocks = await publicationBlocks(window, projected, writer);
            const savedBlocks = new Set(carried[window.windowId] ?? []);
            for (const block of blocks) {
              if (savedBlocks.has(block.windowId)) continue;
              if (written >= maxWindows) { pending = true; break; }
              const result = await writer.replace(block);
              savedBlocks.add(block.windowId);
              carried[window.windowId] = [...savedBlocks];
              state.work[metric] = { watermark: cursor, completed: [...completed], blocks: carried };
              await store.save(state);
              if (result.unchanged) unchanged++;
              else { written++; rows += result.rows; }
            }
            if (blocks.some(block => !savedBlocks.has(block.windowId))) break;
            completed.add(window.windowId);
            delete carried[window.windowId];
            state.work[metric] = { watermark: cursor, completed: [...completed], blocks: carried };
            await store.save(state);
            processed++;
            missingClock += projected.missingClock;
          }
          if (complete.every(window => completed.has(window.windowId)) && !incomplete) {
            state.after[metric] = cursor;
            delete state.work[metric];
            await store.save(state);
          }
        }
        return { written, unchanged, rows, missingClock, pending, waitingForPages };
      } finally { running = false; }
    },
  });
}
