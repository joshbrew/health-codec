import type { SourceIdentity } from "../../../core/index.js";
import type { ViatomFrame } from "../types.js";
import type { ViatomCheckmeCalendar } from "../checkme/calendar.js";
import type { ViatomCheckmeLogDownloadOptions } from "../checkme/types.js";
import type { ViatomCheckmeLeNativeOptions, ViatomCheckmeLeInfoPins, ViatomCheckmeLeInfo, ViatomCheckmeLeNativeConnection, ViatomCheckmeLeDownload, ViatomCheckmeLeNativeMetadata } from "../checkme-le/native-types.js";
export interface ViatomCheckmePodInfoPins extends ViatomCheckmeLeInfoPins {
    readonly BranchCode: string;
}
export interface ViatomCheckmePodInfo extends ViatomCheckmeLeInfo {
    readonly BranchCode: string;
}
export interface ViatomCheckmePodOptions extends Omit<ViatomCheckmeLeNativeOptions, "profile" | "expectedInfo"> {
    readonly profile: "checkme-pod-classic-v1";
    readonly expectedInfo: ViatomCheckmePodInfoPins;
}
export interface ViatomCheckmePodMetadata extends Omit<ViatomCheckmeLeNativeMetadata, "profile" | "info"> {
    readonly profile: "checkme-pod-classic-v1";
    readonly info: ViatomCheckmePodInfo;
}
export interface ViatomCheckmePodParameters {
    /** Full source u16 values including0/65535;only documented zero-invalid masks are projected by getters. */
    readonly heartRate: number;
    readonly oxygenSaturation: number;
    readonly perfusionIndexRaw: number;
    readonly perfusionIndexPercent: number;
    readonly temperatureRaw: number;
    readonly temperatureCelsius: number;
    readonly sensorFlagsRaw: number;
    readonly oxygenProbeState: number;
    readonly temperatureProbeState: number;
    readonly unknownSensorBits: number;
    readonly batteryState: number;
    readonly batteryPercent: number;
    readonly runStatus: number;
    /** All20 parameter bytes,including9 unused/reserved bytes. */ readonly raw: Uint8Array;
}
export interface ViatomCheckmePodWave {
    readonly values: Int16Array;
    readonly raw: Uint8Array;
    readonly declaredSamples: number;
    readonly unit: "native-count";
    /** Documented waveform rate;not a native sample counter,query rate or UTC clock. */ readonly sampleRateHz: 125;
    readonly clockBasis: "sample-index-within-response";
}
export interface ViatomCheckmePodLive {
    readonly profile: "checkme-pod-param20-i16-v1";
    readonly parameters: ViatomCheckmePodParameters;
    readonly wave: ViatomCheckmePodWave;
    readonly raw: Uint8Array;
}
export interface ViatomCheckmePodReading {
    readonly kind: "checkme-pod-live";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly receivedTimeMs: number;
    readonly data: ViatomCheckmePodLive;
    readonly raw: ViatomFrame;
}
export interface ViatomCheckmePodRecord {
    readonly calendar: ViatomCheckmeCalendar;
    readonly leadType: number;
    readonly oxygenSaturation: number;
    readonly heartRate: number;
    readonly perfusionIndexRaw: number;
    readonly perfusionIndexPercent: number;
    readonly temperatureRaw: number;
    readonly temperatureCelsius: number;
    /** All17 bytes,including reserved13..16. Block-owned view;duplicates/order remain native. */ readonly raw: Uint8Array;
}
export interface ViatomCheckmePodLogOptions {
    readonly profile: "checkme-pod-oxit17-v1";
    readonly checksum: "preserve";
    /** Default4MiB,hard64MiB. */ readonly maxBytes?: number;
    /** Default1000000,hard8000000 complete records;remainders rejected. */ readonly maxRecords?: number;
}
export interface ViatomCheckmePodLogHeader {
    readonly profile: "checkme-pod-oxit17-v1";
    readonly records: number;
    readonly bytes: number;
    readonly stride: 17;
    readonly integrity: "unverified";
    readonly clockBasis: "record-index";
}
export interface ViatomCheckmePodLogBlock {
    readonly start: number;
    readonly count: number;
    readonly done: boolean;
    readonly records: readonly ViatomCheckmePodRecord[];
    readonly raw: Uint8Array;
}
export interface ViatomCheckmePodLog {
    readonly closed: boolean;
    metadata(): ViatomCheckmePodLogHeader;
    bytes(): Uint8Array;
    /** Sequential finite read,default256,max4096 rows. */ readBlock(count?: number): ViatomCheckmePodLogBlock;
    close(): {
        readonly forced: false;
    };
}
export interface ViatomCheckmePodConnection extends Omit<ViatomCheckmeLeNativeConnection, "getInfo" | "readLog" | "metadata"> {
    getInfo(): Promise<ViatomCheckmePodInfo>;
    metadata(): ViatomCheckmePodMetadata;
    /** One0x20 demand request;no autonomous timer,measurement start or background drain. */ read(): Promise<ViatomCheckmePodReading>;
    /** Known oxi_T.dat download and strict17-byte format validation. No per-record filename inference. */ readLog(options?: ViatomCheckmeLogDownloadOptions): Promise<ViatomCheckmeLeDownload & {
        readonly metadata: ViatomCheckmePodLogHeader;
    }>;
}
