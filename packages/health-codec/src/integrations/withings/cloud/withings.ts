import type { CloudTypedProvider } from '../../../cloud/types.js';
import type { WithingsRecordOutputs } from './withings-models.js';
export * from './withings-models.js';
export type * from './expected-withings.js';
import { CloudError, verifyHmacSha256 } from '../../../cloud/helpers.js';
import type { CloudContext, CloudCredential, CloudMetric, CloudPage, CloudProvider, CloudProviderRecord, CloudRatePolicy, Json, VerifiedCloudEvent } from '../../../cloud/types.js';
export { decodeWithingsRawPacket } from './withings-raw.js';
export type { WithingsRawChannels } from './withings-raw.js';

export const withingsFields = Object.freeze({
  activity: Object.freeze(['steps','distance','elevation','soft','moderate','intense','active','calories','totalcalories','hr_average','hr_min','hr_max','hr_zone_0','hr_zone_1','hr_zone_2','hr_zone_3']),
  workouts: Object.freeze(['calories','intensity','manual_intensity','manual_distance','manual_calories','hr_average','hr_min','hr_max','hr_zone_0','hr_zone_1','hr_zone_2','hr_zone_3','pause_duration','algo_pause_duration','spo2_average','core_body_temperature_avg','core_body_temperature_min','core_body_temperature_max','core_body_temperature_status','steps','distance','elevation','pool_laps','strokes','pool_length']),
  sleep: Object.freeze(['hr','rr','snoring','sdnn_1','rmssd','hrv_quality','mvt_score','chest_movement_rate','withings_index','breathing_sounds']),
  sleepSummary: Object.freeze(['total_timeinbed','total_sleep_time','asleepduration','lightsleepduration','remsleepduration','deepsleepduration','sleep_efficiency','sleep_latency','wakeup_latency','wakeupduration','wakeupcount','waso','nb_rem_episodes','breathing_disturbances_intensity','apnea_hypopnea_index','withings_index','durationtosleep','durationtowakeup','out_of_bed_count','hr_average','hr_min','hr_max','rr_average','rr_min','rr_max','breathing_quality_assessment','snoring','snoringepisodecount','sleep_score','night_events','mvt_score_avg','mvt_active_duration','rmssd_start_avg','rmssd_end_avg','chest_movement_rate_wellness_average','chest_movement_rate_wellness_min','chest_movement_rate_wellness_max','breathing_sounds','breathing_sounds_episode_count','chest_movement_rate_average','chest_movement_rate_min','chest_movement_rate_max','core_body_temperature_min','core_body_temperature_max','core_body_temperature_avg','core_body_temperature_status'])
});

export interface WithingsOptions {
  readonly clientId: string;
  readonly clientSecret: string;
  readonly redirectUri: string;
  /** Explicit earliest record date; UTC epoch milliseconds, floored to seconds. */
  readonly historyStartMs: number;
  readonly id?: string;
  /** Demo OAuth still uses Withings production hosts; it is not a sandbox server. */
  readonly demo?: boolean;
  readonly scopes?: readonly string[];
  readonly tokenAuth?: 'client-secret' | 'signature';
  /** Window-only endpoints revisit this many days after the initial complete backfill. */
  readonly reconciliationDays?: number;
  readonly incrementalOverlapSeconds?: number;
  readonly rate?: CloudRatePolicy;
  readonly fields?: { readonly activity?: readonly string[]; readonly workouts?: readonly string[]; readonly sleep?: readonly string[]; readonly sleepSummary?: readonly string[] };
  readonly ecg?: { readonly withFiltered?: boolean; readonly withIntervals?: boolean };
  /** These calls require the corresponding contracted access. No device activation/control. */
  readonly partner?: {
    readonly profile?: boolean;
    readonly answers?: boolean;
    readonly surveyIds?: readonly string[];
    readonly surveyLanguage?: string;
    readonly featureModels?: readonly number[];
    /** Explicit device selection by VERIFIED Withings user ID; checked against linked devices each cycle. */
    readonly rawDevicesByUser?: Readonly<Record<string, readonly string[]>>;
    readonly rawWindowSeconds?: number;
  };
  readonly notifications?: {
    /** Independent random secret of at least 32 ASCII characters. Never use the OAuth client secret. */
    readonly secret: string;
    /** HTTPS callback WITHOUT a query; host receives ?token=secret. Not contacted automatically. */
    readonly callbackUrl: string;
    readonly categories: readonly number[];
  };
}

type Obj = { [key: string]: Json };
type Context = Pick<CloudContext, 'request' | 'deferRequestsUntil' | 'nowMs' | 'signal' | 'target'> & { readonly credential?: CloudCredential };
interface Cursor {
  v: 1; tag: string; subject: string; metric: string;
  position: number; until: number; end: number; offset: number; since: number; delta: boolean;
  pending: { id: string; time: number | null }[]; resume: number; nextOffset: number | null;
  devices: string[]; device: number;
}
const api = 'https://wbsapi.withings.net';
const encoder = new TextEncoder();
const object = (value: unknown): Obj => { if (!value || typeof value !== 'object' || Array.isArray(value)) throw new CloudError('protocol'); return value as Obj; };
const string = (value: unknown, max = 512): string => { if (typeof value !== 'string' || !value.length || value.length > max || value.includes('\0')) throw new CloudError('invalid-input'); return value; };
const int = (value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): number => { if (!Number.isSafeInteger(value) || (value as number) < min || (value as number) > max) throw new CloudError('protocol'); return value as number; };
const upstreamId = (value: unknown): string => { if (typeof value === 'string' && /^[0-9]+$/.test(value) && value.length <= 128) return value; if (typeof value === 'number') return String(int(value)); throw new CloudError('protocol'); };
const seconds = (value: unknown) => int(value, 0, 8640000000000);
const rows = (value: unknown): Obj[] => { if (!Array.isArray(value) || value.length > 10000) throw new CloudError('protocol'); return value.map(object); };
const sha = async (value: string) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))));
const hex = (value: Uint8Array) => Array.from(value, byte => byte.toString(16).padStart(2, '0')).join('');
const frame = (parts: unknown[]) => JSON.stringify(parts);
const ymd = (epoch: number) => new Date(epoch * 1000).toISOString().slice(0, 10);
function more(body: Obj, oldOffset: number): number | null {
  if (body.more !== undefined && ![true, false, 0, 1].includes(body.more as boolean)) throw new CloudError('protocol');
  if (!body.more) return null;
  const next = int(body.offset); if (next <= oldOffset) throw new CloudError('protocol'); return next;
}
function optionalTime(row: Obj): number | undefined {
  for (const field of ['timestamp', 'startdate', 'date']) if (typeof row[field] === 'number') return seconds(row[field]) * 1000;
}
async function record(key: unknown[], data: Json, row?: Obj): Promise<CloudProviderRecord> {
  const observedTimeMs = row ? optionalTime(row) : undefined;
  const identity = frame(key);
  return { id: identity.length <= 512 ? identity : await sha(identity), ...(row?.modified === undefined ? {} : { revision: String(row.modified) }), ...(observedTimeMs === undefined ? {} : { observedTimeMs }), data };
}
const categories: Readonly<Record<number, { scope: string; log: string; metrics: readonly string[] }>> = Object.freeze({
  1: { scope: 'user.metrics', log: 'events-metrics', metrics: ['measurements'] },
  2: { scope: 'user.metrics', log: 'events-metrics', metrics: ['measurements'] },
  4: { scope: 'user.metrics', log: 'events-metrics', metrics: ['measurements'] },
  58: { scope: 'user.metrics', log: 'events-metrics', metrics: ['measurements'] },
  61: { scope: 'user.metrics', log: 'events-metrics', metrics: ['stethoscope-recordings', 'stethoscope-signals'] },
  62: { scope: 'user.metrics', log: 'events-metrics', metrics: ['measurements', 'intraday-activity'] },
  63: { scope: 'user.metrics', log: 'events-metrics', metrics: ['measurements'] },
  54: { scope: 'user.metrics', log: 'events-metrics', metrics: ['heart-recordings', 'ecg-signals'] },
  55: { scope: 'user.metrics', log: 'events-metrics', metrics: [] },
  16: { scope: 'user.activity', log: 'events-activity', metrics: ['daily-activity', 'intraday-activity', 'workouts'] },
  44: { scope: 'user.activity', log: 'events-activity', metrics: ['sleep-summary', 'sleep-series'] },
  46: { scope: 'user.info', log: 'events-account', metrics: ['devices', 'goals', 'profile'] },
  50: { scope: 'user.sleepevents', log: 'events-sleep', metrics: [] },
  51: { scope: 'user.sleepevents', log: 'events-sleep', metrics: [] },
  52: { scope: 'user.sleepevents', log: 'events-sleep', metrics: [] },
  98: { scope: 'user.sleepevents', log: 'events-sleep', metrics: [] },
  99: { scope: 'user.sleepevents', log: 'events-sleep', metrics: [] },
  100: { scope: 'user.sleepevents', log: 'events-sleep', metrics: [] },
  60: { scope: 'user.data', log: 'events-survey', metrics: ['survey-answers'] }
});
export const withingsNotificationCategories = Object.freeze(Object.fromEntries(Object.entries(categories).map(([key, value]) => [key, Object.freeze({ ...value, metrics: Object.freeze([...value.metrics]) })])));

/** Independent Withings 2.0 adapter; no network/timers on construction. See docs/health-services/WITHINGS.md. */
export function createWithingsProvider(options: WithingsOptions): CloudTypedProvider<WithingsRecordOutputs> {
  const clientId = string(options.clientId), clientSecret = string(options.clientSecret, 16384), providerId = string(options.id ?? 'withings', 128);
  if (!/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(providerId)) throw new CloudError('invalid-input');
  const redirect = new URL(options.redirectUri);
  if (redirect.username || redirect.password || redirect.hash || redirect.protocol !== 'https:' && !(redirect.protocol === 'http:' && ['127.0.0.1','[::1]'].includes(redirect.hostname))) throw new CloudError('invalid-input');
  const historyStart = Math.floor(int(options.historyStartMs, 0, 8640000000000000) / 1000);
  const reconcile = int(options.reconciliationDays ?? 7, 1, 365) * 86400, overlap = int(options.incrementalOverlapSeconds ?? 300, 1, 86400);
  const requested = Object.freeze([...new Set(options.scopes ?? ['user.info', 'user.metrics', 'user.activity'])]);
  if (!requested.length || requested.length > 16 || requested.some(scope => !['user.info','user.metrics','user.activity','user.sleepevents','user.data'].includes(scope))) throw new CloudError('invalid-input');
  const tokenAuth = options.tokenAuth ?? 'client-secret'; if (!['client-secret', 'signature'].includes(tokenAuth)) throw new CloudError('invalid-input');
  const partner = structuredClone(options.partner ?? {}), ecg = structuredClone(options.ecg ?? {});
  const fieldSets = Object.fromEntries(Object.entries(withingsFields).map(([name, values]) => {
    const selected = [...(options.fields?.[name as keyof typeof withingsFields] ?? values)];
    if (selected.length > 128 || selected.some(field => !/^[a-z][a-z0-9_]{0,63}$/.test(field)) || new Set(selected).size !== selected.length) throw new CloudError('invalid-input');
    return [name, selected.join(',')];
  }));
  const rawByUser = partner.rawDevicesByUser ?? {};
  if (Object.keys(rawByUser).length > 1000) throw new CloudError('invalid-input');
  for (const [subject, devices] of Object.entries(rawByUser)) { upstreamId(subject); if (!Array.isArray(devices) || devices.length > 32 || !devices.length || new Set(devices).size !== devices.length) throw new CloudError('invalid-input'); devices.forEach(device => string(device, 128)); }
  const rawSeconds = int(partner.rawWindowSeconds ?? 60, 1, 3600), models = [...(partner.featureModels ?? [])], surveys = [...(partner.surveyIds ?? [])];
  if (models.length > 64 || surveys.length > 64 || new Set(models).size !== models.length || new Set(surveys).size !== surveys.length) throw new CloudError('invalid-input');
  models.forEach(model => int(model, 1, 65535)); surveys.forEach(upstreamId);
  const language = string(partner.surveyLanguage ?? 'en', 16);
  const notify = options.notifications ? structuredClone(options.notifications) : undefined;
  let callback: string | undefined;
  if (notify) {
    if (!/^[\x21-\x7e]{32,256}$/.test(notify.secret) || notify.secret === clientSecret || !Array.isArray(notify.categories) || !notify.categories.length || notify.categories.length > 32 || new Set(notify.categories).size !== notify.categories.length || notify.categories.some(category => !categories[category])) throw new CloudError('invalid-input');
    const url = new URL(notify.callbackUrl);
    if (url.protocol !== 'https:' || url.username || url.password || url.hash || url.search) throw new CloudError('invalid-input');
    url.searchParams.set('token', notify.secret); callback = url.href;
  }
  const metrics: Record<string, CloudMetric> = {};
  for (const name of ['measurements', 'measurement-objectives', 'heart-recordings', 'ecg-signals', 'stethoscope-recordings', 'stethoscope-signals']) metrics[name] = { scopes: ['user.metrics'], minIntervalMs: 60000 };
  for (const name of ['daily-activity', 'intraday-activity', 'workouts', 'sleep-series', 'sleep-summary']) metrics[name] = { scopes: ['user.activity'], minIntervalMs: 60000 };
  metrics.devices = { scopes: ['user.info'], minIntervalMs: 60000 };
  metrics.goals = { scopes: [], anyScopes: ['user.info','user.metrics'], minIntervalMs: 60000 };
  metrics.subscriptions = { scopes: [], anyScopes: ['user.info','user.metrics','user.activity','user.sleepevents'], minIntervalMs: 60000 };
  if (partner.profile) metrics.profile = { scopes: ['user.info'], minIntervalMs: 3600000 };
  if (partner.answers) { metrics['survey-answers'] = { scopes: ['user.data'], minIntervalMs: 60000 }; metrics['survey-catalog'] = { scopes: ['user.data'], minIntervalMs: 3600000 }; }
  if (surveys.length) metrics['survey-definitions'] = { scopes: ['user.data'], minIntervalMs: 3600000 };
  if (models.length) metrics['device-features'] = { scopes: ['user.info'], minIntervalMs: 3600000 };
  if (Object.keys(rawByUser).length) for (const name of ['raw-ppg', 'raw-accelerometer']) metrics[name] = { scopes: ['user.info', 'user.metrics'], minIntervalMs: 60000 };
  if (notify) {
    const subscriptionScopes = [...new Set(notify.categories.map(category => categories[category].scope))];
    metrics['subscriptions-create'] = { scopes: subscriptionScopes, minIntervalMs: 60000 };
    metrics['subscriptions-remove'] = { scopes: subscriptionScopes, minIntervalMs: 60000 };
    metrics['subscriptions-detail'] = { scopes: subscriptionScopes, minIntervalMs: 60000 };
    for (const category of notify.categories) metrics[categories[category].log] = { scopes: [categories[category].scope], minIntervalMs: 60000 };
    for (const category of notify.categories) if (categories[category].scope === 'user.data' && !partner.answers) throw new CloudError('invalid-input');
  }
  for (const value of [options.demo, partner.profile, partner.answers, ecg.withFiltered, ecg.withIntervals]) if (value !== undefined && typeof value !== 'boolean') throw new CloudError('invalid-input');
  if (notify?.categories.some(category => !requested.includes(categories[category].scope)) || partner.answers && !requested.includes('user.data') || surveys.length && !requested.includes('user.data') || (partner.profile || models.length || Object.keys(rawByUser).length) && !requested.includes('user.info') || Object.keys(rawByUser).length && !requested.includes('user.metrics')) throw new CloudError('invalid-input');
  const config = frame([providerId, clientId, historyStart, reconcile, overlap, fieldSets, partner, ecg, notify?.categories ?? null, notify?.callbackUrl ?? null]);
  // Lazy Web Crypto initialization: constructor starts no async work or external reads.
  let keyPromise: Promise<CryptoKey> | undefined, tagPromise: Promise<string> | undefined;
  const key = () => keyPromise ??= crypto.subtle.importKey('raw', encoder.encode(clientSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sign = async (message: string) => hex(new Uint8Array(await crypto.subtle.sign('HMAC', await key(), encoder.encode(message))));
  const tag = () => tagPromise ??= sha(config);
  const bindingMessage = (credential: CloudCredential, subject: string, csrf: Json) => frame(['health-codec.withings.grant.v1', providerId, clientId, subject, credential.accessToken, credential.refreshToken ?? null, credential.expiresAtMs ?? null, credential.scopes, csrf]);
  async function verify(credential: CloudCredential): Promise<string> {
    const data = object(credential.providerData), subject = upstreamId(data.userid);
    if (!await verifyHmacSha256(encoder.encode(clientSecret), encoder.encode(bindingMessage(credential, subject, data.csrf_token ?? null)), string(data.binding))) throw new CloudError('reauthorization-required');
    return subject;
  }
  async function request(context: Context, path: string, params: Record<string, string | number>, bearer = true): Promise<Obj> {
    if (context.signal.aborted) throw new CloudError('closed');
    const response = await context.request({ url: api + path, method: 'POST', body: new URLSearchParams(Object.entries(params).map(([key, value]) => [key, String(value)])).toString(), headers: { 'content-type': 'application/x-www-form-urlencoded', ...(bearer ? { authorization: `Bearer ${context.credential!.accessToken}` } : {}) }, numericMode: 'lossless-integers' });
    const envelope = object(response.data), status = int(envelope.status);
    if (status === 601) { const until = context.nowMs + 60000; await context.deferRequestsUntil(until); throw new CloudError('rate-limited', until, status); }
    if ([100,101,102,200,401].includes(status)) throw new CloudError('unauthorized', undefined, status);
    if ([214,277,2553,2555].includes(status)) throw new CloudError('forbidden', undefined, status);
    if (status === 522) throw new CloudError('transient', undefined, status);
    if (status !== 0) throw new CloudError('provider-error', undefined, status);
    return object(envelope.body);
  }
  async function signed(context: Context, path: string, action: string, params: Record<string, string | number>) {
    const timestamp = Math.floor(context.nowMs / 1000), nonceBody = await request(context, '/v2/signature', { action: 'getnonce', client_id: clientId, timestamp, signature: await sign(frameSignature('getnonce', clientId, String(timestamp))) }, false);
    const nonce = string(nonceBody.nonce, 4096);
    return request(context, path, { ...params, action, client_id: clientId, nonce, signature: await sign(frameSignature(action, clientId, nonce)) }, false);
  }
  async function token(context: Context, params: Record<string, string>, fallbackScopes?: readonly string[]): Promise<CloudCredential> {
    const body = tokenAuth === 'signature' ? await signed(context, '/v2/oauth2', 'requesttoken', params) : await request(context, '/v2/oauth2', { ...params, action: 'requesttoken', client_id: clientId, client_secret: clientSecret }, false);
    const subject = upstreamId(body.userid), granted = body.scope === undefined ? fallbackScopes ? [...fallbackScopes] : undefined : string(body.scope, 4096).split(',').map(scope => scope.trim());
    if (!granted || granted.some(scope => !requested.includes(scope)) || new Set(granted).size !== granted.length) throw new CloudError('protocol');
    const result: CloudCredential = { kind: 'oauth2', accessToken: string(body.access_token, 16384), refreshToken: string(body.refresh_token, 16384), expiresAtMs: context.nowMs + int(body.expires_in, 1, 31536000) * 1000, scopes: granted };
    if (body.token_type !== undefined && String(body.token_type).toLowerCase() !== 'bearer') throw new CloudError('protocol');
    if (context.target.providerUserId !== undefined && subject !== context.target.providerUserId) throw new CloudError('reauthorization-required');
    const csrf = body.csrf_token === undefined ? null : string(body.csrf_token, 4096);
    return { ...result, providerData: { userid: subject, csrf_token: csrf, binding: await sign(bindingMessage(result, subject, csrf)) } };
  }
  async function cursor(context: CloudContext, metric: string, input: Json | null): Promise<Cursor> {
    const subject = await verify(context.credential), configTag = await tag(), now = Math.floor(context.nowMs / 1000);
    if (subject !== context.target.providerUserId || now < historyStart) throw new CloudError('forbidden');
    if (input === null) return { v: 1, tag: configTag, subject, metric, position: historyStart, until: now, end: 0, offset: 0, since: 0, delta: false, pending: [], resume: 0, nextOffset: null, devices: [], device: 0 };
    const raw = object(structuredClone(input)), value = raw as unknown as Cursor;
    if (value.v !== 1 || value.tag !== configTag || value.subject !== subject || value.metric !== metric || typeof value.delta !== 'boolean') throw new CloudError('protocol');
    for (const field of ['position','until','end','offset','since','resume','device'] as const) int(value[field]);
    if (value.position < historyStart || value.until > now + 86400 || value.position > now || value.device > 32 || value.resume > 10000) throw new CloudError('protocol');
    if (!Array.isArray(value.pending) || value.pending.length > 64 || !Array.isArray(value.devices) || value.devices.length > 32) throw new CloudError('protocol');
    value.pending.forEach(item => { upstreamId(item.id); if (item.time !== null) seconds(item.time); }); value.devices.forEach(device => string(device, 128)); if (value.nextOffset !== null) int(value.nextOffset);
    if (!value.until) { value.until = now; value.offset = 0; value.end = 0; value.devices = []; value.device = 0; }
    return value;
  }
  const output = (state: Cursor, records: readonly CloudProviderRecord[], hasMore: boolean): CloudPage => ({ records, cursor: state as unknown as Json, hasMore });
  function finish(state: Cursor, end: number, deltaCapable: boolean, windowSeconds = 604800): boolean {
    state.offset = 0; state.end = 0;
    if (!state.delta && end < state.until) { state.position = end; return true; }
    if (deltaCapable) { state.delta = true; state.since = Math.max(0, state.until - overlap); }
    state.position = historyStart + Math.max(0, Math.floor((state.until - reconcile - historyStart) / windowSeconds)) * windowSeconds;
    state.until = 0; return false;
  }
  async function fetchPage(context: CloudContext & { metric: string; cursor: Json | null }): Promise<CloudPage> {
    const metric = context.metric, state = await cursor(context, metric, context.cursor);
    if (!metrics[metric] || metrics[metric].scopes.some(scope => !context.credential.scopes.includes(scope)) || metrics[metric].anyScopes?.length && !metrics[metric].anyScopes.some(scope => context.credential.scopes.includes(scope))) throw new CloudError('forbidden');
    const snapshot = async (path: string, action: string, signedParams?: Record<string, string | number>) => {
      const body = signedParams ? await signed(context, path, action, signedParams) : await request(context, path, { action });
      return output(state, [await record(['snapshot', metric], body)], false);
    };
    if (metric.startsWith('events-')) throw new CloudError('invalid-input');
    if (metric === 'devices') return snapshot('/v2/user', 'getdevice');
    if (metric === 'goals') return snapshot('/v2/user', 'getgoals');
    if (metric === 'profile') return snapshot('/v2/user', 'get', { userid: state.subject });
    if (metric === 'survey-catalog') {
      const body = await signed(context, '/v2/survey', 'list', { offset: state.offset });
      const records = await Promise.all(rows(body.surveys).map(row => record([metric, upstreamId(row.id)], row)));
      const next = more(body, state.offset); state.offset = next ?? 0; return output(state, records, next !== null);
    }
    if (metric === 'subscriptions') {
      const body = await request(context, '/notify', { action: 'list' });
      const profiles = rows(body.profiles).map(profile => { const url = new URL(string(profile.callbackurl, 4096)); return { ...profile, callbackurl: url.origin + url.pathname, callback_query_redacted: true }; });
      return output(state, [await record(['snapshot', metric], { ...body, profiles })], false);
    }
    if (metric === 'subscriptions-create' || metric === 'subscriptions-remove') {
      const index = int(state.offset, 0, notify!.categories.length - 1), appli = notify!.categories[index];
      await request(context, '/notify', { action: metric === 'subscriptions-create' ? 'subscribe' : 'revoke', callbackurl: callback!, appli });
      state.offset = index + 1 < notify!.categories.length ? index + 1 : 0;
      return output(state, [await record([metric, appli], { appli, state: metric === 'subscriptions-create' ? 'subscribed' : 'removed', callbackurl: notify!.callbackUrl })], state.offset !== 0);
    }
    if (metric === 'subscriptions-detail') {
      const index = int(state.offset, 0, notify!.categories.length - 1), appli = notify!.categories[index];
      const body = await request(context, '/notify', { action: 'get', callbackurl: callback!, appli });
      const url = new URL(string(body.callbackurl, 4096));
      state.offset = index + 1 < notify!.categories.length ? index + 1 : 0;
      return output(state, [await record([metric, appli], { ...body, callbackurl: url.origin + url.pathname, callback_query_redacted: true })], state.offset !== 0);
    }
    if (metric === 'device-features' || metric === 'survey-definitions') {
      const list = metric === 'device-features' ? models : surveys, index = int(state.offset, 0, list.length - 1), item = list[index];
      const body = metric === 'device-features' ? await signed(context, '/v2/device', 'getfeatures', { userid: state.subject, model: item }) : await signed(context, '/v2/survey', 'get', { surveyid: item, lang: language });
      state.offset = index + 1 < list.length ? index + 1 : 0;
      return output(state, [await record([metric, item], body)], state.offset !== 0);
    }
    const raw = metric.startsWith('raw-'), signals = metric === 'ecg-signals' || metric === 'stethoscope-signals';
    const deltaCapable = ['measurements','measurement-objectives','daily-activity','workouts','sleep-summary'].includes(metric);
    const windowSeconds = raw ? rawSeconds : ['intraday-activity','sleep-series'].includes(metric) ? 86400 : 7 * 86400;
    const end = state.end || Math.min(state.until, state.position + windowSeconds); state.end = end;
    const range: Record<string, string | number> = state.delta && deltaCapable ? { lastupdate: state.since } : ['daily-activity','workouts','sleep-summary'].includes(metric) ? { startdateymd: ymd(state.position), enddateymd: ymd(end) } : { startdate: state.position, enddate: end };
    if (state.offset) range.offset = state.offset;
    const path = metric === 'measurements' || metric === 'measurement-objectives' ? '/measure' : ['daily-activity','intraday-activity','workouts'].includes(metric) ? '/v2/measure' : ['sleep-summary','sleep-series'].includes(metric) ? '/v2/sleep' : metric === 'heart-recordings' || metric === 'ecg-signals' ? '/v2/heart' : metric.startsWith('stethoscope-') ? '/v2/stetho' : raw ? '/v2/rawdata' : '/v2/answers';
    if (raw) {
      const configured = rawByUser[state.subject]; if (!configured?.length) throw new CloudError('forbidden');
      if (!state.devices.length) {
        const devices = rows((await request(context, '/v2/user', { action: 'getdevice' })).devices);
        const linked = new Set(devices.map(device => String(device.hash_deviceid ?? device.deviceid)));
        if (configured.some(device => !linked.has(device))) throw new CloudError('forbidden'); state.devices = [...configured];
      }
      const device = state.devices[state.device]; if (!device) throw new CloudError('protocol');
      const body = await request(context, path, { action: 'get', ...range, hash_deviceid: device, rawdata_type: metric === 'raw-ppg' ? 2 : 1 });
      const next = more(body, state.offset), records = [await record([metric, device, state.position, state.offset], { response: body, requestWindow: { startdate: state.position, enddate: end, hash_deviceid: device } })];
      if (next !== null) { state.offset = next; return output(state, records, true); }
      state.offset = 0; state.device++;
      if (state.device < state.devices.length) return output(state, records, true);
      state.device = 0; return output(state, records, finish(state, end, false, windowSeconds));
    }
    if (signals) {
      if (!state.pending.length) {
        const listing = await request(context, path, { action: 'list', ...range }), list = rows(listing.series), selected = list.slice(state.resume, state.resume + 64);
        const pending = selected.flatMap(row => {
          const value = metric === 'ecg-signals' ? row.ecg && object(row.ecg).signalid : row.signalid;
          return value === undefined ? [] : [{ id: upstreamId(value), time: optionalTime(row) === undefined ? null : optionalTime(row)! / 1000 }];
        });
        state.resume += selected.length; state.nextOffset = state.resume < list.length ? state.offset : more(listing, state.offset); state.pending = pending;
        if (!pending.length && state.resume < list.length) return output(state, [], true);
        if (!pending.length) { state.resume = 0; if (state.nextOffset !== null) { state.offset = state.nextOffset; return output(state, [], true); } return output(state, [], finish(state, end, false)); }
        if (state.resume >= list.length) state.resume = 0;
      }
      const pending = state.pending.shift()!;
      const body = await request(context, path, { action: 'get', signalid: pending.id, ...(metric === 'ecg-signals' ? { with_filtered: ecg.withFiltered ? 1 : 0, with_intervals: ecg.withIntervals ? 1 : 0 } : {}) });
      const data: Obj = { ...body, signalid: pending.id };
      // heart_rate.is_deleted describes that nested measure, not the ECG signal itself.
      const result: CloudProviderRecord = { id: pending.id, ...(pending.time === null ? {} : { observedTimeMs: pending.time * 1000 }), data };
      if (state.pending.length) return output(state, [result], true);
      if (state.nextOffset !== null) { state.offset = state.nextOffset; return output(state, [result], true); }
      return output(state, [result], finish(state, end, false));
    }
    const actions: Record<string, string> = { measurements:'getmeas', 'measurement-objectives':'getmeas', 'daily-activity':'getactivity', 'intraday-activity':'getintradayactivity', workouts:'getworkouts', 'sleep-summary':'getsummary', 'sleep-series':'get', 'heart-recordings':'list', 'stethoscope-recordings':'list', 'survey-answers':'get' };
    const fieldName = metric === 'daily-activity' ? 'activity' : metric === 'workouts' ? 'workouts' : metric === 'sleep-series' ? 'sleep' : metric === 'sleep-summary' ? 'sleepSummary' : null;
    const params = { action: actions[metric], ...range, ...(fieldName ? { data_fields: fieldSets[fieldName] } : {}), ...(metric === 'measurements' ? { category: 1 } : metric === 'measurement-objectives' ? { category: 2 } : {}) };
    const body = metric === 'survey-answers' ? await signed(context, path, 'get', { userid: state.subject, ...range }) : await request(context, path, params);
    const next = more(body, state.offset);
    let records: CloudProviderRecord[];
    if (['intraday-activity','sleep-series','survey-answers'].includes(metric)) {
      // Whole-window snapshots preserve sparse series, metadata and deletions within that window.
      records = [await record([metric, state.position], { response: body, requestWindow: { startdate: state.position, enddate: end } })];
    } else {
      const list = rows(body[metric.startsWith('measurement') ? 'measuregrps' : metric === 'daily-activity' ? 'activities' : 'series']);
      const { measuregrps: _m, activities: _a, series: _s, ...meta } = body;
      records = await Promise.all(list.map(async row => {
        let identity: unknown[];
        if (metric.startsWith('measurement')) identity = [upstreamId(row.grpid)];
        else if (metric === 'heart-recordings') identity = [row.ecg ? upstreamId(object(row.ecg).signalid) : null, row.stetho ? upstreamId(object(row.stetho).signalid) : null, row.deviceid ?? null, row.timestamp ?? null];
        else if (metric === 'stethoscope-recordings') identity = [upstreamId(row.signalid)];
        else if (row.id !== undefined) identity = [upstreamId(row.id)];
        else identity = [row.date ?? null, row.startdate ?? null, row.deviceid ?? row.hash_deviceid ?? null, row.category ?? null, row.brand ?? null, row.is_tracker ?? null];
        return record([metric, ...identity], { record: row, meta }, row);
      }));
    }
    if (next !== null) { state.offset = next; return output(state, records, true); }
    return output(state, records, finish(state, end, deltaCapable, windowSeconds));
  }
  async function verifyWebhook(input: Parameters<NonNullable<CloudProvider['verifyWebhook']>>[0]): Promise<VerifiedCloudEvent> {
    const supplied = input.headers['x-health-codec-withings-token'];
    if (!notify || typeof supplied !== 'string' || supplied.length > 256 || !await verifyHmacSha256(encoder.encode(notify.secret), encoder.encode(supplied), await hmacHex(notify.secret, notify.secret))) throw new CloudError('forbidden');
    if (!/^application\/x-www-form-urlencoded(?:\s*;|$)/i.test(input.headers['content-type'] ?? '')) throw new CloudError('protocol');
    let decoded: string; try { decoded = new TextDecoder('utf-8', { fatal: true }).decode(input.body); } catch { throw new CloudError('protocol'); }
    if (/%(?![0-9a-f]{2})/i.test(decoded)) throw new CloudError('protocol');
    try { for (const part of decoded.split('&')) for (const value of part.split('=')) decodeURIComponent(value.replace(/\+/g, ' ')); } catch { throw new CloudError('protocol'); }
    const params = new URLSearchParams(decoded), entries = [...params];
    if (!entries.length || entries.length > 32 || new Set(entries.map(([key]) => key)).size !== entries.length || entries.some(([key, value]) => key.length > 128 || value.length > 4096 || /token|secret|authorization/i.test(key))) throw new CloudError('protocol');
    const payload = Object.fromEntries(entries), subject = upstreamId(payload.userid), appli = int(Number(payload.appli)), category = categories[appli];
    if (!category || !notify.categories.includes(appli)) throw new CloudError('forbidden');
    const eventId = await sha(frame(entries.sort(([a], [b]) => a.localeCompare(b))));
    return { id: eventId, providerUserId: subject, metrics: category.metrics.filter(metric => metrics[metric]), records: [{ metric: category.log, record: { id: eventId, data: payload } }] };
  }
  return Object.freeze({ id: providerId, environment: 'production', origins: [api], authKinds: ['oauth2'], metrics,
    rate: options.rate ?? { app: [{ limit: 100, windowMs: 60000 }], minRequestSpacingMs: 600 }, maxConcurrency: 2,
    oauth: { authorizationUrl: 'https://account.withings.com/oauth2_user/authorize2', clientId, redirectUri: redirect.href, scopes: requested, scopeSeparator: ',', ...(options.demo ? { authorizationParameters: { mode: 'demo' } } : {}), pkce: { unsupportedReason: 'Withings documents confidential authorization-code/client-secret or nonce-HMAC exchange; its published authorization/token schemas do not specify PKCE.' } },
    async verify(context) { return { providerUserId: await verify(context.credential), scopes: context.credential.scopes }; },
    async exchangeCode(context) { return token(context, { grant_type: 'authorization_code', code: context.code, redirect_uri: context.redirectUri }); },
    async refresh(context) { await verify(context.credential); return token(context, { grant_type: 'refresh_token', refresh_token: string(context.credential.refreshToken, 16384) }, context.credential.scopes); },
    fetchPage, ...(notify ? { verifyWebhook } : {})
  } satisfies CloudProvider) as CloudTypedProvider<WithingsRecordOutputs>;
}
const frameSignature = (action: string, clientId: string, nonce: string) => [action, clientId, nonce].join(',');
async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(message))));
}
