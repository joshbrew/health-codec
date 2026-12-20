import type { SourceIdentity } from "../../core/index.js";
export declare class LabChartError extends Error {
    readonly code: "input" | "format" | "capacity" | "busy" | "closed" | "aborted" | "deadline" | "ownership" | "backend-missing" | "backend-version" | "backend" | "unsupported";
    readonly hresult?: number | undefined;
    constructor(code: "input" | "format" | "capacity" | "busy" | "closed" | "aborted" | "deadline" | "ownership" | "backend-missing" | "backend-version" | "backend" | "unsupported", hresult?: number | undefined);
}
/** Original public COM properties; FullName is a host-pinned open document, not authenticated subject/hardware identity. */
export interface LabChartDocument {
    readonly FullName: string;
    readonly Name: string;
    readonly NumberOfChannels: number;
    readonly NumberOfRecords: number;
    readonly IsSampling: boolean;
}
/** Exact vendor example signature:GetChannelData(0, channelNumber, recordNumber, startTick, tickCount).
 * These arguments are one-based; GetRecordSecsPerTick below instead takes a zero-based record index.
 * Mode0 follows the official example; units, raw ADC status and resampling are not inferred. */
export interface LabChartRangeRequest {
    readonly channelNumber: number;
    readonly recordNumber: number;
    readonly startTick: number;
    readonly tickCount: number;
}
export interface LabChartRange {
    readonly request: LabChartRangeRequest & {
        readonly dataType: 0;
    };
    /** Original numeric COM result order, including NaN/infinity/signed zero. Not assumed to contain one value per tick. */
    readonly result: readonly number[];
}
export interface LabChartReading {
    readonly kind: "waveform";
    readonly source: Readonly<SourceIdentity>;
    readonly documentBefore: LabChartDocument;
    readonly documentAfter: LabChartDocument;
    readonly recordNumber: number;
    readonly startTick: number;
    readonly tickCount: number;
    /** Native GetRecordSecsPerTick(recordNumber-1); not UTC or a guarantee of channel sample spacing. */
    readonly secondsPerTick: number;
    readonly mode: "record-snapshot" | "follow-record";
    readonly done: boolean;
    readonly channels: readonly {
        readonly channelNumber: number;
        readonly values: Float64Array;
        readonly raw: LabChartRange;
    }[];
}
export type LabChartEventName = "OnStartSampling" | "OnStartSamplingBlock" | "OnNewSamples" | "OnFinishSamplingBlock" | "OnFinishSampling" | "OnSelectionChange" | "OnCommentAdded";
/** Callback sequence is local delivery order, not a device clock. Original args stay intact; clockless callbacks stay clockless.
 * Documented OnCommentAdded args:[text, channelIndex, blockIndex, tickIndex]. OnNewSamples examples differ:[] or[newTickCount].
 * Lifecycle/selection callbacks normally have no args; additional primitive native args are retained without interpretation. */
export interface LabChartNativeEvent {
    readonly name: LabChartEventName;
    readonly sequence: number;
    readonly args: readonly (string | number | boolean | null)[];
}
export interface LabChartEventReading {
    readonly kind: "events";
    readonly source: Readonly<SourceIdentity>;
    readonly enabled: boolean;
    readonly events: readonly LabChartNativeEvent[];
}
export interface LabChartConnection {
    readonly closed: boolean;
    read(): Promise<LabChartReading | null>;
    getEvents(): Promise<LabChartEventReading>;
    inspect(): Promise<LabChartDocument>;
    /** Native one-based record number→length in ticks. No document selection/write. */
    getRecordLength(recordNumber: number): Promise<number>;
    /** Native zero-based record index→seconds per tick; distinct from GetRecordLength's argument convention. */
    getRecordSecsPerTick(recordIndex: number): Promise<number>;
    /** Fixed native data mode 0. Returns original numeric result; never executes arbitrary COM method names/macros. */
    getChannelData(request: LabChartRangeRequest): Promise<LabChartRange>;
    close(): unknown;
}
export type LabChartMetric = "eeg" | "ecg" | "eog" | "emg" | "ppg" | "eda" | "temperature" | "pressure" | "bloodPressure" | "respiration" | "heartRate" | "hrv" | "oxygenSaturation" | "nirs" | "accelerometer";
export interface LabChartChannelSelection {
    /** Native one-based channel number; not a physical sensor identity. */ readonly channelNumber: number;
    readonly label?: string;
    readonly unit?: string;
}
export type LabChartMapping = Partial<Record<LabChartMetric, readonly LabChartChannelSelection[]>>;
