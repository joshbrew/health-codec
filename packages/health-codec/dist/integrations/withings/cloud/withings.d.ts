import type { CloudTypedProvider } from '../../../cloud/types.js';
import type { WithingsRecordOutputs } from './withings-models.js';
export * from './withings-models.js';
export type * from './expected-withings.js';
import type { CloudRatePolicy } from '../../../cloud/types.js';
export { decodeWithingsRawPacket } from './withings-raw.js';
export type { WithingsRawChannels } from './withings-raw.js';
export declare const withingsFields: Readonly<{
    activity: readonly string[];
    workouts: readonly string[];
    sleep: readonly string[];
    sleepSummary: readonly string[];
}>;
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
    readonly fields?: {
        readonly activity?: readonly string[];
        readonly workouts?: readonly string[];
        readonly sleep?: readonly string[];
        readonly sleepSummary?: readonly string[];
    };
    readonly ecg?: {
        readonly withFiltered?: boolean;
        readonly withIntervals?: boolean;
    };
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
export declare const withingsNotificationCategories: Readonly<{
    [k: string]: Readonly<{
        scope: string;
        log: string;
        metrics: readonly string[];
    }>;
}>;
/** Independent Withings 2.0 adapter; no network/timers on construction. See docs/health-services/WITHINGS.md. */
export declare function createWithingsProvider(options: WithingsOptions): CloudTypedProvider<WithingsRecordOutputs>;
