import { validCareAction, validCareView, careViewMethod } from './care-protocol.js';

/** Separate wearer-scoped queue. Never sends a retained action to a newly paired account or conflates phone storage with host acceptance. */
export function createCarePhone({ storage, fetch, publish, now = Date.now }) {
  let closed = false, work, retryAt = 0;
  const connection = () => {
    const endpoint = storage.getItem('hc_care_endpoint'), token = storage.getItem('hc_care_token');
    if (typeof endpoint !== 'string' || !(/^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(endpoint) || /^http:\/\/127\.0\.0\.1:\d+$/.test(endpoint)) || !/^[a-f0-9]{64}$/.test(token || '')) throw Error('Pair care in companion settings.');
    return { endpoint, token };
  };
  const binding = c => JSON.stringify([c.endpoint, c.token]);
  function load() {
    const text = storage.getItem('hc_care_outbox') || '[]';if (text.length > 96000) throw Error('Care queue needs attention.');
    const rows = JSON.parse(text);
    if (!Array.isArray(rows) || rows.length > 32 || rows.some(r => !validCareAction(r.action) || typeof r.binding !== 'string')) throw Error('Care queue needs attention.');
    return rows;
  }
  const cache = c => {
    try { const v = JSON.parse(storage.getItem('hc_care_cache') || 'null');return v?.binding === binding(c) && validCareView(v.view) ? v.view : null; } catch { return null; }
  };
  const request = async (c, path, action) => {
    const response = await fetch({ url: c.endpoint + path, method: action ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + c.token, 'Content-Type': 'application/json' }, body: action ? JSON.stringify(action) : '', timeout: 10000 });
    if (response.status === 429) {
      const seconds = Number(response.headers?.['retry-after']);retryAt = now() + Math.max(60000, Math.min(Number.isFinite(seconds) ? seconds * 1000 : 60000, 86400000));throw Error('Care host rate limited.');
    }
    const value = typeof response.body === 'string' ? JSON.parse(response.body) : response.body;
    if (response.status !== 200 || !value) { const error = Error(response.status === 401 ? 'Care pairing expired. Reconnect in Task Manager.' : value?.error || 'Care host unavailable.');error.status = response.status;throw error; }
    return value;
  };
  const status = text => { try { storage.setItem('hc_care_status', text); } catch {} };
  async function sync() {
    if (closed) return;if (work) return work;
    work = (async () => {
      const c = connection();if (now() < retryAt) return cache(c);
      const selected = binding(c);
      for (const row of load().filter(r => r.binding === selected)) {
        if (closed || binding(connection()) !== selected) return;
        let result;
        try { if (Math.abs(now() - row.action.createdAt) > 172800000) { const error = Error('Offline action expired; review in Task Manager.');error.status = 400;throw error; }result = await request(c, '/v1/actions', row.action); }
        catch (error) {
          if (![400, 403, 409].includes(error.status)) throw error;
          const failed = JSON.parse(storage.getItem('hc_care_failed') || '[]');if (!Array.isArray(failed) || failed.length >= 32) throw Error('Review declined care actions in companion settings.');
          storage.setItem('hc_care_failed', JSON.stringify([...failed, { ...row, error: String(error.message).slice(0, 300) }]));
          storage.setItem('hc_care_failed_count', String(failed.length + 1));
          storage.setItem('hc_care_outbox', JSON.stringify(load().filter(r => !(r.binding === row.binding && r.action.id === row.action.id))));continue;
        }
        if (!result.accepted || closed) return;
        storage.setItem('hc_care_outbox', JSON.stringify(load().filter(r => !(r.binding === row.binding && r.action.id === row.action.id))));
      }
      const view = await request(c, '/v1/today');
      if (closed || binding(connection()) !== selected) return;
      if (!validCareView(view)) throw Error('Unexpected care response.');
      storage.setItem('hc_care_cache', JSON.stringify({ binding: selected, view }));status('Care updated · ' + view.updatedAt);
      let notified = [];try { const saved = JSON.parse(storage.getItem('hc_care_notified') || 'null');if (saved?.binding === selected && Array.isArray(saved.keys)) notified = saved.keys.slice(-128); } catch {}
      try { await publish({ method: careViewMethod, params: { ...view, notifiedKeys: notified } }); } catch {}
      return view;
    })().catch(error => { if (!closed) { status(error.message || 'Care sync paused.');retryAt = Math.max(retryAt, now() + 60000); }throw error; }).finally(() => { work = undefined; });
    return work;
  }
  return {
    enqueue(action) {
      if (closed || !validCareAction(action) || Math.abs(now() - action.createdAt) > 172800000) throw Error('Invalid care action.');
      const c = connection(), rows = load(), bound = binding(c), prior = rows.find(r => r.action.id === action.id && r.binding === bound);
      if (prior) { if (JSON.stringify(prior.action) !== JSON.stringify(action)) throw Error('Care action ID conflict.');return; }
      if (rows.length >= 32) throw Error('Care offline queue is full. Connect the phone first.');
      rows.push({ binding: bound, action });storage.setItem('hc_care_outbox', JSON.stringify(rows));status('Saved on phone · awaiting care host');
    },
    async today() {
      const failedCount = () => Number(storage.getItem('hc_care_failed_count') || 0);
      try { return { view: await sync(), cached: now() < retryAt, failedCount: failedCount() }; }
      catch (e) { const view = cache(connection());if (!view) throw e;return { view, cached: true, failedCount: failedCount() }; }
    },
    sync, close() { closed = true; },
    notified(key) {
      if (closed || typeof key !== 'string' || key.length > 512) return;
      const bound = binding(connection());let keys = [];
      try { const old = JSON.parse(storage.getItem('hc_care_notified') || 'null');if (old?.binding === bound && Array.isArray(old.keys)) keys = old.keys; } catch {}
      storage.setItem('hc_care_notified', JSON.stringify({ binding: bound, keys: [...new Set([...keys, key])].slice(-128) }));
    },
  };
}
