import { type PullDeviceDefinition } from "../../api/pull.js";
import { emotiBitSignalTags, type EmotiBitSignalTag, type EmotiBitSignalMetric, type EmotiBitOptions, type EmotiBitDatagram, type EmotiBitCloseReport } from "./types.js";
import { type EmotiBitInfoFile, type EmotiBitStreamInfo } from "./metadata.js";
import type { SourceIdentity } from "../../core/index.js";
/** Native default oscOutputSettings.xml mapping at the audited Oscilloscope revision. Custom patchboards must be passed explicitly;no address-pattern dispatch. */
export declare const emotiBitOscDefaultPatch: Readonly<{
    readonly "/EmotiBit/0/PPG:RED": "PR";
    readonly "/EmotiBit/0/PPG:IR": "PI";
    readonly "/EmotiBit/0/PPG:GRN": "PG";
    readonly "/EmotiBit/0/HR": "HR";
    readonly "/EmotiBit/0/EDA": "EA";
    readonly "/EmotiBit/0/SCR:AMP": "SA";
    readonly "/EmotiBit/0/SCR:RIS": "SR";
    readonly "/EmotiBit/0/SCR:FREQ": "SF";
    readonly "/EmotiBit/0/HUMIDITY": "H0";
    readonly "/EmotiBit/0/ACC:X": "AX";
    readonly "/EmotiBit/0/ACC:Y": "AY";
    readonly "/EmotiBit/0/ACC:Z": "AZ";
    readonly "/EmotiBit/0/GYRO:X": "GX";
    readonly "/EmotiBit/0/GYRO:Y": "GY";
    readonly "/EmotiBit/0/GYRO:Z": "GZ";
    readonly "/EmotiBit/0/MAG:X": "MX";
    readonly "/EmotiBit/0/MAG:Y": "MY";
    readonly "/EmotiBit/0/MAG:Z": "MZ";
    readonly "/EmotiBit/0/THERM": "TH";
    readonly "/EmotiBit/0/TEMP": "T0";
}>;
export interface EmotiBitOscDecodeOptions {
    /** Maximum received datagram bytes,default65507;32–65507. */ readonly maxDatagramBytes?: number;
    /** Total messages+bundle containers,including root;default256,1–4096. Counts empty containers too. */ readonly maxPacketsPerDatagram?: number;
    /** Default8,1–16 nesting levels. */ readonly maxBundleDepth?: number;
    /** Default4096,1–16384 float arguments per message. */ readonly maxSamplesPerMessage?: number;
}
interface OscMessageBase {
    readonly address: string;
    readonly typeTags: string;
    /** Exact message subrange in an owned datagram snapshot. */ readonly raw: Uint8Array;
    readonly offset: number;
    /** Outer→inner native UInt64 NTP words. 1n means immediate;no sensor clock,era expansion,scheduling or synchronization is inferred. */
    readonly bundleTimeTags: readonly bigint[];
}
export type EmotiBitOscMessage = (OscMessageBase & {
    readonly format: "float32";
    readonly samples: Float32Array;
    readonly finite: Uint8Array;
}) | (OscMessageBase & {
    /** Non-float argument payload is opaque,not validated/interpreted. It is retained and never promoted to sensor data. */
    readonly format: "uninterpreted";
    readonly argumentPayload: Uint8Array;
});
export interface EmotiBitOscDatagram {
    readonly raw: Uint8Array;
    readonly messages: readonly EmotiBitOscMessage[];
}
/** Independent OSC receive codec for the vendor float-array profile,bare messages or bundles. Unknown addresses/type payloads remain raw;no CSV header reconstruction. */
export declare function decodeEmotiBitOscDatagram(input: Uint8Array, o?: EmotiBitOscDecodeOptions): EmotiBitOscDatagram;
export interface EmotiBitOscSignal<T extends EmotiBitSignalTag = EmotiBitSignalTag> {
    readonly tag: T;
    readonly address: string;
    readonly samples: Float32Array;
    readonly finite: Uint8Array;
    readonly unit: "native-unspecified";
    /** Optional explicitly host-bound sidecar declaration. No recalibration or sample timestamp interpolation. */ readonly metadata?: EmotiBitStreamInfo;
    readonly clock: "native-sensor-clock-not-forwarded";
    readonly raw: EmotiBitOscMessage;
}
export interface EmotiBitOscBatch extends EmotiBitOscDatagram {
    readonly source: SourceIdentity;
    readonly receivedTimeMs: number;
    readonly receivedDatagramIndex: number;
    readonly peer?: EmotiBitDatagram["peer"];
    readonly info?: EmotiBitInfoFile;
    readonly clock: "native-sensor-clock-not-forwarded";
}
export interface EmotiBitOscConnection {
    readonly closed: boolean;
    read(): Promise<EmotiBitOscBatch>;
    stats(): {
        readonly datagrams: number;
        readonly packets: number;
    };
    close(): Promise<EmotiBitCloseReport>;
}
export interface EmotiBitOscOptions extends EmotiBitOptions, EmotiBitOscDecodeOptions {
}
/** Passive OSC relay ownership,using the same deadline/lease/cancel/close coordinator as native datagrams. Never pairs with or controls the tracker. */
export declare function connectEmotiBitOsc(input: EmotiBitOscOptions): Promise<EmotiBitOscConnection>;
export type EmotiBitOscDataMap = {
    readonly [K in EmotiBitSignalMetric]: readonly EmotiBitOscSignal<(typeof emotiBitSignalTags)[K][number]>[];
};
type OscRoutes<M extends readonly EmotiBitSignalMetric[]> = {
    readonly [K in M[number]]: {
        read: (c: EmotiBitOscConnection) => Promise<EmotiBitOscBatch>;
        select: (b: EmotiBitOscBatch) => EmotiBitOscDataMap[K] | undefined;
    };
};
/** Common selected signal getters over an explicit Oscilloscope relay. No events/clock/counters absent from OSC are synthesized. .api.connection().read() retains every message. */
export declare function emotiBitOscDevice<const M extends readonly EmotiBitSignalMetric[]>(metrics: M, input: Omit<EmotiBitOscOptions, "signal"> & {
    readonly patch?: Readonly<Record<string, EmotiBitSignalTag>>;
}): PullDeviceDefinition<Record<string, never>, EmotiBitOscConnection, EmotiBitOscBatch, OscRoutes<M>>;
export {};
