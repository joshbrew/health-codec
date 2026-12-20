import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { startReceiver } from './receiver.mjs';
import { createEncryptedStateFile, createMemoryState } from './state-store.mjs';
import { createGoogleSession } from './google-session.mjs';
import { createDriveFetchRequest, createGoogleDriveArchive, DriveError, readGoogleDriveFile } from '../lib/google-drive.mjs';
import { createSensorDriveQueue } from '../lib/queue.mjs';
import { syncZeppSheet } from '../lib/zepp-sheets-sync.mjs';
import { createHostSyncTask } from './sync-task.mjs';
import { wearableSheetClient } from '../lib/google-sheets.mjs';
import { publishWorkbookCatalog, workbookExtent, openWorkbookExtent, seedWorkbookCheckpoint } from '../lib/workbook-family.mjs';
import { createHarvestTelemetry } from './telemetry.mjs';
import { createCalendarDelivery, calendarScopes } from '../lib/calendar-delivery.mjs';

const directory = dirname(fileURLToPath(import.meta.url));
const acquisitionStates = new Set(['reauthorization-required', 'disconnected', 'missing-grant', 'unscheduled', 'blocked', 'retrying', 'scheduled']);
const accountStates = new Set(['unlinked', 'active', 'revoked', 'reauthorization-required']);
const acquisitionCodes = new Set(['rate-limited', 'transient', 'deadline', 'forbidden', 'protocol', 'capacity', 'provider-error']);
const queueCodes = new Set(['queue-binding-mismatch', 'invalid-queue-state', 'invalid-prepared-batch', 'invalid-committed-batch', 'state-unavailable', 'state-limit', 'closed']);
const queueCode = error => queueCodes.has(error?.code) ? error.code : queueCodes.has(error?.message) ? error.message : null;
const equal = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));return x.length === y.length && timingSafeEqual(x, y); };
const parseBody = async request => {
  let size = 0;const chunks = [];
  for await (const chunk of request) { size += chunk.length;if (size > 32768) throw Error('request-limit');chunks.push(chunk); }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
};
/** Single-owner development host. Production applications supply their own authenticated principal, TLS ingress and isolated stores. */
export async function startGoogleHost({ port = 8789, dataDirectory = resolve(directory, '../.local/google'), stateKey,
  clientId = process.env.HC_GOOGLE_CLIENT_ID, clientSecret = process.env.HC_GOOGLE_CLIENT_SECRET,
  session: suppliedSession, request: suppliedRequest, flushIntervalMs = 60000, googleHealth, calendar,
  rotateAtBatches = 3500, maxWorkbookCells = 8000000, expectedIntervalMs = 60000, staleAfterMs = 300000 } = {}) {
  const request = suppliedRequest ?? createDriveFetchRequest({ sheets: true, calendar: !!calendar });
  if (!Number.isInteger(rotateAtBatches) || rotateAtBatches < 1 || rotateAtBatches > 3500 || !Number.isInteger(maxWorkbookCells) || maxWorkbookCells < 50000 || maxWorkbookCells > 8000000) throw Error('invalid-rotation-limits');
  if (!Number.isInteger(flushIntervalMs) || flushIntervalMs < 100 || flushIntervalMs > 3600000) throw Error('invalid-flush-interval');
  const healthInterval = googleHealth?.everyMs ?? 600000;
  if (googleHealth && (typeof googleHealth.publisher?.sync !== 'function' || !Number.isInteger(healthInterval) || healthInterval < 60000 || healthInterval > 3600000)) throw Error('invalid-google-health-sheets');
  const stores = new Map();
  const store = name => {
    if (!stores.has(name)) stores.set(name, stateKey ? createEncryptedStateFile(resolve(dataDirectory, name + '.bin'), stateKey) : createMemoryState());
    return stores.get(name);
  };
  const session = suppliedSession || createGoogleSession({ clientId, clientSecret, redirectUri: `http://127.0.0.1:${port}/oauth/callback`, store: store('google-session'), extraScopes: calendar ? calendarScopes : [] });
  let settings = await store('settings').load() || { token: randomBytes(32).toString('hex'), deviceId: crypto.randomUUID() };
  await store('settings').save(settings);
  let archive, queue, profile, lastError = '', busy = false, closed = false;
  let activeOperation, closing;
  let sheetsError = '', sheetsPending = null;
  let healthError = '', healthResult = null;
  let calendarQueue, calendarError = '', telemetryError = '';
  let resumeConnection = false;
  const telemetry = createHarvestTelemetry({ store: store('telemetry'), expectedIntervalMs, staleAfterMs });
  const diagnose = async action => { try { await action();telemetryError = ''; } catch { telemetryError = 'telemetry-unavailable'; } };
  const hostLifetime = new AbortController();
  const browserSession = randomBytes(32).toString('hex'), csrf = randomBytes(32).toString('hex');
  let base = `http://127.0.0.1:${port}`;
  const checkOpen = () => { if (closed) throw Error('closed'); };
  const exclusive = async fn => {
    checkOpen();if (busy) throw Error('busy');busy = true;
    const operation = Promise.resolve().then(() => { checkOpen();return fn(); });activeOperation = operation;
    try { return await operation; }
    finally { busy = false;if (activeOperation === operation) activeOperation = undefined; }
  };
  const saveSettings = () => store('settings').save(settings);
  const historyState = () => {
    if (!settings.historyQueue) settings.historyQueue = [];
    if (!settings.historyDone) settings.historyDone = [];
    if (!Array.isArray(settings.historyQueue) || !Array.isArray(settings.historyDone) || settings.historyQueue.length + settings.historyDone.length > 10000 ||
        settings.historyQueue.some(page => !/^[A-Za-z0-9_-]{1,256}$/.test(page?.fileId) || !/^[a-f0-9]{64}$/.test(page.sha256)) ||
        settings.historyDone.some(id => typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,256}$/.test(id))) throw new DriveError('invalid-history-state');
  };
  const enqueueHistory = page => {
    historyState();if (page && !settings.historyDone.includes(page.fileId) && !settings.historyQueue.some(item => item.fileId === page.fileId)) {
      if (settings.historyQueue.length + settings.historyDone.length >= 10000) throw new DriveError('history-full');
      settings.historyQueue.push({ ...page });
    }
  };
  async function rotateArchive() {
    const manifest = await archive.getManifest(settings.dataset);
    if (!settings.rotationPlan && manifest.batches.length < rotateAtBatches) return;
    if (!settings.rotationPlan) { settings.rotationPlan = await archive.prepareRotation(settings.dataset);await saveSettings(); }
    const plan = settings.rotationPlan;
    await archive.commitRotation(settings.dataset, plan);
    enqueueHistory({ fileId: plan.fileId, sha256: plan.sha256 });
    delete settings.rotationPlan;await saveSettings();
  }
  async function syncSheets() {
    const dataset = settings.dataset;
    const manifest = await archive.getManifest(dataset);
    const getAccessToken = () => session.accessToken();
    historyState();enqueueHistory(manifest.previous);
    const parts = settings.workbookParts?.map(part => ({ ...part })) ?? [{ id: settings.spreadsheetId, part: 0, datasetId: dataset.datasetId, ...openWorkbookExtent }];
    let part = parts.at(-1);
    let spreadsheet = await archive.wearableSpreadsheet(dataset, { id: part.id, part: part.part });
    const tabs = await wearableSheetClient({ id: spreadsheet, getAccessToken, request, signal: hostLifetime.signal }).metadata();
    const cells = [...tabs.values()].reduce((total, tab) => total + (tab.gridProperties?.rowCount ?? 0) * (tab.gridProperties?.columnCount ?? 0), 0);
    if (cells >= maxWorkbookCells) {
      if (parts.length >= 256) throw new DriveError('workbook-family-full');
      const next = { id: await archive.wearableSpreadsheet(dataset, { create: true, part: parts.length }), part: parts.length, datasetId: dataset.datasetId, ...openWorkbookExtent };
      const files = new Set(manifest.batches.map(batch => batch.fileId));
      if (settings.historyQueue[0]) for (const batch of (await archive.getHistoryManifest(dataset, settings.historyQueue[0])).batches) files.add(batch.fileId);
      await seedWorkbookCheckpoint({ from: spreadsheet, to: next.id, datasetId: dataset.datasetId, fileIds: files, getAccessToken, request, signal: hostLifetime.signal });
      parts[parts.length - 1] = { ...part, ...workbookExtent(tabs) };parts.push(next);part = next;spreadsheet = next.id;
    }
    await publishWorkbookCatalog({ root: settings.spreadsheetId, parts, getAccessToken, request, signal: hostLifetime.signal });
    settings.workbookParts = parts;await saveSettings();
    const result = await syncZeppSheet({ spreadsheet, manifest, request, getAccessToken, signal: hostLifetime.signal,
      readBatch: async batch => readGoogleDriveFile({ fileId: batch.fileId, resourceKey: batch.resourceKey,
        accessToken: await getAccessToken(), request, signal: hostLifetime.signal }),
    });
    let historyPending = settings.historyQueue.length;
    if (!result.pending && historyPending) {
      const page = settings.historyQueue[0], historical = await archive.getHistoryManifest(dataset, page);
      const progress = await syncZeppSheet({ spreadsheet, manifest: historical, request, getAccessToken, signal: hostLifetime.signal,
        readBatch: async batch => readGoogleDriveFile({ fileId: batch.fileId, resourceKey: batch.resourceKey, accessToken: await getAccessToken(), request, signal: hostLifetime.signal }) });
      result.rows += progress.rows;result.completed += progress.completed;
      if (!progress.pending) { settings.historyQueue.shift();settings.historyDone.push(page.fileId);enqueueHistory(historical.previous);await saveSettings(); }
      historyPending = settings.historyQueue.length;
    }
    result.pending += historyPending;
    if (result.rows || result.completed) await diagnose(() => telemetry.committed('Sheets'));
    sheetsPending = result.pending;
    sheetsError = '';
    return result;
  }
  function scheduleSheets(delay = 1000) {
    sheetsTask.schedule(delay);
  }
  function stopSheets() {
    sheetsTask.cancel();
  }
  async function healthSpreadsheet(create = false) {
    // This workbook belongs to the signed-in Drive owner and lives outside the shareable Zepp folder.
    const id = await archive.privateWearableSpreadsheet('google-health', { id: settings.healthSpreadsheetId, create });
    if (id !== settings.healthSpreadsheetId) {
      settings.healthSpreadsheetId = id;
      await saveSettings();
    }
    return id;
  }
  async function syncHealth() {
    if (googleHealth.status && !(await googleHealth.status()).connected) throw new DriveError('connect-google-health-first');
    const spreadsheet = await healthSpreadsheet();
    healthResult = await googleHealth.publisher.sync({ spreadsheet, request, signal: hostLifetime.signal, getAccessToken: () => session.accessToken() });
    healthError = '';
    return healthResult;
  }
  function stopHealth() { healthTask?.cancel(); }
  function scheduleHealth(delay = healthInterval) {
    healthTask?.schedule(delay);
  }
  const bind = async () => {
    const token = await session.accessToken();
    checkOpen();
    const about = (await request({ url: 'https://www.googleapis.com/drive/v3/about?fields=user(permissionId,displayName,emailAddress)', headers: { authorization: `Bearer ${token}` }, signal: hostLifetime.signal })).data;
    checkOpen();
    if (!about.user?.permissionId || settings.ownerPermissionId && settings.ownerPermissionId !== about.user.permissionId) throw Error('sign-in-with-paired-owner-account');
    if (!settings.ownerPermissionId) { settings.ownerPermissionId = about.user.permissionId;await saveSettings(); }
    checkOpen();
    if (archive) archive.close();
    profile = about.user;
    archive = createGoogleDriveArchive({ request, getAccessToken: () => session.accessToken(), expectedPermissionId: settings.ownerPermissionId });
    calendarQueue?.close();
    if (calendar) calendarQueue = createCalendarDelivery({ ownerId: settings.ownerPermissionId, calendarId: calendar.calendarId ?? 'primary', store: store('calendar'),
      authorize: calendar.authorize, request, signal: hostLifetime.signal, getAccessToken: () => session.accessToken(), verifyAccount: async () => (await archive.getAccount()).permissionId });
    if (settings.dataset) queue = createSensorDriveQueue({ archive, dataset: settings.dataset, deviceId: settings.deviceId, store: store('outbox'), maxPending: 128 });
    driveTask.reset();sheetsTask.reset();healthTask?.reset();
    if (queue && (await queue.status()).pending) schedule();
    checkOpen();
    scheduleSheets();
    scheduleHealth(1000);
    calendarTask?.reset();if (calendarQueue && (await calendarQueue.status()).pending) calendarTask.schedule(1000);
    lastError = '';
  };
  const driveTask = createHostSyncTask({
    enabled: () => !closed && !!queue && !!archive,
    baseRetryMs: Math.max(flushIntervalMs, 60000),
    work: () => exclusive(async () => {
      try {
        const pending = await queue.status();
        // Settle an uncertain immutable commit against its original root before closing that page.
        if (!pending.retryPrepared) await rotateArchive();
        const result = await queue.flush();lastError = '';
        if (result.uploaded) await diagnose(() => telemetry.committed('Drive'));
        if (result.uploaded) scheduleSheets();
        return result;
      } catch (error) { lastError = error.code || 'sync-paused';throw error; }
    }),
    continueAfter: result => result.pending ? 1000 : false,
  });
  const sheetsTask = createHostSyncTask({
    enabled: () => !closed && !!archive && !!settings.spreadsheetId && settings.sheetsEnabled === true,
    work: () => exclusive(async () => {
      try { return await syncSheets(); }
      catch (error) { sheetsError = error.code || 'sheets-sync-paused';throw error; }
    }),
    continueAfter: result => result.pending ? 5000 : false,
  });
  const healthTask = googleHealth ? createHostSyncTask({
    enabled: () => !closed && !!archive && !!settings.healthSpreadsheetId && settings.healthSheetsEnabled === true,
    baseRetryMs: healthInterval,
    work: () => exclusive(async () => {
      try { return await syncHealth(); }
      catch (error) { healthError = error.code || 'google-health-sync-paused';throw error; }
    }),
    continueAfter: result => result.pending ? 5000 : healthInterval,
  }) : null;
  const calendarTask = calendar ? createHostSyncTask({ enabled: () => !closed && !!archive && !!calendarQueue,
    work: () => exclusive(async () => { try { const result = await calendarQueue.flush();calendarError = '';return result; } catch (error) { calendarError = error.code || 'calendar-not-completed';throw error; } }),
    continueAfter: result => result.pending ? 1000 : false }) : null;
  const notify = (notice, principal) => exclusive(async () => {
    if (!calendarQueue || !archive) throw new DriveError('calendar-not-connected');
    const result = await calendarQueue.enqueue(notice, principal);calendarTask.schedule(1000);return result;
  });
  const changeNotice = (id, principal, action) => exclusive(async () => {
    if (!calendarQueue || !archive) throw new DriveError('calendar-not-connected');
    const result = await calendarQueue[action](id, principal);calendarTask.schedule(1000);return result;
  });
  const schedule = (delay = flushIntervalMs) => driveTask.schedule(delay);
  const connectionTask = createHostSyncTask({ enabled: () => !closed && resumeConnection,
    work: () => exclusive(async () => {
      try { await bind();return { connected: true }; }
      catch (error) {
        if (queue) queue.close();else archive?.close();archive = undefined;queue = undefined;profile = undefined;
        driveTask.cancel();stopSheets();stopHealth();calendarTask?.cancel();calendarQueue?.close();calendarQueue = undefined;
        lastError = queueCode(error) || error.code || 'reconnect-google-to-resume';throw error;
      }
    }) });
  try { if (await session.profile()) { resumeConnection = true;await connectionTask.run(); } } catch (error) { lastError = queueCode(error) || 'reconnect-google-to-resume'; }
  const status = async () => {
      let pending;try { pending = queue ? await queue.status() : null; }
      catch (error) { pending = error?.message === 'busy' ? { busy: true } : { error: queueCode(error) || 'queue-unavailable' }; }
      const health = googleHealth ? await googleHealth.status?.().catch(() => ({ connected: false, accountState: 'unavailable' })) : null;
      const metrics = Array.isArray(health?.metrics) ? health.metrics.filter(metric => typeof metric === 'string').slice(0, 32) : [];
      const acquisition = Array.isArray(health?.acquisition) ? health.acquisition.filter(item =>
        metrics.includes(item?.metric) && acquisitionStates.has(item.state)).slice(0, metrics.length).map(({ metric, state, dueAtMs, code }) => ({
          metric, state, ...(Number.isSafeInteger(dueAtMs) && dueAtMs >= 0 && dueAtMs <= 8.64e15 ? { dueAtMs } : {}),
          ...(acquisitionCodes.has(code) ? { code } : {}),
        })) : [];
      let freshness;
      try { freshness = await telemetry.status(pending && 'pending' in pending ? pending.pending : pending ? null : 0); }
      catch { freshness = { state: 'unavailable' }; }
      let notices = null;
      if (calendarQueue) { try { notices = await calendarQueue.status(); } catch (error) {
        notices = error.code === 'busy' ? { busy: true } : { stateError: ['calendar-state-mismatch', 'invalid-calendar-state'].includes(error.code) ? error.code : 'calendar-state-unavailable' };
      } }
      return { freshness: { ...freshness, ...(telemetryError ? { error: telemetryError } : {}) },
        calendar: calendar ? { ...notices, error: calendarError, retry: calendarTask.status() } : null, connection: connectionTask.status(), configured: session.configured, connected: !!archive, profile: profile ? { name: profile.displayName, email: profile.emailAddress } : null,
        dataset: settings.dataset || null, pending, lastError, drive: driveTask.status(), sheets: { id: settings.spreadsheetId || null,
          enabled: settings.sheetsEnabled === true, pending: sheetsPending, error: sheetsError, retry: sheetsTask.status() },
        googleHealth: googleHealth ? { id: settings.healthSpreadsheetId ?? null, enabled: settings.healthSheetsEnabled === true,
          canConnect: !!googleHealth.begin, connected: health?.connected ?? !googleHealth.begin, metrics, acquisition,
          accountState: accountStates.has(health?.accountState) || health?.accountState === 'unavailable' ? health.accountState : null,
          result: healthResult, error: healthError, retry: healthTask.status() } : null,
        durable: !!stateKey, csrf };

  };
  const headers = response => {
    response.setHeader('Cache-Control', 'no-store');response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('X-Frame-Options', 'DENY');response.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    response.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  };
  const json = (response, status, data) => { headers(response);response.writeHead(status, { 'content-type': 'application/json' });response.end(JSON.stringify(data)); };
  const authenticated = request => String(request.headers.cookie || '').split(';').some(part => equal(part.trim(), `hc_session=${browserSession}`));
  const control = async (requestInput, response) => {
    const url = new URL(requestInput.url, base);
    if (requestInput.method === 'GET' && url.pathname === '/') {
      headers(response);response.setHeader('Set-Cookie', `hc_session=${browserSession}; HttpOnly; SameSite=Lax; Path=/`);
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });response.end(await readFile(resolve(directory, '../web/index.html')));return true;
    }
    if (!authenticated(requestInput)) { json(response, 403, { error: 'open-dashboard-first' });return true; }
    if (requestInput.method === 'GET' && ['/app.js', '/style.css'].includes(url.pathname)) {
      headers(response);response.writeHead(200, { 'content-type': url.pathname.endsWith('.js') ? 'text/javascript' : 'text/css' });response.end(await readFile(resolve(directory, '../web/' + url.pathname.slice(1))));return true;
    }
    if (requestInput.method === 'GET' && url.pathname === '/oauth/callback') {
      try { await exclusive(async () => {
        try { await session.complete({ code: url.searchParams.get('code'), state: url.searchParams.get('state') });checkOpen();await bind();resumeConnection = true;connectionTask.reset(); }
        catch { if (queue) queue.close();else if (archive) archive.close();archive = undefined;queue = undefined;profile = undefined;driveTask.cancel();stopSheets();stopHealth();calendarTask?.cancel();calendarQueue?.close();calendarQueue = undefined;lastError = 'google-sign-in-not-completed-or-account-mismatch'; }
      }); } catch (error) {
        // A rejected lock acquisition did not start or consume this OAuth transaction.
        // It must not tear down a different operation's connection or retained outbox.
        json(response, error.message === 'busy' ? 409 : 400, { error: error.message === 'busy' ? 'busy' : 'closed' });return true;
      }
      headers(response);response.writeHead(303, { Location: '/' });response.end();return true;
    }
    if (requestInput.method === 'GET' && url.pathname === '/oauth/google-health/callback' && googleHealth?.complete) {
      try { await exclusive(async () => {
        try {
          if (!archive) throw Error('connect-google-first');
          await googleHealth.complete({ code: url.searchParams.get('code'), state: url.searchParams.get('state') });
          checkOpen();
          healthError = '';
          healthResult = null;
          healthTask.reset();
          scheduleHealth(1000);
        } catch (error) { healthError = error.code || 'google-health-sign-in-not-completed'; }
      }); } catch (error) {
        json(response, error.message === 'busy' ? 409 : 400, { error: error.message === 'busy' ? 'busy' : 'closed' });return true;
      }
      headers(response);response.writeHead(303, { Location: '/' });response.end();return true;
    }
    if (requestInput.method === 'GET' && url.pathname === '/api/status') { json(response, 200, await status());return true; }
    if (requestInput.method !== 'POST' || requestInput.headers.origin !== base || !equal(requestInput.headers['x-health-codec-csrf'], csrf) || !String(requestInput.headers['content-type'] || '').startsWith('application/json')) { json(response, 403, { error: 'not-authorized' });return true; }
    try {
      const input = await parseBody(requestInput);
      if (url.pathname === '/api/reconnect') resumeConnection = true;
      const pipeline = url.pathname === '/api/reconnect' ? connectionTask : url.pathname === '/api/flush' ? driveTask :
        url.pathname === '/api/sheets-sync' && settings.sheetsEnabled && settings.spreadsheetId ? sheetsTask :
        url.pathname === '/api/google-health-sync' && settings.healthSheetsEnabled ? healthTask : null;
      if (pipeline && pipeline !== connectionTask && !archive) throw Error('connect-google-first');
      if (pipeline && pipeline !== connectionTask && pipeline !== healthTask && !settings.dataset) throw Error('create-dataset-first');
      const result = pipeline ? await pipeline.run() : await exclusive(async () => {
        if (url.pathname === '/api/login') return { url: await session.begin() };
        if (url.pathname === '/api/disconnect') {
          if (queue) queue.close();else if (archive) archive.close();archive = undefined;queue = undefined;profile = undefined;
          resumeConnection = false;connectionTask.cancel();driveTask.cancel();stopSheets();stopHealth();calendarTask?.cancel();calendarQueue?.close();calendarQueue = undefined;await session.disconnect();return { disconnected: true };
        }
        if (!archive) throw Error('connect-google-first');
        if (url.pathname === '/api/notice') {
          if (!calendarQueue) throw new DriveError('calendar-not-connected');
          const result = await calendarQueue.enqueue(input, settings.ownerPermissionId);calendarTask.schedule(1000);return result;
        }
        if (url.pathname === '/api/google-health-login' && googleHealth?.begin) return { url: await googleHealth.begin() };
        if (url.pathname === '/api/google-health-disconnect' && googleHealth?.disconnect) {
          await googleHealth.disconnect();
          settings.healthSheetsEnabled = false;
          await saveSettings();
          stopHealth();
          healthError = '';
          healthResult = null;
          return { disconnected: true };
        }
        if (url.pathname === '/api/google-health-sheets' && googleHealth) {
          if (typeof input.enabled !== 'boolean') throw Error('invalid-sheets-mode');
          if (input.enabled && googleHealth.status && !(await googleHealth.status()).connected) throw new DriveError('connect-google-health-first');
          if (input.enabled) await healthSpreadsheet(true);
          settings.healthSheetsEnabled = input.enabled;
          await saveSettings();
          if (input.enabled) { healthTask.reset();scheduleHealth(1000); } else stopHealth();
          return { id: settings.healthSpreadsheetId, enabled: settings.healthSheetsEnabled };
        }
        if (url.pathname === '/api/dataset') {
          if (!settings.dataset) {
            if (!settings.datasetPlan) { settings.datasetPlan = await archive.prepareDataset();await saveSettings(); }
            settings.dataset = await archive.createDataset(settings.datasetPlan, input.name || 'Health Codec · Zepp sensors');
          }
          await saveSettings();
          queue = createSensorDriveQueue({ archive, dataset: settings.dataset, deviceId: settings.deviceId, store: store('outbox'), maxPending: 128 });driveTask.reset();return settings.dataset;
        }
        if (!settings.dataset) throw Error('create-dataset-first');
        if (url.pathname === '/api/sharing') return archive.getSharing(settings.dataset);
        if (url.pathname === '/api/share') return archive.shareWith(settings.dataset, { email: input.email, role: input.role });
        if (url.pathname === '/api/public') return archive.setPublic(settings.dataset, input.enabled);
        if (url.pathname === '/api/revoke') return archive.revokeRecipient(settings.dataset, input.permissionId);
        if (url.pathname === '/api/sheets') {
          if (typeof input.enabled !== 'boolean') throw Error('invalid-sheets-mode');
          if (input.enabled && !settings.spreadsheetId) settings.spreadsheetId = await archive.wearableSpreadsheet(settings.dataset, { create: true });
          settings.sheetsEnabled = input.enabled;
          await saveSettings();
          if (input.enabled) { sheetsTask.reset();scheduleSheets(); } else stopSheets();
          return { id: settings.spreadsheetId, enabled: settings.sheetsEnabled };
        }
        if (url.pathname === '/api/manifest') return archive.getManifest(settings.dataset);
        throw Error('unknown-command');
      });json(response, 200, result);
    } catch (error) {
      const retryAfterMs = Number.isFinite(error.retryAfterMs) && error.retryAfterMs > 0 ? Math.min(Math.ceil(error.retryAfterMs), 86400000) : undefined;
      if (retryAfterMs !== undefined) response.setHeader('Retry-After', String(Math.ceil(retryAfterMs / 1000)));
      json(response, error.message === 'busy' ? 409 : 400, {
        error: ['busy', 'connect-google-first', 'create-dataset-first', 'google-client-not-configured', 'sign-in-with-paired-owner-account', 'google-health-already-connected'].includes(error.message) ? error.message : error.code || 'operation-not-completed',
        ...(retryAfterMs !== undefined ? { retryAfterMs } : {}),
      });
    }
    return true;
  };
  const stop = () => {
    closed = true;hostLifetime.abort();connectionTask.close();driveTask.close();sheetsTask.close();healthTask?.close();calendarTask?.close();calendarQueue?.close();
    if (queue) queue.close();else if (archive) archive.close();
  };
  let receiver;
  const acceptSnapshots = (payloads, context = {}) => exclusive(async () => {
    if (!queue || !archive) throw Error('connect-google-and-create-dataset');
    const result = await queue.enqueueBatch(payloads);
    await diagnose(() => telemetry.accepted(payloads, context.phonePersistedAtMs));
    schedule();return { ...result, storage: 'queued' };
  });
  try { receiver = await startReceiver({ port, token: settings.token, control, sinkBatch: (records, context) => acceptSnapshots(records.map(record => record.raw), context) }); }
  catch (error) { stop();await activeOperation?.catch(() => {});throw error; }
  base = new URL(receiver.url).origin;
  return { ...receiver, dashboardUrl: base, durable: !!stateKey, get ownerId() { return settings.ownerPermissionId ?? null; }, status, acceptSnapshots, notify,
    cancelNotice: (id, principal) => changeNotice(id, principal, 'cancel'), acknowledgeNotice: (id, principal) => changeNotice(id, principal, 'acknowledge'),
    async flushCalendar() { if (!calendarTask) throw new DriveError('calendar-not-configured');return calendarTask.run(); },
    close() {
    if (!closing) {
      stop();
      closing = Promise.allSettled([receiver.close(), activeOperation]).then(([listener]) => {
        if (listener.status === 'rejected') throw listener.reason;
      });
    }
    return closing;
  } };
}
