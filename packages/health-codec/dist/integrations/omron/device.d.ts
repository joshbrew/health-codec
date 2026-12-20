import type { createOmronUsDataClient } from "./cloud/client.js";
import type { OmronMeasurementQuery } from "./cloud/types.js";
/** Host-configured authorized US Partner API client;common arrays plus complete native page on raw. No polling/token storage. */
export declare function omronUsDevice(client: ReturnType<typeof createOmronUsDataClient>): Readonly<{
    id: string;
    transport: 'cloud';
    api: Readonly<{
        measurements: <const K extends import("./cloud/types.js").OmronUsMetric>(input: OmronMeasurementQuery<K>) => Promise<import("./cloud/types.js").OmronMeasurementPage<K>>;
        pages<const K extends import("./cloud/types.js").OmronUsMetric>(input: OmronMeasurementQuery<K>, options?: {
            readonly maxPages?: number;
        }): AsyncGenerator<import("./cloud/types.js").OmronMeasurementPage<K>, void, unknown>;
    }>;
    setup: () => {
        readonly status: 'ready';
        readonly session: Readonly<{
            measurements: <const K extends import("./cloud/types.js").OmronUsMetric>(input: OmronMeasurementQuery<K>) => Promise<import("./cloud/types.js").OmronMeasurementPage<K>>;
            pages<const K extends import("./cloud/types.js").OmronUsMetric>(input: OmronMeasurementQuery<K>, options?: {
                readonly maxPages?: number;
            }): AsyncGenerator<import("./cloud/types.js").OmronMeasurementPage<K>, void, unknown>;
        }>;
    };
    /** Read one BP page,including native AFib flags/zero values and full raw envelope. Native pagination is on .api.pages(). */
    getBloodPressure(q?: Omit<OmronMeasurementQuery<"bloodpressure">, "type">): Promise<import("../../api/types.js").HealthPayload<readonly import("./cloud/types.js").OmronBloodPressure[], import("./cloud/types.js").OmronMeasurementResponse<"bloodpressure">, never>>;
    /** Read daily aggregates with optional hourly buckets. Reconcile replacement uploads by native ID;source time/units remain unchanged. */
    getActivity(q?: Omit<OmronMeasurementQuery<"activity">, "type">): Promise<import("../../api/types.js").HealthPayload<readonly import("./cloud/types.js").OmronActivity[], import("./cloud/types.js").OmronMeasurementResponse<"activity">, never>>;
    /** Read native weight/body-composition values,including provider negative sentinels,with the original envelope on raw. */
    getWeight(q?: Omit<OmronMeasurementQuery<"weight">, "type">): Promise<import("../../api/types.js").HealthPayload<readonly import("./cloud/types.js").OmronWeight[], import("./cloud/types.js").OmronMeasurementResponse<"weight">, never>>;
}>;
