import { validateSnapshot, canonicalJson, sha256, sensorSchema } from './data.mjs';
import { DriveError, parseDriveBatch } from './google-drive.mjs';

const fail = code => { throw new DriveError(code); };

const hash = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const opaque = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const fileId = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,256}$/.test(value);
const time = value => Number.isSafeInteger(value) && value >= 0;
const fields = (value, names) => value && typeof value === 'object' && !Array.isArray(value) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value)) && Object.keys(value).every(key =>
    names.includes(key) && Object.prototype.hasOwnProperty.call(Object.getOwnPropertyDescriptor(value, key), 'value'));
const descriptor = batch => fields(batch, ['fileId', 'sha256', 'count', 'startTimeMs', 'endTimeMs', 'resourceKey', 'datasetId', 'text']) &&
  fileId(batch.fileId) && hash(batch.sha256) && Number.isInteger(batch.count) && batch.count >= 1 && batch.count <= 128 &&
  time(batch.startTimeMs) && time(batch.endTimeMs) && batch.startTimeMs <= batch.endTimeMs && batch.endTimeMs <= 8.64e15 &&
  (batch.resourceKey === undefined || fileId(batch.resourceKey));

/** Durable host store contract: load/save are atomic and isolated per owner/device. No timer, retry loop, or unbounded array. */
export function createSensorDriveQueue({ archive, dataset: inputDataset, deviceId, store, maxPending = 512, batchSize = 32 }) {
  if (!opaque(inputDataset?.datasetId) || !fileId(inputDataset.folderId) || !fileId(inputDataset.manifestId) || !time(inputDataset.createdAt) || !opaque(deviceId) ||
    !archive || ['prepareBatch', 'commitBatch', 'close'].some(method => typeof archive[method] !== 'function') ||
    !store || typeof store.load !== 'function' || typeof store.save !== 'function' || !Number.isInteger(maxPending) || maxPending < 1 || maxPending > 10000 || !Number.isInteger(batchSize) || batchSize < 1 || batchSize > 128) fail('invalid-queue');
  const dataset = Object.freeze({ datasetId: inputDataset.datasetId, folderId: inputDataset.folderId, manifestId: inputDataset.manifestId, createdAt: inputDataset.createdAt });
  let busy = false, closed = false;
  const check = () => { if (closed) fail('closed'); };
  const exclusive = async fn => { check();if (busy) fail('busy');busy = true;try { return await fn(); } finally { busy = false; } };
  function preparedShape(prepared, pending) {
    if (!fields(prepared, ['ids', 'batch']) || !Array.isArray(prepared.ids) || !prepared.ids.length || prepared.ids.length > 128 ||
      new Set(prepared.ids).size !== prepared.ids.length || prepared.ids.some((id, index) => id !== pending[index]?.id) ||
      !descriptor(prepared.batch) || prepared.batch.datasetId !== dataset.datasetId || prepared.batch.count !== prepared.ids.length ||
      typeof prepared.batch.text !== 'string' || !prepared.batch.text.length || prepared.batch.text.length > 1024 * 1024) fail('invalid-prepared-batch');
  }
  const state = async () => {
    const loaded = await store.load();
    const value = loaded ?? { schema: 'health-codec.drive.queue.v1', datasetId: dataset.datasetId, deviceId, pending: [], sent: [], prepared: null };
    check();
    if (!fields(value, ['schema', 'datasetId', 'deviceId', 'pending', 'sent', 'prepared']) || value.schema !== 'health-codec.drive.queue.v1' || value.datasetId !== dataset.datasetId || value.deviceId !== deviceId || !Array.isArray(value.pending) || value.pending.length > maxPending || !Array.isArray(value.sent) || value.sent.length > maxPending) fail('queue-binding-mismatch');
    const known = new Set();
    for (const row of value.pending) {
      if (!fields(row, ['id', 'raw', 'receivedAt']) || !hash(row.id) || known.has(row.id) || !time(row.receivedAt) ||
        !row.raw || typeof row.raw !== 'object' || Array.isArray(row.raw) || row.raw.schema !== sensorSchema) fail('invalid-queue-state');
      known.add(row.id);
    }
    for (const id of value.sent) { if (!hash(id) || known.has(id)) fail('invalid-queue-state');known.add(id); }
    if (value.prepared !== null) preparedShape(value.prepared, value.pending);
    // Own the mutable transaction containers even when a small custom store returns its object by reference.
    // Raw payloads are only read here; selected payloads are validated/detached before acquisition/commit.
    return { ...value, pending: value.pending.map(row => ({ ...row })), sent: [...value.sent],
      prepared: value.prepared === null ? null : { ids: [...value.prepared.ids], batch: { ...value.prepared.batch } } };
  };
  async function verifiedRows(rows) {
    const verified = [];
    for (const row of rows) {
      let raw;
      try { raw = validateSnapshot(row.raw); } catch { fail('invalid-queue-state'); }
      const id = await sha256(canonicalJson({ datasetId: dataset.datasetId, deviceId, raw }));check();
      if (id !== row.id) fail('invalid-queue-state');
      verified.push({ ...row, raw });
    }
    return verified;
  }
  async function verifyPrepared(prepared, pending) {
    check();
    preparedShape(prepared, pending);
    let decoded;
    try {
      if (new TextEncoder().encode(prepared.batch.text).length > 1024 * 1024) throw Error();
      decoded = await parseDriveBatch(prepared.batch.text, prepared.batch.sha256);
      if (decoded.datasetId !== dataset.datasetId || decoded.records.length !== prepared.ids.length ||
        Math.min(...decoded.records.map(row => row.observedAt)) !== prepared.batch.startTimeMs ||
        Math.max(...decoded.records.map(row => row.observedAt)) !== prepared.batch.endTimeMs ||
        decoded.records.some((row, index) => row.id !== prepared.ids[index] || row.source.deviceId !== deviceId ||
          row.receivedAt !== pending[index].receivedAt || canonicalJson(row.data) !== canonicalJson(pending[index].raw))) throw Error();
    } catch { fail('invalid-prepared-batch'); }
    check();
  }
  const enqueueBatch = inputs => exclusive(async () => {
    if (!Array.isArray(inputs) || !inputs.length || inputs.length > 32) fail('invalid-snapshot-batch');
    const rows = inputs.map(validateSnapshot);
    const value = await state();
    const known = new Set([...value.sent, ...value.pending.map(row => row.id)]);
    const pending = new Map(value.pending.map(row => [row.id, row]));
    const added = [];
    for (const raw of rows) {
      const id = await sha256(canonicalJson({ datasetId: dataset.datasetId, deviceId, raw }));
      check();
      if (known.has(id)) {
        const existing = pending.get(id);
        if (existing) {
          let same = false;try { same = canonicalJson(existing.raw) === canonicalJson(raw); } catch {}
          if (!same) fail('invalid-queue-state');
        }
        continue;
      }
      known.add(id);
      added.push({ id, raw, receivedAt: Date.now() });
    }
    if (!added.length) return { accepted: true, duplicate: true, pending: value.pending.length };
    if (value.pending.length + added.length > maxPending) fail('queue-full');
    value.pending.push(...added);
    await store.save(value);
    check();
    return { accepted: true, pending: value.pending.length };
  });
  return Object.freeze({
    close() { closed = true;archive.close(); },
    enqueue: input => enqueueBatch([input]),
    enqueueBatch,
    flush: () => exclusive(async () => {
      let value = await state();if (!value.pending.length) return { pending: 0, uploaded: 0 };
      if (!value.prepared) {
        let rows = await verifiedRows(value.pending.slice(0, batchSize)), prepared;
        while (!prepared) {
          try {
            const batch = await archive.prepareBatch(dataset, rows.map(row => row.raw), { deviceId, receivedAt: rows.map(row => row.receivedAt) });
            check();
            prepared = { ids: rows.map(row => row.id), batch: { ...batch } };
            await verifyPrepared(prepared, value.pending);
          } catch (error) {
            if (rows.length === 1 || !['data-limit', 'batch-limit'].includes(error.message)) throw error;
            rows = rows.slice(0, Math.ceil(rows.length / 2));
          }
        }
        check();
        // Pre-generated file ID and exact immutable body are durable before the first upload.
        value = { ...value, prepared };
        await store.save(value);
        check();
      } else await verifyPrepared(value.prepared, value.pending);
      const prepared = value.prepared;
      const committed = await archive.commitBatch(dataset, Object.freeze({ ...prepared.batch }));
      check();
      if (!descriptor(committed) || committed.sha256 !== prepared.batch.sha256 || committed.count !== prepared.batch.count ||
        committed.startTimeMs !== prepared.batch.startTimeMs || committed.endTimeMs !== prepared.batch.endTimeMs) fail('invalid-committed-batch');
      const ids = new Set(prepared.ids);
      const completed = { ...value, pending: value.pending.filter(row => !ids.has(row.id)), sent: [...value.sent, ...prepared.ids].slice(-maxPending), prepared: null };
      await store.save(completed);
      check();
      return { pending: completed.pending.length, uploaded: prepared.ids.length, descriptor: committed };
    }),
    status: () => exclusive(async () => { const value = await state();return { pending: value.pending.length, retryPrepared: !!value.prepared }; }),
  });
}
