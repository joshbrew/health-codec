import type { SourceIdentity } from "../../core/index.js";
export declare class NoraxonError extends Error {
    readonly code: "input" | "format" | "capacity" | "unsupported" | "descriptor" | "busy" | "closed" | "aborted" | "deadline" | "transport" | "http" | "fault";
    readonly httpStatus?: number | undefined;
    readonly outcome?: "unknown" | undefined;
    constructor(code: "input" | "format" | "capacity" | "unsupported" | "descriptor" | "busy" | "closed" | "aborted" | "deadline" | "transport" | "http" | "fault", httpStatus?: number | undefined, outcome?: "unknown" | undefined);
}
export type NoraxonJson = null | boolean | number | string | readonly NoraxonJson[] | {
    readonly [key: string]: NoraxonJson;
};
/** Original JSON object and exact decoded UTF-8 response text, including unknown fields and number spelling. */
export interface NoraxonResponse<T> {
    readonly data: T;
    readonly raw: {
        readonly json: NoraxonJson;
        readonly text: string;
    };
}
/** MR HTTP v1 native names; timestamp0_pc_us is the MR host QPC clock, NOT Unix/UTC/browser performance.now(). */
export interface NoraxonHeader {
    readonly index: number;
    readonly name: string;
    readonly id: string;
    readonly type: string;
    readonly device: string;
    readonly units: string;
    readonly samplerate: number;
    readonly timestamp0_pc_us?: number | null;
    readonly ppm?: number | null;
    readonly [key: string]: NoraxonJson | undefined;
}
export interface NoraxonHeaders {
    readonly ver: 1 | "1";
    readonly headers: readonly NoraxonHeader[];
}
export interface NoraxonSampleBlock {
    readonly index: number;
    readonly sampleindex?: number;
    readonly samples: readonly number[];
    readonly [key: string]: NoraxonJson | undefined;
}
export interface NoraxonSamples {
    readonly channels: readonly NoraxonSampleBlock[];
}
export interface NoraxonControl {
    readonly [key: string]: NoraxonJson;
}
export interface NoraxonRequest {
    readonly signal?: AbortSignal;
}
export interface NoraxonClientOptions {
    /** Trusted explicit HTTP(S) origin only, e.g. http://127.0.0.1:9220/. Never derived from remote setup data. */
    readonly url: string;
    readonly fetch?: typeof fetch;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly maxBytes?: number;
    readonly maxNodes?: number;
    readonly maxDepth?: number;
    /** Adds native enableAll()/disableAll(); commands affect the MR HTTP stream globally. Default false. */
    readonly allowControl?: boolean;
}
export interface NoraxonClient {
    readonly closed: boolean;
    /** GET /headers: native v1 descriptor/timing fields, unknown JSON extensions and exact response text. */
    getHeaders(request?: NoraxonRequest): Promise<NoraxonResponse<NoraxonHeaders>>;
    /** GET /samples: consumes the native aggregate stream; counters/flat numeric values and full JSON/text remain unmodified. */
    getSamples(request?: NoraxonRequest): Promise<NoraxonResponse<NoraxonSamples>>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
    stats(): Readonly<{
        requests: number;
        responses: number;
        failure?: NoraxonError["code"];
    }>;
}
export interface NoraxonControlledClient extends NoraxonClient {
    /** GET /enable/all. Explicit global channel enable; never starts an MR measurement. Uncertain outcomes are not retried. */
    enableAll(request?: NoraxonRequest): Promise<NoraxonResponse<NoraxonControl>>;
    /** GET /disable/all. May affect other consumers; never called automatically on close. */
    disableAll(request?: NoraxonRequest): Promise<NoraxonResponse<NoraxonControl>>;
}
export interface NoraxonOpenOptions extends NoraxonClientOptions {
    readonly source: SourceIdentity;
    readonly signal?: AbortSignal;
    /** Explicit enable-all command during setup, or externally enabled channels. No automatic disable/stop on close. */
    readonly channelControl: "enable-all" | "external";
    /** Caller-driven /headers refresh, default2000ms. Identity/schema changes fail closed; timing changes increment revision. */
    readonly refreshHeadersMs?: number;
    /** Minimum spacing between caller-driven sample pulls, default8ms; no idle timer/prefetch. */
    readonly sampleIntervalMs?: number;
}
export interface NoraxonChannel {
    readonly header: NoraxonHeader;
    readonly sampleindex: number;
    /** Exact JSON numeric order in Float64; vectors are interleaved XYZ. No rescale/filter/unit inference. */
    readonly values: Float64Array;
    readonly components: 1 | 3 | null;
    readonly sampleCount: number | null;
    readonly continuity: {
        readonly kind: "first" | "contiguous" | "gap" | "backward" | "unknown";
        readonly expectedIndex?: number;
        readonly delta?: number;
    };
    /** Current native model only. A refresh may jump; no smoothing or cross-PC clock conversion is invented. */
    readonly timing: {
        readonly revision: number;
        readonly clockId: string;
        readonly timestamp0_pc_us: number;
        readonly ppm: number;
        readonly samplePeriodUs: number;
    } | null;
    readonly raw: NoraxonSampleBlock;
}
export interface NoraxonReading {
    readonly source: Readonly<SourceIdentity>;
    readonly sequence: number;
    readonly headers: NoraxonResponse<NoraxonHeaders>;
    readonly samples: NoraxonResponse<NoraxonSamples>;
    readonly channels: readonly NoraxonChannel[];
}
export interface NoraxonConnection {
    readonly closed: boolean;
    readonly source: Readonly<SourceIdentity>;
    /** Full native tools; calls remain exclusive with common reads. Direct getSamples consumes the same MR stream. */
    readonly client: NoraxonClient | NoraxonControlledClient;
    metadata(): NoraxonResponse<NoraxonHeaders>;
    /** Aggregate one native /samples response across all channels. Null means idle, not EOS. */
    read(): Promise<NoraxonReading | null>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export type NoraxonMetric = "emg" | "eeg" | "ecg" | "eog" | "ppg" | "eda" | "temperature" | "pressure" | "bloodPressure" | "respiration" | "heartRate" | "hrv" | "oxygenSaturation" | "accelerometer" | "gyroscope" | "magnetometer" | "activity" | "power";
/** Required index/id/type pins prevent accidentally substituting another configured MR channel. No semantic inference from names. */
export interface NoraxonSelection {
    readonly index: number;
    readonly id: string;
    readonly type: `real.${string}` | `vector3.${string}`;
}
export type NoraxonMapping = Partial<Record<NoraxonMetric, readonly NoraxonSelection[]>>;
