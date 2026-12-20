import type { createIHealthDataClient } from './cloud/client.js';
import type { IHealthQuery } from './cloud/types.js';
/** Account-bound cloud getters. Native provider units/fields are retained with credential-stripped page envelopes on raw.
 * .api exposes all ten measurement families,pagination and profile;food/sport remain explicit native routes.
 * Construction/start do not login,refresh,schedule polling or choose another participant. Configure a verified host grant first.
 */
export declare function iHealthDevice(client: ReturnType<typeof createIHealthDataClient>): Readonly<{
    id: string;
    transport: 'cloud';
    api: Readonly<{
        measurements: <const M extends import("./cloud/types.js").IHealthMetric>(m: M, input?: IHealthQuery) => Promise<import("./cloud/types.js").IHealthPage<M>>;
        pages<const M extends import("./cloud/types.js").IHealthMetric>(m: M, input?: IHealthQuery, options?: {
            readonly maxPages?: number;
        }): AsyncGenerator<import("./cloud/types.js").IHealthPage<M>, void, unknown>;
        profile(input?: {
            readonly locale?: IHealthQuery['locale'];
        }): Promise<import("./cloud/types.js").IHealthProfile>;
    }>;
    setup: () => {
        readonly status: 'ready';
        readonly session: Readonly<{
            measurements: <const M extends import("./cloud/types.js").IHealthMetric>(m: M, input?: IHealthQuery) => Promise<import("./cloud/types.js").IHealthPage<M>>;
            pages<const M extends import("./cloud/types.js").IHealthMetric>(m: M, input?: IHealthQuery, options?: {
                readonly maxPages?: number;
            }): AsyncGenerator<import("./cloud/types.js").IHealthPage<M>, void, unknown>;
            profile(input?: {
                readonly locale?: IHealthQuery['locale'];
            }): Promise<import("./cloud/types.js").IHealthProfile>;
        }>;
    };
    /** Next selected BP page;HP/LP/HR,arrhythmia/source/time metadata stay native. BPUnit remains on raw. */
    getBloodPressure(q?: IHealthQuery): Promise<import("../../api/types.js").HealthPayload<readonly import("./cloud/types.js").IHealthBloodPressure[], import("./cloud/types.js").IHealthMeasurementResponse<"bloodPressure">, never>>;
    /** Native weight and composition fields,including vendor's MuscaleValue spelling;units on raw. */
    getWeight(q?: IHealthQuery): Promise<import("../../api/types.js").HealthPayload<readonly import("./cloud/types.js").IHealthWeight[], import("./cloud/types.js").IHealthMeasurementResponse<"weight">, never>>;
    getGlucose(q?: IHealthQuery): Promise<import("../../api/types.js").HealthPayload<readonly import("./cloud/types.js").IHealthGlucose[], import("./cloud/types.js").IHealthMeasurementResponse<"glucose">, never>>;
    getOxygenSaturation(q?: IHealthQuery): Promise<import("../../api/types.js").HealthPayload<readonly import("./cloud/types.js").IHealthOxygen[], import("./cloud/types.js").IHealthMeasurementResponse<"oxygenSaturation">, never>>;
    getActivity(q?: IHealthQuery): Promise<import("../../api/types.js").HealthPayload<readonly import("./cloud/types.js").IHealthActivity[], import("./cloud/types.js").IHealthMeasurementResponse<"activity">, never>>;
    /** Source sleep summary;Awaken/FallSleep/HoursSlept fields are not relabeled as inferred stages. */
    getSleep(q?: IHealthQuery): Promise<import("../../api/types.js").HealthPayload<readonly import("./cloud/types.js").IHealthSleep[], import("./cloud/types.js").IHealthMeasurementResponse<"sleep">, never>>;
    getNutrition(q?: IHealthQuery): Promise<import("../../api/types.js").HealthPayload<readonly import("./cloud/types.js").IHealthFood[], import("./cloud/types.js").IHealthMeasurementResponse<"food">, never>>;
    getTemperature(q?: IHealthQuery): Promise<import("../../api/types.js").HealthPayload<readonly import("./cloud/types.js").IHealthTemperature[], import("./cloud/types.js").IHealthMeasurementResponse<"temperature">, never>>;
    getHeartRate(q?: IHealthQuery): Promise<import("../../api/types.js").HealthPayload<readonly import("./cloud/types.js").IHealthHeartRate[], import("./cloud/types.js").IHealthMeasurementResponse<"heartRate">, never>>;
    getProfile(q?: {
        readonly locale?: IHealthQuery['locale'];
    }): Promise<import("../../api/types.js").HealthPayload<import("./cloud/types.js").IHealthProfile, import("./cloud/types.js").IHealthProfile, never>>;
}>;
