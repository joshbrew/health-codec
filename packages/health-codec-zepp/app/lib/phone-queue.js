import { phoneSnapshotLimit } from './metric-catalog.js';
import { validateSnapshot } from './snapshot.js';

/** One persisted, bounded phone-side outbox. No always-on timer or Google credentials.
 * @param {{ storage: { getItem(key: string): string | undefined | null, setItem(key: string, value: string): unknown },
 * fetch(options: { url: string, method: string, headers: Record<string, string>, body: string, timeout: number }): Promise<{ status: number, body?: string | { accepted?: unknown, storage?: unknown }, headers?: Record<string, unknown> }>,
 * fallback: { url: string, token: string }, onStatus?: (state: string) => void, now?: () => number }} options
 */
export function createPhoneQueue({ storage, fetch, fallback, onStatus = () => {}, now = Date.now }) {
  const key = 'hc_outbox';
  let active = false, closed = false;
  let cachedText, cachedRows;
  const retries = new Map();
  const validEndpoint = url => typeof url === 'string' && (/^https:\/\/[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::\d{1,5})?\/snapshots$/i.test(url) || /^http:\/\/127\.0\.0\.1:\d+\/snapshots$/.test(url));
  const validPairing = token => typeof token === 'string' && /^[a-f0-9]{64}$/.test(token);
  const payloadFor = input => {
    const payload = validateSnapshot(input);
    if (JSON.stringify(payload).length > phoneSnapshotLimit) throw Error('invalid-snapshot');
    return payload;
  };
  const load = () => {
    try {
      const text = storage.getItem(key) ?? '[]';
      if (typeof text !== 'string' || text.length > 256000) throw Error();
      if (text === cachedText) return cachedRows.slice();
      const value = JSON.parse(text);
      if (!Array.isArray(value) || value.length > 128) throw Error();
      const rows = value.map(row => {
        if (!row || typeof row !== 'object' || Array.isArray(row) || Object.keys(row).length !== 3 ||
            !Object.keys(row).every(key => ['payload', 'endpoint', 'pairing'].includes(key)) || !validEndpoint(row.endpoint) || !validPairing(row.pairing)) throw Error();
        const payload = payloadFor(row.payload);
        return { payload, endpoint: row.endpoint, pairing: row.pairing };
      });
      cachedText = text;cachedRows = rows;
      return rows.slice();
    } catch { throw Error('invalid-phone-queue'); }
  };
  const save = rows => {
    const text = JSON.stringify(rows);
    storage.setItem(key, text);
    // Only publish a new cache after durable save. Mutations own their row array.
    cachedText = text;cachedRows = rows.slice();
  };
  const endpoint = () => {
    const configuredUrl = storage.getItem('hc_endpoint');
    const configuredToken = storage.getItem('hc_pairing');
    const hasSettings = Boolean(configuredUrl || configuredToken);
    const url = hasSettings ? configuredUrl : fallback.url;
    const token = hasSettings ? configuredToken : fallback.token;
    // Only literal loopback HTTP is a development exception. A phone's loopback is the phone, not the laptop.
    if (!validEndpoint(url)) throw Error('invalid-companion-endpoint');
    if (!validPairing(token)) throw Error('pairing-required');
    return { url, token };
  };
  // Diagnostic storage/observers must never undo a successful durable queue write.
  const publish = (state, count) => {
    if (closed) return;
    try { storage.setItem('hc_delivery', state); } catch {}
    try { storage.setItem('hc_pending', String(count)); } catch {}
    try { onStatus(state); } catch {}
  };
  const connectionKey = connection => JSON.stringify([connection.url, connection.token]);
  function retryDelay(response) {
    const headers = response?.headers;
    const name = headers && Object.keys(headers).find(key => key.toLowerCase() === 'retry-after');
    const value = name && String(headers[name]).trim();
    if (!value) return 0;
    const httpDate = /^[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(value);
    const delay = /^\d+$/.test(value) ? Math.min(Number(value) * 1000, 86400000) : httpDate ? Date.parse(value) - now() : 0;
    return Number.isFinite(delay) && delay > 0 ? Math.min(delay, 86400000) : 0;
  }
  const retryStatus = retry => `${retry.pairingRejected ? 'Pairing rejected · check companion settings.' : 'Queued.'} Retry after ${new Date(retry.at).toISOString()}`;
  /** Validate and detach the whole accepted batch before acknowledging its durable write.
   * @param {readonly import('../../lib/data.mjs').ZeppSnapshot[]} payloads
   */
  function enqueueBatch(payloads) {
    if (closed) throw Error('closed');
    if (!Array.isArray(payloads) || !payloads.length || payloads.length > 32) throw Error('invalid-snapshot-batch');
    const connection = endpoint();
    const rows = load();
    const known = new Set(rows.filter(row => row.endpoint === connection.url && row.pairing === connection.token).map(row => JSON.stringify(row.payload)));
    for (const input of payloads) {
      const payload = payloadFor(input);
      const text = JSON.stringify(payload);
      if (known.has(text)) continue;
      known.add(text);
      rows.push({ payload, endpoint: connection.url, pairing: connection.token });
    }
    if (rows.length > 128 || JSON.stringify(rows).length > 256000) throw Error('phone-queue-full');
    // Pairing is an ingest capability, never a Google credential; pinned to the original owner binding.
    save(rows);
    try { storage.setItem('hc_phone_persisted_at', String(now())); } catch {}
    publish('Queued on phone', rows.length);
  }
  return {
    close() { closed = true; },
    enqueue: payload => enqueueBatch([payload]),
    enqueueBatch,
    async flush() {
      if (closed || active) return { accepted: true, storage: 'queued' };
      active = true;
      let connection, retryKey, responseStatus, requestedDelay = 0;
      try {
        const initial = load();
        if (!initial.length) { publish('Phone queue empty', 0);return { accepted: true, storage: 'queued' }; }
        if (storage.getItem('hc_paused') === 'true') { publish('Uploads paused on phone', initial.length);return { accepted: true, storage: 'queued' }; }
        connection = endpoint();retryKey = connectionKey(connection);
        for (const [key, retry] of retries) if (key !== retryKey && retry.at <= now()) retries.delete(key);
        const retry = retries.get(retryKey);
        if (retry && retry.at > now()) { publish(retryStatus(retry), initial.length);return { accepted: true, storage: 'queued' }; }
        let last = { accepted: true, storage: 'queued' };
        // Limit work per wake. Remaining records wait for another event/explicit Send sample.
        for (let i = 0; i < 4; i++) {
          if (closed || storage.getItem('hc_paused') === 'true') break;
          const currentPair = endpoint();
          if (currentPair.url !== connection.url || currentPair.token !== connection.token) break;
          const rows = load();if (!rows.length) break;
          const selected = [];
          let length = 2;
          for (const row of rows) {
            if (row.endpoint !== connection.url || row.pairing !== connection.token) continue;
            length += JSON.stringify(row.payload).length + 1;
            if (length > 96000 || selected.length >= 32) break;
            selected.push(row);
          }
          if (!selected.length) { publish('Queued for another pairing', rows.length);break; }
          const payloads = selected.map(row => row.payload);
          const body = JSON.stringify(payloads.length === 1 ? payloads[0] : payloads);
          responseStatus = undefined;requestedDelay = 0;
          let persisted;
          try { const reported = storage.getItem('hc_phone_persisted_at');if (typeof reported === 'string' && /^\d{1,16}$/.test(reported)) persisted = Number(reported); } catch {}
          const response = await fetch({ url: connection.url, method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${connection.token}`,
            ...(Number.isSafeInteger(persisted) && persisted >= 0 ? { 'X-Health-Codec-Phone-Persisted-At': String(persisted) } : {}) }, body, timeout: 10000 });
          if (closed) break;
          responseStatus = response?.status;requestedDelay = retryDelay(response);
          if (response.status !== 202) throw Error('host-not-accepted');
          const result = typeof response.body === 'string' ? JSON.parse(response.body) : response.body;
          if (result?.accepted !== true) throw Error('host-not-accepted');
          // Reload to preserve concurrently queued records and retain other pairings.
          const acknowledged = new Set(selected.map(row => JSON.stringify(row)));
          const current = load().filter(row => !acknowledged.has(JSON.stringify(row)));
          save(current);retries.delete(retryKey);last = result;publish(result.storage === 'drive' ? 'Saved to Google Drive' : result.storage === 'queued' ? 'Queued on host for Drive' : 'Received by host', current.length);
        }
        return last;
      } catch {
        if (closed) return { accepted: true, storage: 'queued' };
        let count;
        try { count = load().length; }
        catch { publish('Queue unavailable · data retained', '?');return { accepted: false, storage: 'queued' }; }
        if (connection) {
          const failures = (retries.get(retryKey)?.failures || 0) + 1;
          const pairingRejected = responseStatus === 401 || responseStatus === 403;
          const delay = pairingRejected || responseStatus >= 400 && responseStatus < 500 && responseStatus !== 408 && responseStatus !== 429
            ? 300000 : Math.min(60000 * 2 ** Math.min(failures - 1, 4), 900000);
          const retry = { failures, at: now() + Math.max(delay, requestedDelay), pairingRejected };
          retries.set(retryKey, retry);publish(retryStatus(retry), count);
        } else publish('Queued · check connection or pairing', count);
        return { accepted: true, storage: 'queued' };
      } finally { active = false; }
    },
  };
}

