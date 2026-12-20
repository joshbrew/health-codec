import type { HealthMetric } from "../../api/types.js";
/** SDK values stay in their original units. A raw/cal pair is two distinct fields. */
export interface ShimmerField {
    readonly name: string;
    readonly value: number;
    readonly unit: string | null;
    readonly kind: "raw" | "cal" | null;
}
/** Structural input accepts the vendor ObjectCluster class without importing its runtime. */
export interface ShimmerObjectCluster {
    readonly deviceId: string;
    readonly fields: readonly ShimmerField[];
    readonly raw: Uint8Array | null;
    readonly crcOk: boolean | null;
    readonly timestampValid: boolean;
}
export type ShimmerValue = null | undefined | string | number | boolean | Uint8Array | readonly ShimmerValue[] | {
    readonly [key: string]: ShimmerValue;
};
export interface ShimmerSchemaField {
    readonly id: number;
    readonly name: string;
    readonly fmt: string;
    readonly endian: string;
    readonly sizeBytes: number;
    readonly assumed?: boolean;
    readonly offsetTrusted?: boolean;
}
export interface ShimmerSchema {
    readonly timestampFmt: "u16" | "u24";
    readonly fields: readonly ShimmerSchemaField[];
    readonly frameBytes: number;
    readonly enabledSensors: number;
    readonly dataPreambleByte: number;
    readonly generation?: "shimmer3" | "shimmer3r";
    readonly generationAssumed?: boolean;
    readonly unknownChannelIds?: readonly number[];
    readonly trusted?: boolean;
}
/** Both SDK clients return these members; complete model-specific inquiry members are also snapshotted. */
export interface ShimmerInquiry {
    readonly opcode: number;
    readonly adcRaw: number;
    readonly samplingRateHz: number;
    readonly numChannels: number;
    readonly bufferSize: number;
    readonly channelIds: readonly number[];
    readonly schema: ShimmerSchema;
    readonly bytes: Uint8Array;
}
type FrameHandler = {
    handle(frame: ShimmerObjectCluster): void;
}["handle"];
/** Minimal vendor SDK boundary. The concrete supplied client type survives at .api.connection().sdk. */
export interface ShimmerSdk {
    connect(): Promise<unknown>;
    disconnect(): Promise<unknown>;
    inquiry(): Promise<ShimmerInquiry>;
    startStreaming(): Promise<void>;
    stopStreaming(): Promise<void>;
    onStreamFrame: FrameHandler | null;
    onDisconnect: ((reason?: Error) => void) | null;
    /** Shimmer3 reads this during connect; Shimmer3R has the explicit read below. */
    readonly deviceVersion?: {
        readonly hardwareVersion: number;
    } | null;
    readDeviceVersion?(): Promise<{
        readonly hardwareVersion: number;
    }>;
    /** Shimmer3R must establish its firmware-specific status framing before streaming. */
    readFwVersion?(): Promise<{
        readonly fwId: number;
        readonly major: number;
        readonly minor: number;
        readonly patch: number;
    }>;
    readonly firmwareVersion?: {
        readonly firmwareIdentifier: number;
        readonly major: number;
        readonly minor: number;
        readonly internal: number;
    } | null;
}
export interface ShimmerFieldSelector {
    readonly name: string;
    /** Explicit, including null: no implicit preference for a calibrated or raw field. */
    readonly kind: ShimmerField["kind"];
}
export type ShimmerMetric = Extract<HealthMetric, "eeg" | "eog" | "emg" | "ecg" | "ppg" | "eda" | "temperature" | "accelerometer" | "gyroscope" | "magnetometer" | "pressure" | "events">;
/** Host assigns semantics from its actual sensor configuration. EXG/ADC labels alone do not prove ECG/PPG. */
export type ShimmerMapping = Partial<Record<ShimmerMetric, readonly ShimmerFieldSelector[]>>;
export interface ShimmerDescriptor {
    readonly model: "shimmer3" | "shimmer3r";
    /** SDK device label, not a hardware serial number or authenticated identity. */
    readonly deviceId: string;
    readonly hardwareVersion: 3 | 10;
    readonly transport: "serial" | "bluetooth";
    readonly inquiry: ShimmerInquiry;
    readonly inquiryExtensions: Readonly<Record<string, ShimmerValue>>;
    readonly firmware: ShimmerValue;
    /** SDK processing/calibration provenance; no health-codec scale or timestamp conversion. */
    readonly decoder: "host-supplied-shimmer-sdk";
}
/** Owned plain snapshot: safe across the health-codec wire, including raw bytes and unknown own data fields.
 * Prototype methods stay on .sdk. Invalid CRC/ticks and nonfinite numeric values are retained, never upgraded to valid.
 */
export interface ShimmerFrame extends ShimmerObjectCluster {
    readonly sequence: number;
    readonly extensions: Readonly<Record<string, ShimmerValue>>;
}
export interface ShimmerBatch {
    readonly descriptor: ShimmerDescriptor;
    readonly frames: readonly ShimmerFrame[];
    /** False: local sequence counts emitted SDK frames, not missing hardware packets. */
    readonly hardwareLossKnown: false;
    readonly retainedBytes: number;
}
export interface ShimmerMetricBatch {
    readonly descriptor: ShimmerDescriptor;
    /** Same frame indices as .raw.frames; original fields are referenced without numeric copies. */
    readonly frames: readonly (readonly ShimmerField[])[];
}
export interface ShimmerStopReport {
    /** SDK resolution does not prove a hardware ACK: some SDK stop implementations swallow write errors and drain. */
    readonly status: "not-started" | "sdk-resolved" | "failed";
    readonly discardedPartialFrames: number;
}
export interface ShimmerConnection<C extends ShimmerSdk> {
    readonly sdk: C;
    readonly descriptor: ShimmerDescriptor;
    readonly closed: boolean;
    readonly lastStop: ShimmerStopReport;
    start(): Promise<void>;
    stop(): Promise<ShimmerStopReport>;
    close(): Promise<void>;
}
export interface ShimmerOptions<C extends ShimmerSdk> {
    readonly model: "shimmer3" | "shimmer3r";
    readonly transport: "serial" | "bluetooth";
    readonly expectedDeviceId: string;
    /** A fresh, dedicated client. Connect may stop an existing acquisition in the SDK handshake. */
    readonly ownership: "exclusive";
    readonly createClient: () => C;
    /** Defaults to sdk.connect(). Host can inject a picked Web Serial/BLE/Capacitor transport here.
     * The SDK owns protocol interpretation; merely supplying a transport does not establish platform compatibility.
     */
    readonly open?: (sdk: C, signal: AbortSignal) => Promise<unknown>;
    /** Default16, 1..256. Set1 for minimum latency. No flush timer or idle polling. */
    readonly batchFrames?: number;
    /** Default1MiB, max16MiB including descriptor and full owned byte copies. Overflow closes visibly. */
    readonly maxBatchBytes?: number;
}
export {};
