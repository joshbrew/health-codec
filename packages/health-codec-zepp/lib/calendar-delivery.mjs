import { DriveError, createDriveFetchRequest } from './google-drive.mjs';
import { canonicalJson, sha256 } from './data.mjs';

export const calendarScopes = Object.freeze(['https://www.googleapis.com/auth/calendar.events.owned', 'https://www.googleapis.com/auth/calendar.calendarlist.readonly']);
const validId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(id);
const time = text => typeof text === 'string' && Number.isFinite(Date.parse(text));
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
function normalize(input, now, previous) {
  if (!input || !validId(input.id) || Object.keys(input).some(key => !['id', 'title', 'detail', 'startsAt', 'endsAt', 'timezone', 'reminders', 'expiresAt', 'url'].includes(key)) ||
      typeof input.title !== 'string' || !input.title.trim() || input.title.length > 200 || input.detail !== undefined && (typeof input.detail !== 'string' || input.detail.length > 2000)) throw new DriveError('invalid-calendar-notice');
  const startsAt = input.startsAt ?? previous?.startsAt ?? new Date(now + 120000).toISOString();
  if (!time(startsAt)) throw new DriveError('invalid-calendar-time');
  const endsAt = input.endsAt ?? new Date(Date.parse(startsAt) + 900000).toISOString();
  if (!time(endsAt)) throw new DriveError('invalid-calendar-time');
  const expiresAt = input.expiresAt ?? new Date(Date.parse(endsAt) + 3600000).toISOString();
  const timezone = input.timezone ?? 'UTC';
  if (typeof timezone !== 'string' || !timezone || timezone.length > 128) throw new DriveError('invalid-calendar-timezone');
  try { new Intl.DateTimeFormat('en-US', { timeZone: timezone }); } catch { throw new DriveError('invalid-calendar-timezone'); }
  if (![startsAt, endsAt, expiresAt].every(time) || Date.parse(endsAt) <= Date.parse(startsAt) || Date.parse(expiresAt) < Date.parse(startsAt)) throw new DriveError('invalid-calendar-time');
  const reminders = input.reminders ?? [{ method: 'popup', minutes: 0 }, { method: 'email', minutes: 0 }];
  if (!Array.isArray(reminders) || reminders.length > 5 || reminders.some(item => !item || Object.keys(item).length !== 2 || !['popup', 'email'].includes(item.method) || !Number.isInteger(item.minutes) || item.minutes < 0 || item.minutes > 40320)) throw new DriveError('invalid-calendar-reminder');
  if (input.url !== undefined && (typeof input.url !== 'string' || input.url.length > 2000 || !/^https:\/\//.test(input.url) || new URL(input.url).username || new URL(input.url).password)) throw new DriveError('invalid-calendar-link');
  return { id: input.id, title: input.title.trim(), detail: input.detail ?? '', startsAt: new Date(startsAt).toISOString(), endsAt: new Date(endsAt).toISOString(),
    expiresAt: new Date(expiresAt).toISOString(), timezone, reminders: reminders.map(item => ({ method: item.method, minutes: item.minutes })), ...(input.url ? { url: input.url } : {}) };
}

/** One durable, owner/calendar-bound delivery queue. A principal comes from trusted application authentication. */
export function createCalendarDelivery({ ownerId, calendarId = 'primary', store, getAccessToken, verifyAccount,
  authorize = ({ principal }) => principal === ownerId, request = createDriveFetchRequest({ calendar: true }), now = Date.now, signal }) {
  if (typeof ownerId !== 'string' || !ownerId || ownerId.length > 256 || typeof calendarId !== 'string' || !calendarId || calendarId.length > 256 ||
      typeof verifyAccount !== 'function' || typeof getAccessToken !== 'function' || !store?.load || !store?.save) throw new DriveError('invalid-calendar-delivery');
  let busy = false, closed = false;
  const lifetime = new AbortController();const abort = () => lifetime.abort();signal?.addEventListener('abort', abort, { once: true });if (signal?.aborted) abort();
  const check = () => { if (closed || lifetime.signal.aborted) throw new DriveError('closed'); };
  const exclusive = async fn => { check();if (busy) throw new DriveError('busy');busy = true;try { return await fn(); } finally { busy = false; } };
  const load = async () => {
    const value = await store.load();check();
    if (value === null) return { schema: 'health-codec.calendar.queue.v1', ownerId, calendarId, quotaUntilMs: 0, rows: [] };
    if (!value || value.schema !== 'health-codec.calendar.queue.v1' || value.ownerId !== ownerId || value.calendarId !== calendarId || !Array.isArray(value.rows) || value.rows.length > 1000 ||
        Object.keys(value).some(key => !['schema', 'ownerId', 'calendarId', 'quotaUntilMs', 'rows'].includes(key)) ||
        !Number.isSafeInteger(value.quotaUntilMs) || value.quotaUntilMs < 0 || new Set(value.rows.map(row => row.id)).size !== value.rows.length) throw new DriveError('calendar-state-mismatch');
    // Canonicalize bounded records individually: the sensor JSON node budget must not
    // make a valid 1,000-notice queue unreadable when each notice has five reminders.
    const detached = JSON.parse(canonicalJson({ ...value, rows: [] }));
    detached.rows = value.rows.map(row => JSON.parse(canonicalJson(row)));
    for (const row of detached.rows) {
      if (!validId(row.id) || typeof row.principal !== 'string' || !row.principal || row.principal.length > 256 || !['upsert', 'cancel', 'acknowledge'].includes(row.action) || !['queued', 'scheduled', 'cancelled', 'acknowledged', 'expired', 'withheld'].includes(row.state) ||
          !Number.isSafeInteger(row.updatedAtMs) || row.updatedAtMs < 0 || !Number.isSafeInteger(row.attempts) || row.attempts < 0 || !Number.isSafeInteger(row.nextAttemptAtMs) || row.nextAttemptAtMs < 0 ||
          typeof row.error !== 'string' || row.error !== '' && !/^[a-z-]{1,64}$/.test(row.error) ||
          Object.keys(row).some(key => !['id', 'principal', 'spec', 'action', 'state', 'updatedAtMs', 'attempts', 'nextAttemptAtMs', 'error'].includes(key))) throw new DriveError('invalid-calendar-state');
      if (row.spec) row.spec = normalize(row.spec, now());
      if (row.spec && row.spec.id !== row.id || row.action === 'upsert' && !row.spec) throw new DriveError('invalid-calendar-state');
    }
    return detached;
  };
  const allowed = async (principal, action, id) => { if (typeof principal !== 'string' || !principal || principal.length > 256 || await authorize({ principal, action, noticeId: id, ownerId, calendarId }) !== true) throw new DriveError('notification-not-authorized');check(); };
  const persist = async value => { check();await store.save(value);check(); };
  const change = (id, action, input, principal) => exclusive(async () => {
    if (!validId(id)) throw new DriveError('invalid-calendar-notice');await allowed(principal, action, id);
    const value = await load(), old = value.rows.find(row => row.id === id);
    const spec = input ? normalize(input, now(), old?.spec) : old?.spec ?? null;
    if (old && old.state !== 'withheld' && old.principal === principal && old.action === action && canonicalJson(old.spec) === canonicalJson(spec)) return { id, state: old.state };
    // Explicit retention only for terminal records, preserving queued work and stable event IDs.
    value.rows = value.rows.filter(row => row.state === 'queued' || row.updatedAtMs >= now() - 30 * 86400000 || row.id === id);
    if (!old && value.rows.length >= 1000) throw new DriveError('calendar-queue-full');
    const row = { id, principal, spec, action, state: 'queued', updatedAtMs: now(), attempts: 0, nextAttemptAtMs: 0, error: '' };
    value.rows = value.rows.filter(item => item.id !== id);value.rows.push(row);await persist(value);return { id, state: 'queued' };
  });
  const send = async (path, body, method = body ? 'POST' : 'GET', headers = {}) => {
    check();const token = await getAccessToken();check();
    if (typeof token !== 'string' || !token || /[\r\n]/.test(token)) throw new DriveError('sign-in-required');
    const result = await request({ url: 'https://www.googleapis.com/calendar/v3/' + path, method, signal: lifetime.signal,
      headers: { authorization: 'Bearer ' + token, ...headers, ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    check();return result.data;
  };
  const eventId = async id => 'hc' + await sha256(canonicalJson([ownerId, calendarId, id]));
  const failed = async (value, row, error) => {
    row.attempts++;row.error = typeof error.code === 'string' && /^[a-z-]{1,64}$/.test(error.code) ? error.code : 'calendar-not-completed';
    const providerWait = Number.isFinite(error.retryAfterMs) && error.retryAfterMs >= 0 ? Math.min(86400000, error.retryAfterMs) : 0;
    row.nextAttemptAtMs = ['quota', 'temporary'].includes(row.error) ? now() + Math.max(providerWait, Math.min(3600000, 60000 * 2 ** Math.min(6, row.attempts - 1))) : 0;
    if (row.error === 'quota') value.quotaUntilMs = row.nextAttemptAtMs;
    row.state = 'queued';await persist(value);
  };
  return {
    enqueue: (input, principal) => change(input?.id, 'upsert', input, principal),
    cancel: (id, principal) => change(id, 'cancel', null, principal),
    acknowledge: (id, principal) => change(id, 'acknowledge', null, principal),
    status: () => exclusive(async () => { const value = await load();return { pending: value.rows.filter(row => row.state === 'queued').length,
      scheduled: value.rows.filter(row => row.state === 'scheduled').length, acknowledged: value.rows.filter(row => row.state === 'acknowledged').length,
      cancelled: value.rows.filter(row => row.state === 'cancelled').length,
      withheld: value.rows.filter(row => row.state === 'withheld').length,
      expired: value.rows.filter(row => row.state === 'expired').length, quotaUntilMs: value.quotaUntilMs,
      errors: value.rows.filter(row => row.error).map(row => ({ id: row.id, code: row.error })).slice(0, 16) }; }),
    flush: (maxWrites = 4) => exclusive(async () => {
      if (!Number.isInteger(maxWrites) || maxWrites < 1 || maxWrites > 8) throw new DriveError('invalid-calendar-budget');
      const value = await load();if (value.quotaUntilMs > now()) throw new DriveError('quota', 429, value.quotaUntilMs - now());
      for (const row of value.rows) if (row.state === 'queued' && row.action === 'upsert' && Date.parse(row.spec.expiresAt) <= now()) { row.state = 'expired';row.updatedAtMs = now(); }
      await persist(value);
      const permitted = async row => {
        try { await allowed(row.principal, row.action, row.id);return true; }
        catch (error) {
          if (error.code !== 'notification-not-authorized') throw error;
          row.state = 'withheld';row.error = error.code;row.updatedAtMs = now();await persist(value);return false;
        }
      };
      const queued = [];
      for (const row of value.rows.filter(row => row.state === 'queued').slice(0, maxWrites)) if (await permitted(row)) queued.push(row);
      if (!queued.length) return { pending: value.rows.filter(row => row.state === 'queued').length, delivered: 0 };
      const first = queued[0];
      if (first.nextAttemptAtMs > now()) throw new DriveError(first.error || 'temporary', undefined, first.nextAttemptAtMs - now());
      const calendar = encodeURIComponent(calendarId);
      try {
        if (await verifyAccount() !== ownerId) throw new DriveError('owner-mismatch');check();
        const entry = await send('users/me/calendarList/' + calendar);
        if (entry?.accessRole !== 'owner') throw new DriveError('calendar-owner-required');
      } catch (error) { await failed(value, first, error);throw error; }
      let delivered = 0;
      for (const row of queued.slice(0, maxWrites)) {
        if (row.nextAttemptAtMs > now()) throw new DriveError(row.error || 'temporary', undefined, row.nextAttemptAtMs - now());
        try {
          if (!await permitted(row)) continue;
          if (row.action === 'upsert' && Date.parse(row.spec.expiresAt) <= now()) row.state = 'expired';
          else {
            const id = await eventId(row.id), path = 'calendars/' + calendar + '/events/' + id;let existing;
            try { existing = await send(path); } catch (error) { if (![404, 410].includes(error.status)) throw error; }
            if (existing && (existing.extendedProperties?.private?.healthCodecOwner !== ownerId || existing.extendedProperties?.private?.healthCodecNotice !== row.id)) throw new DriveError('calendar-event-binding-mismatch');
            if (!await permitted(row)) continue;
            if (row.action !== 'upsert') {
              if (existing) await send(path + '?sendUpdates=none', { summary: row.action === 'acknowledge' ? 'Acknowledged · Task Manager' : 'Cancelled · Task Manager',
                reminders: { useDefault: false, overrides: [] }, extendedProperties: { private: { ...existing.extendedProperties.private, healthCodecHash: row.action } } },
                'PATCH', existing.etag ? { 'if-match': existing.etag } : {});
              row.state = row.action === 'acknowledge' ? 'acknowledged' : 'cancelled';
            } else {
              const spec = row.spec, hash = await sha256(canonicalJson(spec));
              if (existing?.extendedProperties?.private?.healthCodecHash !== hash) {
                const event = { ...(existing ? {} : { id }), summary: spec.title,
                  description: escape(spec.detail) + (spec.url ? '\n' + escape(spec.url) : ''), visibility: 'private', transparency: 'transparent',
                  start: { dateTime: spec.startsAt, timeZone: spec.timezone }, end: { dateTime: spec.endsAt, timeZone: spec.timezone },
                  reminders: { useDefault: false, overrides: spec.reminders },
                  extendedProperties: { private: { healthCodecOwner: ownerId, healthCodecNotice: row.id, healthCodecHash: hash } } };
                const result = await send(existing ? path + '?sendUpdates=none' : 'calendars/' + calendar + '/events?sendUpdates=none', event, existing ? 'PATCH' : 'POST', existing?.etag ? { 'if-match': existing.etag } : {});
                if (result?.id !== id) throw new DriveError('invalid-calendar-response');
              }
              row.state = 'scheduled';delivered++;
            }
          }
          row.error = '';row.nextAttemptAtMs = 0;row.updatedAtMs = now();await persist(value);
        } catch (error) {
          await failed(value, row, error);throw error;
        }
      }
      return { delivered, pending: value.rows.filter(row => row.state === 'queued').length };
    }),
    close() { closed = true;lifetime.abort();signal?.removeEventListener('abort', abort); },
  };
}
