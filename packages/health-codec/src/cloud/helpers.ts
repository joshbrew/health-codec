import type { CloudCredential, CloudPage, CloudTarget, Json, CloudRatePolicy, CloudOAuthConfig, OAuthTransaction } from './types.js';

export type CloudErrorCode = 'invalid-input' | 'forbidden' | 'unauthorized' | 'reauthorization-required' | 'rate-limited' | 'transient' | 'provider-error' | 'protocol' | 'deadline' | 'closed' | 'stale' | 'capacity' | 'store';
const errorCodes = new Set(['invalid-input', 'forbidden', 'unauthorized', 'reauthorization-required', 'rate-limited', 'transient', 'provider-error', 'protocol', 'deadline', 'closed', 'stale', 'capacity', 'store']);
/** Public errors deliberately exclude provider messages, tokens, URLs and payloads. */
export class CloudError extends Error {
  readonly code: CloudErrorCode;
  readonly retryAtMs?: number;
  readonly upstreamStatus?: number;
  constructor(code: CloudErrorCode, retryAtMs?: number, upstreamStatus?: number) {
    const safe = (errorCodes.has(code) ? code : 'provider-error') as CloudErrorCode;
    super(`Cloud operation failed: ${safe}`); this.name = 'CloudError'; this.code = safe;
    if (Number.isSafeInteger(retryAtMs) && retryAtMs! >= 0) this.retryAtMs = retryAtMs;
    if (Number.isSafeInteger(upstreamStatus) && upstreamStatus! >= 0 && upstreamStatus! <= 1000000) this.upstreamStatus = upstreamStatus;
  }
}
export function id(value: string) { if (typeof value !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._:@-]{0,127}$/.test(value)) throw new CloudError('invalid-input'); return value; }
export function text(value: string, max = 4096) { if (typeof value !== 'string' || !value.length || value.length > max || value.includes('\0')) throw new CloudError('invalid-input'); return value; }
export function integer(value: number, min: number, max: number) { if (!Number.isSafeInteger(value) || value < min || value > max) throw new CloudError('invalid-input'); return value; }
export const time = (value: number) => integer(value, 0, Number.MAX_SAFE_INTEGER - 31536000000);
export function scopes(values: readonly string[]) { if (!Array.isArray(values) || values.length > 128) throw new CloudError('invalid-input'); return Object.freeze([...new Set(values.map(value => text(value, 256)))]); }
export function target(value: CloudTarget): CloudTarget {
  if (!['sandbox', 'production'].includes(value.environment)) throw new CloudError('invalid-input');
  return Object.freeze({ id: id(value.id), providerId: id(value.providerId), ownerId: id(value.ownerId), targetUserId: id(value.targetUserId), environment: value.environment, ...(value.providerUserId === undefined ? {} : { providerUserId: text(value.providerUserId, 512) }) });
}
export function credential(value: CloudCredential): CloudCredential {
  if (!value || !['oauth2', 'api-key', 'organization-key', 'personal-token'].includes(value.kind)) throw new CloudError('invalid-input');
  if (value.expiresAtMs !== undefined) time(value.expiresAtMs);
  return Object.freeze({ kind: value.kind, accessToken: text(value.accessToken, 16384), ...(value.refreshToken === undefined ? {} : { refreshToken: text(value.refreshToken, 16384) }), ...(value.expiresAtMs === undefined ? {} : { expiresAtMs: value.expiresAtMs }), scopes: scopes(value.scopes), ...(value.providerData === undefined ? {} : { providerData: json(value.providerData, 16384) }) });
}
/** Linear lexical pass; strings/ordinary JSON numbers remain unchanged. No eval or bigint JSON output. */
export function parseCloudJson(source: string, numericMode: 'json' | 'lossless-integers' = 'json'): unknown {
  if (!['json', 'lossless-integers'].includes(numericMode)) throw new CloudError('invalid-input');
  if (numericMode === 'json') return JSON.parse(source);
  const pieces: string[] = []; let index = 0, previous = 0;
  while (index < source.length) {
    const char = source[index];
    if (char === '"') { index++; while (index < source.length) { const next = source[index++]; if (next === '\\') index++; else if (next === '"') break; } continue; }
    if (char === '-' || char >= '0' && char <= '9') {
      const start = index;
      while (index < source.length && /[0-9eE.+-]/.test(source[index])) index++;
      const token = source.slice(start, index);
      if (/^-?(0|[1-9][0-9]*)$/.test(token) && !Number.isSafeInteger(Number(token))) {
        if (token.length > 128) throw new CloudError('protocol');
        pieces.push(source.slice(previous, start), JSON.stringify(token)); previous = index;
      }
      continue;
    }
    index++;
  }
  pieces.push(source.slice(previous)); return JSON.parse(pieces.join(''));
}
/** Strict, finite JSON only. Bounded traversal before serialization; no toJSON/getter execution. */
export function json(value: unknown, maxBytes = 1048576): Json {
  let count = 0, characters = 0;
  const visit = (input: unknown, depth: number): Json => {
    if (++count > 65536 || depth > 32) throw new CloudError('protocol');
    if (input === null || typeof input === 'boolean') return input;
    if (typeof input === 'number' && Number.isFinite(input)) return input;
    if (typeof input === 'string') { characters += input.length; if (characters > maxBytes) throw new CloudError('protocol'); return input; }
    if (!input || typeof input !== 'object') throw new CloudError('protocol');
    if (Array.isArray(input)) {
      if (input.length > 65536) throw new CloudError('protocol');
      const out: Json[] = [];
      for (let index = 0; index < input.length; index++) { const field = Object.getOwnPropertyDescriptor(input, String(index)); if (!field || !('value' in field)) throw new CloudError('protocol'); out.push(visit(field.value, depth + 1)); }
      return out;
    }
    if (![Object.prototype, null].includes(Object.getPrototypeOf(input))) throw new CloudError('protocol');
    const out: Record<string, Json> = Object.create(null);
    for (const key of Object.keys(input)) {
      const field = Object.getOwnPropertyDescriptor(input, key)!;
      if (!('value' in field)) throw new CloudError('protocol');
      characters += key.length; if (characters > maxBytes) throw new CloudError('protocol');
      out[key] = visit(field.value, depth + 1);
    }
    return out;
  };
  const result = visit(value, 0);
  if (new TextEncoder().encode(JSON.stringify(result)).length > maxBytes) throw new CloudError('protocol');
  return result;
}
export function page(value: CloudPage, maxRecords: number, bytes: number): CloudPage {
  if (!value || !Array.isArray(value.records) || value.records.length > maxRecords || typeof value.hasMore !== 'boolean') throw new CloudError('protocol');
  const records = value.records.map(record => {
    text(record.id, 512); if (record.revision !== undefined) text(record.revision, 512);
    if (record.deleted !== undefined && typeof record.deleted !== 'boolean') throw new CloudError('protocol');
    if (record.observedTimeMs !== undefined) time(record.observedTimeMs);
    if (!record.deleted && record.data === undefined) throw new CloudError('protocol');
    return { id: record.id, ...(record.revision === undefined ? {} : { revision: record.revision }), ...(record.deleted === undefined ? {} : { deleted: record.deleted }), ...(record.observedTimeMs === undefined ? {} : { observedTimeMs: record.observedTimeMs }), ...(record.data === undefined ? {} : { data: json(record.data, bytes) }) };
  });
  if (new Set(records.map(record => record.id)).size !== records.length) throw new CloudError('protocol');
  const result = { records, cursor: json(value.cursor, 16384), hasMore: value.hasMore };
  json(result, bytes); return result;
}
export function ratePolicy(value: CloudRatePolicy): CloudRatePolicy {
  const windows = (values: readonly { limit: number; windowMs: number }[]) => {
    if (!Array.isArray(values) || values.length > 8) throw new CloudError('invalid-input');
    const out = values.map(v => Object.freeze({ limit: integer(v.limit, 1, 1000000), windowMs: integer(v.windowMs, 100, 2678400000) }));
    if (new Set(out.map(v => v.windowMs)).size !== out.length) throw new CloudError('invalid-input');
    return Object.freeze(out);
  };
  const app = windows(value.app); if (!app.length) throw new CloudError('invalid-input');
  if (value.resetAfterHeader !== undefined && (typeof value.resetAfterHeader !== 'string' || !/^(?:x-)?ratelimit-[a-z-]{1,96}$/i.test(value.resetAfterHeader))) throw new CloudError('invalid-input');
  if (value.resetAfterHeaderFormat !== undefined && (!value.resetAfterHeader || !['seconds','polar-pairs'].includes(value.resetAfterHeaderFormat))) throw new CloudError('invalid-input');
  return Object.freeze({ app, account: windows(value.account ?? []), minRequestSpacingMs: integer(value.minRequestSpacingMs ?? 0, 0, 86400000), ...(value.resetAfterHeader ? { resetAfterHeader: value.resetAfterHeader.toLowerCase() } : {}), ...(value.resetAfterHeaderFormat ? { resetAfterHeaderFormat: value.resetAfterHeaderFormat } : {}) });
}
export function allowedUrl(input: string, allowHttpLoopback = false): URL {
  let url: URL; try { url = new URL(input); } catch { throw new CloudError('invalid-input'); }
  if (url.username || url.password || url.hash || url.protocol !== 'https:' && !(allowHttpLoopback && url.protocol === 'http:' && ['127.0.0.1', '[::1]'].includes(url.hostname))) throw new CloudError('invalid-input');
  return url;
}
export function abortable<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const abort = () => { signal.removeEventListener('abort', abort); reject(new CloudError('closed')); };
    if (signal.aborted) { void promise.catch(() => {}); abort(); return; }
    signal.addEventListener('abort', abort, { once: true });
    promise.then(value => { signal.removeEventListener('abort', abort); resolve(value); }, error => { signal.removeEventListener('abort', abort); reject(error); });
  });
}
export function retryAfterMs(value: string | null, nowMs: number): number | undefined {
  if (!value || value.length > 128) return;
  if (/^\d+$/.test(value.trim())) { const seconds = Number(value); if (!Number.isSafeInteger(seconds) || seconds > 31536000) return; return nowMs + seconds * 1000; }
  const parsed = Date.parse(value); return Number.isFinite(parsed) ? Math.max(nowMs, parsed) : undefined;
}
export function randomToken(bytes = 32): string {
  const data = crypto.getRandomValues(new Uint8Array(bytes));
  let binary = ''; for (const byte of data) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export async function pkceChallenge(verifier: string): Promise<string> {
  if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)) throw new CloudError('invalid-input');
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  let binary = ''; for (const byte of digest) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export async function oauthAuthorization(config: CloudOAuthConfig, binding: CloudTarget, principalId: string, nowMs: number, allowHttpLoopback: boolean): Promise<{ url: string; transaction: OAuthTransaction }> {
  const url = allowedUrl(config.authorizationUrl, allowHttpLoopback), redirect = allowedUrl(config.redirectUri, true);
  if (url.search || redirect.hash) throw new CloudError('invalid-input');
  const requested = scopes(config.scopes), state = randomToken(), verifier = config.pkce === undefined || config.pkce === 'S256' ? randomToken() : undefined;
  if (!verifier && (!config.pkce || typeof config.pkce !== 'object' || !config.pkce.unsupportedReason.trim())) throw new CloudError('invalid-input');
  if (config.scopeSeparator !== undefined && ![' ', ','].includes(config.scopeSeparator)) throw new CloudError('invalid-input');
  if (config.omitScopeParameter !== undefined && typeof config.omitScopeParameter !== 'boolean') throw new CloudError('invalid-input');
  const extra = Object.entries(config.authorizationParameters ?? {}); if (extra.length > 16) throw new CloudError('invalid-input');
  for (const [key, value] of extra) { if (['response_type','client_id','redirect_uri','state','scope','code_challenge','code_challenge_method','code_verifier'].includes(key)) throw new CloudError('invalid-input'); url.searchParams.set(text(key, 128), text(value, 512)); }
  url.searchParams.set('response_type', 'code'); url.searchParams.set('client_id', text(config.clientId)); url.searchParams.set('redirect_uri', redirect.href); url.searchParams.set('state', state);
  if (!config.omitScopeParameter) url.searchParams.set('scope', requested.join(config.scopeSeparator ?? ' '));
  if (verifier) { url.searchParams.set('code_challenge_method', 'S256'); url.searchParams.set('code_challenge', await pkceChallenge(verifier)); }
  return { url: url.href, transaction: { state, target: binding, principalId: id(principalId), verifier, redirectUri: redirect.href, clientId: config.clientId, scopes: requested, expiresAtMs: time(nowMs) + 600000 } };
}
/** The provider supplies the exact signed message; signature format and freshness remain provider-specific. */
export async function verifyHmacSha256(secret: Uint8Array, message: Uint8Array, hexSignature: string): Promise<boolean> {
  if (!(secret instanceof Uint8Array) || !secret.length || secret.length > 16384 || !(message instanceof Uint8Array) || message.length > 1048576 || !/^[a-fA-F0-9]{64}$/.test(hexSignature)) return false;
  const key = await crypto.subtle.importKey('raw', new Uint8Array(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const signature = Uint8Array.from(hexSignature.match(/../g)!, hex => parseInt(hex, 16));
  return crypto.subtle.verify('HMAC', key, signature, new Uint8Array(message));
}
