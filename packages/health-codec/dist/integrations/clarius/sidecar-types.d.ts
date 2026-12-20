import type { BinaryFileSource } from "../../files/binary.js";
import type { OwnedFileInput } from "../../files/owned-input.js";
import type { ClariusRawInput, ClariusRawHeader } from "./types.js";
export type ClariusSidecarValue = null | boolean | number | bigint | string | readonly ClariusSidecarValue[] | {
    readonly [key: string]: ClariusSidecarValue;
};
export type ClariusSidecarObject = {
    readonly [key: string]: ClariusSidecarValue;
};
type Native<T> = Readonly<T> & ClariusSidecarObject;
/** Native numeric spelling and unit are retained;no rescaling or physical validity inference. */
export interface ClariusQuantity {
    readonly value: number;
    readonly unit: string;
    readonly raw: string;
}
export interface ClariusTgcPoint {
    readonly depth: ClariusQuantity;
    readonly gain: ClariusQuantity;
}
export type ClariusLineGeometry = Native<{
    "rx element"?: number;
    "tx element"?: number;
    angle?: string | number;
}>;
export type ClariusMetadataNative = Native<{
    "software version"?: string | number;
    "iso time/date"?: string;
    probe?: Native<{
        elements?: number;
        pitch?: number | string;
        radius?: number | string;
    }>;
    frames?: number;
    "frame rate"?: number | string;
    "transmit frequency"?: number | string;
    "imaging depth"?: number | string;
    "focal depth"?: number | string;
    tgc?: string;
    size?: Native<{
        "samples per line"?: number;
        "number of lines"?: number;
        "sample size"?: number | string;
    }>;
    type?: string;
    compression?: string;
    "sampling rate"?: number | string;
    "delay samples"?: number;
    lines?: readonly ClariusLineGeometry[];
    compound?: ClariusSidecarObject;
    roi?: Native<{
        "start line"?: number;
        "end line"?: number;
        "start sample"?: number;
        "end sample"?: number;
    }>;
}>;
export interface ClariusMetadataRecord {
    readonly kind: "metadata";
    readonly native: ClariusMetadataNative;
    readonly raw: string;
    readonly quantities: Readonly<Partial<Record<"frame rate" | "transmit frequency" | "imaging depth" | "focal depth" | "sampling rate", ClariusQuantity>>>;
    readonly nominalTgc: readonly ClariusTgcPoint[] | undefined;
}
export type ClariusImuNative = Native<{
    timestamp: number | bigint;
    "gyroscope x"?: number;
    "gyroscope y"?: number;
    "gyroscope z"?: number;
    "accelerometer x"?: number;
    "accelerometer y"?: number;
    "accelerometer z"?: number;
    "magnetometer x"?: number;
    "magnetometer y"?: number;
    "magnetometer z"?: number;
    roll?: number;
    pitch?: number;
    yaw?: number;
    temperature?: number;
    orientation?: Native<{
        q0?: number;
        q1?: number;
        q2?: number;
        q3?: number;
    }>;
    stationary?: boolean;
}>;
export interface ClariusAxes<U extends string = string> {
    readonly timestampNs: bigint;
    readonly x: number | undefined;
    readonly y: number | undefined;
    readonly z: number | undefined;
    readonly unit: U;
}
export type ClariusMagnetometerUnit = "unresolved" | "gauss" | "earth-field-normalized";
/** Units describe the selected source policy;labels never convert or normalize samples. */
export interface ClariusImuRecord {
    readonly kind: "imu";
    readonly native: ClariusImuNative;
    readonly raw: string;
    readonly timestampNs: bigint;
    readonly accelerometer: ClariusAxes<"g-normalized">;
    readonly gyroscope: ClariusAxes<"rad/s">;
    readonly magnetometer: ClariusAxes<ClariusMagnetometerUnit>;
    readonly magnetometerUnitSource: "unresolved-source-conflict" | "caller";
}
export type ClariusTgcHeader = Native<{
    frames?: number;
}>;
export interface ClariusTgcRecord {
    readonly kind: "tgc";
    readonly timestampNs: bigint;
    readonly curve: readonly ClariusTgcPoint[];
    readonly raw: string;
}
export interface ClariusSidecarMap {
    metadata: ClariusMetadataRecord;
    imu: ClariusImuRecord;
    tgc: ClariusTgcRecord;
}
export type ClariusSidecarKind = keyof ClariusSidecarMap;
export interface ClariusSidecarParseOptions {
    /** Default1MiB,max16MiB per metadata/IMU document. */ readonly maxDocumentBytes?: number;
    /** Default200000,max1000000 keys/values. */ readonly maxValues?: number;
    /** Default32,max64 block/flow nesting. */ readonly maxDepth?: number;
    /** Default64KiB,max1MiB per physical line. */ readonly maxLineBytes?: number;
    /** Native source unit conflict stays unresolved unless the host explicitly labels its exact source. */ readonly magnetometerUnit?: ClariusMagnetometerUnit;
}
export type ClariusSidecarInput = string | ClariusRawInput;
export interface ClariusSidecarOptions<K extends ClariusSidecarKind = ClariusSidecarKind> extends ClariusSidecarParseOptions {
    /** Default64MiB,max1GiB;source size checked before array/text snapshots. */ readonly maxFileBytes?: number;
    /** Default64KiB,max1MiB. At most one current range chunk plus one bounded document is held. */ readonly chunkBytes?: number;
    /** Default1000000,max10000000. */ readonly maxRecords?: number;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly signal?: AbortSignal;
    /** Awaited inside the whole-read deadline;no background callback,record queue or reentrant reader. */ readonly onRecord?: (record: ClariusSidecarMap[K]) => void | Promise<void>;
}
export interface ClariusSidecarReading<K extends ClariusSidecarKind> {
    readonly record: ClariusSidecarMap[K] | null;
    readonly done: boolean;
    /** Uninterpreted trailing blank/comment/separator text at EOF. */ readonly tail?: string;
}
export type ClariusSidecarSource<P extends ClariusSidecarInput> = P extends BinaryFileSource ? P : BinaryFileSource;
export interface ClariusSidecarRecording<K extends ClariusSidecarKind, P extends ClariusSidecarInput = ClariusSidecarInput> {
    readonly kind: K;
    readonly closed: boolean;
    readonly api: {
        source(): ClariusSidecarSource<P>;
        /** Available after a TGC read discovers the header;never triggers I/O. */ header(): Readonly<{
            native: ClariusTgcHeader;
            raw: string;
        }> | undefined;
        readonly lastCloseResult: {
            readonly forced: boolean;
        } | undefined;
    };
    read(): Promise<ClariusSidecarReading<K>>;
    stats(): Readonly<{
        recordsRead: number;
        bytesRead: number;
        cachedRecords: 0;
        closed: boolean;
    }>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export interface ClariusSidecarDeviceOptions<Input, K extends ClariusSidecarKind, P extends ClariusSidecarInput = ClariusSidecarInput> extends Omit<ClariusSidecarOptions<K>, "signal"> {
    readonly open: (input: Input, signal: AbortSignal) => OwnedFileInput<P> | Promise<OwnedFileInput<P>>;
}
export interface ClariusMetadataMatch {
    readonly header: ClariusRawHeader;
    readonly metadata: ClariusMetadataRecord;
    readonly checked: readonly string[];
}
export {};
