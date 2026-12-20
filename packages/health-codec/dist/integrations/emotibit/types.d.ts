import type { SourceIdentity } from "../../core/index.js";
import type { HealthEvent } from "../../api/types.js";
import type { EmotiBitInfoFile, EmotiBitStreamInfo } from "./metadata.js";
import type { SourceDatagram, DatagramPort, DatagramCloseReport } from "../../local/datagrams.js";
export declare class EmotiBitError extends Error {
    readonly code: "input" | "format" | "version" | "capacity" | "busy" | "closed" | "aborted" | "deadline" | "transport" | "ownership";
    constructor(code: "input" | "format" | "version" | "capacity" | "busy" | "closed" | "aborted" | "deadline" | "transport" | "ownership");
}
/** Exact six-field native header,not a universal timestamp/sample schema. */
export interface EmotiBitHeader {
    /** Native uint32. Firmware uses millis(); wrap/reset and host-generated clock origins remain explicit. */ readonly timestamp: number;
    /** Native uint16; may wrap,repeat,or arrive out of order over UDP. */ readonly packetNumber: number;
    /** Native uint16 payload length; meaning can differ for text/composite versus scalar streams. */ readonly dataLength: number;
    readonly typeTag: string;
    readonly protocolVersion: number;
    /** Native uint8 reliability field; not a probability,percent-valid or clinical quality assessment. */ readonly dataReliability: number;
}
export interface EmotiBitPacket {
    readonly header: EmotiBitHeader;
    /** Exact original packet including LF if present. */ readonly raw: Uint8Array;
    /** Exact payload substring,without native packet delimiter. CSV quoting is not part of this protocol. */ readonly payload: string;
    /** All comma-separated payload tokens,including empties and optional terminal empty token. */ readonly tokens: readonly string[];
    /** Native End-of-Medium0x19 marker; untrusted/incomplete data is retained,not promoted to scalar samples. */ readonly truncated: boolean;
    readonly terminated: boolean;
}
export declare const emotiBitSignalTags: {
    readonly ppg: readonly ["PI", "PR", "PG"];
    readonly eda: readonly ["EA", "EL", "ER", "SA", "SF", "SR"];
    readonly temperature: readonly ["T0", "T1", "TH"];
    readonly accelerometer: readonly ["AX", "AY", "AZ"];
    readonly gyroscope: readonly ["GX", "GY", "GZ"];
    readonly magnetometer: readonly ["MX", "MY", "MZ"];
    readonly heartRate: readonly ["HR"];
    readonly oxygenSaturation: readonly ["O2"];
};
export type EmotiBitSignalMetric = keyof typeof emotiBitSignalTags;
export type EmotiBitMetric = EmotiBitSignalMetric | "events";
export type EmotiBitSignalTag = (typeof emotiBitSignalTags)[EmotiBitSignalMetric][number] | "BI" | "H0" | "BV" | "B%" | "SD";
export interface EmotiBitSignal<T extends EmotiBitSignalTag = EmotiBitSignalTag> {
    readonly tag: T;
    readonly header: EmotiBitHeader;
    /** Native scalar order only. No cross-axis alignment,upsampling,calibration or inferred sample timestamps/rate. */ readonly samples: Float64Array;
    /** 1=finite parsed scalar,0=native NaN/Inf. Reliability stays separate in header. */ readonly finite: Uint8Array;
    /** Protocol header contains no unit/calibration metadata. Use an independently verified firmware/profile binding before conversion. */ readonly unit: "native-unspecified";
    /** Optional explicitly host-bound .info.json declaration. No unit conversion/calibration or file/device identity verification is implied. */
    readonly metadata?: EmotiBitStreamInfo;
    /** Native packet reference including unedited lexical values. */ readonly raw: EmotiBitPacket;
}
export interface EmotiBitDatagram extends SourceDatagram {
}
export interface EmotiBitDatagramPort extends DatagramPort {
}
export interface EmotiBitOptions {
    readonly source: SourceIdentity;
    /** Optional external sidecar,explicitly selected by the host. Snapshotted/revalidated at connection;not live device negotiation. */
    readonly info?: EmotiBitInfoFile;
    /** Own a selected datagram feed. The protocol reader adds no discovery/control;an explicitly selected active transport factory may perform its documented pairing workflow. */ readonly openDatagrams: (signal: AbortSignal) => EmotiBitDatagramPort | Promise<EmotiBitDatagramPort>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly maxDatagramBytes?: number;
    readonly maxPacketsPerDatagram?: number;
}
export interface EmotiBitBatch {
    readonly source: SourceIdentity;
    readonly info?: EmotiBitInfoFile;
    readonly packets: readonly EmotiBitPacket[];
    /** Entire unchanged datagram,including separators and unknown/native control/log records. */ readonly raw: Uint8Array;
    readonly receivedTimeMs: number;
    readonly peer?: EmotiBitDatagram["peer"];
    readonly receivedDatagramIndex: number;
    readonly clock: "native-header-counter-no-sample-time-inference";
}
export interface EmotiBitCloseReport extends DatagramCloseReport {
}
export interface EmotiBitConnection {
    readonly closed: boolean;
    read(): Promise<EmotiBitBatch>;
    stats(): {
        readonly datagrams: number;
        readonly packets: number;
    };
    close(): Promise<EmotiBitCloseReport>;
}
export type EmotiBitDataMap = {
    readonly [K in EmotiBitSignalMetric]: readonly EmotiBitSignal<(typeof emotiBitSignalTags)[K][number]>[];
} & {
    readonly events: readonly HealthEvent[];
};
