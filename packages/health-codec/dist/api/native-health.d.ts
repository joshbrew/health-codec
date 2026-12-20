import type { createHealthKit, createHealthConnect, HistoryOptions, HealthMetric as NativeMetric, DietaryMetric } from '../local/health/index.js';
import type { HealthOperationContext } from './types.js';
/** Canonical selected native-page read shared by generic and source-profile handles. */
export declare function readNativeHealthPage(client: ReturnType<typeof createHealthKit> | ReturnType<typeof createHealthConnect>, metric: NativeMetric, query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext): Promise<import("./types.js").HealthPayload<import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("./types.js").HealthStandardProjection>> | Promise<{
    status: 'unsupported';
    source: import("./types.js").HealthSourceInfo;
    operation: string;
}>;
/** HealthKit/Health Connect native history. Setup explicitly checks availability and optionally prompts; prompt completion never proves all read grants.
 * Each getter reads one bounded history page. Preserve changes/deletions, source attribution and nextCursor; request subsequent pages explicitly.
 */
export declare function nativeHealthDevice<Client extends ReturnType<typeof createHealthKit> | ReturnType<typeof createHealthConnect>>(client: Client): Readonly<{
    id: import("../local/health/types.js").HealthProvider;
    transport: "native";
    api: Client;
    setup(input: {
        readonly metrics: readonly NativeMetric[];
        readonly requestPermissions?: boolean;
    }, context: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: {
            availability: import("../local/health/types.js").HealthClientAvailability;
            permissions: import("../local/health/types.js").HealthPermissions;
            metrics: readonly NativeMetric[];
            originAppIds: readonly string[];
        };
    } | {
        readonly status: 'action-required';
        readonly action: import('./types.js').HealthSetupAction;
    }>;
    getSleep: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) => Promise<import("./types.js").HealthPayload<import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("./types.js").HealthStandardProjection>> | Promise<{
        status: 'unsupported';
        source: import("./types.js").HealthSourceInfo;
        operation: string;
    }>;
    /** Select actual series/quantity heart rate or resting-heart-rate records; no average or resting value is synthesized. */
    getHeartRate: (query: Omit<HistoryOptions, 'metric'> & {
        record?: 'heartRate' | 'restingHeartRate';
    }, context: HealthOperationContext) => Promise<import("./types.js").HealthPayload<import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("./types.js").HealthStandardProjection>> | Promise<{
        status: 'unsupported';
        source: import("./types.js").HealthSourceInfo;
        operation: string;
    }>;
    /** HealthKit SDNN or Health Connect RMSSD, explicitly retained in each native record's metric/nativeType. These statistics are not converted. */
    getHrv: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) => Promise<import("./types.js").HealthPayload<import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("./types.js").HealthStandardProjection>> | Promise<{
        status: 'unsupported';
        source: import("./types.js").HealthSourceInfo;
        operation: string;
    }>;
    getSteps: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) => Promise<import("./types.js").HealthPayload<import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("./types.js").HealthStandardProjection>> | Promise<{
        status: 'unsupported';
        source: import("./types.js").HealthSourceInfo;
        operation: string;
    }>;
    getWeight: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) => Promise<import("./types.js").HealthPayload<import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("./types.js").HealthStandardProjection>> | Promise<{
        status: 'unsupported';
        source: import("./types.js").HealthSourceInfo;
        operation: string;
    }>;
    getOxygenSaturation: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) => Promise<import("./types.js").HealthPayload<import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("./types.js").HealthStandardProjection>> | Promise<{
        status: 'unsupported';
        source: import("./types.js").HealthSourceInfo;
        operation: string;
    }>;
    getRespiration: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) => Promise<import("./types.js").HealthPayload<import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("./types.js").HealthStandardProjection>> | Promise<{
        status: 'unsupported';
        source: import("./types.js").HealthSourceInfo;
        operation: string;
    }>;
    getGlucose: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) => Promise<import("./types.js").HealthPayload<import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("./types.js").HealthStandardProjection>> | Promise<{
        status: 'unsupported';
        source: import("./types.js").HealthSourceInfo;
        operation: string;
    }>;
    getHydration: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) => Promise<import("./types.js").HealthPayload<import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("./types.js").HealthStandardProjection>> | Promise<{
        status: 'unsupported';
        source: import("./types.js").HealthSourceInfo;
        operation: string;
    }>;
    getNutrition: (query: Omit<HistoryOptions, 'metric'> & {
        record?: 'nutrition' | DietaryMetric;
    }, context: HealthOperationContext) => Promise<import("./types.js").HealthPayload<import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("./types.js").HealthStandardProjection>> | Promise<{
        status: 'unsupported';
        source: import("./types.js").HealthSourceInfo;
        operation: string;
    }>;
    getBloodPressure: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) => Promise<import("./types.js").HealthPayload<import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("./types.js").HealthStandardProjection>> | Promise<{
        status: 'unsupported';
        source: import("./types.js").HealthSourceInfo;
        operation: string;
    }>;
    getTemperature: (query: Omit<HistoryOptions, 'metric'> & {
        record?: 'bodyTemperature' | 'basalBodyTemperature' | 'skinTemperature';
    }, context: HealthOperationContext) => Promise<import("./types.js").HealthPayload<import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("./types.js").HealthStandardProjection>> | Promise<{
        status: 'unsupported';
        source: import("./types.js").HealthSourceInfo;
        operation: string;
    }>;
    getBodyComposition: (query: Omit<HistoryOptions, 'metric'> & {
        record?: 'bodyFat' | 'leanBodyMass' | 'boneMass' | 'bodyWaterMass';
    }, context: HealthOperationContext) => Promise<import("./types.js").HealthPayload<import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("./types.js").HealthStandardProjection>> | Promise<{
        status: 'unsupported';
        source: import("./types.js").HealthSourceInfo;
        operation: string;
    }>;
    getActivity: (query: Omit<HistoryOptions, 'metric'> & {
        record?: 'exercise' | 'distance' | 'cyclingDistance' | 'swimmingDistance' | 'totalEnergy' | 'basalEnergy' | 'activeEnergy' | 'basalMetabolicRate' | 'elevationGained' | 'floorsClimbed' | 'wheelchairPushes';
    }, context: HealthOperationContext) => Promise<import("./types.js").HealthPayload<import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("./types.js").HealthStandardProjection>> | Promise<{
        status: 'unsupported';
        source: import("./types.js").HealthSourceInfo;
        operation: string;
    }>;
    getPower: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) => Promise<import("./types.js").HealthPayload<import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("./types.js").HealthStandardProjection>> | Promise<{
        status: 'unsupported';
        source: import("./types.js").HealthSourceInfo;
        operation: string;
    }>;
    getSpeed: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) => Promise<import("./types.js").HealthPayload<import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("./types.js").HealthStandardProjection>> | Promise<{
        status: 'unsupported';
        source: import("./types.js").HealthSourceInfo;
        operation: string;
    }>;
    getCadence: (query: Omit<HistoryOptions, 'metric'> & {
        record?: 'stepsCadence' | 'cyclingCadence';
    }, context: HealthOperationContext) => Promise<import("./types.js").HealthPayload<import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("../local/health/types.js").HealthPage<import("../local/health/types.js").HistoryCursor, NativeMetric>, import("./types.js").HealthStandardProjection>> | Promise<{
        status: 'unsupported';
        source: import("./types.js").HealthSourceInfo;
        operation: string;
    }>;
    disconnect: () => void;
}>;
