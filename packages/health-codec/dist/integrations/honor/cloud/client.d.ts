import type { CloudContext, CloudResponse } from '../../../cloud/types.js';
import type * as M from './models.js';
export * from './models.js';
export declare const honorHealthOrigins: Readonly<{
    production: "https://health-api.cloud.hihonor.com";
    sandbox: "https://healthsvc-test-drru.platform.hihonorcloud.com";
}>;
export declare const honorSampleScopes: Readonly<{
    HEART_RATE: string;
    BLOOD_GLUCOSE: string;
    BLOOD_PRESSURE: string;
    BLOOD_OXYGEN: string;
    WEIGHT: string;
    HEIGHT: string;
    STRESS: string;
    OXYGEN_MAX: string;
    TEMPERATURE: string;
}>;
export declare const honorStatisticScopes: Readonly<{
    STEPS: string;
    CALORIES: string;
    STRENGTH: string;
    DISTANCE: string;
    ALTITUDE: string;
    HEART_RATE: string;
    STRESS: string;
    BLOOD_OXYGEN: string;
}>;
export declare const honorHealthScopes: Readonly<{
    SLEEP: string;
    MENSTRUAL_CYCLE: string;
}>;
export declare const honorSportTypes: readonly ["RECORD_RUNNING_OUTDOOR", "RECORD_RUNNING_INDOOR", "RECORD_WALKING_OUTDOOR", "RECORD_RIDING", "RECORD_JUMP_ROPE"];
export type HonorSampleType = keyof typeof honorSampleScopes;
export type HonorStatisticType = keyof typeof honorStatisticScopes;
export type HonorHealthType = keyof typeof honorHealthScopes;
export type HonorSportType = (typeof honorSportTypes)[number];
/** Explicit UTC query milliseconds. End must be before the context's current time. No silent truncation/default window. */
export interface HonorTimeRange {
    readonly fromMs: number;
    readonly toMs: number;
    readonly signal?: AbortSignal;
}
/** Exact native collection key observed in your approved account response. Most keys are not specified by the public endpoint examples. */
export interface HonorCollectionQuery extends HonorTimeRange {
    readonly field: string; /** Default 10000, maximum 100000. */
    readonly maxRecords?: number;
}
export interface HonorSampleQuery extends HonorTimeRange {
    readonly dataTypes: readonly [HonorSampleType];
}
export interface HonorStatisticQuery extends HonorTimeRange {
    readonly dataTypes: readonly HonorStatisticType[];
}
export interface HonorHealthQuery extends HonorTimeRange {
    readonly dataTypes: readonly HonorHealthType[];
}
export interface HonorSportQuery extends HonorTimeRange {
    readonly dataTypes: readonly HonorSportType[];
}
export interface HonorClientOptions {
    readonly appId: string;
    /** Host-only registered secretId, UTF-8. Never expose this client in a browser/page or return config in diagnostics. */
    readonly secretId: string;
    readonly environment?: 'production' | 'sandbox';
    /** Additional response object/array-entry budget, including nested workouts. Transport must separately bound bytes/deadline. Default 100000. */
    readonly maxEntries?: number;
}
/** Resolve fresh host-authorized credentials/subject on each call. Link signal into the bounded transport; never accept a request-supplied subject/context. */
export type HonorContextFactory = (input: {
    readonly signal?: AbortSignal;
}) => CloudContext | Promise<CloudContext>;
/** Four documented HONOR POST reads. No Huawei routes, implicit login/refresh, fetch, scheduler or native SDK is loaded. */
export declare function createHonorClient(getContext: HonorContextFactory, options: HonorClientOptions): Readonly<{
    /** Exactly one of nine sample selectors; max seven days/request, documented history 180 days. Endpoint example names only heartRateData; use sampleRecords with an observed collection key for other separately documented row contracts. */
    sampleSets: (q: HonorSampleQuery) => Promise<CloudResponse<M.HonorResult<M.HonorSampleData>>>;
    /** Daily totals; max seven-day range. Endpoint example names only stepData; statisticRecords applies the other published row contracts to an observed collection key. */
    statistics: (q: HonorStatisticQuery) => Promise<CloudResponse<M.HonorResult<M.HonorStatisticData>>>;
    /** Select one published sample row contract and an exact observed collection. Returns typed rows plus the same raw native response; no guessed collection name, conversion or clone. */
    sampleRecords: <T extends HonorSampleType>(type: T, q: HonorCollectionQuery) => Promise<{
        data: readonly import("./records.js").HonorSampleRows[T][] | null;
        raw: CloudResponse<M.HonorResult<M.HonorSampleData>>;
    }>;
    /** One statistic row contract, using an observed collection key; original envelope is retained in raw. */
    statisticRecords: <T extends HonorStatisticType>(type: T, q: HonorCollectionQuery) => Promise<{
        data: readonly import("./records.js").HonorStatisticRows[T][] | null;
        raw: CloudResponse<M.HonorResult<M.HonorStatisticData>>;
    }>;
    /** Sleep/cycle daily records; max 30 days. First-authorization history is documented as today only. Scope table and REST page disagree about web eligibility: approval remains required. */
    healthRecords: (q: HonorHealthQuery) => Promise<CloudResponse<M.HonorResult<M.HonorHealthData>>>;
    /** Five documented workout selectors; seven days/request, 90-day history. Returned workout seconds and detail units remain native. Extra authorized HR/location/etc fields depend on their grants. */
    sportRecords: (q: HonorSportQuery) => Promise<CloudResponse<M.HonorResult<M.HonorSportData>>>;
}>;
export type HonorClient = ReturnType<typeof createHonorClient>;
