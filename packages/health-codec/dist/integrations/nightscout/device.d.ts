import type { createNightscoutDataClient, NightscoutSearch } from './cloud/nightscout.js';
/** Nightscout V3 native records. Server/egress policy and redaction remain owned by the supplied session/client. */
export declare function nightscoutDevice(client: ReturnType<typeof createNightscoutDataClient>): Readonly<{
    id: string;
    transport: 'cloud';
    api: Readonly<{
        search: <C extends import("./cloud/nightscout.js").NightscoutCollection>(collection: C, input?: NightscoutSearch) => Promise<import("./cloud/nightscout.js").NightscoutDocumentPage<import("./cloud/nightscout.js").NightscoutDocuments[C]> & import("../../cloud/types.js").Json>;
        get: <C extends import("./cloud/nightscout.js").NightscoutCollection>(collection: C, identifier: string) => Promise<import("./cloud/nightscout.js").NightscoutDocumentResult<import("./cloud/nightscout.js").NightscoutDocuments[C]> & import("../../cloud/types.js").Json>;
        history: <C extends import("./cloud/nightscout.js").NightscoutCollection>(collection: C, sinceMs: number, limit?: number) => Promise<import("./cloud/nightscout.js").NightscoutDocumentPage<import("./cloud/nightscout.js").NightscoutDocuments[C]> & import("../../cloud/types.js").Json>;
        historySinceHeader: (collection: import("./cloud/nightscout.js").NightscoutCollection, sinceMs: number, limit?: number) => Promise<import("../../cloud/types.js").Json>;
        version: () => Promise<import("./cloud/expected-nightscout-v3.js").NightscoutV3WireVersionResult & import("../../cloud/types.js").Json>;
        status: () => Promise<import("./cloud/expected-nightscout-v3.js").NightscoutV3WireStatusResult & import("../../cloud/types.js").Json>;
        lastModified: () => Promise<import("./cloud/expected-nightscout-v3.js").NightscoutV3WireLastModifiedResult & import("../../cloud/types.js").Json>;
        legacy: Readonly<{
            read(operation: import("./cloud/nightscout.js").NightscoutLegacyRead, input?: NightscoutSearch, spec?: 'sgv' | 'mbg' | 'cal'): Promise<import("../../cloud/types.js").Json>;
        }>;
        derived: Readonly<{
            properties(names: readonly string[]): Promise<import("../../cloud/types.js").Json>;
            summary(hours?: number): Promise<import("../../cloud/types.js").Json>;
        }>;
    }>;
    setup: () => {
        readonly status: 'ready';
        readonly session: Readonly<{
            search: <C extends import("./cloud/nightscout.js").NightscoutCollection>(collection: C, input?: NightscoutSearch) => Promise<import("./cloud/nightscout.js").NightscoutDocumentPage<import("./cloud/nightscout.js").NightscoutDocuments[C]> & import("../../cloud/types.js").Json>;
            get: <C extends import("./cloud/nightscout.js").NightscoutCollection>(collection: C, identifier: string) => Promise<import("./cloud/nightscout.js").NightscoutDocumentResult<import("./cloud/nightscout.js").NightscoutDocuments[C]> & import("../../cloud/types.js").Json>;
            history: <C extends import("./cloud/nightscout.js").NightscoutCollection>(collection: C, sinceMs: number, limit?: number) => Promise<import("./cloud/nightscout.js").NightscoutDocumentPage<import("./cloud/nightscout.js").NightscoutDocuments[C]> & import("../../cloud/types.js").Json>;
            historySinceHeader: (collection: import("./cloud/nightscout.js").NightscoutCollection, sinceMs: number, limit?: number) => Promise<import("../../cloud/types.js").Json>;
            version: () => Promise<import("./cloud/expected-nightscout-v3.js").NightscoutV3WireVersionResult & import("../../cloud/types.js").Json>;
            status: () => Promise<import("./cloud/expected-nightscout-v3.js").NightscoutV3WireStatusResult & import("../../cloud/types.js").Json>;
            lastModified: () => Promise<import("./cloud/expected-nightscout-v3.js").NightscoutV3WireLastModifiedResult & import("../../cloud/types.js").Json>;
            legacy: Readonly<{
                read(operation: import("./cloud/nightscout.js").NightscoutLegacyRead, input?: NightscoutSearch, spec?: 'sgv' | 'mbg' | 'cal'): Promise<import("../../cloud/types.js").Json>;
            }>;
            derived: Readonly<{
                properties(names: readonly string[]): Promise<import("../../cloud/types.js").Json>;
                summary(hours?: number): Promise<import("../../cloud/types.js").Json>;
            }>;
        }>;
    };
    getGlucose: (query?: NightscoutSearch) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/nightscout.js").NightscoutDocumentPage<import("./cloud/expected-nightscout-v3.js").NightscoutV3WireEntry> & import("../../cloud/types.js").Json, import("./cloud/nightscout.js").NightscoutDocumentPage<import("./cloud/expected-nightscout-v3.js").NightscoutV3WireEntry> & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
    getEvents: (query?: NightscoutSearch) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/nightscout.js").NightscoutDocumentPage<import("./cloud/expected-nightscout-v3.js").NightscoutV3WireTreatment> & import("../../cloud/types.js").Json, import("./cloud/nightscout.js").NightscoutDocumentPage<import("./cloud/expected-nightscout-v3.js").NightscoutV3WireTreatment> & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
    getProfile: (query?: NightscoutSearch) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/nightscout.js").NightscoutDocumentPage<import("./cloud/expected-nightscout-v3.js").NightscoutV3WireProfile> & import("../../cloud/types.js").Json, import("./cloud/nightscout.js").NightscoutDocumentPage<import("./cloud/expected-nightscout-v3.js").NightscoutV3WireProfile> & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
    getDevices: (query?: NightscoutSearch) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/nightscout.js").NightscoutDocumentPage<import("./cloud/expected-nightscout-v3.js").NightscoutV3WireDeviceStatus> & import("../../cloud/types.js").Json, import("./cloud/nightscout.js").NightscoutDocumentPage<import("./cloud/expected-nightscout-v3.js").NightscoutV3WireDeviceStatus> & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
}>;
