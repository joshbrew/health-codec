import { canonicalJson, sha256, validateSnapshot, summarizeSnapshot, sensorMetrics } from './data.mjs';
import { foregroundMetrics } from '../app/lib/metric-catalog.js';

const origin = 'https://www.googleapis.com';
const schema = 'health-codec.drive.dataset.v1';
const fields = 'id,name,mimeType,parents,resourceKey,webViewLink,owners(permissionId,me),capabilities(canEdit,canShare),appProperties,trashed';
const fileId = value => { if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,256}$/.test(value)) throw Error('invalid-file-id'); return value; };
const opaqueId = value => { if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(value)) throw Error('invalid-dataset-id');return value; };
export class DriveError extends Error {
  constructor(code, status, retryAfterMs) { super(code);this.name = 'DriveError';this.code = code;this.status = status;this.retryAfterMs = retryAfterMs; }
}
function requestDeadline(parent, timeoutMs) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, timeoutMs);
  parent?.addEventListener('abort', abort, { once: true });
  if (parent?.aborted) abort();
  return { signal: controller.signal, close() {
    clearTimeout(timer);
    parent?.removeEventListener('abort', abort);
  } };
}
/** Standard fetch adapter for browser/Node. Supply an equivalent bounded adapter around Zepp's object-form fetch. */
export function createDriveFetchRequest({ fetch: fetcher = globalThis.fetch, maxBytes = 2 * 1024 * 1024, timeoutMs = 15000, sheets = false, calendar = false } = {}) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > 16 * 1024 * 1024 || !Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 120000) throw Error('invalid-transport-limits');
  return async input => {
    const url = new URL(input.url);
    const drive = url.origin === origin && /^\/(?:upload\/)?drive\/v3\//.test(url.pathname);
    const spreadsheet = sheets && url.origin === 'https://sheets.googleapis.com' && /^\/v4\/spreadsheets\//.test(url.pathname);
    const calendarApi = calendar && url.origin === origin && /^\/calendar\/v3\//.test(url.pathname);
    if (url.username || url.password || url.hash || !(drive || spreadsheet || calendarApi)) throw Error('invalid-google-origin');
    if (input.signal !== undefined && !(input.signal instanceof AbortSignal)) throw Error('invalid-signal');
    if (input.signal?.aborted) throw new DriveError('aborted');
    const deadline = requestDeadline(input.signal, timeoutMs);
    try { return await send(input, url, deadline.signal); }
    finally { deadline.close(); }
  };
  async function send(input, url, signal) {
    let response;
    try {
      response = await fetcher(url.href, { method: input.method || 'GET', headers: input.headers, body: input.body,
        signal, redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer' });
    } catch { throw new DriveError(input.signal?.aborted ? 'aborted' : 'temporary'); }
    if (signal.aborted) { await response.body?.cancel();throw new DriveError(input.signal?.aborted ? 'aborted' : 'temporary'); }
    const declared = Number(response.headers.get('content-length'));
    if (declared > maxBytes) { await response.body?.cancel();throw new DriveError('response-limit'); }
    const chunks = [];let size = 0;
    if (response.body) {
      const reader = response.body.getReader();
      try { for (;;) { const part = await reader.read();if (part.done) break;size += part.value.byteLength;
        if (size > maxBytes) { await reader.cancel();throw new DriveError('response-limit'); }chunks.push(part.value); }
      } catch (error) { if (error instanceof DriveError) throw error;throw new DriveError(input.signal?.aborted ? 'aborted' : 'temporary'); }
      finally { reader.releaseLock(); }
    }
    if (signal.aborted) throw new DriveError(input.signal?.aborted ? 'aborted' : 'temporary');
    const bytes = new Uint8Array(size);let offset = 0;for (const chunk of chunks) { bytes.set(chunk, offset);offset += chunk.length; }
    if (!response.ok) {
      let body;try { body = JSON.parse(new TextDecoder().decode(bytes)); } catch {}
      const reasons = body?.error?.errors?.map(error => error.reason) || [];
      const quota = response.status === 429 || response.status === 403 && reasons.some(reason => ['rateLimitExceeded', 'userRateLimitExceeded', 'quotaExceeded'].includes(reason));
      const retry = response.headers.get('retry-after');
      const delay = retry && /^\d+$/.test(retry) ? Math.min(Number(retry) * 1000, 86400000) : undefined;
      throw new DriveError(quota ? 'quota' : response.status === 401 ? 'sign-in-required' : response.status === 409 ? 'already-exists' : response.status === 403 ? 'forbidden' : response.status === 404 ? 'not-found' : response.status >= 500 ? 'temporary' : 'google-error', response.status, delay);
    }
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return { data: input.format === 'text' ? text : text ? JSON.parse(text) : null };
  }
}
/** Auth is host-owned. Every operation checks the current account; sign-out/account switching fences pending writes. */
export function createGoogleDriveArchive({ request = createDriveFetchRequest(), getAccessToken, expectedPermissionId, maxBatches = 4096 } = {}) {
  if (typeof getAccessToken !== 'function' || typeof expectedPermissionId !== 'string' || !expectedPermissionId) throw Error('google-account-required');
  if (!Number.isInteger(maxBatches) || maxBatches < 1 || maxBatches > 10000) throw Error('invalid-index-limit');
  let busy = false, closed = false;
  const lifetime = new AbortController();
  const check = () => { if (closed) throw new DriveError('closed'); };
  const send = async (path, input = {}) => {
    check();const token = await getAccessToken();check();
    if (typeof token !== 'string' || !token || /[\r\n]/.test(token)) throw new DriveError('sign-in-required');
    const result = await request({ ...input, url: origin + path, headers: { ...input.headers, authorization: `Bearer ${token}` }, signal: lifetime.signal });
    check();return result.data;
  };
  const owned = metadata => {
    if (metadata.trashed || !metadata.owners?.some(owner => owner.me === true && owner.permissionId === expectedPermissionId)) throw new DriveError('owner-mismatch');
    return metadata;
  };
  const account = async () => {
    const about = await send('/drive/v3/about?fields=user(permissionId,displayName,emailAddress)');
    if (about.user?.permissionId !== expectedPermissionId) throw new DriveError('owner-mismatch');
    return about.user;
  };
  const metadata = async id => send(`/drive/v3/files/${fileId(id)}?fields=${encodeURIComponent(fields)}`);
  const jsonFile = async id => JSON.parse(await send(`/drive/v3/files/${fileId(id)}?alt=media`, { format: 'text' }));
  const single = async fn => { check();if (busy) throw new DriveError('busy');busy = true;try { return await fn(); } finally { busy = false; } };
  const ids = async count => {
    const result = await send(`/drive/v3/files/generateIds?count=${count}&space=drive&type=files`);
    if (!Array.isArray(result.ids) || result.ids.length !== count) throw new DriveError('protocol');return result.ids.map(fileId);
  };
  const upload = async (metadata, text) => {
    const boundary = 'health_codec_' + crypto.randomUUID().replaceAll('-', '');
    const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${text}\r\n--${boundary}--\r\n`;
    return send('/upload/drive/v3/files?uploadType=multipart&fields=' + encodeURIComponent(fields), { method: 'POST', body, headers: { 'content-type': `multipart/related; boundary=${boundary}` } });
  };
  const binding = async dataset => {
    await account();
    const folder = owned(await metadata(dataset.folderId));
    const index = owned(await metadata(dataset.manifestId));
    if (folder.mimeType !== 'application/vnd.google-apps.folder' || folder.appProperties?.healthCodecDataset !== dataset.datasetId || !index.parents?.includes(dataset.folderId) || index.appProperties?.healthCodecDataset !== dataset.datasetId) throw new DriveError('dataset-mismatch');
    return { folder, index };
  };
  const manifest = async dataset => {
    const data = await jsonFile(dataset.manifestId);
    validateManifest(data);
    if (data.datasetId !== dataset.datasetId || data.folderId !== dataset.folderId) throw new DriveError('dataset-mismatch');
    return data;
  };
  const permissions = async id => {
    const result = [];let pageToken;
    do {
      const q = new URLSearchParams({ fields: 'nextPageToken,permissions(id,type,role,emailAddress,allowFileDiscovery,permissionDetails)', pageSize: '100' });
      if (pageToken) q.set('pageToken', pageToken);
      const page = await send(`/drive/v3/files/${fileId(id)}/permissions?${q}`);
      if (!Array.isArray(page.permissions) || result.length + page.permissions.length > 1000) throw new DriveError('permission-limit');
      result.push(...page.permissions);if (pageToken && pageToken === page.nextPageToken) throw new DriveError('protocol');pageToken = page.nextPageToken;
    } while (pageToken);
    return result;
  };
  return Object.freeze({
    close() { closed = true;lifetime.abort(); },
    getAccount: account,
    /** Allocate once and durably save the returned plan BEFORE createDataset. Retrying uses the same Drive IDs. */
    prepareDataset: () => single(async () => {
      await account();const [folderId, manifestId] = await ids(2);
      return { datasetId: crypto.randomUUID(), folderId, manifestId, createdAt: Date.now() };
    }),
    createDataset: (plan, name = 'Health Codec · Zepp sensors') => single(async () => {
      opaqueId(plan.datasetId);fileId(plan.folderId);fileId(plan.manifestId);
      if (typeof name !== 'string' || !name.trim() || name.length > 100 || !Number.isSafeInteger(plan.createdAt)) throw Error('invalid-dataset');
      await account();
      const props = { healthCodecDataset: plan.datasetId, healthCodecSchema: '1' };
      try {
        await send('/drive/v3/files?fields=' + encodeURIComponent(fields), { method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ id: plan.folderId, name, mimeType: 'application/vnd.google-apps.folder', appProperties: props, writersCanShare: false }) });
      } catch (error) { if (error.status !== 409) throw error; }
      const folder = owned(await metadata(plan.folderId));
      if (folder.mimeType !== 'application/vnd.google-apps.folder' || folder.appProperties?.healthCodecDataset !== plan.datasetId) throw new DriveError('dataset-mismatch');
      const initial = { schema, datasetId: plan.datasetId, folderId: plan.folderId, createdAt: plan.createdAt, source: 'zepp-os',
        units: { heartRate: 'bpm', steps: 'count', sleepDuration: 'minutes', sleepStageTime: 'minutes-from-native-local-midnight' }, batches: [] };
      try { await upload({ id: plan.manifestId, name: 'dataset.json', mimeType: 'application/json', parents: [plan.folderId], appProperties: props }, canonicalJson(initial)); }
      catch (error) { if (error.status !== 409) throw error; }
      await binding(plan);await manifest(plan);return { ...plan };
    }),
    /** Up to 128 immutable snapshots per batch. Host chooses a participant-scoped device ID, never from untrusted sensor JSON. */
    prepareBatch: (dataset, snapshots, { deviceId, receivedAt = Date.now() } = {}) => single(async () => {
      opaqueId(deviceId);if (!Array.isArray(snapshots) || !snapshots.length || snapshots.length > 128 || !Array.isArray(receivedAt) && (!Number.isSafeInteger(receivedAt) || receivedAt < 0)) throw Error('invalid-batch');
      opaqueId(dataset.datasetId);
      const data = [];
      if (Array.isArray(receivedAt) && receivedAt.length !== snapshots.length) throw Error('invalid-receipt-times');
      for (const [position, input] of snapshots.entries()) {
        const raw = validateSnapshot(input);
        const receipt = Array.isArray(receivedAt) ? receivedAt[position] : receivedAt;
        if (!Number.isSafeInteger(receipt) || receipt < 0) throw Error('invalid-receipt-time');
        const id = await sha256(canonicalJson({ datasetId: dataset.datasetId, deviceId, raw }));
        data.push({ id, observedAt: raw.observedAt, receivedAt: receipt, source: { provider: 'zepp-os', deviceId, capture: raw.capture || 'manual' }, data: raw, summary: summarizeSnapshot(raw) });
      }
      const text = canonicalJson({ schema: 'health-codec.drive.batch.v1', datasetId: dataset.datasetId, records: data });
      if (new TextEncoder().encode(text).length > 1024 * 1024) throw Error('batch-limit');
      await binding(dataset);
      const hash = await sha256(text), [id] = await ids(1);
      return { datasetId: dataset.datasetId, fileId: id, sha256: hash, text, count: data.length,
        startTimeMs: Math.min(...data.map(row => row.observedAt)), endTimeMs: Math.max(...data.map(row => row.observedAt)) };
    }),
    /** Persist a prepared batch before this call. Retain it until both upload and index update succeed.
     * One writer per dataset: serialize through the host queue/lease. No distributed Drive transaction is claimed.
     */
    commitBatch: (dataset, batch) => single(async () => {
      await binding(dataset);if (batch.datasetId !== dataset.datasetId || await sha256(batch.text) !== batch.sha256) throw new DriveError('batch-mismatch');
      const decoded = await parseDriveBatch(batch.text, batch.sha256);
      if (decoded.datasetId !== dataset.datasetId || decoded.records.length !== batch.count || Math.min(...decoded.records.map(row => row.observedAt)) !== batch.startTimeMs || Math.max(...decoded.records.map(row => row.observedAt)) !== batch.endTimeMs) throw new DriveError('batch-mismatch');
      let index = await manifest(dataset);
      const existing = index.batches.find(row => row.fileId === batch.fileId || row.sha256 === batch.sha256);
      if (existing) { if (existing.sha256 !== batch.sha256) throw new DriveError('batch-mismatch');return existing; }
      if (index.batches.length >= maxBatches) throw new DriveError('index-full-create-next-dataset');
      const descriptor = { fileId: fileId(batch.fileId), sha256: batch.sha256, count: batch.count, startTimeMs: batch.startTimeMs, endTimeMs: batch.endTimeMs };
      const metadataInput = { id: batch.fileId, name: `${new Date(batch.startTimeMs).toISOString().slice(0, 10)}-${batch.sha256.slice(0, 16)}.json`, mimeType: 'application/json', parents: [dataset.folderId], appProperties: { healthCodecDataset: dataset.datasetId, healthCodecHash: batch.sha256 } };
      try { await upload(metadataInput, batch.text); }
      catch (error) {
        if (error.status !== 409) throw error;
        const current = owned(await metadata(batch.fileId));
        if (!current.parents?.includes(dataset.folderId) || current.appProperties?.healthCodecHash !== batch.sha256) throw new DriveError('batch-mismatch');
        const native = await send(`/drive/v3/files/${fileId(batch.fileId)}?alt=media`, { format: 'text' });
        if (await sha256(native) !== batch.sha256) throw new DriveError('batch-mismatch');
      }
      const stored = await metadata(batch.fileId);
      if (stored.resourceKey) descriptor.resourceKey = stored.resourceKey;
      // Fresh merge makes a retry after an ambiguous update idempotent. Host still owns the single-writer lease.
      index = await manifest(dataset);
      if (!index.batches.some(row => row.fileId === batch.fileId)) index.batches.push(descriptor);
      if (index.batches.length > maxBatches || canonicalJson(index).length > 1024 * 1024) throw new DriveError('index-full-create-next-dataset');
      await send(`/upload/drive/v3/files/${fileId(dataset.manifestId)}?uploadType=media`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: canonicalJson(index) });
      return descriptor;
    }),
    getManifest: dataset => single(async () => { await binding(dataset);return manifest(dataset); }),
    prepareRotation: dataset => single(async () => {
      await binding(dataset);const index = await manifest(dataset);
      const text = canonicalJson(index), sha256sum = await sha256(text), [historyId] = await ids(1);
      return { fileId: historyId, sha256: sha256sum, text, datasetId: dataset.datasetId };
    }),
    commitRotation: (dataset, plan) => single(async () => {
      await binding(dataset);
      if (plan.datasetId !== dataset.datasetId || await sha256(plan.text) !== plan.sha256) throw new DriveError('rotation-mismatch');
      const previous = validateManifest(JSON.parse(plan.text));
      if (previous.datasetId !== dataset.datasetId || previous.folderId !== dataset.folderId || !previous.batches.length) throw new DriveError('rotation-mismatch');
      const current = await manifest(dataset);
      if (current.previous?.fileId === plan.fileId && current.previous.sha256 === plan.sha256) return current;
      if (await sha256(canonicalJson(current)) !== plan.sha256) throw new DriveError('rotation-conflict');
      try {
        await upload({ id: fileId(plan.fileId), name: 'history-' + plan.sha256.slice(0, 16) + '.json', mimeType: 'application/json', parents: [dataset.folderId],
          appProperties: { healthCodecDataset: dataset.datasetId, healthCodecManifestHash: plan.sha256 } }, plan.text);
      } catch (error) {
        if (error.status !== 409) throw error;
        const file = owned(await metadata(plan.fileId));
        if (!file.parents?.includes(dataset.folderId) || file.appProperties?.healthCodecManifestHash !== plan.sha256 ||
            await sha256(await send(`/drive/v3/files/${fileId(plan.fileId)}?alt=media`, { format: 'text' })) !== plan.sha256) throw new DriveError('rotation-mismatch');
      }
      const historyFile = owned(await metadata(plan.fileId));
      const next = { ...previous, batches: [], previous: { fileId: plan.fileId, sha256: plan.sha256, ...(historyFile.resourceKey ? { resourceKey: historyFile.resourceKey } : {}) } };
      await send(`/upload/drive/v3/files/${fileId(dataset.manifestId)}?uploadType=media`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: canonicalJson(next) });
      return next;
    }),
    getHistoryManifest: (dataset, page) => single(async () => {
      await binding(dataset);fileId(page.fileId);
      const file = owned(await metadata(page.fileId));
      if (!file.parents?.includes(dataset.folderId) || file.appProperties?.healthCodecManifestHash !== page.sha256) throw new DriveError('history-binding-mismatch');
      return parseDriveManifest(await send(`/drive/v3/files/${page.fileId}?alt=media`, { format: 'text' }), page.sha256, dataset);
    }),
    wearableSpreadsheet: (dataset, { create = false, id, part = 0 } = {}) => single(async () => {
      if (!Number.isInteger(part) || part < 0 || part > 10000) throw new DriveError('invalid-workbook-part');
      await binding(dataset);
      const mimeType = 'application/vnd.google-apps.spreadsheet';
      const matches = file => !file.trashed && file.mimeType === mimeType && file.parents?.includes(dataset.folderId) &&
        file.appProperties?.healthCodecWearables === dataset.datasetId && (file.appProperties.healthCodecWorkbookPart ?? '0') === String(part);
      if (id) {
        const file = owned(await metadata(id));
        if (!matches(file)) throw new DriveError('sheet-binding-mismatch');
        return fileId(file.id);
      }
      const q = `'${fileId(dataset.folderId)}' in parents and trashed = false and mimeType = '${mimeType}' and appProperties has { key='healthCodecWearables' and value='${opaqueId(dataset.datasetId)}' }` + (part ? ` and appProperties has { key='healthCodecWorkbookPart' and value='${part}' }` : '');
      const params = new URLSearchParams({ q, fields: `nextPageToken,files(${fields})`, pageSize: '1000' });
      const result = await send('/drive/v3/files?' + params);
      if (!Array.isArray(result?.files)) throw new DriveError('sheet-binding-mismatch');
      const matching = result.files.filter(matches);
      if (matching.length > 1 || result.nextPageToken) throw new DriveError('multiple-wearable-spreadsheets');
      if (matching.length) return fileId(owned(matching[0]).id);
      if (!create) return null;
      const file = await send('/drive/v3/files?fields=' + encodeURIComponent(fields), { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: 'Health Codec · Wearable readings', mimeType, parents: [dataset.folderId],
          appProperties: { healthCodecWearables: dataset.datasetId, healthCodecWorkbookPart: String(part) } }) });
      if (!matches(file)) throw new DriveError('sheet-binding-mismatch');
      return fileId(owned(file).id);
    }),
    privateWearableSpreadsheet: (provider, { create = false, id } = {}) => single(async () => {
      const config = provider === 'google-health' ? { key: 'healthCodecGoogleHealth', name: 'Google Health' } :
        provider === 'samsung-health' ? { key: 'healthCodecSamsungHealth', name: 'Samsung Health' } :
        provider === 'healthkit' ? { key: 'healthCodecAppleHealth', name: 'Apple Health' } : null;
      if (!config) throw new DriveError('invalid-wearable-provider');
      await account();
      const mimeType = 'application/vnd.google-apps.spreadsheet';
      let file = id ? await metadata(id) : null;
      if (!file) {
        const q = `trashed = false and mimeType = '${mimeType}' and appProperties has { key='${config.key}' and value='v1' } and 'me' in owners`;
        const query = new URLSearchParams({ q, fields: `nextPageToken,files(${fields})`, pageSize: '2' });
        const result = await send('/drive/v3/files?' + query);
        if (!Array.isArray(result?.files) || result.files.length > 1 || result.nextPageToken) throw new DriveError('multiple-' + provider + '-spreadsheets');
        file = result.files[0];
      }
      if (!file && create) file = await send('/drive/v3/files?fields=' + encodeURIComponent(fields), { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: 'Health Codec · ' + config.name, mimeType, appProperties: { [config.key]: 'v1' } }) });
      if (!file) throw new DriveError(provider + '-spreadsheet-missing');
      if (owned(file).mimeType !== mimeType || file.appProperties?.[config.key] !== 'v1') throw new DriveError('sheet-binding-mismatch');
      if ((await permissions(fileId(file.id))).some(entry => entry.role !== 'owner')) throw new DriveError(provider + '-spreadsheet-shared');
      return file.id;
    }),
    getSharing: dataset => single(async () => { const { folder, index } = await binding(dataset);return { permissions: await permissions(dataset.folderId), folder, index }; }),
    /** Named access only; writer means the recipient can edit sensor files. Ownership transfer is deliberately separate. */
    shareWith: (dataset, { email, role = 'reader' }) => single(async () => {
      await binding(dataset);if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !['reader', 'writer'].includes(role)) throw Error('invalid-share');
      const current = (await permissions(dataset.folderId)).find(row => row.type === 'user' && row.emailAddress?.toLowerCase() === email.trim().toLowerCase());
      if (current?.role === 'owner' || current?.role === role) return current;
      return send(`/drive/v3/files/${fileId(dataset.folderId)}/permissions${current ? '/' + fileId(current.id) : ''}?${current ? '' : 'sendNotificationEmail=false&'}fields=id,type,role,emailAddress`, { method: current ? 'PATCH' : 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(current ? { role } : { type: 'user', role, emailAddress: email.trim() }) });
    }),
    /** Explicit owner action: anyone with the link can read all existing AND future files under this dataset folder. */
    setPublic: (dataset, enabled) => single(async () => {
      if (typeof enabled !== 'boolean') throw Error('invalid-sharing-mode');await binding(dataset);
      const current = (await permissions(dataset.folderId)).filter(row => row.type === 'anyone');
      if (enabled) {
        if (current.length && current.every(row => row.role === 'reader' && row.allowFileDiscovery === false)) return current[0];
        if (current.length > 1) throw new DriveError('inspect-sharing-in-drive');
        return send(`/drive/v3/files/${fileId(dataset.folderId)}/permissions${current[0] ? '/' + fileId(current[0].id) : ''}?fields=id,type,role,allowFileDiscovery`, { method: current[0] ? 'PATCH' : 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...(current[0] ? {} : { type: 'anyone' }), role: 'reader', allowFileDiscovery: false }) });
      }
      for (const row of current) await send(`/drive/v3/files/${fileId(dataset.folderId)}/permissions/${fileId(row.id)}`, { method: 'DELETE' });
      // Does not remove named recipients, domain access, inherited permissions or previously downloaded copies.
      return { publicPermissionRemoved: true, permissions: await permissions(dataset.folderId) };
    }),
    revokeRecipient: (dataset, permissionId) => single(async () => {
      await binding(dataset);const current = (await permissions(dataset.folderId)).find(row => row.id === permissionId);
      if (!current || current.role === 'owner' || !['user', 'group'].includes(current.type) || current.permissionDetails?.some(detail => detail.inherited)) throw new DriveError('permission-not-removable');
      await send(`/drive/v3/files/${fileId(dataset.folderId)}/permissions/${fileId(permissionId)}`, { method: 'DELETE' });
    }),
  });
}
export function validateManifest(value) {
  if (!value || value.schema !== schema || !Array.isArray(value.batches) || value.batches.length > 10000) throw new DriveError('invalid-manifest');
  opaqueId(value.datasetId);fileId(value.folderId);
  if (!Number.isSafeInteger(value.createdAt) || value.createdAt < 0 || value.source !== 'zepp-os' || !value.units || value.units.heartRate !== 'bpm' || value.units.steps !== 'count' || value.units.sleepDuration !== 'minutes' || value.units.sleepStageTime !== 'minutes-from-native-local-midnight') throw new DriveError('invalid-manifest');
  if (value.previous !== undefined) {
    fileId(value.previous?.fileId);
    if (!/^[a-f0-9]{64}$/.test(value.previous.sha256) || Object.keys(value.previous).some(key => !['fileId', 'sha256', 'resourceKey'].includes(key)) ||
        value.previous.resourceKey !== undefined && (typeof value.previous.resourceKey !== 'string' || !/^[A-Za-z0-9_-]{1,256}$/.test(value.previous.resourceKey))) throw new DriveError('invalid-manifest');
  }
  const ids = new Set();for (const row of value.batches) {
    fileId(row.fileId);if (ids.has(row.fileId) || !/^[a-f0-9]{64}$/.test(row.sha256) || !Number.isInteger(row.count) || row.count < 1 || row.count > 128 || !Number.isSafeInteger(row.startTimeMs) || !Number.isSafeInteger(row.endTimeMs) || row.startTimeMs < 0 || row.startTimeMs > row.endTimeMs || row.endTimeMs > 8.64e15 || row.resourceKey !== undefined && (typeof row.resourceKey !== 'string' || !/^[A-Za-z0-9_-]{1,256}$/.test(row.resourceKey))) throw new DriveError('invalid-manifest');ids.add(row.fileId);
  }return value;
}
/** Hash-verifies an immutable manifest page; token/public readers share the same parser. */
export async function parseDriveManifest(text, expectedSha256, dataset) {
  if (typeof text !== 'string' || new TextEncoder().encode(text).length > 1024 * 1024 || await sha256(text) !== expectedSha256) throw new DriveError('manifest-hash-mismatch');
  const manifest = validateManifest(JSON.parse(text));
  if (dataset && (manifest.datasetId !== dataset.datasetId || manifest.folderId !== dataset.folderId)) throw new DriveError('history-binding-mismatch');
  return manifest;
}
/** Bounded streaming history traversal. Process each page before fetching the next. */
export async function* walkDriveManifests({ manifest, readPage, maxPages = 10000 }) {
  validateManifest(manifest);if (!Number.isInteger(maxPages) || maxPages < 1 || maxPages > 10000) throw new DriveError('invalid-history-limit');
  const seen = new Set();let current = manifest;
  for (let count = 0; ; count++) {
    if (count >= maxPages) throw new DriveError('history-limit');
    yield current;if (!current.previous) return;
    if (count + 1 >= maxPages) throw new DriveError('history-limit');
    const page = current.previous;
    if (seen.has(page.fileId)) throw new DriveError('history-cycle');seen.add(page.fileId);
    current = await parseDriveManifest(await readPage(page), page.sha256, manifest);
  }
}
/** Read a known public file through the Drive API. API key identifies the app; Drive sharing still controls access.
 * Request receives no OAuth token. Public folder listing/CORS availability is not assumed; manifests contain exact IDs.
 */
export async function readPublicDriveFile({ fileId: id, apiKey, resourceKey, signal, request = createDriveFetchRequest() }) {
  fileId(id);if (typeof apiKey !== 'string' || !apiKey || apiKey.length > 512 || /[\r\n]/.test(apiKey)) throw Error('google-api-key-required');
  const headers = {};if (resourceKey !== undefined) { if (typeof resourceKey !== 'string' || !/^[A-Za-z0-9_-]{1,256}$/.test(resourceKey)) throw Error('invalid-resource-key');headers['X-Goog-Drive-Resource-Keys'] = `${id}/${resourceKey}`; }
  const q = new URLSearchParams({ alt: 'media', key: apiKey });
  if (signal?.aborted) throw new DriveError('aborted');
  const result = await request({ url: `${origin}/drive/v3/files/${id}?${q}`, headers, format: 'text', signal });
  if (signal?.aborted) throw new DriveError('aborted');
  return result.data;
}
/** Signed-in read of a known shared file. The recipient's Google grant and Drive ACL are authoritative. */
export async function readGoogleDriveFile({ fileId: id, accessToken, resourceKey, signal, request = createDriveFetchRequest() }) {
  fileId(id);if (typeof accessToken !== 'string' || !accessToken || /[\r\n]/.test(accessToken)) throw Error('google-access-token-required');
  const headers = { authorization: `Bearer ${accessToken}` };
  if (resourceKey !== undefined) { if (typeof resourceKey !== 'string' || !/^[A-Za-z0-9_-]{1,256}$/.test(resourceKey)) throw Error('invalid-resource-key');headers['X-Goog-Drive-Resource-Keys'] = `${id}/${resourceKey}`; }
  if (signal?.aborted) throw new DriveError('aborted');
  const result = await request({ url: `${origin}/drive/v3/files/${id}?alt=media`, headers, format: 'text', signal });
  if (signal?.aborted) throw new DriveError('aborted');
  return result.data;
}
export async function parseDriveBatch(text, expectedSha256) {
  if (typeof text !== 'string' || text.length > 1024 * 1024 || !/^[a-f0-9]{64}$/.test(expectedSha256) || await sha256(text) !== expectedSha256) throw new DriveError('batch-hash-mismatch');
  const value = JSON.parse(text);
  if (value?.schema !== 'health-codec.drive.batch.v1' || Object.keys(value).some(key => !['schema', 'datasetId', 'records'].includes(key)) || !Array.isArray(value.records) || !value.records.length || value.records.length > 128) throw new DriveError('invalid-batch');
  opaqueId(value.datasetId);
  for (const row of value.records) {
    if (!row || typeof row !== 'object' || Array.isArray(row) || Object.keys(row).some(key => !['id', 'observedAt', 'receivedAt', 'source', 'data', 'summary'].includes(key)) ||
      !row.source || typeof row.source !== 'object' || Array.isArray(row.source) || Object.keys(row.source).some(key => !['provider', 'deviceId', 'capture'].includes(key)) ||
      !/^[a-f0-9]{64}$/.test(row.id) || !Number.isSafeInteger(row.receivedAt) || row.receivedAt < 0 || row.observedAt !== row.data?.observedAt || row.source?.provider !== 'zepp-os') throw new DriveError('invalid-batch');
    opaqueId(row.source.deviceId);validateSnapshot(row.data);
    if (row.source.capture !== (row.data.capture || 'manual') || canonicalJson(row.summary) !== canonicalJson(summarizeSnapshot(row.data))) throw new DriveError('record-summary-mismatch');
    if (await sha256(canonicalJson({ datasetId: value.datasetId, deviceId: row.source.deviceId, raw: row.data })) !== row.id) throw new DriveError('record-id-mismatch');
  }
  return value;
}

/** Project a verified batch to sparse spreadsheet rows without changing the source archive. */
const rowColumns = {
  accelerometer: ['x', 'y', 'z'], gyroscope: ['x', 'y', 'z'], location: ['latitude', 'longitude'],
  barometer: ['pressureHpa', 'altitudeM'], compass: ['headingDegrees'],
};
export function driveBatchRows(batch) {
  const rows = [];
  for (const { id, observedAt, data, source } of batch.records) {
    for (const metric of sensorMetrics) {
      const reading = data[metric];
      if (!reading) continue;
      const deviceCode = data.device?.sourceCode;
      const model = data.device?.model || ([7930112, 7930113].includes(deviceCode) ? 'Amazfit GTR 4' : undefined);
      const row = { recordId: id, observedAt, provider: source.provider, deviceId: source.deviceId, deviceType: 'watch',
        ...(model ? { deviceModel: model } : {}), ...(deviceCode !== undefined ? { deviceCode } : {}), capture: source.capture, metric };
      if (foregroundMetrics.includes(metric)) {
        for (const [index, point] of reading.samples.entries()) {
          const values = {};
          rowColumns[metric].forEach((column, axis) => { values[column] = point[axis + 1]; });
          rows.push({ ...row, ...values, id: `${id}:${metric}:${index}`, observedAt: point[0] });
        }
        if (reading.dropped) rows.push({ ...row, id: `${id}:${metric}:snapshot`, dropped: reading.dropped });
      } else if (metric === 'heartRate') {
        const { samples, dropped, ...native } = reading;
        if (samples) for (const [index, sample] of samples.entries()) {
          rows.push({ ...row, id: `${id}:${metric}:${index}`, observedAt: sample.observedAt, bpm: sample.bpm });
        }
        if (Object.keys(native).length || dropped) rows.push({ ...row, id: `${id}:${metric}:snapshot`, nativeJson: canonicalJson(native), ...(dropped ? { dropped } : {}) });
      } else {
        const { updates, dropped, ...native } = reading;
        if (updates) for (const [index, { observedAt: sampleTime, ...values }] of updates.entries()) {
          rows.push({ ...row, id: `${id}:${metric}:${index}`, observedAt: sampleTime, nativeJson: canonicalJson(values) });
        }
        if (!updates || Object.keys(native).length || dropped) rows.push({ ...row, id: `${id}:${metric}:snapshot`, nativeJson: canonicalJson(native), ...(dropped ? { dropped } : {}) });
      }
    }
  }
  return rows.sort((left, right) => left.observedAt - right.observedAt);
}
