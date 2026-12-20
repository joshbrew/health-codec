import type { SourceIdentity } from "../../core/index.js";
import type { SerialBytePort } from "../../transports/serial/byte-port.js";
export declare class SenselError extends Error {
    readonly code: "input" | "format" | "unsupported" | "capacity" | "busy" | "closed" | "aborted" | "deadline" | "transport" | "ownership" | "device";
    constructor(code: "input" | "format" | "unsupported" | "capacity" | "busy" | "closed" | "aborted" | "deadline" | "transport" | "ownership" | "device");
}
export declare const senselProfile: "morph-cdc-v1";
export interface SenselContext {
    readonly profile: typeof senselProfile;
    /** Exact queried six compression bytes;only checked high/medium grids,not inferred fallbacks. */
    readonly compression: Uint8Array;
    readonly shifts: {
        readonly dims: number;
        readonly force: number;
        readonly area: number;
        readonly angle: number;
        readonly time: number;
    };
}
export interface SenselGrid {
    readonly columns: number;
    readonly rows: number;
    readonly xScale: number;
    readonly yScale: number;
    readonly sensorColumns: 185;
    readonly sensorRows: 105;
}
export interface SenselImage {
    readonly grid: SenselGrid;
    readonly rawCounts: Uint16Array;
    readonly values: Float32Array;
    /** SDK/native grams per force sample;not a physical pressure unit or mass/weight conversion. */
    readonly unit: "sdk-grams";
    readonly forceScale: number;
    readonly interpolation: "none";
}
export interface SenselContactRaw {
    readonly id: number;
    readonly state: number;
    readonly x: number;
    readonly y: number;
    readonly force: number;
    readonly area: number;
    readonly ellipse?: {
        readonly orientation: number;
        readonly major: number;
        readonly minor: number;
    };
    readonly deltas?: {
        readonly x: number;
        readonly y: number;
        readonly force: number;
        readonly area: number;
    };
    readonly box?: {
        readonly minX: number;
        readonly minY: number;
        readonly maxX: number;
        readonly maxY: number;
    };
    readonly peak?: {
        readonly x: number;
        readonly y: number;
        readonly force: number;
    };
}
export interface SenselContact {
    readonly raw: SenselContactRaw;
    readonly id: number;
    readonly state: number;
    readonly stateName: "invalid" | "start" | "move" | "end" | "unknown";
    readonly xMm: number;
    readonly yMm: number;
    readonly forceGrams: number;
    /** SDK header says sensor elements;user guide says mm². Retain SDK-scaled numeric area without choosing an area unit. */
    readonly area: number;
    readonly areaUnit: "native-unspecified";
    readonly ellipse?: {
        readonly orientationDegrees: number;
        readonly majorMm: number;
        readonly minorMm: number;
    };
    readonly deltas?: {
        readonly xMm: number;
        readonly yMm: number;
        readonly forceGrams: number;
        readonly area: number;
    };
    readonly box?: {
        readonly minXMm: number;
        readonly minYMm: number;
        readonly maxXMm: number;
        readonly maxYMm: number;
    };
    /** SDK divides peak X/Y by dims scale;empirical firmware captures interpret raw values differently. Both forms are retained;no physical-coordinate assertion. */
    readonly peak?: {
        readonly sdkX: number;
        readonly sdkY: number;
        readonly forceGrams: number;
        readonly coordinateUnit: "native-unspecified";
    };
}
export interface SenselFrame {
    readonly contentMask: number;
    readonly rollingCounter: number;
    readonly timestamp: number;
    readonly timestampUnit: "native-tick";
    readonly raw: Uint8Array;
    readonly contactMask?: number;
    readonly contacts?: readonly SenselContact[];
    /** Signed native int16 counts. No empirical counts/g constant is applied. */
    readonly accelerometer?: Int16Array;
    readonly forceImage?: SenselImage;
    readonly labels?: {
        readonly grid: SenselGrid;
        readonly values: Uint8Array;
        readonly background: 255;
        readonly interpolation: "none";
    };
}
export interface SenselMetadata {
    readonly profile: typeof senselProfile;
    readonly serial: string;
    readonly serialBytes: Uint8Array;
    readonly firmware: {
        readonly protocol: 1;
        readonly major: number;
        readonly minor: number;
        readonly build: number;
        readonly release: number;
        readonly deviceId: 3;
        readonly revision: number;
        readonly raw: Uint8Array;
    };
    readonly sensor: {
        readonly columns: 185;
        readonly rows: 105;
        readonly widthMicrometers: number;
        readonly heightMicrometers: number;
        readonly maxContacts: number;
    };
    readonly supportedContentMask: number;
    readonly context: SenselContext;
    readonly configuration: {
        readonly detail: 0 | 1;
        readonly contentMask: number;
        readonly contactMask: number;
        readonly bufferControl: 0;
        readonly scanMode: 1;
    };
}
export interface SenselSampleReading {
    readonly kind: "frame";
    readonly source: SourceIdentity;
    readonly frame: SenselFrame;
    readonly receivedTimeMs: number;
    readonly index: number;
    /** First frame has no previous counter. Modulo256 difference cannot prove loss,reset or multiple wraps. */
    readonly continuity: {
        readonly counterDelta: number | null;
        readonly skippedLowerBound: number | null;
        readonly ambiguous: boolean;
    };
    readonly clock: {
        readonly kind: "device";
        readonly value: number;
        readonly unit: "native-tick";
        readonly clockId: string;
    };
}
export interface SenselProfileReading {
    readonly kind: "profile";
    readonly source: SourceIdentity;
    readonly metadata: SenselMetadata;
    readonly receivedTimeMs: number;
    readonly index: number;
}
export type SenselReading = SenselSampleReading | SenselProfileReading;
export interface SenselForce {
    readonly image?: SenselImage;
    readonly contacts?: readonly SenselContact[];
    readonly clock: SenselSampleReading["clock"];
}
export interface SenselAcceleration {
    readonly values: Int16Array;
    readonly unit: "native-count";
    readonly clock: SenselSampleReading["clock"];
}
export interface SenselCloseReport {
    readonly forced: boolean;
    readonly portClosed: boolean;
    readonly nativeAcquisitionStopped: boolean;
    readonly settingsRestored: boolean;
}
export interface SenselConnection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): SenselMetadata;
    read(): Promise<SenselSampleReading>;
    /** Read-only native registers,serialized with acquisitions. size0 selects variable-length read;no arbitrary writes are exposed. */
    readRegister(address: number, size: number): Promise<Uint8Array>;
    stats(): {
        readonly frames: number;
        readonly operations: number;
    };
    close(): Promise<SenselCloseReport>;
}
export interface SenselOptions {
    readonly profile: typeof senselProfile;
    readonly source: SourceIdentity;
    /** Optional exact native serial register pin,not the OS USB serial identifier. Port is always explicitly host-selected;observed serial is returned in metadata. */
    readonly serial?: string;
    readonly detail: 0 | 1;
    readonly contentMask: number;
    readonly contactMask: number;
    readonly openPort: (signal: AbortSignal) => SerialBytePort | Promise<SerialBytePort>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
}
export interface SenselMapping {
    readonly force?: true;
    readonly accelerometer?: true;
    readonly activity?: true;
    readonly events?: true;
    readonly profile?: true;
}
