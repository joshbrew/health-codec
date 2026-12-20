import { CloudError } from '../../../cloud/helpers.js';
import { ratePolicy, json } from './validation.js';
import type { CloudContext, CloudCredential, CloudProvider, CloudPage, CloudRatePolicy, Json } from '../../../cloud/types.js';
import { airthingsCloudOrigins, fields, object, text, int, array, sha } from './common.js';
import type { AirthingsCloudMode, AirthingsCloudClientOptions } from './common.js';
import { createAirthingsAuth, airthingsCloudScopes } from './auth.js';
import type { AirthingsClientCredentials } from './auth.js';
export interface AirthingsCloudProviderBase {
    readonly accountId: string;
    readonly clientCredentials?: AirthingsClientCredentials;
    /** Default fifteen minutes. This is host policy,not the device sampling rate. */
    readonly minimumSyncIntervalMs?: number;
    /**1..1000,default100;one upstream page per engine job. */
    readonly maxPagesPerCycle?: number;
    /** May only tighten the documented app quota. Multi-process hosts must share their durable store. */
    readonly rate?: CloudRatePolicy;
}
export interface AirthingsConsumerProviderOptions extends AirthingsCloudProviderBase {
    readonly serialNumbers: readonly string[];
    readonly unit?: 'metric' | 'imperial';
}
export const airthingsBusinessHistoryCollections = Object.freeze(['samples', 'hourlyRadon', 'mold', 'virusRisk', 'occupancy', 'ventilation', 'battery'] as const);
export interface AirthingsBusinessFeed {
    readonly metric: string;
    readonly serialNumber: string;
    readonly collection: 'latestSamples' | typeof airthingsBusinessHistoryCollections[number];
    /** Required for historical feeds;UTC epoch milliseconds,including0. */
    readonly historyStartMs?: number;
    readonly windowMs?: number;
    readonly overlapMs?: number;
}
export interface AirthingsBusinessProviderOptions extends AirthingsCloudProviderBase {
    readonly feeds: readonly AirthingsBusinessFeed[];
}
type NativeClient = Readonly<Record<string, (query?: any) => Promise<any>>>;
interface Cursor {
    readonly tag: string;
    readonly account: string;
    readonly owner: string;
    readonly user: string;
    readonly subject: string;
    readonly metric: string;
    readonly start: number;
    readonly end: number;
    readonly until: number;
    readonly page: number;
    readonly next: string | null;
    readonly done: boolean;
    readonly seen: readonly string[];
}
/** Shared checkpoint/quota logic only;native route tables remain in their selected entry. */
export function airthingsCloudProvider(mode: AirthingsCloudMode, input: AirthingsConsumerProviderOptions | AirthingsBusinessProviderOptions, clientFactory: (options: AirthingsCloudClientOptions) => object): CloudProvider {
    const o = fields(input, ['accountId', 'clientCredentials', 'minimumSyncIntervalMs', 'maxPagesPerCycle', 'rate', ...(mode === 'consumer' ? ['serialNumbers', 'unit'] : ['feeds'])]), accountId = text(o.accountId, 128), interval = int(o.minimumSyncIntervalMs ?? 900000, 60000, 31536000000), maxPages = int(o.maxPagesPerCycle ?? 100, 1, 1000), auth = o.clientCredentials === undefined ? undefined : createAirthingsAuth(mode, o.clientCredentials as AirthingsClientCredentials), scope = airthingsCloudScopes[mode], id = 'airthings-' + mode;
    const rate = ratePolicy(o.rate as CloudRatePolicy ?? { app: [{ limit: mode === 'consumer' ? 120 : 5000, windowMs: 3600000 }, ...(mode === 'business' ? [{ limit: 2000, windowMs: 300000 }] : [])], minRequestSpacingMs: 1000, ...(mode === 'consumer' ? { resetAfterHeader: 'x-ratelimit-retry-after' } : {}) });
    if (!rate.app.some(w => w.windowMs === 3600000 && w.limit <= (mode === 'consumer' ? 120 : 5000)))
        throw new CloudError('invalid-input');
    let serials: readonly string[] = [], unit: 'metric' | 'imperial' = 'metric';
    const feeds = new Map<string, Required<AirthingsBusinessFeed>>();
    if (mode === 'consumer') {
        serials = Object.freeze(array(o.serialNumbers, 50).map(v => text(v, 128)));
        if (!serials.length || new Set(serials).size !== serials.length)
            throw new CloudError('invalid-input');
        if (o.unit !== undefined && !['metric', 'imperial'].includes(o.unit as string))
            throw new CloudError('invalid-input');
        unit = (o.unit ?? 'metric') as typeof unit;
    }
    else
        for (const original of array(o.feeds, 64)) {
            const f = fields(original, ['metric', 'serialNumber', 'collection', 'historyStartMs', 'windowMs', 'overlapMs']), metric = text(f.metric, 128), collection = text(f.collection, 64);
            if (!/^[a-zA-Z0-9][a-zA-Z0-9._:@-]*$/.test(metric) || feeds.has(metric) || !['latestSamples', ...airthingsBusinessHistoryCollections].includes(collection as any))
                throw new CloudError('invalid-input');
            const history = collection !== 'latestSamples', start = history ? int(f.historyStartMs) : 0, window = int(f.windowMs ?? 86400000, 1000, 31 * 86400000), overlap = int(f.overlapMs ?? window, 0, 31 * 86400000);
            feeds.set(metric, { metric, serialNumber: text(f.serialNumber, 128), collection: collection as AirthingsBusinessFeed['collection'], historyStartMs: start, windowMs: window, overlapMs: overlap });
        }
    if (mode === 'business' && !feeds.size)
        throw new CloudError('invalid-input');
    const tag = sha({ id, accountId, serials, unit, feeds: [...feeds], clientId: o.clientCredentials === undefined ? null : (o.clientCredentials as AirthingsClientCredentials).clientId, maxPages });
    const ensure = (ctx: CloudContext) => { if (ctx.signal.aborted)
        throw new CloudError('closed'); if (ctx.target.providerId !== id || ctx.target.environment !== 'production' || ctx.credential.kind !== 'oauth2' || !ctx.credential.scopes.includes(scope) || ctx.target.providerUserId !== undefined && ctx.target.providerUserId !== accountId)
        throw new CloudError('forbidden'); };
    return Object.freeze({ id, environment: 'production', origins: [airthingsCloudOrigins[mode], airthingsCloudOrigins.accounts], authKinds: ['oauth2'], metrics: mode === 'consumer' ? { current: { scopes: [scope], minIntervalMs: interval } } : Object.fromEntries([...feeds].map(([metric]) => [metric, { scopes: [scope], minIntervalMs: interval }])), rate, maxConcurrency: 1,
        async verify(ctx: CloudContext) { ensure(ctx); const data = object(await (clientFactory({ request: ctx.request, accountId, accessToken: ctx.credential.accessToken })as NativeClient).accounts()); const rows = array(data.accounts); if (!rows.some(r => object(r).id === accountId))
            throw new CloudError('forbidden'); return { providerUserId: accountId, scopes: [scope] }; },
        ...(auth ? { refreshWithoutToken: true, refresh: async (ctx: CloudContext) => { ensure(ctx); return auth.renew(ctx); } } : {}),
        async fetchPage(ctx: CloudContext & {
            metric: string;
            cursor: Json | null;
        }): Promise<CloudPage> {
            ensure(ctx);
            if (ctx.target.providerUserId !== accountId || ctx.notification)
                throw new CloudError('forbidden');
            const feed = feeds.get(ctx.metric);
            if (mode === 'consumer' ? ctx.metric !== 'current' : !feed)
                throw new CloudError('invalid-input');
            const now = int(ctx.nowMs, 0, 8640000000000000), history = mode === 'business' && feed!.collection !== 'latestSamples', fingerprint = await tag, binding = { tag: fingerprint, account: ctx.target.id, owner: ctx.target.ownerId, user: ctx.target.targetUserId, subject: accountId, metric: ctx.metric };
            if (history && feed!.historyStartMs > now)
                throw new CloudError('invalid-input');
            let start = history ? feed!.historyStartMs : 0, end = history ? Math.min(start + feed!.windowMs, now) : 0, until = now, page = 1, next: string | null = null, seen: string[] = [];
            if (ctx.cursor !== null) {
                const raw = fields(ctx.cursor, ['tag', 'account', 'owner', 'user', 'subject', 'metric', 'start', 'end', 'until', 'page', 'next', 'done', 'seen']);
                if (Object.entries(binding).some(([k, v]) => raw[k] !== v) || typeof raw.done !== 'boolean' || raw.next !== null && typeof raw.next !== 'string')
                    throw new CloudError('protocol');
                const old = raw as unknown as Cursor;
                int(old.start);
                int(old.until, 0, now);
                int(old.end, old.start, old.until);
                int(old.page, 1, maxPages);
                array(old.seen, maxPages).forEach(v => text(v, 64));
                if (new Set(old.seen).size !== old.seen.length || history && (old.start < feed!.historyStartMs || old.end - old.start > feed!.windowMs) || !history && (old.start !== 0 || old.end !== 0) || old.done && old.next !== null)
                    throw new CloudError('protocol');
                if (old.done) {
                    if (history) {
                        start = Math.max(feed!.historyStartMs, old.end - feed!.overlapMs);
                        end = Math.min(start + feed!.windowMs, now);
                    }
                }
                else {
                    start = old.start;
                    end = old.end;
                    until = old.until;
                    page = old.page + 1;
                    next = old.next;
                    seen = [...old.seen];
                    if (history && (start < feed!.historyStartMs || end - start > feed!.windowMs) || page > maxPages)
                        throw new CloudError('capacity');
                }
            }
            const client = clientFactory({ request: ctx.request, accountId, accessToken: ctx.credential.accessToken })as NativeClient;
            let response: unknown, more = false, newNext: string | null = null;
            if (mode === 'consumer') {
                response = await client.sensors({ sn: serials, pageNumber: page, unit });
                const body = object(response), rows = array(body.results, 50);
                if (typeof body.hasNext !== 'boolean')
                    throw new CloudError('protocol');
                const ids = new Set();
                for (const r of rows) {
                    const v = object(r), serial = text(v.serialNumber, 128);
                    if (!serials.includes(serial) || ids.has(serial))
                        throw new CloudError('forbidden');
                    ids.add(serial);
                }
                more = body.hasNext;
                if (body.totalPages !== undefined && int(body.totalPages, 0, 10000) < page && rows.length || more && body.totalPages !== undefined && Number(body.totalPages) <= page)
                    throw new CloudError('protocol');
            }
            else if (!history) {
                response = await client.latestSamples({ serialNumber: feed!.serialNumber, measurementSystem: 'METRIC' });
                object(object(response).data);
            }
            else if (start >= end)
                return { records: [], cursor: { ...binding, start, end: Math.max(start, end), until: Math.max(start, until), page: 1, next: null, done: true, seen: [] } as unknown as Json, hasMore: false };
            else {
                response = await client[feed!.collection]({ serialNumber: feed!.serialNumber, start: new Date(start).toISOString(), end: new Date(end).toISOString(), pageSize: 5000, ...(next === null ? {} : { cursor: next }) });
                const body = object(response);
                if (feed!.collection === 'battery') {
                    if (body.id !== feed!.serialNumber)
                        throw new CloudError('forbidden');
                }
                else {
                    object(body.data);
                    if (typeof body.start !== 'string' || typeof body.end !== 'string' || !['METRIC', 'US'].includes(body.measurementSystem as string))
                        throw new CloudError('protocol');
                }
                if (body.cursor !== undefined && body.cursor !== null && body.cursor !== '') {
                    newNext = text(body.cursor, 2048);
                    const h = await sha(newNext);
                    if (seen.includes(h))
                        throw new CloudError('protocol');
                    seen.push(h);
                    more = true;
                }
            }
            if (more && page >= maxPages)
                throw new CloudError('capacity');
            const data = json({ mode, accountId, ...(mode === 'consumer' ? { unit, pageNumber: page, serialNumbers: serials } : { serialNumber: feed!.serialNumber, collection: feed!.collection, ...(history ? { requestedStartMs: start, requestedEndMs: end } : {}) }), response }), recordId = await sha(data);
            let done = !more;
            if (history && !more && end < until) {
                start = end;
                end = Math.min(start + feed!.windowMs, until);
                seen = [];
                more = true;
                done = false;
            }
            const cursor = { ...binding, start, end, until, page, next: newNext, done, seen };
            return { records: [{ id: recordId, data }], cursor: cursor as unknown as Json, hasMore: more };
        },
    } as CloudProvider);
}
