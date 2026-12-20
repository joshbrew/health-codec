import { CloudError } from '../../../cloud/helpers.js';
import type { CloudContext, CloudProvider, CloudRatePolicy, CloudTypedProvider, Json } from '../../../cloud/types.js';
import { createHonorClient, honorHealthOrigins, honorSampleScopes, honorStatisticScopes, honorHealthScopes, honorSportTypes } from './client.js';
import type { HonorClientOptions, HonorSampleType, HonorStatisticType, HonorHealthType, HonorSportType } from './client.js';
import type { HonorResult, HonorSampleData, HonorStatisticData, HonorHealthData, HonorSportData } from './models.js';
import { createHonorOAuth, honorAccountOrigin, honorAuthInteger as integer, honorAuthText as text, honorAuthObject as object, honorReadScopes } from './auth.js';
import type { HonorOAuthOptions } from './auth.js';
type FeedBase = {
  readonly metric: string;
  /** Explicit app/account grant floor; calendar/first-authorization eligibility is not guessed. Overrides provider floor. */
  readonly historyStartMs?: number;
  /** Extra required grants, e.g. authorized workout location/HR. Never expands the configured OAuth ceiling. */
  readonly additionalScopes?: readonly string[];
};
export type HonorFeed = FeedBase & (
  | { readonly kind: 'samples'; readonly dataType: HonorSampleType }
  | { readonly kind: 'statistics'; readonly dataTypes: readonly HonorStatisticType[] }
  | { readonly kind: 'health-records'; readonly dataTypes: readonly HonorHealthType[] }
  | { readonly kind: 'sport-records'; readonly dataTypes: readonly HonorSportType[] }
);
export type HonorFeedResult<F extends HonorFeed> = HonorResult<F['kind'] extends 'samples' ? HonorSampleData : F['kind'] extends 'statistics' ? HonorStatisticData : F['kind'] extends 'health-records' ? HonorHealthData : HonorSportData>;
export interface HonorProviderOptions<Feeds extends readonly HonorFeed[] = readonly HonorFeed[]> extends HonorOAuthOptions, HonorClientOptions {
  readonly feeds: Feeds;
  readonly historyStartMs: number;
  /** Default one day; 1 ms to seven days. Preserve vendor daily calendar semantics; arbitrary splitting is not claimed to guarantee full per-record coverage. */
  readonly windowMs?: number;
  /** Default one query window. Re-query overlap captures late/corrected native snapshots; no deletion or sample dedup inference. */
  readonly overlapMs?: number;
  /** Host safety policy, not a published vendor quota; default fifteen minutes. */
  readonly minimumSyncIntervalMs?: number;
  readonly maxPagesPerCycle?: number;
  /** Explicit host-approved request budget; provider quota was not established by the public docs. Existing engine honors HTTP 429/Retry-After. */
  readonly rate: CloudRatePolicy;
}
type Outputs<Feeds extends readonly HonorFeed[]> = { [F in Feeds[number] as F['metric']]: HonorFeedResult<F> };
interface Cursor {
  readonly v: 1; readonly tag: string; readonly account: string; readonly owner: string; readonly user: string; readonly subject: string; readonly metric: string;
  readonly anchor: number; readonly next: number; readonly pages: number; readonly done: boolean;
}
const day = 86400000;
const digest = async (v: unknown) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(v))))].map(b => b.toString(16).padStart(2, '0')).join('');
/** Native query snapshots on the canonical CloudEngine: one bounded read/page, original vendor JSON in record.data, durable owner-bound cursor. No new archive format, timer or backend. */
export function createHonorProvider<const Feeds extends readonly HonorFeed[]>(options: HonorProviderOptions<Feeds>): CloudTypedProvider<Outputs<Feeds>> {
  const oauth = createHonorOAuth(options), environment = options.environment ?? 'production', floor = integer(options.historyStartMs), window = integer(options.windowMs ?? day, 1, 7 * day), overlap = integer(options.overlapMs ?? window, 1, 180 * day), interval = integer(options.minimumSyncIntervalMs ?? 900000, 1000, 7 * day), maxPages = integer(options.maxPagesPerCycle ?? 10000, 1, 100000);
  if (!Object.hasOwn(honorHealthOrigins, environment) || !Array.isArray(options.feeds) || !options.feeds.length || options.feeds.length > 64 || !options.rate) throw new CloudError('invalid-input');
  const appId = text(options.appId, 256), secretId = text(options.secretId, 4096), maxEntries = options.maxEntries;
  // Snapshot all host configuration, including rate/feed arrays, before returning.
  const rate = structuredClone(options.rate), feeds = new Map<string, { feed: HonorFeed; scopes: readonly string[]; floor: number }>();
  for (const original of options.feeds as readonly HonorFeed[]) {
    const f = structuredClone(original), metric = text(f.metric, 128);
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._:@-]*$/.test(metric) || ['__proto__', 'constructor', 'prototype'].includes(metric) || feeds.has(metric)) throw new CloudError('invalid-input');
    let required: readonly string[];
    if (f.kind === 'samples') {
      if (!Object.hasOwn(honorSampleScopes, f.dataType)) throw new CloudError('invalid-input');required = [honorSampleScopes[f.dataType]];
    } else {
      const allowed: Readonly<Record<string, string>> = f.kind === 'statistics' ? honorStatisticScopes : f.kind === 'health-records' ? honorHealthScopes : f.kind === 'sport-records' ? Object.fromEntries(honorSportTypes.map(t => [t, 'https://www.hihonor.com/healthkit/activityrecord.read'])) : {};
      if (!Array.isArray(f.dataTypes) || !f.dataTypes.length || f.dataTypes.length > Object.keys(allowed).length || new Set(f.dataTypes).size !== f.dataTypes.length || f.dataTypes.some(t => !Object.hasOwn(allowed, t))) throw new CloudError('invalid-input');required = f.dataTypes.map(t => allowed[t]);
    }
    const grants = honorReadScopes([...required, ...(f.additionalScopes ?? [])]);
    if (grants.some(s => !oauth.config.scopes.includes(s))) throw new CloudError('forbidden');
    feeds.set(metric, { feed: f, scopes: grants, floor: integer(f.historyStartMs ?? floor) });
  }
  const clientOptions = Object.freeze({ appId, secretId, environment, ...(maxEntries === undefined ? {} : { maxEntries }) });
  // Validate the selected native client without context IO/key import. Each job owns its own context/client.
  createHonorClient(() => { throw new CloudError('closed'); }, clientOptions);
  const tag = digest({ appId, environment, floor, window, overlap, feeds: [...feeds] });
  const provider: CloudProvider = {
    id: 'honor', environment, origins: [honorHealthOrigins[environment], honorAccountOrigin], authKinds: ['oauth2'], oauth: oauth.config,
    metrics: Object.fromEntries([...feeds].map(([metric, f]) => [metric, { scopes: f.scopes, minIntervalMs: interval }])), rate, maxConcurrency: 2,
    verify: oauth.verify, exchangeCode: oauth.exchange, refresh: oauth.refresh,
    async fetchPage(ctx) {
      const item = feeds.get(ctx.metric), fingerprint = await tag, subject = text(ctx.target.providerUserId, 2048);
      if (ctx.signal.aborted) throw new CloudError('closed');
      if (ctx.target.providerId !== 'honor' || ctx.target.environment !== environment || ctx.credential.kind !== 'oauth2' || !item || item.scopes.some(s => !ctx.credential.scopes.includes(s)) || ctx.notification) throw new CloudError('forbidden');
      const now = integer(ctx.nowMs, item.floor + 2), bound = { v: 1 as const, tag: fingerprint, account: ctx.target.id, owner: ctx.target.ownerId, user: ctx.target.targetUserId, subject, metric: ctx.metric };
      let cursor: Cursor;
      if (ctx.cursor === null) cursor = { ...bound, anchor: now - 1, next: item.floor, pages: 0, done: false };
      else {
        const raw = object(ctx.cursor);
        if (Object.keys(raw).length !== 11 || Object.entries(bound).some(([k, v]) => raw[k] !== v) || typeof raw.done !== 'boolean') throw new CloudError('protocol');
        const anchor = integer(raw.anchor, item.floor + 1, now - 1), next = integer(raw.next, item.floor, anchor), pages = integer(raw.pages, 1, maxPages);
        if (raw.done !== (next === anchor)) throw new CloudError('protocol');
        cursor = { ...bound, anchor, next, pages, done: raw.done };
        if (cursor.done) {
          // Align overlap to the original host grid so completed interval IDs remain stable across polling cycles.
          const start = Math.max(item.floor, item.floor + Math.floor((cursor.anchor - overlap - item.floor) / window) * window);
          cursor = { ...bound, anchor: now - 1, next: start, pages: 0, done: false };
        }
      }
      if (cursor.pages >= maxPages) throw new CloudError('capacity');
      const fromMs = cursor.next, toMs = Math.min(fromMs + window, cursor.anchor), client = createHonorClient(() => ctx, clientOptions);
      let response;
      try {
        const q = { fromMs, toMs, signal: ctx.signal }, f = item.feed;
        response = f.kind === 'samples' ? await client.sampleSets({ ...q, dataTypes: [f.dataType] }) : f.kind === 'statistics' ? await client.statistics({ ...q, dataTypes: f.dataTypes }) : f.kind === 'health-records' ? await client.healthRecords({ ...q, dataTypes: f.dataTypes }) : await client.sportRecords({ ...q, dataTypes: f.dataTypes });
      } catch (e) {
        // The shared engine refreshes once on unauthorized. Native read tools retain their canonical public 10012 mapping.
        if (e instanceof CloudError && e.code === 'reauthorization-required') throw new CloudError('unauthorized');throw e;
      }
      if (ctx.signal.aborted) throw new CloudError('closed');
      const body = response.data as unknown as Json;
      // No synthetic per-sample IDs, row reshaping, completeness claim or delete inference. A successful empty/denied-by-category native body stays a snapshot too.
      return { records: [{ id: 'query:' + await digest([fingerprint, bound.account, bound.owner, bound.user, subject, ctx.metric, fromMs, toMs]), revision: await digest(body), observedTimeMs: now, data: body }],
        cursor: { ...bound, anchor: cursor.anchor, next: toMs, pages: cursor.pages + 1, done: toMs === cursor.anchor } as unknown as Json, hasMore: toMs !== cursor.anchor };
    },
  };
  return Object.freeze(provider) as CloudTypedProvider<Outputs<Feeds>>;
}
