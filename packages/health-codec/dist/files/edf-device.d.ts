import { type OwnedFileInput } from "./owned-input.js";
import { type GzipOptions, type GzipMetadata } from "./gzip.js";
export type { GzipOptions, GzipMetadata } from "./gzip.js";
export { decodeGzip } from "./gzip.js";
export type EdfContainerMetadata = {
    readonly kind: "plain";
} | GzipMetadata;
export interface EdfContainer {
    readonly metadata: EdfContainerMetadata;
    /** Original gzip bytes once per connection;null for lazy plain EDF/BDF. Native arrays are shared,copy before modifying. */
    readonly raw: Uint8Array | null;
}
import { type SourceIdentity } from "../core/index.js";
import { type PullDeviceDefinition, type PullRoute } from "../api/pull.js";
import type { HealthEventBatch } from "../api/types.js";
import { type EdfHeader, type EdfSignal, type EdfSignalBlock, type EdfRecord, type EdfAnnotation, type EdfOptions } from "./edf.js";
import { type BinaryFileSource } from "./binary.js";
export type EdfInput = Uint8Array | Blob | BinaryFileSource;
/** Host owns opening; this connection owns close exactly once, including late setup/cancellation. Paths never come from remote setup. */
export interface EdfOwnedInput extends OwnedFileInput {
}
export type EdfMetric = "eeg" | "ecg" | "eog" | "emg" | "ppg" | "eda" | "temperature" | "pressure" | "bloodPressure" | "respiration" | "heartRate" | "hrv" | "oxygenSaturation" | "accelerometer" | "gyroscope" | "magnetometer" | "activity" | "power" | "nirs";
export interface EdfSelection {
    readonly signalIndex: number;
    /** Exact EDF label pin; labels do not define physiology automatically. */ readonly label: string;
}
export type EdfMapping = Partial<Record<EdfMetric, readonly EdfSelection[]>>;
export interface EdfEventRaw {
    readonly recordIndex: number;
    readonly signalIndex: number;
    readonly annotation: EdfAnnotation;
}
export interface EdfReading {
    readonly source: Readonly<SourceIdentity>;
    readonly header: EdfHeader;
    /** Wrapper evidence only;full original gzip bytes remain available from .api.connection().container().raw without repeating them per record. */
    readonly container: EdfContainerMetadata;
    readonly record: EdfRecord | null;
    readonly done: boolean;
    readonly range: {
        readonly fromRecord: number;
        readonly toRecord: number;
    };
}
export interface EdfWaveform<M extends EdfMetric = EdfMetric> {
    readonly metric: M;
    readonly source: Readonly<SourceIdentity>;
    readonly recordIndex: number | null;
    readonly onsetSeconds: number | null;
    readonly onsetSource: EdfRecord["onsetSource"] | null;
    readonly clockId: string;
    readonly channels: readonly {
        readonly signal: EdfSignal;
        readonly digital: EdfSignalBlock["digital"];
        readonly physical?: Float64Array;
        readonly raw: Uint8Array;
    }[];
    readonly done: boolean;
}
export interface EdfConnection {
    readonly closed: boolean;
    readonly ready: Promise<void>;
    metadata(): EdfHeader;
    container(): EdfContainer;
    read(): Promise<EdfReading>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export interface EdfDeviceOptions<Input, E extends boolean = false> {
    readonly source: SourceIdentity;
    readonly open: (input: Input, signal: AbortSignal) => EdfOwnedInput | Promise<EdfOwnedInput>;
    readonly parser?: Omit<EdfOptions, "signal">;
    /** Presence explicitly prepares a bounded gzip input inside the same owned-file deadline/cleanup before canonical EDF parsing. */
    readonly gzip?: GzipOptions;
    readonly physical?: boolean;
    readonly events?: E;
    readonly fromRecord?: number;
    readonly toRecord?: number;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Optional exact container pin. EDF/BDF support here does not establish any vendor/device provenance. */ readonly format?: "edf" | "bdf";
    readonly id?: string;
}
type Keys<M extends EdfMapping> = {
    [K in keyof M & EdfMetric]-?: undefined extends M[K] ? never : K;
}[keyof M & EdfMetric];
export type EdfRoutes<M extends EdfMapping, E extends boolean> = {
    readonly [K in Keys<M>]: PullRoute<EdfConnection, EdfReading> & {
        select(r: EdfReading): EdfWaveform<K>;
    };
} & ([E] extends [true] ? {
    readonly events: PullRoute<EdfConnection, EdfReading> & {
        select(r: EdfReading): HealthEventBatch<EdfEventRaw>;
    };
} : {});
/** All nonempty annotation texts become canonical events at native recording-relative onset seconds. Duration/timekeeping TALs remain raw. */
export declare function edfEvents(reading: EdfReading): HealthEventBatch<EdfEventRaw>;
/** One record at a time; different native sample rates and calibration/prefilter fields stay explicit. */
export declare function edfWaveform<M extends EdfMetric>(reading: EdfReading, metric: M, selection: readonly EdfSelection[]): EdfWaveform<M>;
/** Canonical EDF parser on the shared owned-file lifecycle. Await ready before metadata/read. */
export declare function connectEdf<Input>(input: Input, inputOptions: EdfDeviceOptions<Input, boolean>, signal: AbortSignal): EdfConnection;
/** Familiar finite getters over one shared record cursor. Setup opens only the header; each stream finishes after its checked final record. */
export declare function edfDevice<Input, const M extends EdfMapping, const E extends boolean = false>(mapping: M, options: EdfDeviceOptions<Input, E>): PullDeviceDefinition<Input, EdfConnection, EdfReading, EdfRoutes<M, E>>;
