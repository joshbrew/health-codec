import { type HealthMetric, type HealthOperationContext, type HealthPayload } from "../../api/types.js";
import { type FhirClient, type FhirQuery, type FhirSearchResult } from "./client.js";
import type { Observation } from "./r4.js";
export type FhirObservationMetric = Exclude<HealthMetric, "profile" | "devices">;
export interface FhirObservationRequest {
    readonly date?: string | readonly string[];
    readonly status?: string | readonly string[];
    readonly count?: number;
    readonly signal?: AbortSignal;
}
export interface FhirDeviceOptions<Mapping extends Partial<Record<FhirObservationMetric, FhirQuery>>> {
    readonly patientId: string;
    /** Explicit source-specific code/category search filters. No clinical code, unit or waveform meaning is guessed from a getter name. */
    readonly metrics: Mapping & {
        readonly [K in Exclude<keyof Mapping, FhirObservationMetric>]: never;
    };
}
/** Familiar getters with explicit patient and observation-code mapping. Native coded values/components/SampledData stay intact; no clinical interpretation or automatic patient matching. */
export declare function fhirDevice<const Mapping extends Partial<Record<FhirObservationMetric, FhirQuery>>>(client: FhirClient, options: FhirDeviceOptions<Mapping>): {
    id: string;
    transport: "cloud";
    api: Readonly<{
        baseUrl: string;
        capabilities(request?: import("./http.js").ClinicalRequest): Promise<import("./client.js").FhirResponse<import("./r4.js").CapabilityStatement>>;
        read<K extends import("./r4.js").FhirResourceType>(type: K, id: string, request?: import("./http.js").ClinicalRequest): Promise<import("./client.js").FhirResponse<import("./r4.js").FhirResourceMap[K]>>;
        vread<K extends import("./r4.js").FhirResourceType>(type: K, id: string, versionId: string, request?: import("./http.js").ClinicalRequest): Promise<import("./client.js").FhirResponse<import("./r4.js").FhirResourceMap[K]>>;
        search: <K extends import("./r4.js").FhirResourceType>(type: K, query?: FhirQuery, request?: import("./http.js").ClinicalRequest) => Promise<FhirSearchResult<K>>;
        next: <K extends import("./r4.js").FhirResourceType>(page: FhirSearchResult<K>, request?: import("./http.js").ClinicalRequest) => Promise<FhirSearchResult<K> | null>;
        searchPages<K extends import("./r4.js").FhirResourceType>(type: K, query?: FhirQuery, request?: import("./http.js").ClinicalRequest & {
            readonly maxPages?: number;
        }): AsyncGenerator<FhirSearchResult<K>>;
        history(type: import("./r4.js").FhirResourceType, id?: string, query?: FhirQuery, request?: import("./http.js").ClinicalRequest): Promise<import("./client.js").FhirResponse<import("./r4.js").Bundle>>;
        close: () => void;
    }>;
    setup(_input: unknown, context: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: Readonly<{
            baseUrl: string;
            capabilities(request?: import("./http.js").ClinicalRequest): Promise<import("./client.js").FhirResponse<import("./r4.js").CapabilityStatement>>;
            read<K extends import("./r4.js").FhirResourceType>(type: K, id: string, request?: import("./http.js").ClinicalRequest): Promise<import("./client.js").FhirResponse<import("./r4.js").FhirResourceMap[K]>>;
            vread<K extends import("./r4.js").FhirResourceType>(type: K, id: string, versionId: string, request?: import("./http.js").ClinicalRequest): Promise<import("./client.js").FhirResponse<import("./r4.js").FhirResourceMap[K]>>;
            search: <K extends import("./r4.js").FhirResourceType>(type: K, query?: FhirQuery, request?: import("./http.js").ClinicalRequest) => Promise<FhirSearchResult<K>>;
            next: <K extends import("./r4.js").FhirResourceType>(page: FhirSearchResult<K>, request?: import("./http.js").ClinicalRequest) => Promise<FhirSearchResult<K> | null>;
            searchPages<K extends import("./r4.js").FhirResourceType>(type: K, query?: FhirQuery, request?: import("./http.js").ClinicalRequest & {
                readonly maxPages?: number;
            }): AsyncGenerator<FhirSearchResult<K>>;
            history(type: import("./r4.js").FhirResourceType, id?: string, query?: FhirQuery, request?: import("./http.js").ClinicalRequest): Promise<import("./client.js").FhirResponse<import("./r4.js").Bundle>>;
            close: () => void;
        }>;
    }>;
    /** Native Patient resource for this exact patient ID; host routing ID and MRN are not substituted. */
    getProfile(_input: undefined, context: HealthOperationContext): Promise<HealthPayload<import("./r4.js").Patient, import("./client.js").FhirResponse<import("./r4.js").Patient>, never>>;
} & { [K in Extract<keyof Mapping, FhirObservationMetric> as {
    readonly lipids: 'getLipids';
    readonly force: 'getForce';
    readonly torque: 'getTorque';
    readonly imaging: 'getImaging';
    readonly sleep: 'getSleep';
    readonly heartRate: 'getHeartRate';
    readonly hrv: 'getHrv';
    readonly ppg: 'getPpg';
    readonly nirs: 'getNirs';
    readonly ecg: 'getEcg';
    readonly eeg: 'getEeg';
    readonly eog: 'getEog';
    readonly gaze: 'getGaze';
    readonly pupil: 'getPupil';
    readonly video: 'getVideo';
    readonly audio: 'getAudio';
    readonly emg: 'getEmg';
    readonly accelerometer: 'getAccelerometer';
    readonly gyroscope: 'getGyroscope';
    readonly magnetometer: 'getMagnetometer';
    readonly pressure: 'getPressure';
    readonly eda: 'getEda';
    readonly steps: 'getSteps';
    readonly activity: 'getActivity';
    readonly nutrition: 'getNutrition';
    readonly hydration: 'getHydration';
    readonly glucose: 'getGlucose';
    readonly weight: 'getWeight';
    readonly temperature: 'getTemperature';
    readonly oxygenSaturation: 'getOxygenSaturation';
    readonly bloodPressure: 'getBloodPressure';
    readonly respiration: 'getRespiration';
    readonly bodyComposition: 'getBodyComposition';
    readonly power: 'getPower';
    readonly speed: 'getSpeed';
    readonly cadence: 'getCadence';
    readonly events: 'getEvents';
    readonly profile: 'getProfile';
    readonly devices: 'getDevices';
}[K]]: (request?: FhirObservationRequest, context?: HealthOperationContext) => Promise<HealthPayload<readonly Observation[], FhirSearchResult<"Observation">>>; };
