import type { SourceIdentity } from "../../core/index.js";
import type { DatagramFeedOptions, DatagramFeed, SourceDatagram, DatagramErrorCode } from "../../local/datagrams.js";
export declare class MvnError extends Error {
    readonly code: DatagramErrorCode;
    constructor(code: DatagramErrorCode);
}
/** Original XYZ ordering. Native nonfinite values remain visible; inspect each record's finite flag. */
export type MvnVector3 = readonly [number, number, number];
/** Native real,i,j,k order. No normalization,sign flip,radian/degree conversion or frame transform. */
export type MvnQuaternion = readonly [number, number, number, number];
export interface MvnHeader {
    /** Exact two ASCII hex characters,including unknown codes. This is not a decimal integer. */
    readonly type: string;
    readonly sampleCounter: number;
    /** Exact uint8; bit7 marks the final datagram and bits0..6 contain the fragment index. */
    readonly datagramCounter: number;
    readonly fragmentIndex: number;
    readonly lastFragment: boolean;
    /** Count in this datagram,not the complete character or total sample. */
    readonly itemCount: number;
    /** Original uint32 elapsed recording milliseconds. May wrap/reset/repeat;not UTC or host time. */
    readonly timeCodeMs: number;
    readonly characterId: number;
    /** Raw 2019 header declarations. Not inferred from packet count or treated as authoritative for other packet kinds. */
    readonly bodySegments: number;
    readonly props: number;
    readonly fingerSegments: number;
    readonly reserved: readonly [number, number];
    readonly payloadBytes: number;
}
export interface MvnEulerSegment {
    readonly segmentId: number;
    readonly position: MvnVector3;
    readonly rotation: MvnVector3;
    readonly finite: boolean;
}
export interface MvnQuaternionSegment {
    readonly segmentId: number;
    readonly position: MvnVector3;
    readonly orientation: MvnQuaternion;
    readonly finite: boolean;
}
export interface MvnPoint {
    readonly pointId: number;
    readonly position: MvnVector3;
    readonly finite: boolean;
}
export interface MvnJoint {
    readonly parentPointId: number;
    readonly childPointId: number;
    readonly rotation: MvnVector3;
    readonly finite: boolean;
}
export interface MvnLinearSegment {
    readonly segmentId: number;
    readonly position: MvnVector3;
    readonly velocity: MvnVector3;
    readonly acceleration: MvnVector3;
    readonly finite: boolean;
}
export interface MvnAngularSegment {
    readonly segmentId: number;
    readonly orientation: MvnQuaternion;
    readonly angularVelocity: MvnVector3;
    readonly angularAcceleration: MvnVector3;
    readonly finite: boolean;
}
/** Explicit 68-byte vendor C++ layout. The older PDF's 44-byte type23 is a different,unsupported layout;never auto-detected. */
export interface MvnTracker {
    readonly segmentId: number;
    readonly orientation: MvnQuaternion;
    readonly freeAcceleration: MvnVector3;
    readonly acceleration: MvnVector3;
    readonly angularVelocity: MvnVector3;
    readonly magneticField: MvnVector3;
    readonly finite: boolean;
}
export interface MvnMetaLine {
    readonly text: string;
    readonly name?: string;
    readonly value?: string;
}
export interface MvnScaleSegment {
    readonly name: string;
    readonly position: MvnVector3;
    readonly finite: boolean;
}
export interface MvnScalePoint {
    readonly segmentId: number;
    readonly pointId: number;
    readonly name: string;
    readonly flags: number;
    readonly position: MvnVector3;
    readonly finite: boolean;
}
export interface MvnDataMap {
    readonly "01": {
        readonly kind: "euler";
        readonly segments: readonly MvnEulerSegment[];
    };
    readonly "02": {
        readonly kind: "quaternion";
        readonly segments: readonly MvnQuaternionSegment[];
    };
    readonly "03": {
        readonly kind: "points";
        readonly points: readonly MvnPoint[];
    };
    /** Pelvis/props global,other segments relative;separate Unity ordering,Y-up,left-handed. */
    readonly "05": {
        readonly kind: "unity";
        readonly segments: readonly MvnQuaternionSegment[];
    };
    /** Exact UTF8 text with all unknown/duplicate tags,empty values and malformed lines retained. A packet may update only some tags. */
    readonly "12": {
        readonly kind: "metadata";
        readonly text: string;
        readonly lines: readonly MvnMetaLine[];
    };
    /** One native subset;point-only packets do not replace a full model. No automatic skeleton cache or stitching. */
    readonly "13": {
        readonly kind: "scale";
        readonly segments: readonly MvnScaleSegment[];
        readonly points: readonly MvnScalePoint[];
    };
    readonly "20": {
        readonly kind: "joints";
        readonly joints: readonly MvnJoint[];
    };
    readonly "21": {
        readonly kind: "linear";
        readonly segments: readonly MvnLinearSegment[];
    };
    readonly "22": {
        readonly kind: "angular";
        readonly segments: readonly MvnAngularSegment[];
    };
    readonly "23": {
        readonly kind: "trackers";
        readonly trackers: readonly MvnTracker[];
    };
    readonly "24": {
        readonly kind: "center-of-mass";
        readonly position: MvnVector3;
        readonly finite: boolean;
    };
    readonly "25": {
        readonly kind: "time-code";
        readonly text: string;
    };
}
export type MvnKnownType = keyof MvnDataMap;
export type MvnPacket = {
    readonly [K in MvnKnownType]: {
        readonly header: MvnHeader & {
            readonly type: K;
        };
        readonly data: MvnDataMap[K];
        /** Fresh owned entire datagram,including unknown/reserved/native float bits. Do not mutate when sharing it with other consumers. */
        readonly raw: Uint8Array;
    };
}[MvnKnownType] | {
    readonly header: MvnHeader;
    readonly data: {
        readonly kind: "unknown";
    };
    readonly raw: Uint8Array;
};
/** One authoritative checked wire profile. No shape/size guessing or pre-2019 fallback. */
export declare const mvnWireProfile: "mvn2019-cpp68";
export interface MvnDecodeOptions {
    readonly profile: typeof mvnWireProfile;
    readonly maxDatagramBytes?: number;
    readonly maxStringBytes?: number;
    readonly maxScaleItems?: number;
}
export interface MvnOptions extends Omit<DatagramFeedOptions, "maxPacketsPerDatagram">, MvnDecodeOptions {
    /** Explicit character selection. Other characters are retained by native read(),but common getters skip them. */
    readonly characterId: number;
}
export interface MvnReading {
    readonly source: SourceIdentity;
    readonly packet: MvnPacket;
    readonly receivedTimeMs: number;
    readonly peer?: SourceDatagram["peer"];
    readonly receivedDatagramIndex: number;
    readonly clockId: string;
    readonly clock: "mvn-recording-milliseconds-no-utc";
    /** One datagram may be part of a larger sample. No whole-frame completion or loss count is inferred. */
    readonly completeness: "datagram-only";
}
export interface MvnConnection extends DatagramFeed<MvnReading> {
    readonly characterId: number;
    readonly profile: typeof mvnWireProfile;
}
export declare const mvnMetrics: readonly ["activity", "accelerometer", "gyroscope", "magnetometer", "profile", "events"];
export type MvnMetric = (typeof mvnMetrics)[number];
