import type { CloudRatePolicy, CloudTypedProvider } from '../../../cloud/types.js';
import type { HonorClientOptions, HonorSampleType, HonorStatisticType, HonorHealthType, HonorSportType } from './client.js';
import type { HonorResult, HonorSampleData, HonorStatisticData, HonorHealthData, HonorSportData } from './models.js';
import type { HonorOAuthOptions } from './auth.js';
type FeedBase = {
    readonly metric: string;
    /** Explicit app/account grant floor; calendar/first-authorization eligibility is not guessed. Overrides provider floor. */
    readonly historyStartMs?: number;
    /** Extra required grants, e.g. authorized workout location/HR. Never expands the configured OAuth ceiling. */
    readonly additionalScopes?: readonly string[];
};
export type HonorFeed = FeedBase & ({
    readonly kind: 'samples';
    readonly dataType: HonorSampleType;
} | {
    readonly kind: 'statistics';
    readonly dataTypes: readonly HonorStatisticType[];
} | {
    readonly kind: 'health-records';
    readonly dataTypes: readonly HonorHealthType[];
} | {
    readonly kind: 'sport-records';
    readonly dataTypes: readonly HonorSportType[];
});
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
type Outputs<Feeds extends readonly HonorFeed[]> = {
    [F in Feeds[number] as F['metric']]: HonorFeedResult<F>;
};
/** Native query snapshots on the canonical CloudEngine: one bounded read/page, original vendor JSON in record.data, durable owner-bound cursor. No new archive format, timer or backend. */
export declare function createHonorProvider<const Feeds extends readonly HonorFeed[]>(options: HonorProviderOptions<Feeds>): CloudTypedProvider<Outputs<Feeds>>;
export {};
