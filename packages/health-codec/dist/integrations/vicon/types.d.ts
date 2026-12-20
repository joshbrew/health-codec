import type { OscMessage, OscDatagram, OscDecodeOptions } from "../../local/osc.js";
import type { DatagramFeedOptions, DatagramFeed, DatagramErrorCode, SourceDatagram } from "../../local/datagrams.js";
import type { SourceIdentity } from "../../core/index.js";
export declare class ViconError extends Error {
    readonly code: DatagramErrorCode;
    constructor(code: DatagramErrorCode);
}
export declare const viconOscProfile: "tracker-4.3-osc";
export type ViconVector3 = readonly [number, number, number];
/** Original flat9 matrix entries;no transpose,row/column convention or axis transform is inferred. */
export type ViconMatrix3 = readonly [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number
];
export interface ViconTimecode {
    readonly hours: number;
    readonly minutes: number;
    readonly seconds: number;
    readonly frames: number;
    readonly subframes: number;
    readonly fieldFlag: number;
    readonly standard: number;
    readonly subframesPerFrame: number;
    readonly userBits: number;
}
interface FrameBase {
    readonly kind: "frame";
    readonly frameRate: number;
    readonly timecode?: ViconTimecode;
    readonly finite: boolean;
    readonly native: OscMessage;
}
/** Vendor documentation calls this field long without specifying a wire width. The explicit OSC tag selects signed32 or exact signed64;no size guess or narrowing. */
export type ViconFrame = FrameBase & ({
    readonly numberType: "i";
    readonly frameNumber: number;
} | {
    readonly numberType: "h";
    readonly frameNumber: bigint;
});
export interface ViconSegment {
    readonly kind: "segment";
    readonly subject?: string;
    readonly name: string;
    readonly translation: ViconVector3;
    readonly rotation: ViconMatrix3;
    readonly finite: boolean;
    readonly unit: "native-unspecified";
    readonly coordinateFrame: "native-global-unmodified";
    readonly native: OscMessage;
}
export interface ViconMarker {
    readonly kind: "marker";
    readonly subject?: string;
    readonly name: string;
    readonly translation: ViconVector3;
    readonly finite: boolean;
    readonly unit: "native-unspecified";
    readonly native: OscMessage;
}
export interface ViconUnlabeled {
    readonly kind: "unlabeled";
    /** Native per-frame identifier. Not a stable marker/person ID. */ readonly index: string;
    readonly translation: ViconVector3;
    readonly finite: boolean;
    readonly unit: "native-unspecified";
    readonly native: OscMessage;
}
export interface ViconCentroid {
    readonly position: readonly [number, number];
    readonly radius: number;
    readonly finite: boolean;
}
export interface ViconCentroids {
    readonly kind: "centroids";
    readonly cameraId: string;
    readonly centroids: readonly ViconCentroid[];
    readonly unit: "native-unspecified";
    readonly native: OscMessage;
}
export interface ViconDeviceSamples {
    readonly kind: "device";
    readonly device: string;
    readonly output: string;
    readonly component: string;
    readonly samples: Float32Array;
    readonly finite: Uint8Array;
    readonly unit: "native-unspecified";
    readonly native: OscMessage;
}
export interface ViconUnknown {
    readonly kind: "unknown";
    readonly native: OscMessage;
}
export type ViconRecord = ViconFrame | ViconSegment | ViconMarker | ViconUnlabeled | ViconCentroids | ViconDeviceSamples | ViconUnknown;
export type ViconMotionRecord = ViconSegment | ViconMarker | ViconUnlabeled | ViconCentroids;
export interface ViconOscDecodeOptions extends OscDecodeOptions {
    readonly profile: typeof viconOscProfile;
    /** Numeric values per native message. Default4096,max16384;frame/count overhead is bounded separately. */
    readonly maxValuesPerMessage?: number;
}
export interface ViconOscPacket extends OscDatagram {
    readonly frame: ViconFrame;
    readonly records: readonly ViconRecord[];
    readonly completeness: "datagram-only";
}
export interface ViconOscOptions extends DatagramFeedOptions, ViconOscDecodeOptions {
}
export interface ViconReading {
    readonly source: SourceIdentity;
    readonly packet: ViconOscPacket;
    readonly receivedTimeMs: number;
    readonly receivedDatagramIndex: number;
    readonly peer?: SourceDatagram["peer"];
    readonly clock: "vicon-native-frame-no-utc";
    readonly clockId: string;
}
export interface ViconConnection extends DatagramFeed<ViconReading> {
    readonly profile: typeof viconOscProfile;
}
export declare const viconSignalMetrics: readonly ["emg", "ecg", "eeg", "ppg", "eda", "pressure", "temperature", "accelerometer", "gyroscope", "magnetometer", "power", "respiration"];
export type ViconSignalMetric = (typeof viconSignalMetrics)[number];
/** Exact named vendor device/output/component. The host declares sensor meaning;no matching by substring,position or guessed model. */
export interface ViconChannel {
    readonly device: string;
    readonly output: string;
    readonly component: string;
}
export type ViconChannels = Partial<{
    readonly [K in ViconSignalMetric]: readonly ViconChannel[];
}>;
export type ViconMetric<C extends ViconChannels> = "activity" | "events" | Extract<keyof C, ViconSignalMetric>;
export type ViconAnyMetric = "activity" | "events" | ViconSignalMetric;
export {};
