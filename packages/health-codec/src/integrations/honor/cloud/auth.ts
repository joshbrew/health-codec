import { CloudError } from '../../../cloud/helpers.js';
import type { CloudContext, CloudCredential, CloudOAuthConfig, CloudResponse } from '../../../cloud/types.js';
export const honorAccountOrigin = 'https://hnoauth-login.cloud.honor.com';
export interface HonorTokenResult {
  readonly access_token: string;
  readonly expires_in: number;
  readonly refresh_token?: string;
  /** Returned by HONOR, but not used as identity proof or decoded without JWT verification. */
  readonly id_token?: string;
  readonly scope: string;
  readonly token_type: 'Bearer';
  readonly [extension: string]: unknown;
}
export interface HonorTokenInfo {
  readonly open_id: string;
  readonly scope: string;
  readonly union_id?: string;
  readonly expire_in: number;
  readonly client_id: string;
  readonly [extension: string]: unknown;
}
export interface HonorOAuthOptions {
  readonly appId: string;
  /** Confidential account OAuth secret; distinct option from the Health Kit request-signing secretId. */
  readonly clientSecret: string;
  readonly redirectUri: string;
  readonly scopes: readonly string[];
  /** Successful introspections are retained until expiry, never evicted while valid. Default 128; capacity failure is explicit. */
  readonly maxCachedTokens?: number;
}
type RequestContext = Pick<CloudContext, 'request' | 'signal' | 'nowMs' | 'target'>;
type ExchangeContext = RequestContext & { readonly code: string; readonly redirectUri: string; readonly verifier?: string; readonly requestedScopes: readonly string[] };
export const honorAuthText = (v: unknown, max = 16384): string => {
  if (typeof v !== 'string' || !v.length || v.length > max || /[\x00-\x1f\x7f\\]/.test(v)) throw new CloudError('invalid-input');
  return v;
};
export const honorAuthInteger = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): number => {
  if (!Number.isSafeInteger(v) || (v as number) < min || (v as number) > max) throw new CloudError('invalid-input');return v as number;
};
export const honorAuthObject = (v: unknown): Record<string, unknown> => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new CloudError('protocol');return v as Record<string, unknown>;
};
/** Read-only HONOR scopes plus required openid. No Huawei scope or arbitrary authorization capability is accepted. */
export function honorReadScopes(input: readonly string[]) {
  if (!Array.isArray(input) || !input.length || input.length > 64) throw new CloudError('invalid-input');
  return Object.freeze([...new Set(input.map(s => {
    honorAuthText(s, 256);if (s !== 'openid' && !/^https:\/\/www\.hihonor\.com\/healthkit\/[a-z]+\.read$/.test(s)) throw new CloudError('invalid-input');return s;
  }))].sort());
}
const abort = (signal: AbortSignal) => { if (signal.aborted) throw new CloudError('closed'); };
const resultError = (r: Record<string, unknown>, headers: Readonly<Record<string, string>>) => {
  const status = headers['nsp_status'];
  if (status !== undefined && status !== '0' && status !== '200') throw new CloudError(status === '403' ? 'forbidden' : status === '6' || status === '102' ? 'reauthorization-required' : 'provider-error');
  if (r.error !== undefined || r.sub_error !== undefined) {
    const sub = r.sub_error;
    throw new CloudError([11205, 31204, 20155, 20156].includes(sub as number) ? 'reauthorization-required' : sub === 60005 ? 'transient' : r.error === 1203 && ![12303, 12304, 31202, 31218].includes(sub as number) ? 'transient' : 'provider-error');
  }
};
/** Exact confidential HONOR account contracts. CloudEngine owns one-use owner-bound state and durable refresh rotation. No fetch/timer or public secret storage. */
export function createHonorOAuth(options: HonorOAuthOptions) {
  const appId = honorAuthText(options.appId, 256), secret = honorAuthText(options.clientSecret), redirect = honorAuthText(options.redirectUri, 2048), ceiling = honorReadScopes(['openid', ...options.scopes]);
  const url = new URL(redirect), maxCached = honorAuthInteger(options.maxCachedTokens ?? 128, 1, 4096);
  if (url.username || url.password || url.hash || (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)))) throw new CloudError('invalid-input');
  const redirectUri = url.href;
  const config: CloudOAuthConfig = Object.freeze({ authorizationUrl: honorAccountOrigin + '/oauth2/v3/authorize', clientId: appId, redirectUri, scopes: ceiling, authorizationParameters: Object.freeze({ access_type: 'offline' }), pkce: Object.freeze({ unsupportedReason: 'The public HONOR confidential authorize/code2at references specify client_secret and do not document PKCE parameters or S256 enforcement;no automatic downgrade from an attempted PKCE exchange.' }) });
  const cache = new Map<string, { expiresAtMs: number; response?: CloudResponse<HonorTokenInfo>; pending?: Promise<CloudResponse<HonorTokenInfo>> }>();
  const post = async (ctx: RequestContext, path: string, form: Readonly<Record<string, string>>) => {
    abort(ctx.signal);let response: CloudResponse;
    try { response = await ctx.request({ url: honorAccountOrigin + path, method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(form).toString() }); }
    catch (e) { abort(ctx.signal);if (e instanceof CloudError) throw e;throw new CloudError('provider-error'); }
    abort(ctx.signal);const row = honorAuthObject(response.data);resultError(row, response.headers);return response;
  };
  const tokenInfo = async (ctx: RequestContext, accessToken: string): Promise<CloudResponse<HonorTokenInfo>> => {
    binding(ctx);const access = honorAuthText(accessToken);
    // Hash cache keys, retain no public token diagnostics. The successful native expire_in remains its original value.
    const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(access)))].map(b => b.toString(16).padStart(2, '0')).join('');
    abort(ctx.signal);
    let existing = cache.get(digest);
    if (existing?.response) {
      if (existing.expiresAtMs <= ctx.nowMs) throw new CloudError('reauthorization-required');
      return structuredClone(existing.response);
    }
    if (existing?.pending) { const response = await existing.pending;abort(ctx.signal);if (existing.expiresAtMs <= ctx.nowMs) throw new CloudError('reauthorization-required');return structuredClone(response); }
    for (const [k, v] of cache) if (v.response && v.expiresAtMs <= ctx.nowMs) cache.delete(k);
    if (cache.size >= maxCached) throw new CloudError('capacity');
    const entry: NonNullable<typeof existing> = { expiresAtMs: 0 };cache.set(digest, entry);
    entry.pending = (async () => {
      const response = await post(ctx, '/rest.php?nsp_svc=hihonor.oauth2.user.getTokenInfo', { access_token: access, open_id: 'OPENID' }), row = honorAuthObject(response.data);
      if (row.client_id !== appId) throw new CloudError('forbidden');
      honorAuthText(row.open_id, 2048);honorAuthInteger(row.expire_in, 1, 31536000);
      const granted = honorReadScopes(honorAuthText(row.scope, 16384).split(/\s+/).filter(Boolean));
      if (!granted.includes('openid') || granted.some(s => !ceiling.includes(s)) || row.union_id !== undefined && typeof row.union_id !== 'string') throw new CloudError('forbidden');
      if (new TextEncoder().encode(JSON.stringify(response)).length > 65536) throw new CloudError('capacity');
      entry.expiresAtMs = honorAuthInteger(ctx.nowMs + Number(row.expire_in) * 1000);
      // Cache a private copy, since native .api users may mutate their returned object.
      entry.response = structuredClone(response) as unknown as CloudResponse<HonorTokenInfo>;delete entry.pending;
      return structuredClone(entry.response);
    })().catch(e => { cache.delete(digest);throw e; });
    return entry.pending;
  };
  const binding = (ctx: RequestContext) => {
    if (ctx.target.providerId !== 'honor') throw new CloudError('forbidden');honorAuthInteger(ctx.nowMs);abort(ctx.signal);
  };
  const verify = async (ctx: CloudContext) => {
    binding(ctx);if (ctx.credential.kind !== 'oauth2') throw new CloudError('forbidden');
    const info = (await tokenInfo(ctx, ctx.credential.accessToken)).data, grants = honorReadScopes(info.scope.split(/\s+/).filter(Boolean));
    if (ctx.target.providerUserId !== undefined && ctx.target.providerUserId !== info.open_id || grants.some(s => !ctx.credential.scopes.includes(s))) throw new CloudError('forbidden');
    return { providerUserId: info.open_id, scopes: grants };
  };
  const token = async (ctx: RequestContext, form: Readonly<Record<string, string>>, requested: readonly string[], previous?: CloudCredential): Promise<CloudCredential> => {
    binding(ctx);
    const response = await post(ctx, '/oauth2/v3/token', { ...form, client_id: appId, client_secret: secret }), raw = honorAuthObject(response.data) as unknown as HonorTokenResult;
    if (raw.token_type !== 'Bearer') throw new CloudError('protocol');
    const accessToken = honorAuthText(raw.access_token), grants = honorReadScopes(honorAuthText(raw.scope).split(/\s+/).filter(Boolean));
    let seconds = honorAuthInteger(raw.expires_in, 1, 31536000);
    if (!grants.includes('openid') || grants.some(s => !ceiling.includes(s) || !requested.includes(s))) throw new CloudError('forbidden');
    let subject: string;
    if (previous) {
      const meta = honorAuthObject(previous.providerData);subject = honorAuthText(ctx.target.providerUserId, 2048);
      if (meta.v !== 1 || meta.appId !== appId || meta.subject !== subject) throw new CloudError('forbidden');
      // Do not introspect a rotated grant until CloudEngine has durably saved it.
    } else {
      const info = (await tokenInfo(ctx, accessToken)).data;subject = info.open_id;seconds = Math.min(seconds, info.expire_in);
      const actual = honorReadScopes(info.scope.split(/\s+/).filter(Boolean));
      if (actual.length !== grants.length || actual.some(s => !grants.includes(s)) || ctx.target.providerUserId !== undefined && ctx.target.providerUserId !== subject) throw new CloudError('forbidden');
    }
    return { kind: 'oauth2', accessToken, expiresAtMs: honorAuthInteger(ctx.nowMs + seconds * 1000), scopes: grants,
      ...(raw.refresh_token === undefined ? previous?.refreshToken ? { refreshToken: previous.refreshToken } : {} : { refreshToken: honorAuthText(raw.refresh_token) }), providerData: { v: 1, appId, subject } };
  };
  return Object.freeze({
    config,
    /** Successful results cached per token in this host instance until expire_in. A private copy protects future verification from caller mutation. Cache is bounded; restart requires fresh verification. */
    tokenInfo,
    verify,
    /** CloudEngine callback only: validates its persisted redirect/requested scope binding; no public state/code exchange shortcut. */
    exchange: async (ctx: ExchangeContext) => {
      if (ctx.redirectUri !== redirectUri || ctx.verifier !== undefined || !ctx.requestedScopes.includes('openid') || ctx.requestedScopes.some(s => !ceiling.includes(s))) throw new CloudError('forbidden');
      return token(ctx, { grant_type: 'authorization_code', code: honorAuthText(ctx.code), redirect_uri: redirectUri }, ctx.requestedScopes);
    },
    refresh: async (ctx: CloudContext) => {
      if (ctx.credential.kind !== 'oauth2' || !ctx.credential.scopes.includes('openid')) throw new CloudError('forbidden');
      // Validate account binding before sending an old refresh secret anywhere.
      const meta = honorAuthObject(ctx.credential.providerData);
      if (meta.v !== 1 || meta.appId !== appId || meta.subject !== ctx.target.providerUserId) throw new CloudError('forbidden');
      return token(ctx, { grant_type: 'refresh_token', refresh_token: honorAuthText(ctx.credential.refreshToken) }, ctx.credential.scopes, ctx.credential);
    },
    /** Privileged host operation: revokes HONOR's AT/RT pair. Also disconnect the local CloudEngine account, even if remote revocation fails. */
    revoke: async (ctx: CloudContext): Promise<CloudResponse<Readonly<Record<string, never>>>> => {
      binding(ctx);if (ctx.credential.kind !== 'oauth2') throw new CloudError('forbidden');
      await verify(ctx);
      const result = await post(ctx, '/oauth2/v3/revoke', { token: honorAuthText(ctx.credential.accessToken) });
      if (Object.keys(honorAuthObject(result.data)).length) throw new CloudError('protocol');
      const access = honorAuthText(ctx.credential.accessToken), digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(access)))].map(b => b.toString(16).padStart(2, '0')).join('');
      const cached = cache.get(digest);if (cached) cached.expiresAtMs = 0;
      return result as unknown as CloudResponse<Readonly<Record<string, never>>>;
    },
  });
}
export type HonorOAuth = ReturnType<typeof createHonorOAuth>;
