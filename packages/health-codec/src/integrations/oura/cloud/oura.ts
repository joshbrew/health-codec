import type { CloudTypedClient } from '../../../cloud/types.js';
import { CloudError, parseCloudJson, verifyHmacSha256 } from '../../../cloud/helpers.js';
import type * as Native from './expected-oura.js';
export type * from './expected-oura.js';
import type { CloudContext, CloudCredential, CloudMetric, CloudPage, CloudProvider, CloudProviderRecord, CloudRatePolicy, CloudRequest, Json } from '../../../cloud/types.js';

const api = 'https://api.ouraring.com';
const day = 86400000, encoder = new TextEncoder();
type Obj = { [key: string]: Json };
const object = (value: unknown): Obj => { if (!value || typeof value !== 'object' || Array.isArray(value)) throw new CloudError('protocol'); return value as Obj; };
const text = (value: unknown, max = 512): string => { if (typeof value !== 'string' || !value.length || value.length > max || /[\x00-\x1f\x7f]/.test(value)) throw new CloudError('invalid-input'); return value; };
const identifier = (value: unknown) => { const id = text(value); if (!/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(id)) throw new CloudError('protocol'); return id; };
const integer = (value: unknown, min: number, max: number): number => { if (!Number.isSafeInteger(value) || (value as number) < min || (value as number) > max) throw new CloudError('invalid-input'); return value as number; };
const hex = (value: Uint8Array) => Array.from(value, byte => byte.toString(16).padStart(2, '0')).join('');
const sha = async (value: string) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))));
const knownScopes = Object.freeze(['email','personal','daily','heartrate','workout','tag','session','spo2','heart_health']);
const scopes = (value: unknown): string[] => {
  if (typeof value !== 'string' || value.length > 2048) throw new CloudError('protocol');
  const result = [...new Set(value.trim().split(/\s+/).filter(Boolean).map(scope => scope.startsWith('extapi:') ? scope.slice(7) : scope))];
  if (result.some(scope => !knownScopes.includes(scope))) throw new CloudError('protocol'); return result;
};
const dateTime = (value: unknown): number | undefined => {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(value)) return;
  const parsed = Date.parse(value); return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : undefined;
};
const https = (value: string, loopback = false) => {
  const url = new URL(value);
  if (url.username || url.password || url.hash || url.protocol !== 'https:' && !(loopback && url.protocol === 'http:' && ['127.0.0.1','[::1]'].includes(url.hostname))) throw new CloudError('invalid-input'); return url.href;
};

// Scope assignments beyond the eight legacy scopes are audited in docs/wearables/OURA.md. Oura enforces access on every request.
const definitions = [
  ['daily-activity','daily_activity','daily','date'], ['daily-cardiovascular-age','daily_cardiovascular_age','heart_health','date'],
  ['daily-readiness','daily_readiness','daily','date'], ['daily-resilience','daily_resilience','daily','date'],
  ['daily-sleep','daily_sleep','daily','date'], ['daily-spo2','daily_spo2','spo2','date'], ['daily-stress','daily_stress','daily','date'],
  ['enhanced-tags','enhanced_tag','tag','date'], ['heart-rate','heartrate','heartrate','series'],
  ['rest-mode','rest_mode_period','daily','date'], ['ring-battery','ring_battery_level','','series'],
  ['ring-configuration','ring_configuration','','all'], ['sessions','session','session','date'], ['sleep','sleep','daily','date'],
  ['sleep-time','sleep_time','daily','date'], ['tags','tag','tag','date'], ['vo2-max','vO2_max','heart_health','date'], ['workouts','workout','workout','date']
] as const;
export const ouraCollections = Object.freeze(Object.fromEntries(definitions.map(([metric, route, scope, mode]) => [metric, Object.freeze({ route, scope, mode, byId: mode !== 'series', webhookType: route === 'vO2_max' ? 'vo2_max' : mode !== 'series' ? route : null })])));
export const ouraScopes = knownScopes;
export interface OuraReadOptions {
  readonly historyStartMs: number;
  /** Date routes use this UTC date as a calendar label, without converting returned local days. */
  readonly windowDays?: number;
  readonly reconciliationDays?: number;
  readonly minimumSyncIntervalMs?: number;
  readonly id?: string;
  readonly rate?: CloudRatePolicy;
}
export interface OuraOptions extends OuraReadOptions {
  readonly clientId: string;
  readonly clientSecret: string;
  readonly redirectUri: string;
  readonly scopes?: readonly string[];
  readonly authorizationMode?: 'legacy' | 'universal-link';
  readonly webhookMaxAgeMs?: number;
}
interface Cursor { v: 1; tag: string; subject: string; metric: string; start: number; end: number; until: number; next: string | null; done: boolean }
type Context = Pick<CloudContext, 'request' | 'nowMs'>;

function reader(options: OuraReadOptions, sandbox: boolean) {
  const start = integer(options.historyStartMs, 0, 8640000000000000), window = integer(options.windowDays ?? 30, 1, 90) * day;
  const reconcile = integer(options.reconciliationDays ?? 7, 1, 3650) * day;
  const interval = integer(options.minimumSyncIntervalMs ?? 1000, 1000, 31536000000);
  const prefix = `/v2/${sandbox ? 'sandbox/' : ''}usercollection/`;
  const metrics: Record<string, CloudMetric> = {};
  for (const [metric, , scope] of definitions) metrics[metric] = { scopes: sandbox ? ['sandbox'] : scope ? [scope] : [], minIntervalMs: interval };
  if (!sandbox) metrics['personal-info'] = { scopes: [], minIntervalMs: interval };
  const get = async (ctx: CloudContext, route: string, params?: URLSearchParams) => {
    const url = new URL(prefix + route, api); if (params) url.search = params.toString();
    return object((await ctx.request({ url: url.href, headers: { authorization: `Bearer ${sandbox ? 'health-codec-public-sandbox' : ctx.credential.accessToken}` }, numericMode: 'lossless-integers' })).data);
  };
  const makeRecord = async (metric: string, row: Obj): Promise<CloudProviderRecord> => {
    const collection = ouraCollections[metric]; let id: string;
    if (collection?.mode === 'series') {
      const timestamp = dateTime(row.timestamp); if (timestamp === undefined) throw new CloudError('protocol');
      // Source distinguishes samples at the same instant. Corrections replace the same sample, not its identity.
      id = await sha(JSON.stringify([timestamp, metric === 'heart-rate' ? row.source ?? null : null]));
    } else id = identifier(row.id);
    const observed = dateTime(row.timestamp) ?? dateTime(row.bedtime_start) ?? dateTime(row.start_datetime) ?? dateTime(row.start_time);
    return { id, ...(observed === undefined ? {} : { observedTimeMs: observed }), data: row };
  };
  const fetchPage = async (ctx: CloudContext & { metric: string; cursor: Json | null }): Promise<CloudPage> => {
    if (ctx.metric.startsWith('events-') && !sandbox) return { records: [], cursor: ctx.cursor, hasMore: false };
    if (ctx.metric === 'personal-info' && !sandbox) return { records: [await makeRecord(ctx.metric, await get(ctx, 'personal_info'))], cursor: null, hasMore: false };
    const definition = ouraCollections[ctx.metric]; if (!definition) throw new CloudError('invalid-input');
    if (ctx.notification) {
      if (sandbox || !definition.byId) throw new CloudError('protocol');
      const n = ctx.notification, id = identifier(n.objectId);
      if (n.deleted) return { records: [{ id, deleted: true, revision: String(n.eventTimeMs) }], cursor: ctx.cursor, hasMore: false };
      let row: Obj;
      try { row = await get(ctx, `${definition.route}/${encodeURIComponent(id)}`); }
      catch (error) { if (error instanceof CloudError && error.upstreamStatus === 404) throw new CloudError('transient', undefined, 404); throw error; }
      if (identifier(row.id) !== id) throw new CloudError('protocol');
      return { records: [await makeRecord(ctx.metric, row)], cursor: ctx.cursor, hasMore: false };
    }
    const tag = await sha(JSON.stringify([prefix, start, window, reconcile]));
    let cursor: Cursor;
    if (ctx.cursor === null) cursor = { v: 1, tag, subject: text(ctx.target.providerUserId), metric: ctx.metric, start, end: start, until: ctx.nowMs, next: null, done: false };
    else {
      cursor = structuredClone(object(ctx.cursor)) as unknown as Cursor;
      if (cursor.v !== 1 || cursor.tag !== tag || cursor.subject !== ctx.target.providerUserId || cursor.metric !== ctx.metric || typeof cursor.done !== 'boolean' || cursor.next !== null && (typeof cursor.next !== 'string' || cursor.next.length > 8192)) throw new CloudError('protocol');
      for (const n of [cursor.start,cursor.end,cursor.until]) integer(n, 0, 8640000000000000);
      if (cursor.start > cursor.end || cursor.end > cursor.until) throw new CloudError('protocol');
      if (cursor.done) cursor = { ...cursor, start: Math.max(start, cursor.until - reconcile), end: Math.max(start, cursor.until - reconcile), until: ctx.nowMs, next: null, done: false };
    }
    if (cursor.start > ctx.nowMs || cursor.until > ctx.nowMs) throw new CloudError('invalid-input');
    if (!cursor.next) cursor.end = Math.min(cursor.until, cursor.start + window);
    const params = new URLSearchParams();
    if (definition.mode !== 'all') {
      const series = definition.mode === 'series';
      params.set(series ? 'start_datetime' : 'start_date', new Date(cursor.start).toISOString().slice(0, series ? undefined : 10));
      params.set(series ? 'end_datetime' : 'end_date', new Date(cursor.end).toISOString().slice(0, series ? undefined : 10));
    }
    if (cursor.next) params.set('next_token', cursor.next);
    const body = await get(ctx, definition.route, params);
    if (!Array.isArray(body.data) || body.data.length > 10000 || body.next_token !== null && body.next_token !== undefined && (typeof body.next_token !== 'string' || !body.next_token.length || body.next_token.length > 8192)) throw new CloudError('protocol');
    const next = body.next_token as string | null | undefined;
    if (next && next === cursor.next) throw new CloudError('protocol');
    const records = await Promise.all(body.data.map(row => makeRecord(ctx.metric, object(row))));
    // Inclusive boundary overlap avoids gaps; stable IDs deduplicate adjacent windows.
    const unique = [...new Map(records.map(record => [record.id, record])).values()];
    cursor.next = next ?? null;
    if (!next) { cursor.done = definition.mode === 'all' || cursor.end >= cursor.until; if (!cursor.done) cursor.start = cursor.end; }
    return { records: unique, cursor: cursor as unknown as Json, hasMore: !cursor.done };
  };
  return { metrics, fetchPage, get };
}

/** Host-only OAuth adapter. No timers/network at construction. */
export function createOuraProvider(options: OuraOptions): CloudProvider {
  const clientId = text(options.clientId), secret = text(options.clientSecret, 16384), redirectUri = https(options.redirectUri, true);
  const requested = [...new Set(options.scopes ?? ['personal','daily','heartrate','workout','tag','session','spo2','heart_health'])];
  if (!requested.length || requested.some(scope => !knownScopes.includes(scope))) throw new CloudError('invalid-input');
  if (options.authorizationMode !== undefined && !['legacy','universal-link'].includes(options.authorizationMode)) throw new CloudError('invalid-input');
  const reads = reader(options, false), providerId = identifier(options.id ?? 'oura');
  const webhookAge = integer(options.webhookMaxAgeMs ?? 3900000, 60000, day);
  for (const [metric, definition] of Object.entries(ouraCollections)) if (definition.byId) reads.metrics[`events-${metric}`] = { ...reads.metrics[metric] };
  const key = crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const binding = async (token: string, candidates: readonly string[], probe: boolean) => hex(new Uint8Array(await crypto.subtle.sign('HMAC', await key, encoder.encode(JSON.stringify([clientId, providerId, token, candidates, probe])))));
  async function token(ctx: Context, params: Record<string, string>, ceiling: readonly string[]): Promise<CloudCredential> {
    const body = object((await ctx.request({ url: `${api}/oauth/token`, method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ ...params, client_id: clientId, client_secret: secret }).toString() })).data);
    if (typeof body.token_type !== 'string' || body.token_type.toLowerCase() !== 'bearer') throw new CloudError('protocol');
    const access = text(body.access_token, 16384), refresh = text(body.refresh_token, 16384), expires = integer(body.expires_in, 1, 31536000);
    const probe = body.scope === undefined, granted = probe ? [...ceiling] : scopes(body.scope);
    if (granted.some(scope => !ceiling.includes(scope))) throw new CloudError('forbidden');
    return { kind: 'oauth2', accessToken: access, refreshToken: refresh, scopes: granted, expiresAtMs: ctx.nowMs + expires * 1000,
      providerData: { candidates: granted, probe, binding: await binding(access, granted, probe) } };
  }
  return {
    id: providerId, environment: 'production', origins: [api], authKinds: ['oauth2'], metrics: reads.metrics,
    rate: options.rate ?? { app: [{ limit: 5000, windowMs: 300000 }], account: [{ limit: 5000, windowMs: 300000 }] }, maxConcurrency: 2,
    oauth: { clientId, redirectUri, scopes: requested, pkce: 'S256', authorizationUrl: options.authorizationMode === 'universal-link' ? 'https://developer.ouraring.com/authorize' : 'https://cloud.ouraring.com/oauth/authorize' },
    async exchangeCode(ctx) { if (!ctx.verifier) throw new CloudError('forbidden'); return token(ctx, { grant_type: 'authorization_code', code: ctx.code, redirect_uri: ctx.redirectUri, code_verifier: ctx.verifier }, ctx.requestedScopes); },
    async refresh(ctx) { return token(ctx, { grant_type: 'refresh_token', refresh_token: text(ctx.credential.refreshToken, 16384) }, ctx.credential.scopes); },
    async verify(ctx) {
      const data = object(ctx.credential.providerData);
      if (!Array.isArray(data.candidates) || data.candidates.some(scope => typeof scope !== 'string' || !knownScopes.includes(scope)) || typeof data.probe !== 'boolean') throw new CloudError('forbidden');
      const candidates = data.candidates as string[];
      const expected = await binding(ctx.credential.accessToken, candidates, data.probe);
      if (data.binding !== expected || ctx.credential.scopes.some(scope => !candidates.includes(scope))) throw new CloudError('forbidden');
      const identity = await reads.get(ctx, 'personal_info');
      let granted = [...ctx.credential.scopes];
      if (data.probe) {
        // Missing scope is ambiguous in Oura's published token example. Never assume requested == consented.
        granted = [];
        if (ctx.credential.scopes.includes('email') && typeof identity.email === 'string' && identity.email.length) granted.push('email');
        if (ctx.credential.scopes.includes('personal') && ['age','weight','height','biological_sex'].some(field => identity[field] !== undefined && identity[field] !== null)) granted.push('personal');
        const probes: Record<string, string> = { daily: 'daily_activity', heartrate: 'heartrate', workout: 'workout', tag: 'enhanced_tag', session: 'session', spo2: 'daily_spo2', heart_health: 'daily_cardiovascular_age' };
        for (const scope of ctx.credential.scopes) if (probes[scope]) {
          const series = scope === 'heartrate', end = new Date(ctx.nowMs).toISOString(), begin = new Date(Math.max(0, ctx.nowMs - day)).toISOString();
          const params = new URLSearchParams({ [series ? 'start_datetime' : 'start_date']: series ? begin : begin.slice(0,10), [series ? 'end_datetime' : 'end_date']: series ? end : end.slice(0,10), fields: series ? 'timestamp' : 'id' });
          try { const result = await reads.get(ctx, probes[scope], params); if (!Array.isArray(result.data)) throw new CloudError('protocol'); granted.push(scope); }
          catch (error) { if (!(error instanceof CloudError) || error.code !== 'forbidden' || error.upstreamStatus !== 403) throw error; }
        }
      }
      return { providerUserId: identifier(identity.id), scopes: granted };
    },
    fetchPage: reads.fetchPage,
    async verifyWebhook({ headers, body, nowMs }) {
      const timestamp = headers['x-oura-timestamp'], signature = headers['x-oura-signature'];
      if (!/^\d{10,13}$/.test(timestamp ?? '')) throw new CloudError('forbidden');
      const epoch = Number(timestamp) * (timestamp.length === 13 ? 1 : 1000);
      if (!Number.isSafeInteger(epoch) || nowMs - epoch > webhookAge || epoch > nowMs + 300000) throw new CloudError('forbidden');
      const message = new Uint8Array(encoder.encode(timestamp).length + body.length); message.set(encoder.encode(timestamp)); message.set(body, encoder.encode(timestamp).length);
      if (!await verifyHmacSha256(encoder.encode(secret), message, signature)) throw new CloudError('forbidden');
      let event: Obj; try { event = object(parseCloudJson(new TextDecoder('utf-8', { fatal: true }).decode(body))); } catch { throw new CloudError('protocol'); }
      const metric = Object.keys(ouraCollections).find(name => ouraCollections[name].webhookType === event.data_type);
      if (!metric || !['create','update','delete'].includes(event.event_type as string)) throw new CloudError('protocol');
      const eventTimeMs = dateTime(event.event_time); if (eventTimeMs === undefined || eventTimeMs > nowMs + 300000) throw new CloudError('protocol');
      const objectId = identifier(event.object_id), subject = identifier(event.user_id);
      const id = await sha(JSON.stringify([subject,event.data_type,objectId,event.event_type,event.event_time]));
      return { id, providerUserId: subject, metrics: [], objects: [{ metric, notification: { objectId, eventTimeMs, deleted: event.event_type === 'delete' } }],
        records: [{ metric: `events-${metric}`, record: { id, observedTimeMs: eventTimeMs, data: event } }] };
    }
  };
}

/** Public generated data only; a separate provider/environment prevents mixing it with real accounts. */
export function createOuraSandboxProvider(options: OuraReadOptions): CloudProvider {
  const reads = reader(options, true);
  return { id: identifier(options.id ?? 'oura-sandbox'), environment: 'sandbox', origins: [api], authKinds: ['api-key'], metrics: reads.metrics,
    rate: options.rate ?? { app: [{ limit: 100, windowMs: 60000 }] }, maxConcurrency: 1,
    async verify(ctx) { if (ctx.credential.accessToken !== 'public-synthetic' || ctx.credential.scopes.join(' ') !== 'sandbox') throw new CloudError('forbidden'); return { providerUserId: 'oura-generated-sandbox', scopes: ['sandbox'] }; }, fetchPage: reads.fetchPage };
}

/** Host-only subscription operations. Supply the coordinator's quota-controlled request, never raw browser fetch. */
export function createOuraSubscriptionClient(options: { readonly clientId: string; readonly clientSecret: string; readonly request: (input: CloudRequest) => Promise<{ data: Json }> }) {
  const headers = Object.freeze({ 'x-client-id': text(options.clientId), 'x-client-secret': text(options.clientSecret, 16384), 'content-type': 'application/json' });
  const request = options.request;
  if (typeof request !== 'function') throw new CloudError('invalid-input');
  const call = async (suffix: string, method: 'GET' | 'POST' | 'PUT' | 'DELETE', body?: Json) => (await request({ url: `${api}/v2/webhook/subscription${suffix}`, method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) })).data;
  const validate = (value: OuraSubscriptionInput, partial: boolean) => {
    const result: Obj = { verification_token: text(value.verificationToken, 256) };
    if (value.verificationToken.length < 32 || value.verificationToken === headers['x-client-secret']) throw new CloudError('invalid-input');
    if (value.callbackUrl !== undefined) { const url = new URL(https(value.callbackUrl)); if (url.search) throw new CloudError('invalid-input'); result.callback_url = url.href; }
    if (value.eventType !== undefined) { if (!['create','update','delete'].includes(value.eventType)) throw new CloudError('invalid-input'); result.event_type = value.eventType; }
    if (value.dataType !== undefined) { if (!Object.values(ouraCollections).some(item => item.webhookType === value.dataType)) throw new CloudError('invalid-input'); result.data_type = value.dataType; }
    if (!partial && ['callback_url','event_type','data_type'].some(field => result[field] === undefined)) throw new CloudError('invalid-input'); return result;
  };
  const client=Object.freeze({ list: () => call('', 'GET'), get: (id: string) => call(`/${identifier(id)}`, 'GET'), create: (input: OuraSubscriptionInput) => call('', 'POST', validate(input, false)),
    update: (id: string, input: OuraSubscriptionInput) => call(`/${identifier(id)}`, 'PUT', validate(input, true)), renew: (id: string) => call(`/renew/${identifier(id)}`, 'PUT'), delete: (id: string) => call(`/${identifier(id)}`, 'DELETE') });
 return client as CloudTypedClient<typeof client,{list:readonly Native.OuraWireWebhookSubscriptionModel[];get:Native.OuraWireWebhookSubscriptionModel;create:Native.OuraWireWebhookSubscriptionModel;update:Native.OuraWireWebhookSubscriptionModel;renew:Native.OuraWireWebhookSubscriptionModel;delete:null}>;
}
export interface OuraSubscriptionInput { readonly verificationToken: string; readonly callbackUrl?: string; readonly eventType?: 'create' | 'update' | 'delete'; readonly dataType?: string }

export interface OuraDataQuery { readonly start?: string; readonly end?: string; readonly nextToken?: string; readonly fields?: readonly string[] }
/** Per-collection native document shapes. Sleep stages, scores and local dates retain Oura's definitions. */
export interface OuraDocuments {
  readonly 'daily-activity': Native.OuraWirePublicDailyActivity;
  readonly 'daily-cardiovascular-age': Native.OuraWirePublicDailyCardiovascularAge;
  readonly 'daily-readiness': Native.OuraWirePublicDailyReadiness;
  readonly 'daily-resilience': Native.OuraWireDailyResilienceModel;
  readonly 'daily-sleep': Native.OuraWirePublicDailySleep;
  readonly 'daily-spo2': Native.OuraWirePublicDailySpO2;
  readonly 'daily-stress': Native.OuraWirePublicDailyStress;
  readonly 'enhanced-tags': Native.OuraWireEnhancedTagModel;
  readonly 'heart-rate': Native.OuraWirePublicHeartRateRow;
  readonly 'rest-mode': Native.OuraWirePublicRestModePeriod;
  readonly 'ring-battery': Native.OuraWirePublicRingBatteryLevelRow;
  readonly 'ring-configuration': Native.OuraWirePublicRingConfiguration;
  readonly sessions: Native.OuraWirePublicSession;
  readonly sleep: Native.OuraWirePublicModifiedSleepModel;
  readonly 'sleep-time': Native.OuraWirePublicSleepTime;
  readonly tags: Native.OuraWireTagModel;
  readonly 'vo2-max': Native.OuraWirePublicVO2Max;
  readonly workouts: Native.OuraWirePublicWorkout;
}
/** Native page. Field selection can omit fields; it never makes an omitted value zero. */
export interface OuraCollectionPage<Document> {
  readonly [field: string]: unknown;
  readonly data: readonly Document[];
  readonly next_token?: string | null;
}
/** Explicit low-level reads for host services/custom jobs, using the same mandatory controlled request boundary. */
export function createOuraDataClient(options: { readonly request: CloudContext['request']; readonly accessToken?: string; readonly sandbox?: boolean }) {
  if (typeof options.request !== 'function' || options.sandbox !== undefined && typeof options.sandbox !== 'boolean' || options.sandbox && options.accessToken !== undefined) throw new CloudError('invalid-input');
  const sandbox = options.sandbox === true;
  const authorization = `Bearer ${sandbox ? 'health-codec-public-sandbox' : text(options.accessToken, 16384)}`;
  const prefix = `${api}/v2/${sandbox ? 'sandbox/' : ''}usercollection/`, request = options.request;
  const read = async (route: string, query = new URLSearchParams()) => object((await request({ url: prefix + route + (query.size ? `?${query}` : ''), headers: { authorization }, numericMode: 'lossless-integers' })).data);
  const definition = (metric: string) => { if (!Object.hasOwn(ouraCollections, metric)) throw new CloudError('invalid-input'); return ouraCollections[metric]; };
  return Object.freeze({
    /** One bounded native page; calendar labels for daily collections, offset timestamps for time series. Follow next_token explicitly. @see https://cloud.ouraring.com/v2/docs */
    list<M extends keyof OuraDocuments>(metric: M, input: OuraDataQuery = {}) {
      const d = definition(metric), query = new URLSearchParams();
      if (d.mode === 'all' && (input.start !== undefined || input.end !== undefined)) throw new CloudError('invalid-input');
      const parsed: number[] = [];
      for (const [key, value] of [['start',input.start],['end',input.end]] as const) if (value !== undefined) {
        let valid = dateTime(value);
        if (d.mode !== 'series' && /^\d{4}-\d\d-\d\d$/.test(value)) { const parsedDate = Date.parse(value); if (Number.isFinite(parsedDate) && new Date(parsedDate).toISOString().slice(0,10) === value) valid = parsedDate; }
        if (valid === undefined) throw new CloudError('invalid-input'); parsed.push(valid);
        query.set(`${key}_${d.mode === 'series' ? 'datetime' : 'date'}`, value);
      }
      if (parsed.length === 2 && parsed[0] > parsed[1]) throw new CloudError('invalid-input');
      if (input.nextToken !== undefined) query.set('next_token', text(input.nextToken, 8192));
      if (input.fields !== undefined) { if (!Array.isArray(input.fields) || !input.fields.length || input.fields.length > 128 || input.fields.some(field => typeof field !== 'string' || !/^[A-Za-z_][A-Za-z0-9_.]{0,127}$/.test(field))) throw new CloudError('invalid-input'); query.set('fields', [...new Set(input.fields)].join(',')); }
      return read(d.route, query) as Promise<OuraCollectionPage<OuraDocuments[M]> & Obj>;
    },
    /** Exact document ID. Time series have no document-by-ID route. Native nullable fields remain nullable. */
    get<M extends Exclude<keyof OuraDocuments, 'heart-rate' | 'ring-battery'>>(metric: M, objectId: string) { const d = definition(metric); if (!d.byId) throw new CloudError('invalid-input'); return read(`${d.route}/${identifier(objectId)}`) as Promise<OuraDocuments[M] & Obj>; },
    /** Latest native time-series response. A missing sample is not interpolated. */
    latest<M extends 'heart-rate' | 'ring-battery'>(metric: M) { const d = definition(metric); if (d.mode !== 'series') throw new CloudError('invalid-input'); return read(d.route, new URLSearchParams({ latest: 'true' })) as Promise<OuraCollectionPage<OuraDocuments[M]> & Obj>; },
    /** Production personal information; sandbox does not expose this route. Scope restrictions still apply. */
    personalInfo() { if (sandbox) throw new CloudError('invalid-input'); return read('personal_info') as Promise<Native.OuraWirePersonalInfoResponse & Obj>; }
  });
}

/** GET challenge helper; compare a host-generated independent secret, then return JSON. */
export async function answerOuraWebhookChallenge(expectedToken: string, verificationToken: string, challenge: string): Promise<{ challenge: string }> {
  text(expectedToken, 256); if (expectedToken.length < 32 || verificationToken.length > 256) throw new CloudError('forbidden');
  const key = await crypto.subtle.importKey('raw', encoder.encode(expectedToken), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = hex(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(verificationToken))));
  if (!await verifyHmacSha256(encoder.encode(expectedToken), encoder.encode(expectedToken), signature)) throw new CloudError('forbidden');
  return { challenge: text(challenge, 4096) };
}
