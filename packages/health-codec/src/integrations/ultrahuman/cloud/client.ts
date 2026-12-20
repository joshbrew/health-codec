import { CloudError, parseCloudJson } from '../../../cloud/helpers.js';
import type { CloudContext, CloudRequest, Json } from '../../../cloud/types.js';
import type {
  UltrahumanDailyResponse,
  UltrahumanHomeMetricsResponse,
  UltrahumanPpgRecordingsResponse,
  UltrahumanBloodReportsResponse,
  UltrahumanBloodReportResponse,
  UltrahumanMetric,
  UltrahumanMetricSelection,
  UltrahumanMetricType,
  UltrahumanOAuthResource,
} from './models.js';
export type * from './models.js';
export const ultrahumanOrigin = 'https://partner.ultrahuman.com';
export const ultrahumanOAuthScopes = Object.freeze(['profile', 'ring_data', 'cgm_data'] as const);
export type UltrahumanOAuthScope = (typeof ultrahumanOAuthScopes)[number];
export const ultrahumanHomeMetrics = Object.freeze([
  'hcho',
  'co',
  'co2',
  'pm1',
  'pm10',
  'pm25',
  'voc',
  'temp',
  'humidity',
  'noise',
  'mic',
  'uva',
  'uvb',
  'uvc',
  'red',
  'green',
  'blue',
  'ir',
  'aqi',
] as const);
export type UltrahumanHomeMetric = (typeof ultrahumanHomeMetrics)[number];
export type UltrahumanDayQuery =
  | { readonly date: string; readonly start_epoch?: never; readonly end_epoch?: never }
  | { readonly date?: never; readonly start_epoch: number; readonly end_epoch: number };
export interface UltrahumanRecordingQuery {
  readonly status?: 'all' | 'completed' | 'recording';
  readonly start_epoch?: number;
  readonly end_epoch?: number;
  readonly limit?: number;
}
export interface UltrahumanReportsQuery {
  readonly start_date: string;
  readonly end_date: string;
  readonly type?: 'all' | 'purchased' | 'external';
}
export interface UltrahumanPersonalOptions {
  readonly request: CloudContext['request'];
  readonly token: string;
  /** Fixed, host-authorized target. No read query may override it. Upstream must also have the user's sharing grant. Omit for the token owner's data. */
  readonly targetEmail?: string;
}
export type UltrahumanHomeQuery = {
  readonly mac_address: string;
  readonly metrics: readonly UltrahumanHomeMetric[];
} & (
  | { readonly start_date?: string; readonly start_epoch?: never; readonly end_epoch?: never }
  | { readonly start_date?: never; readonly start_epoch: number; readonly end_epoch: number }
);
type Obj = Record<string, Json>;
export function uhObject(v: unknown): Obj {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new CloudError('protocol');
  return v as Obj;
}
export function uhText(v: unknown, max = 512): string {
  if (typeof v !== 'string' || !v.length || v.length > max || /[\x00-\x20\x7f]/.test(v))
    throw new CloudError('invalid-input');
  return v;
}
export function uhInteger(v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  if (!Number.isSafeInteger(v) || (v as number) < min || (v as number) > max)
    throw new CloudError('invalid-input');
  return v as number;
}
/** Calendar label in the user's latest timezone, not a midnight UTC timestamp. */
export function ultrahumanDate(v: unknown): string {
  const s = uhText(v, 10);
  if (
    !/^\d{4}-\d\d-\d\d$/.test(s) ||
    !Number.isFinite(Date.parse(s + 'T00:00:00Z')) ||
    new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) !== s
  )
    throw new CloudError('invalid-input');
  return s;
}
function exactKeys(input: object, keys: readonly string[]) {
  if (
    !input ||
    typeof input !== 'object' ||
    Array.isArray(input) ||
    Object.keys(input).some((k) => !keys.includes(k))
  )
    throw new CloudError('invalid-input');
}
function epochs(input: { start_epoch?: number; end_epoch?: number }, q: URLSearchParams, required = true) {
  if (input.start_epoch === undefined && input.end_epoch === undefined) {
    if (required) throw new CloudError('invalid-input');
    return;
  }
  const a = uhInteger(input.start_epoch),
    b = uhInteger(input.end_epoch);
  if (b <= a || b - a > 7 * 86400) throw new CloudError('invalid-input');
  q.set('start_epoch', String(a));
  q.set('end_epoch', String(b));
}
function dayQuery(input: UltrahumanDayQuery) {
  exactKeys(input, ['date', 'start_epoch', 'end_epoch']);
  const q = new URLSearchParams();
  if (input.date !== undefined) {
    if (input.start_epoch !== undefined || input.end_epoch !== undefined)
      throw new CloudError('invalid-input');
    q.set('date', ultrahumanDate(input.date));
  } else epochs(input, q);
  return q;
}
function envelope(raw: Json): Obj {
  const v = uhObject(raw);
  if ((v.error !== null && v.error !== undefined) || (v.status !== undefined && v.status !== 200))
    throw new CloudError('provider-error');
  if (!Object.hasOwn(v, 'data')) throw new CloudError('protocol');
  return v;
}
/** Personal API auth uses the token verbatim in Authorization. OAuth uses a separate Bearer-only client below. No network activity during construction. */
export function createUltrahumanPersonalClient(options: UltrahumanPersonalOptions) {
  if (typeof options.request !== 'function') throw new CloudError('invalid-input');
  const headers = Object.freeze({ authorization: uhText(options.token, 32768), accept: 'application/json' });
  const email = options.targetEmail === undefined ? undefined : uhText(options.targetEmail, 320);
  if (email !== undefined && !/^[^@]+@[^@]+\.[^@]+$/.test(email)) throw new CloudError('invalid-input');
  const read = async (path: string, q: URLSearchParams) => {
    if (email !== undefined) q.set('email', email);
    return envelope(
      (
        await options.request({
          url: ultrahumanOrigin + '/api/v1/partner/' + path + (q.size ? '?' + q : ''),
          headers,
          numericMode: 'lossless-integers',
        })
      ).data,
    );
  };
  return Object.freeze({
    /** Full native ring/CGM metrics, grouped upstream by local calendar date. */
    async daily(input: UltrahumanDayQuery): Promise<UltrahumanDailyResponse> {
      const raw = await read('daily_metrics', dayQuery(input)),
        metrics = uhObject(uhObject(raw.data).metrics);
      for (const [date, rows] of Object.entries(metrics)) {
        ultrahumanDate(date);
        if (!Array.isArray(rows)) throw new CloudError('protocol');
        for (const row of rows) {
          const m = uhObject(row);
          uhText(m.type);
          uhObject(m.object);
        }
      }
      return raw as unknown as UltrahumanDailyResponse;
    },
    /** Home environmental fields have their own device timezone, units and native sampling, not physiological channels. */
    async home(input: UltrahumanHomeQuery): Promise<UltrahumanHomeMetricsResponse> {
      exactKeys(input, ['mac_address', 'metrics', 'start_date', 'start_epoch', 'end_epoch']);
      const mac = uhText(input.mac_address, 17);
      if (
        !/^(?:[a-fA-F0-9]{2}:){5}[a-fA-F0-9]{2}$/.test(mac) ||
        !Array.isArray(input.metrics) ||
        !input.metrics.length ||
        new Set(input.metrics).size !== input.metrics.length ||
        input.metrics.some((k) => !ultrahumanHomeMetrics.includes(k))
      )
        throw new CloudError('invalid-input');
      const q = new URLSearchParams({ mac_address: mac, metrics: input.metrics.join(',') });
      if (input.start_date !== undefined) {
        if (input.start_epoch !== undefined || input.end_epoch !== undefined)
          throw new CloudError('invalid-input');
        q.set('start_date', ultrahumanDate(input.start_date));
      } else epochs(input, q, false);
      return (await read('home_metrics', q)) as unknown as UltrahumanHomeMetricsResponse;
    },
    /** Recording metadata only. Developer Mode acquisition is started/stopped in the vendor app, not by this read API.
     * download_url is a temporary credential: keep the response in memory; never include it in logs or durable polling records.
     * has_more has no documented cursor/offset. Use explicit time-window reconciliation; a saturated interval cannot be declared complete.
     */
    async ppgRecordings(input: UltrahumanRecordingQuery = {}): Promise<UltrahumanPpgRecordingsResponse> {
      exactKeys(input, ['status', 'start_epoch', 'end_epoch', 'limit']);
      const q = new URLSearchParams();
      if (input.status !== undefined) {
        if (!['all', 'completed', 'recording'].includes(input.status)) throw new CloudError('invalid-input');
        q.set('status', input.status);
      }
      if (input.limit !== undefined) q.set('limit', String(uhInteger(input.limit, 1, 50)));
      epochs(input, q, false);
      return (await read('ppg_recordings', q)) as unknown as UltrahumanPpgRecordingsResponse;
    },
    async bloodReports(input: UltrahumanReportsQuery): Promise<UltrahumanBloodReportsResponse> {
      exactKeys(input, ['start_date', 'end_date', 'type']);
      const start = ultrahumanDate(input.start_date),
        end = ultrahumanDate(input.end_date),
        span = Date.parse(end) - Date.parse(start);
      if (span < 0 || span > 365 * 86400000) throw new CloudError('invalid-input');
      if (input.type !== undefined && !['all', 'purchased', 'external'].includes(input.type))
        throw new CloudError('invalid-input');
      return (await read(
        'blood_test_reports',
        new URLSearchParams({
          start_date: start,
          end_date: end,
          ...(input.type ? { type: input.type } : {}),
        }),
      )) as unknown as UltrahumanBloodReportsResponse;
    },
    async bloodReport(reportId: string | number): Promise<UltrahumanBloodReportResponse> {
      const id = typeof reportId === 'number' ? String(uhInteger(reportId, 1)) : uhText(reportId, 32);
      if (!/^[1-9][0-9]{0,31}$/.test(id)) throw new CloudError('invalid-input');
      const raw = await read('blood_test_report_details', new URLSearchParams({ report_id: id }));
      if (String(uhObject(raw.data).report_id) !== id) throw new CloudError('protocol');
      return raw as unknown as UltrahumanBloodReportResponse;
    },
  });
}
/** Separate OAuth resource routes. Their public page does not publish response schemas; raw native envelopes stay explicitly open. */
export function createUltrahumanOAuthClient(options: {
  readonly request: CloudContext['request'];
  readonly accessToken: string;
  readonly scopes: readonly UltrahumanOAuthScope[];
}) {
  if (
    typeof options.request !== 'function' ||
    !Array.isArray(options.scopes) ||
    !options.scopes.length ||
    new Set(options.scopes).size !== options.scopes.length ||
    options.scopes.some((s) => !ultrahumanOAuthScopes.includes(s))
  )
    throw new CloudError('invalid-input');
  const token = uhText(options.accessToken, 32768),
    scopes = new Set(options.scopes);
  const get = async (path: string, q = '') =>
    uhObject(
      (
        await options.request({
          url: ultrahumanOrigin + '/api/partners/v1/user_data/' + path + q,
          headers: { authorization: 'Bearer ' + token, accept: 'application/json' },
          numericMode: 'lossless-integers',
        })
      ).data,
    ) as UltrahumanOAuthResource;
  return Object.freeze({
    metrics(input: { readonly date: string }) {
      exactKeys(input, ['date']);
      if (!scopes.has('ring_data') && !scopes.has('cgm_data')) throw new CloudError('forbidden');
      return get('metrics', '?' + new URLSearchParams({ date: ultrahumanDate(input.date) }));
    },
    userInfo() {
      if (!scopes.has('profile')) throw new CloudError('forbidden');
      return get('user_info');
    },
  });
}
/** Explicit opt-in projection; selected native objects are shared with raw. No missing metric or date is filled with zero/null. */
export function selectUltrahumanMetrics<const K extends UltrahumanMetricType>(
  raw: UltrahumanDailyResponse,
  types: readonly K[],
): UltrahumanMetricSelection<K> {
  if (!Array.isArray(types) || !types.length || new Set(types).size !== types.length)
    throw new CloudError('invalid-input');
  const selected = new Set<string>(types),
    days: Record<string, readonly UltrahumanMetric<K>[]> = Object.create(null);
  for (const [date, rows] of Object.entries(raw.data.metrics))
    days[date] = rows.filter((r) => selected.has(r.type)) as UltrahumanMetric<K>[];
  return { types: Object.freeze([...types]), days };
}
export interface UltrahumanTokenResult {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly expiresInSeconds: number;
  readonly scopes: readonly UltrahumanOAuthScope[];
  readonly createdAtSeconds?: number;
}
function parseScopes(value: unknown, fallback: readonly UltrahumanOAuthScope[] = []) {
  const s =
    typeof value === 'string' ? value.split(/\s+/).filter(Boolean) : value === undefined ? [...fallback] : [];
  if (!s.length || s.some((x) => !ultrahumanOAuthScopes.includes(x as UltrahumanOAuthScope)))
    throw new CloudError('forbidden');
  return [...new Set(s)] as UltrahumanOAuthScope[];
}
/** State storage/one-use validation belongs to the host/cloud engine. A state value is mandatory here even though upstream marks it optional. */
export function ultrahumanAuthorizationUrl(input: {
  clientId: string;
  redirectUri: string;
  state: string;
  scopes: readonly UltrahumanOAuthScope[];
}) {
  const redirect = new URL(input.redirectUri);
  if (
    redirect.username ||
    redirect.password ||
    redirect.hash ||
    (redirect.protocol !== 'https:' &&
      !(redirect.protocol === 'http:' && ['127.0.0.1', '[::1]'].includes(redirect.hostname)))
  )
    throw new CloudError('invalid-input');
  return (
    'https://auth.ultrahuman.com/authorise?' +
    new URLSearchParams({
      response_type: 'code',
      client_id: uhText(input.clientId),
      redirect_uri: redirect.href,
      state: uhText(input.state, 256),
      scope: parseScopes(input.scopes.join(' ')).join(' '),
    })
  );
}
export function createUltrahumanOAuth(options: {
  request: CloudContext['request'];
  clientId: string;
  clientSecret: string;
}) {
  const id = uhText(options.clientId),
    secret = uhText(options.clientSecret, 16384);
  if (typeof options.request !== 'function') throw new CloudError('invalid-input');
  const post = async (path: string, fields: Record<string, string>, empty = false) =>
    options.request({
      url: ultrahumanOrigin + '/api/partners/oauth/' + path,
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
      body: new URLSearchParams({ client_id: id, client_secret: secret, ...fields }).toString(),
      allowEmptyResponse: empty,
    });
  const token = async (fields: Record<string, string>, fallback: readonly UltrahumanOAuthScope[] = []) => {
    const raw = uhObject((await post('token', fields)).data);
    if (raw.error) throw new CloudError('reauthorization-required');
    if (raw.token_type !== 'Bearer' && raw.token_type !== 'bearer') throw new CloudError('protocol');
    return {
      accessToken: uhText(raw.access_token, 32768),
      refreshToken: uhText(raw.refresh_token, 32768),
      expiresInSeconds: uhInteger(raw.expires_in, 1),
      scopes: parseScopes(raw.scope, fallback),
      ...(raw.created_at === undefined ? {} : { createdAtSeconds: uhInteger(raw.created_at) }),
    } satisfies UltrahumanTokenResult;
  };
  return Object.freeze({
    /** Confidential code exchange only. Caller validates state and the original redirect before invoking. No undocumented PKCE downgrade/retry. */
    exchange(input: { code: string; redirectUri: string }) {
      ultrahumanAuthorizationUrl({
        clientId: id,
        redirectUri: input.redirectUri,
        state: 'validate',
        scopes: ['profile'],
      });
      return token({
        grant_type: 'authorization_code',
        code: uhText(input.code, 4096),
        redirect_uri: input.redirectUri,
      });
    },
    /** Rotation is mandatory: persist the returned refresh token before further reads. Never retry a token already consumed by a failed persistence step. */
    refresh(input: { refreshToken: string; scopes: readonly UltrahumanOAuthScope[] }) {
      return token(
        { grant_type: 'refresh_token', refresh_token: uhText(input.refreshToken, 32768) },
        parseScopes(input.scopes.join(' ')),
      );
    },
    async revoke(tokenValue: string) {
      await post('revoke', { token: uhText(tokenValue, 32768) }, true);
    },
  });
}
export interface UltrahumanPpgLine {
  readonly ts: number;
  readonly samples: readonly number[];
  readonly [field: string]: unknown;
}
/** Incremental NDJSON parser after an explicit bounded gzip-decompression step. ts is the native Unix millisecond record timestamp; per-sample times are not synthesized. */
export async function* readUltrahumanPpg(
  input: AsyncIterable<Uint8Array>,
  options: {
    signal?: AbortSignal;
    maxBytes?: number;
    maxLineBytes?: number;
    maxSamplesPerLine?: number;
  } = {},
): AsyncGenerator<{ readonly raw: UltrahumanPpgLine; readonly text: string }> {
  const max = uhInteger(options.maxBytes ?? 64 * 1024 * 1024, 1, 1024 * 1024 * 1024),
    lineMax = uhInteger(options.maxLineBytes ?? 1024 * 1024, 1, 8 * 1024 * 1024),
    sampleMax = uhInteger(options.maxSamplesPerLine ?? 131072, 1, 1048576);
  let total = 0,
    lineBytes = 0,
    text = '';
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const parse = (line: string) => {
    const raw = uhObject(parseCloudJson(line, 'lossless-integers'));
    uhInteger(raw.ts);
    if (
      !Array.isArray(raw.samples) ||
      raw.samples.length > sampleMax ||
      raw.samples.some((x) => typeof x !== 'number' || !Number.isFinite(x))
    )
      throw new CloudError('protocol');
    return { raw: raw as unknown as UltrahumanPpgLine, text: line };
  };
  for await (const chunk of input) {
    if (options.signal?.aborted) throw new CloudError('closed');
    if (!(chunk instanceof Uint8Array) || (total += chunk.byteLength) > max) throw new CloudError('capacity');
    for (let at = 0; at < chunk.length;) {
      if (options.signal?.aborted) throw new CloudError('closed');
      const newline = chunk.indexOf(10, at),
        end = newline < 0 ? chunk.length : newline;
      if ((lineBytes += end - at) > lineMax) throw new CloudError('capacity');
      text += decoder.decode(chunk.subarray(at, end), { stream: true });
      if (newline < 0) break;
      text += decoder.decode();
      if (text.endsWith('\r')) text = text.slice(0, -1);
      if (text.trim()) yield parse(text);
      text = '';
      lineBytes = 0;
      at = newline + 1;
    }
  }
  if (options.signal?.aborted) throw new CloudError('closed');
  text += decoder.decode();
  if (text.endsWith('\r')) text = text.slice(0, -1);
  if (text.trim()) yield parse(text);
}
/** Explicit host-owned download. Never forwards the account token to S3; validates expiry, HTTPS/origin and size. Caller supplies redirect-free authorized byte transport. */
export function createUltrahumanPpgDownloader(options: {
  readonly allowedOrigins: readonly string[];
  readonly requestBytes: (input: {
    readonly url: string;
    readonly maxResponseBytes: number;
  }) => Promise<{ readonly bytes: Uint8Array; readonly contentType: string }>;
  readonly authorize: (input: { sessionId: string; url: string }) => void | Promise<void>;
  readonly now?: () => number;
  readonly maxResponseBytes?: number;
}) {
  const origins = options.allowedOrigins.map((value) => {
    const u = new URL(value);
    if (u.protocol !== 'https:' || u.href !== u.origin + '/' || u.username || u.password)
      throw new CloudError('invalid-input');
    return u.origin;
  });
  if (
    !origins.length ||
    typeof options.requestBytes !== 'function' ||
    typeof options.authorize !== 'function'
  )
    throw new CloudError('invalid-input');
  const max = uhInteger(options.maxResponseBytes ?? 64 * 1024 * 1024, 1, 256 * 1024 * 1024);
  return Object.freeze({
    async download(record: {
      readonly session_id?: unknown;
      readonly status?: unknown;
      readonly download_url?: unknown;
      readonly download_expires_at?: unknown;
    }) {
      const sessionId = uhText(record.session_id, 128),
        u = new URL(uhText(record.download_url, 16384)),
        expires = Date.parse(uhText(record.download_expires_at));
      if (
        record.status !== 'completed' ||
        u.protocol !== 'https:' ||
        u.username ||
        u.password ||
        u.hash ||
        !origins.includes(u.origin) ||
        !Number.isFinite(expires) ||
        expires <= (options.now?.() ?? Date.now())
      )
        throw new CloudError('forbidden');
      await options.authorize({ sessionId, url: u.href });
      const result = await options.requestBytes({ url: u.href, maxResponseBytes: max });
      if (!(result.bytes instanceof Uint8Array) || result.bytes.length > max)
        throw new CloudError('capacity');
      await options.authorize({ sessionId, url: u.href });
      return { bytes: result.bytes.slice(), contentType: result.contentType };
    },
  });
}
