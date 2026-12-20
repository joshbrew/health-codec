import { CloudError } from '../../../cloud/helpers.js';
import type {
  CloudContext,
  CloudProvider,
  CloudProviderRecord,
  CloudCredential,
  Json,
} from '../../../cloud/types.js';
import {
  createUltrahumanPersonalClient,
  createUltrahumanOAuthClient,
  createUltrahumanOAuth,
  ultrahumanDate,
  ultrahumanOrigin,
  uhInteger,
  uhText,
} from './client.js';
import type { UltrahumanOAuthScope } from './client.js';
const day = 86400000;
const shift = (date: string, days: number) =>
  new Date(Date.parse(date + 'T00:00:00Z') + days * day).toISOString().slice(0, 10);
/** Convert an instant to a caller-selected IANA calendar. This does not assign UTC acquisition times to source records. */
export function ultrahumanCalendarDate(timeZone: string, nowMs: number) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(uhInteger(nowMs));
  return ultrahumanDate(
    ['year', 'month', 'day'].map((k) => parts.find((p) => p.type === k)!.value).join('-'),
  );
}
export interface UltrahumanProviderOptions {
  readonly id?: string;
  readonly authentication:
    | { readonly kind: 'personal-token'; readonly targetEmail?: string }
    | {
        readonly kind: 'oauth2';
        readonly clientId: string;
        readonly clientSecret: string;
        readonly redirectUri: string;
        readonly scopes: readonly UltrahumanOAuthScope[];
      };
  /** Public personal routes have no identity endpoint and OAuth user_info has no public field contract. This trusted host hook must verify credential-to-consenting-subject binding; never just echo target.providerUserId. */
  readonly verifyIdentity: (context: CloudContext) => Promise<string>;
  /** Required per-account calendar policy, e.g. now=>ultrahumanCalendarDate(knownUserTimeZone,now.nowMs). Upstream uses the user's latest timezone. */
  readonly calendarDate: (context: CloudContext) => string;
  readonly historyStartDate?: string;
  readonly overlapDays?: number;
  readonly minimumSyncIntervalMs?: number;
  readonly maxDaysPerCycle?: number;
}
interface Cursor {
  v: 1;
  subject: string;
  mode: string;
  floor: string;
  next: string;
  end: string;
  done: boolean;
}
/** Scheduled bounded daily snapshots through the existing owner-authorized encrypted engine. Other personal routes are explicit reads, not fabricated complete archives. */
export function createUltrahumanProvider(options: UltrahumanProviderOptions): CloudProvider {
  const id = uhText(options.id ?? 'ultrahuman', 128),
    mode = options.authentication?.kind,
    overlap = uhInteger(options.overlapDays ?? 7, 1, 90),
    interval = uhInteger(options.minimumSyncIntervalMs ?? 900000, 60000, 7 * day),
    maxDays = uhInteger(options.maxDaysPerCycle ?? 3660, 1, 36600);
  if (
    !['personal-token', 'oauth2'].includes(mode) ||
    typeof options.verifyIdentity !== 'function' ||
    typeof options.calendarDate !== 'function' ||
    !/^[a-zA-Z0-9][a-zA-Z0-9._:@-]*$/.test(id)
  )
    throw new CloudError('invalid-input');
  const floor = options.historyStartDate === undefined ? undefined : ultrahumanDate(options.historyStartDate);
  const auth = { ...options.authentication };
  if (auth.kind === 'oauth2') auth.scopes = Object.freeze([...auth.scopes]);
  const client = (ctx: CloudContext) =>
    mode === 'personal-token'
      ? createUltrahumanPersonalClient({
          request: ctx.request,
          token: ctx.credential.accessToken,
          targetEmail: auth.kind === 'personal-token' ? auth.targetEmail : undefined,
        })
      : createUltrahumanOAuthClient({
          request: ctx.request,
          accessToken: ctx.credential.accessToken,
          scopes: ctx.credential.scopes as UltrahumanOAuthScope[],
        });
  const validate = (ctx: CloudContext) => {
    if (ctx.credential.kind !== mode) throw new CloudError('forbidden');
    return uhText(ctx.target.providerUserId, 256);
  };
  const provider: { -readonly [K in keyof CloudProvider]: CloudProvider[K] } = {
    id,
    environment: 'production',
    origins: [ultrahumanOrigin],
    authKinds: [mode],
    metrics: {
      daily: {
        scopes: [],
        ...(mode === 'oauth2' ? { anyScopes: ['ring_data', 'cgm_data'] } : {}),
        minIntervalMs: interval,
      },
    },
    // Conservative host budgets; the public daily endpoint does not publish a quota. The PPG page separately documents 200/minute.
    rate: {
      app: [{ limit: 60, windowMs: 60000 }],
      account: [{ limit: 30, windowMs: 60000 }],
      minRequestSpacingMs: 1000,
    },
    maxConcurrency: 2,
    async verify(ctx) {
      if (ctx.credential.kind !== mode) throw new CloudError('forbidden');
      const subject = uhText(await options.verifyIdentity(ctx), 256);
      if (ctx.target.providerUserId !== undefined && subject !== ctx.target.providerUserId)
        throw new CloudError('forbidden');
      const date = ultrahumanDate(options.calendarDate(ctx)),
        c = client(ctx);
      if ('daily' in c) await c.daily({ date });
      else await c.metrics({ date });
      return { providerUserId: subject, scopes: mode === 'personal-token' ? [] : [...ctx.credential.scopes] };
    },
    async fetchPage(ctx) {
      if (ctx.metric !== 'daily') throw new CloudError('invalid-input');
      const subject = validate(ctx),
        today = ultrahumanDate(options.calendarDate(ctx)),
        min = floor ?? shift(today, -overlap + 1);
      if (min > today) throw new CloudError('invalid-input');
      let cursor: Cursor;
      if (ctx.cursor === null)
        cursor = { v: 1, subject, mode, floor: min, next: min, end: today, done: false };
      else {
        const c = ctx.cursor as unknown as Cursor;
        if (!c || c.v !== 1 || c.subject !== subject || c.mode !== mode || typeof c.done !== 'boolean')
          throw new CloudError('invalid-input');
        for (const d of [c.floor, c.next, c.end]) ultrahumanDate(d);
        if (
          (floor !== undefined && c.floor !== floor) ||
          c.end > today ||
          c.next < c.floor ||
          (!c.done && c.next > c.end) ||
          (c.done && c.next !== shift(c.end, 1))
        )
          throw new CloudError('invalid-input');
        cursor = { ...c };
        if (cursor.done) {
          const from = shift(cursor.end, -overlap + 1);
          cursor = { ...cursor, next: from < cursor.floor ? cursor.floor : from, end: today, done: false };
        }
      }
      if ((Date.parse(cursor.end) - Date.parse(cursor.next)) / day + 1 > maxDays)
        throw new CloudError('capacity');
      const c = client(ctx),
        raw = 'daily' in c ? await c.daily({ date: cursor.next }) : await c.metrics({ date: cursor.next });
      const revision = Array.from(
        new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(raw)))),
        (x) => x.toString(16).padStart(2, '0'),
      ).join('');
      const record: CloudProviderRecord = {
        id: cursor.next,
        revision,
        data: {
          calendarDate: cursor.next,
          clock: 'upstream-user-latest-timezone',
          raw: raw as unknown as Json,
        },
      };
      cursor.next = shift(cursor.next, 1);
      cursor.done = cursor.next > cursor.end;
      return { records: [record], cursor: cursor as unknown as Json, hasMore: !cursor.done };
    },
  };
  if (auth.kind === 'oauth2') {
    // The public contract documents confidential authorization-code + refresh, but no PKCE fields. No speculative public-client flow or retry downgrade.
    provider.oauth = {
      authorizationUrl: 'https://auth.ultrahuman.com/authorise',
      clientId: uhText(auth.clientId),
      redirectUri: auth.redirectUri,
      scopes: auth.scopes,
      pkce: {
        unsupportedReason:
          'Published Ultrahuman confidential OAuth contract has no PKCE parameters; live PKCE support is unverified.',
      },
    };
    const credential = (
      ctx: { nowMs: number },
      v: Awaited<ReturnType<ReturnType<typeof createUltrahumanOAuth>['exchange']>>,
    ): CloudCredential => {
      const expiresAtMs = ctx.nowMs + v.expiresInSeconds * 1000;
      if (!Number.isSafeInteger(expiresAtMs)) throw new CloudError('protocol');
      return {
        kind: 'oauth2',
        accessToken: v.accessToken,
        refreshToken: v.refreshToken,
        scopes: v.scopes,
        expiresAtMs,
      };
    };
    provider.exchangeCode = async (ctx) => {
      if (ctx.redirectUri !== auth.redirectUri) throw new CloudError('forbidden');
      const token = await createUltrahumanOAuth({
        request: ctx.request,
        clientId: auth.clientId,
        clientSecret: auth.clientSecret,
      }).exchange({ code: ctx.code, redirectUri: ctx.redirectUri });
      if (token.scopes.some((s) => !ctx.requestedScopes.includes(s))) throw new CloudError('forbidden');
      return credential(ctx, token);
    };
    provider.refresh = async (ctx) => {
      validate(ctx);
      if (!ctx.credential.refreshToken) throw new CloudError('reauthorization-required');
      const token = await createUltrahumanOAuth({
        request: ctx.request,
        clientId: auth.clientId,
        clientSecret: auth.clientSecret,
      }).refresh({
        refreshToken: ctx.credential.refreshToken,
        scopes: ctx.credential.scopes as UltrahumanOAuthScope[],
      });
      if (token.scopes.some((s) => !ctx.credential.scopes.includes(s))) throw new CloudError('forbidden');
      return credential(ctx, token);
    };
  }
  return Object.freeze(provider);
}
