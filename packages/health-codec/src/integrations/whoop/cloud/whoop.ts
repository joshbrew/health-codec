import type { WhoopWireResponses } from './expected-whoop.js';
export type * from './expected-whoop.js';
import { CloudError, parseCloudJson, verifyHmacSha256 } from '../../../cloud/helpers.js';
import type { CloudContext, CloudCredential, CloudMetric, CloudPage, CloudProvider, CloudProviderRecord, CloudRatePolicy, CloudRequest, Json } from '../../../cloud/types.js';

const origin = 'https://api.prod.whoop.com', base = `${origin}/developer`, encoder = new TextEncoder(), day = 86400000;
type Obj = { [key: string]: Json };
const object = (value: unknown): Obj => { if (!value || typeof value !== 'object' || Array.isArray(value)) throw new CloudError('protocol'); return value as Obj; };
const text = (value: unknown, max = 512): string => { if (typeof value !== 'string' || !value.length || value.length > max || /[\x00-\x1f\x7f]/.test(value)) throw new CloudError('invalid-input'); return value; };
const integer = (value: unknown, min: number, max: number): number => { if (!Number.isSafeInteger(value) || (value as number) < min || (value as number) > max) throw new CloudError('protocol'); return value as number; };
const decimalId = (value: unknown): string => { const id = typeof value === 'number' ? String(integer(value, 1, Number.MAX_SAFE_INTEGER)) : text(value, 19); if (!/^[1-9][0-9]{0,18}$/.test(id) || BigInt(id) > 9223372036854775807n) throw new CloudError('protocol'); return id; };
const uuid = (value: unknown): string => { const id = text(value, 36); if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)) throw new CloudError('protocol'); return id.toLowerCase(); };
const instant = (value: unknown): number | undefined => { if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(value)) return; const n = Date.parse(value); return Number.isSafeInteger(n) && n >= 0 ? n : undefined; };
const hex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2,'0')).join('');
const hash = async (value: string) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))));
export const whoopScopes = Object.freeze(['read:profile','read:body_measurement','read:cycles','read:recovery','read:sleep','read:workout','offline']);
export const whoopCollections = Object.freeze({ cycles: Object.freeze({ route: 'cycle', scope: 'read:cycles' }), recoveries: Object.freeze({ route: 'recovery', scope: 'read:recovery' }), sleep: Object.freeze({ route: 'activity/sleep', scope: 'read:sleep' }), workouts: Object.freeze({ route: 'activity/workout', scope: 'read:workout' }) });
type Collection = keyof typeof whoopCollections;
export interface WhoopQuery { readonly start?: string; readonly end?: string; readonly nextToken?: string; readonly limit?: number }
/** Host-only exact read routes. request must enforce origin, quotas, JSON/byte bounds and deadlines. */
export function createWhoopDataClient(options: { readonly request: CloudContext['request']; readonly accessToken: string }) {
  if (typeof options.request !== 'function') throw new CloudError('invalid-input');
  const request = options.request, headers = Object.freeze({ authorization: `Bearer ${text(options.accessToken, 16384)}` });
  const get = async <K extends keyof WhoopWireResponses>(path: string, query?: URLSearchParams):Promise<WhoopWireResponses[K] & Obj> => object((await request({ url: base + path + (query?.size ? `?${query}` : ''), headers, numericMode: 'lossless-integers' })).data) as WhoopWireResponses[K] & Obj;
  return Object.freeze({
    list<K extends Collection>(metric: K, input: WhoopQuery = {}) {
      if (!Object.hasOwn(whoopCollections, metric)) throw new CloudError('invalid-input');
      const query = new URLSearchParams({ limit: String(integer(input.limit ?? 25, 1, 25)) });
      const start = input.start === undefined ? undefined : instant(input.start), end = input.end === undefined ? undefined : instant(input.end);
      if (input.start !== undefined && start === undefined || input.end !== undefined && end === undefined || start !== undefined && end !== undefined && start >= end) throw new CloudError('invalid-input');
      if (input.start !== undefined) query.set('start', input.start); if (input.end !== undefined) query.set('end', input.end);
      if (input.nextToken !== undefined) query.set('nextToken', text(input.nextToken, 8192));
      return get<{cycles:'getCycleCollection';recoveries:'getRecoveryCollection';sleep:'getSleepCollection';workouts:'getWorkoutCollection'}[K]>(`/v2/${whoopCollections[metric].route}`, query);
    },
    cycle: (id: string | number) => get<'getCycleById'>(`/v2/cycle/${decimalId(id)}`),
    sleep: (id: string) => get<'getSleepById'>(`/v2/activity/sleep/${uuid(id)}`),
    workout: (id: string) => get<'getWorkoutById'>(`/v2/activity/workout/${uuid(id)}`),
    sleepForCycle: (id: string | number) => get<'getSleepForCycle'>(`/v2/cycle/${decimalId(id)}/sleep`),
    recoveryForCycle: (id: string | number) => get<'getRecoveryForCycle'>(`/v2/cycle/${decimalId(id)}/recovery`),
    profile: () => get<'getProfileBasic'>('/v2/user/profile/basic'), bodyMeasurements: () => get<'getBodyMeasurement'>('/v2/user/measurement/body'),
    mapActivity: (v1Id: string | number) => get<'getActivityMapping'>(`/v1/activity-mapping/${decimalId(v1Id)}`)
  });
}
/** Explicit remote revocation; separate from engine.disconnect. No call occurs at construction. */
export async function revokeWhoopAccess(options: { readonly request: CloudContext['request']; readonly accessToken: string }): Promise<void> {
  const result = await options.request({ url: `${base}/v2/user/access`, method: 'DELETE', headers: { authorization: `Bearer ${text(options.accessToken, 16384)}` } });
  if (result.data !== null) throw new CloudError('protocol');
}
export interface WhoopOptions {
  readonly clientId: string; readonly clientSecret: string; readonly redirectUri: string; readonly historyStartMs: number;
  readonly id?: string; readonly scopes?: readonly string[]; readonly windowDays?: number; readonly reconciliationDays?: number;
  readonly minimumSyncIntervalMs?: number; readonly webhookMaxAgeMs?: number; readonly rate?: CloudRatePolicy;
  /** Targeted recovery needs read:sleep to resolve a webhook sleep UUID to its cycle. */
  readonly recoveryWebhooks?: 'targeted' | 'reconcile';
}
interface Cursor { v: 1; tag: string; subject: string; metric: string; start: number; end: number; until: number; next: string | null; done: boolean }

/** WHOOP V2 consumer OAuth adapter. Original fields retained; no constructor timers/network. */
export function createWhoopProvider(options: WhoopOptions): CloudProvider {
  const clientId = text(options.clientId), secret = text(options.clientSecret, 16384), providerId = text(options.id ?? 'whoop', 128);
  if (!/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(providerId)) throw new CloudError('invalid-input');
  const redirect = new URL(options.redirectUri);
  if (redirect.username || redirect.password || redirect.hash || redirect.protocol !== 'https:' && !(redirect.protocol === 'http:' && ['127.0.0.1','[::1]'].includes(redirect.hostname))) throw new CloudError('invalid-input');
  const start = integer(options.historyStartMs, 0, 8640000000000000), window = integer(options.windowDays ?? 30, 1, 90) * day, overlap = integer(options.reconciliationDays ?? 7, 1, 3650) * day;
  const spacing = integer(options.minimumSyncIntervalMs ?? 1000, 1000, 31536000000), age = integer(options.webhookMaxAgeMs ?? 3900000, 60000, day);
  const recoveryMode = options.recoveryWebhooks ?? 'targeted'; if (!['targeted','reconcile'].includes(recoveryMode)) throw new CloudError('invalid-input');
  const requested = [...new Set(options.scopes ?? whoopScopes)];
  if (!requested.includes('read:profile') || requested.some(scope => !whoopScopes.includes(scope)) || recoveryMode === 'targeted' && requested.includes('read:recovery') && !requested.includes('read:sleep')) throw new CloudError('invalid-input');
  const metrics: Record<string, CloudMetric> = { profile: { scopes: ['read:profile'], minIntervalMs: spacing }, 'body-measurements': { scopes: ['read:body_measurement'], minIntervalMs: spacing } };
  for (const [metric, def] of Object.entries(whoopCollections)) metrics[metric] = { scopes: [def.scope], minIntervalMs: spacing };
  for (const metric of ['sleep','workouts','recoveries']) metrics[`events-${metric}`] = { ...metrics[metric] };
  const binding = async (access: string, scopes: readonly string[]) => {
    const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return hex(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(JSON.stringify([clientId,providerId,access,scopes])))));
  };
  const request = async (ctx: Pick<CloudContext, 'request'|'deferRequestsUntil'|'nowMs'>, input: CloudRequest) => {
    const result = await ctx.request(input), reset = result.headers['x-ratelimit-reset'];
    if (result.headers['x-ratelimit-remaining'] === '0' && reset && /^\d{1,8}$/.test(reset) && Number(reset) <= 31536000) await ctx.deferRequestsUntil(ctx.nowMs + Number(reset) * 1000);
    return result;
  };
  const client = (ctx: CloudContext) => createWhoopDataClient({ request: input => request(ctx,input), accessToken: ctx.credential.accessToken });
  const subject = (ctx: CloudContext, row: Obj) => { if (decimalId(row.user_id) !== ctx.target.providerUserId) throw new CloudError('forbidden'); };
  const record = (ctx: CloudContext, metric: string, row: Obj): CloudProviderRecord => {
    if (metric !== 'body-measurements') subject(ctx,row);
    const id = metric === 'recoveries' ? uuid(row.sleep_id) : metric === 'cycles' ? decimalId(row.id) : ['profile','body-measurements'].includes(metric) ? text(ctx.target.providerUserId) : uuid(row.id);
    const observed = instant(row.start), revision = row.updated_at;
    if (revision !== undefined && instant(revision) === undefined) throw new CloudError('protocol');
    return { id, ...(observed === undefined ? {} : { observedTimeMs: observed }), ...(revision === undefined ? {} : { revision: revision as string }), data: row };
  };
  const token = async (ctx: Pick<CloudContext,'request'|'deferRequestsUntil'|'nowMs'>, params: Record<string,string>, ceiling: readonly string[]): Promise<CloudCredential> => {
    const row = object((await request(ctx, { url: `${origin}/oauth/oauth2/token`, method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ ...params, client_id: clientId, client_secret: secret }).toString() })).data);
    if (typeof row.token_type !== 'string' || row.token_type.toLowerCase() !== 'bearer' || typeof row.scope !== 'string' || row.scope.length > 2048) throw new CloudError('protocol');
    const granted = [...new Set(row.scope.trim().split(/\s+/).filter(Boolean))];
    if (granted.some(scope => !whoopScopes.includes(scope) || !ceiling.includes(scope))) throw new CloudError('forbidden');
    const access = text(row.access_token, 16384), refresh = row.refresh_token === undefined ? undefined : text(row.refresh_token, 16384);
    if (granted.includes('offline') && !refresh) throw new CloudError('protocol');
    return { kind: 'oauth2', accessToken: access, ...(refresh ? { refreshToken: refresh } : {}), scopes: granted, expiresAtMs: ctx.nowMs + integer(row.expires_in, 1, 31536000) * 1000,
      providerData: { scopes: granted, binding: await binding(access,granted) } };
  };
  return { id: providerId, environment: 'production', origins: [origin], authKinds: ['oauth2'], metrics,
    rate: { resetAfterHeader: 'x-ratelimit-reset', ...(options.rate ?? { app: [{ limit: 100, windowMs: 60000 }, { limit: 10000, windowMs: day }], minRequestSpacingMs: 600 }) }, maxConcurrency: 2,
    oauth: { authorizationUrl: `${origin}/oauth/oauth2/auth`, clientId, redirectUri: redirect.href, scopes: requested, pkce: 'S256' },
    async exchangeCode(ctx) { if (!ctx.verifier) throw new CloudError('forbidden'); return token(ctx,{ grant_type: 'authorization_code', code: ctx.code, code_verifier: ctx.verifier, redirect_uri: ctx.redirectUri },ctx.requestedScopes); },
    async refresh(ctx) { if (!ctx.credential.scopes.includes('offline')) throw new CloudError('reauthorization-required'); return token(ctx,{ grant_type: 'refresh_token', refresh_token: text(ctx.credential.refreshToken,16384), scope: 'offline' },ctx.credential.scopes); },
    async verify(ctx) {
      const data = object(ctx.credential.providerData);
      if (!Array.isArray(data.scopes) || data.scopes.some(s => typeof s !== 'string' || !whoopScopes.includes(s))) throw new CloudError('forbidden');
      const granted = data.scopes as string[];
      if (data.binding !== await binding(ctx.credential.accessToken,granted) || ctx.credential.scopes.some(s => !granted.includes(s))) throw new CloudError('forbidden');
      if (!ctx.credential.scopes.includes('read:profile') || recoveryMode === 'targeted' && ctx.credential.scopes.includes('read:recovery') && !ctx.credential.scopes.includes('read:sleep')) throw new CloudError('forbidden');
      const profile = await client(ctx).profile(); return { providerUserId: decimalId(profile.user_id), scopes: ctx.credential.scopes };
    },
    async fetchPage(ctx): Promise<CloudPage> {
      if (ctx.metric.startsWith('events-')) return { records: [], cursor: ctx.cursor, hasMore: false };
      const dataClient = client(ctx);
      if (ctx.metric === 'profile' || ctx.metric === 'body-measurements') return { records: [record(ctx,ctx.metric,await (ctx.metric === 'profile' ? dataClient.profile() : dataClient.bodyMeasurements()))], cursor: null, hasMore: false };
      if (!Object.hasOwn(whoopCollections,ctx.metric)) throw new CloudError('invalid-input'); const metric = ctx.metric as Collection;
      if (ctx.notification) {
        const n = ctx.notification, id = uuid(n.objectId);
        // The signed WHOOP timestamp is delivery time, not causal event time. Confirm deletes remotely.
        if (n.deleted && metric === 'recoveries' && recoveryMode === 'reconcile' && !ctx.credential.scopes.includes('read:sleep')) return { records: [{ id, deleted: true, revision: String(n.eventTimeMs) }], cursor: ctx.cursor, hasMore: false };
        let row: Obj;
        try {
          if (metric === 'recoveries') { if (!ctx.credential.scopes.includes('read:sleep')) throw new CloudError('forbidden'); const sleep = await dataClient.sleep(id); subject(ctx,sleep); if (uuid(sleep.id) !== id) throw new CloudError('protocol'); row = await dataClient.recoveryForCycle(decimalId(sleep.cycle_id)); }
          else if (metric === 'sleep') row = await dataClient.sleep(id); else if (metric === 'workouts') row = await dataClient.workout(id); else throw new CloudError('protocol');
        } catch (error) {
          if (error instanceof CloudError && error.upstreamStatus === 404) {
            if (n.deleted) return { records: [{ id, deleted: true, revision: String(n.eventTimeMs) }], cursor: ctx.cursor, hasMore: false };
            throw new CloudError('transient',undefined,404);
          }
          throw error;
        }
        const result = record(ctx,metric,row); if (result.id !== id) throw new CloudError('protocol');
        return { records: [result], cursor: ctx.cursor, hasMore: false };
      }
      const tag = await hash(JSON.stringify([start,window,overlap])), now = ctx.nowMs;
      let cursor: Cursor;
      if (ctx.cursor === null) cursor = { v: 1, tag, subject: text(ctx.target.providerUserId), metric, start, end: start, until: now, next: null, done: false };
      else {
        cursor = structuredClone(object(ctx.cursor)) as unknown as Cursor;
        if (cursor.v !== 1 || cursor.tag !== tag || cursor.subject !== ctx.target.providerUserId || cursor.metric !== metric || typeof cursor.done !== 'boolean' || cursor.next !== null && (typeof cursor.next !== 'string' || !cursor.next.length || cursor.next.length > 8192)) throw new CloudError('protocol');
        [cursor.start,cursor.end,cursor.until].forEach(n => integer(n,0,8640000000000000)); if (cursor.start > cursor.end || cursor.end > cursor.until || cursor.until > now) throw new CloudError('protocol');
        if (cursor.done) cursor = { ...cursor, start: Math.max(start,cursor.until-overlap), end: Math.max(start,cursor.until-overlap), until: now, next: null, done: false };
      }
      if (cursor.start > now) throw new CloudError('invalid-input');
      if (!cursor.next) cursor.end = Math.min(cursor.until,cursor.start+window);
      if (cursor.start === cursor.end) { cursor.done = true; return { records: [], cursor: cursor as unknown as Json, hasMore: false }; }
      const page = await dataClient.list(metric,{ start: new Date(cursor.start).toISOString(), end: new Date(cursor.end).toISOString(), ...(cursor.next ? { nextToken: cursor.next } : {}) });
      if (!Array.isArray(page.records) || page.records.length > 25 || page.next_token !== null && page.next_token !== undefined && (typeof page.next_token !== 'string' || !page.next_token.length || page.next_token.length > 8192)) throw new CloudError('protocol');
      const records = page.records.map(value => record(ctx,metric,object(value))), next = page.next_token as string | null | undefined;
      if (next && next === cursor.next) throw new CloudError('protocol'); cursor.next = next ?? null;
      if (!next) { cursor.done = cursor.end >= cursor.until; if (!cursor.done) cursor.start = cursor.end; }
      return { records, cursor: cursor as unknown as Json, hasMore: !cursor.done };
    },
    async verifyWebhook({ headers, body, nowMs }) {
      const timestamp = headers['x-whoop-signature-timestamp'], signature = headers['x-whoop-signature'];
      if (!/^\d{13}$/.test(timestamp ?? '') || nowMs-Number(timestamp) > age || Number(timestamp) > nowMs+300000 || !/^[A-Za-z0-9+/]{43}=$/.test(signature ?? '')) throw new CloudError('forbidden');
      const message = new Uint8Array(encoder.encode(timestamp).length+body.length); message.set(encoder.encode(timestamp)); message.set(body,encoder.encode(timestamp).length);
      const digest = Uint8Array.from(atob(signature),c=>c.charCodeAt(0));
      if (!await verifyHmacSha256(encoder.encode(secret),message,hex(digest))) throw new CloudError('forbidden');
      let event: Obj; try { event = object(parseCloudJson(new TextDecoder('utf-8',{ fatal: true }).decode(body),'lossless-integers')); } catch { throw new CloudError('protocol'); }
      const types: Record<string,string> = { 'workout.updated':'workouts','workout.deleted':'workouts','sleep.updated':'sleep','sleep.deleted':'sleep','recovery.updated':'recoveries','recovery.deleted':'recoveries' };
      if (typeof event.type !== 'string' || !Object.hasOwn(types,event.type)) throw new CloudError('protocol');
      const metric = types[event.type], subject = decimalId(event.user_id), id = uuid(event.id), trace = text(event.trace_id,128), deleted = event.type.endsWith('.deleted');
      const eventId = await hash(JSON.stringify([subject,event.type,id,trace]));
      const reconcile = metric === 'recoveries' && recoveryMode === 'reconcile' && !deleted;
      return { id: eventId, providerUserId: subject, metrics: reconcile ? ['recoveries'] : [],
        objects: reconcile ? [] : [{ metric, notification: { objectId: id, deleted, eventTimeMs: Number(timestamp) } }],
        records: [{ metric: `events-${metric}`, record: { id: eventId, observedTimeMs: Number(timestamp), data: { event, deliveryTimestampMs: Number(timestamp) } } }] };
    }
  };
}
