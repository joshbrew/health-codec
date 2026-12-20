import type { OuraDataQuery, createOuraDataClient } from './cloud/oura.js';
/** Oura native pages. Sleep documents preserve stages, offsets, readiness and missing values; no raw PPG route is advertised. */
export declare function ouraDevice(client: ReturnType<typeof createOuraDataClient>): Readonly<{
    id: string;
    transport: 'cloud';
    api: Readonly<{
        list<M extends keyof import("./cloud/oura.js").OuraDocuments>(metric: M, input?: OuraDataQuery): Promise<import("./cloud/oura.js").OuraCollectionPage<import("./cloud/oura.js").OuraDocuments[M]> & {
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        get<M extends Exclude<keyof import("./cloud/oura.js").OuraDocuments, 'heart-rate' | 'ring-battery'>>(metric: M, objectId: string): Promise<import("./cloud/oura.js").OuraDocuments[M] & {
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        latest<M extends 'heart-rate' | 'ring-battery'>(metric: M): Promise<import("./cloud/oura.js").OuraCollectionPage<import("./cloud/oura.js").OuraDocuments[M]> & {
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        personalInfo(): Promise<import("./cloud/expected-oura.js").OuraWirePersonalInfoResponse & {
            [key: string]: import("../../cloud/types.js").Json;
        }>;
    }>;
    setup: () => {
        readonly status: 'ready';
        readonly session: Readonly<{
            list<M extends keyof import("./cloud/oura.js").OuraDocuments>(metric: M, input?: OuraDataQuery): Promise<import("./cloud/oura.js").OuraCollectionPage<import("./cloud/oura.js").OuraDocuments[M]> & {
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            get<M extends Exclude<keyof import("./cloud/oura.js").OuraDocuments, 'heart-rate' | 'ring-battery'>>(metric: M, objectId: string): Promise<import("./cloud/oura.js").OuraDocuments[M] & {
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            latest<M extends 'heart-rate' | 'ring-battery'>(metric: M): Promise<import("./cloud/oura.js").OuraCollectionPage<import("./cloud/oura.js").OuraDocuments[M]> & {
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            personalInfo(): Promise<import("./cloud/expected-oura.js").OuraWirePersonalInfoResponse & {
                [key: string]: import("../../cloud/types.js").Json;
            }>;
        }>;
    };
    getSleep: (query?: OuraDataQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/oura.js").OuraCollectionPage<import("./cloud/expected-oura.js").OuraWirePublicModifiedSleepModel> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/oura.js").OuraCollectionPage<import("./cloud/expected-oura.js").OuraWirePublicModifiedSleepModel> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getHeartRate: (query?: OuraDataQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/oura.js").OuraCollectionPage<import("./cloud/expected-oura.js").OuraWirePublicHeartRateRow> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/oura.js").OuraCollectionPage<import("./cloud/expected-oura.js").OuraWirePublicHeartRateRow> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getActivity: (query?: OuraDataQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/oura.js").OuraCollectionPage<import("./cloud/expected-oura.js").OuraWirePublicDailyActivity> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/oura.js").OuraCollectionPage<import("./cloud/expected-oura.js").OuraWirePublicDailyActivity> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getOxygenSaturation: (query?: OuraDataQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/oura.js").OuraCollectionPage<import("./cloud/expected-oura.js").OuraWirePublicDailySpO2> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/oura.js").OuraCollectionPage<import("./cloud/expected-oura.js").OuraWirePublicDailySpO2> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getProfile: () => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-oura.js").OuraWirePersonalInfoResponse & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/expected-oura.js").OuraWirePersonalInfoResponse & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getDevices: (query?: OuraDataQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/oura.js").OuraCollectionPage<import("./cloud/expected-oura.js").OuraWirePublicRingConfiguration> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/oura.js").OuraCollectionPage<import("./cloud/expected-oura.js").OuraWirePublicRingConfiguration> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
}>;
