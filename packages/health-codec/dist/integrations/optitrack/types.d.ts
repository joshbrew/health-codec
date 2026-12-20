import type { DatagramFeedOptions, DatagramFeed, DatagramErrorCode, SourceDatagram } from "../../local/datagrams.js";
import type { SourceIdentity } from "../../core/index.js";
/** Raw bytes on version failure are explicit native diagnostics,never included in the error message. */
export declare class NatNetError extends Error {
    readonly code: DatagramErrorCode | "version";
    readonly raw?: Uint8Array | undefined;
    constructor(code: DatagramErrorCode | "version", raw?: Uint8Array | undefined);
}
export declare const natNetProfile: "natnet-4.2";
export type NatNetVector3 = readonly [number, number, number];
/** Native x,y,z,w. No normalization,sign change or frame conversion. */
export type NatNetQuaternion = readonly [number, number, number, number];
export interface NatNetRigidBody {
    readonly id: number;
    readonly position: NatNetVector3;
    readonly orientation: NatNetQuaternion;
    readonly meanError: number;
    readonly params: number;
    readonly trackingValid: boolean;
    readonly finite: boolean;
}
export interface NatNetMarker {
    readonly id: number;
    readonly position: NatNetVector3;
    readonly size: number;
    readonly params: number;
    /** Original native residual;no reference sample's display scaling. */ readonly residual: number;
    readonly finite: boolean;
}
export interface NatNetAnalog {
    readonly id: number;
    /** Native channel order,index0-based,with independently sized sample batches. */ readonly channels: readonly {
        readonly index: number;
        readonly samples: Float32Array;
        readonly finite: Uint8Array;
    }[];
}
export interface NatNetFrame {
    readonly kind: "frame";
    readonly frameNumber: number;
    readonly markerSets: readonly {
        readonly name: string;
        readonly positions: readonly NatNetVector3[];
    }[];
    readonly otherMarkers: readonly NatNetVector3[];
    readonly rigidBodies: readonly NatNetRigidBody[];
    readonly skeletons: readonly {
        readonly id: number;
        readonly rigidBodies: readonly NatNetRigidBody[];
    }[];
    readonly assets: readonly {
        readonly id: number;
        readonly rigidBodies: readonly NatNetRigidBody[];
        readonly markers: readonly NatNetMarker[];
    }[];
    readonly labeledMarkers: readonly NatNetMarker[];
    readonly forcePlates: readonly NatNetAnalog[];
    readonly devices: readonly NatNetAnalog[];
    readonly timecode: number;
    readonly timecodeSubframe: number;
    /** Native double timestamp. No UTC/origin/drift interpretation. */ readonly timestamp: number;
    /** Original host-clock UInt64 ticks. Frequency/domain must be independently established. */
    readonly cameraMidExposureTicks: bigint;
    readonly cameraDataReceivedTicks: bigint;
    readonly transmitTicks: bigint;
    /** Native uint32 words. Presence/epoch/fraction scale are not inferred to be UTC. */ readonly precisionSeconds: number;
    readonly precisionFraction: number;
    readonly params: number;
    readonly recording: boolean;
    readonly trackedModelsChanged: boolean;
    readonly completeness: "single-packet";
}
export interface NatNetRigidDescription {
    readonly name: string;
    readonly id: number;
    readonly parentId: number;
    readonly offset: NatNetVector3;
    /** Added by4.2;required by this exact profile. */ readonly orientationOffset: NatNetQuaternion;
    readonly markers: readonly {
        readonly position: NatNetVector3;
        readonly requiredLabel: number;
        readonly name: string;
    }[];
}
export type NatNetDescription = {
    readonly type: 0;
    readonly kind: "marker-set";
    readonly name: string;
    readonly markerNames: readonly string[];
    readonly raw: Uint8Array;
} | {
    readonly type: 1;
    readonly kind: "rigid-body";
    readonly body: NatNetRigidDescription;
    readonly raw: Uint8Array;
} | {
    readonly type: 2;
    readonly kind: "skeleton";
    readonly name: string;
    readonly id: number;
    readonly rigidBodies: readonly NatNetRigidDescription[];
    readonly raw: Uint8Array;
} | {
    readonly type: 3;
    readonly kind: "force-plate";
    readonly id: number;
    readonly serial: string;
    readonly width: number;
    readonly length: number;
    readonly origin: NatNetVector3;
    /** Native row-major12x12 values,unapplied. */ readonly calibration: readonly (readonly number[])[];
    readonly corners: readonly NatNetVector3[];
    readonly plateType: number;
    readonly channelDataType: number;
    readonly channelNames: readonly string[];
    readonly raw: Uint8Array;
} | {
    readonly type: 4;
    readonly kind: "device";
    readonly id: number;
    readonly name: string;
    readonly serial: string;
    readonly deviceType: number;
    readonly channelDataType: number;
    readonly channelNames: readonly string[];
    readonly raw: Uint8Array;
} | {
    readonly type: 5;
    readonly kind: "camera";
    readonly name: string;
    readonly position: NatNetVector3;
    readonly orientation: NatNetQuaternion;
    readonly raw: Uint8Array;
} | {
    readonly type: 6;
    readonly kind: "asset";
    readonly name: string;
    readonly assetType: number;
    readonly id: number;
    readonly rigidBodies: readonly NatNetRigidDescription[];
    readonly markers: readonly {
        readonly name: string;
        readonly id: number;
        readonly position: NatNetVector3;
        readonly size: number;
        readonly params: number;
    }[];
    readonly raw: Uint8Array;
} | {
    readonly type: number;
    readonly kind: "unknown";
    readonly raw: Uint8Array;
};
export type NatNetData = NatNetFrame | {
    readonly kind: "model-definitions";
    readonly descriptions: readonly NatNetDescription[];
} | {
    readonly kind: "server-info";
    readonly application: string;
    readonly applicationVersion: readonly [number, number, number, number];
    readonly natNetVersion: readonly [number, number, number, number];
    /** Packed sSender_Server extension;absent on a common-prefix-only response. Never followed as a connection instruction. */ readonly connection?: {
        readonly highResClockFrequency: bigint;
        readonly dataPort: number;
        readonly isMulticast: boolean;
        readonly multicastAddress: readonly [number, number, number, number];
    };
    /** Uninterpreted bytes after the checked prefix/extension. */ readonly extra: Uint8Array;
} | {
    readonly kind: "response-code";
    readonly value: number;
} | {
    readonly kind: "response-text" | "message";
    readonly text: string;
} | {
    readonly kind: "bitstream-change";
    readonly params: number;
} | {
    readonly kind: "unknown";
    readonly payload: Uint8Array;
};
export interface NatNetPacket {
    readonly messageId: number;
    readonly payloadBytes: number;
    readonly data: NatNetData;
    /** One owned original packet;all native subviews reference this snapshot. */ readonly raw: Uint8Array;
}
export interface NatNetDecodeOptions {
    readonly profile: typeof natNetProfile;
    readonly maxDatagramBytes?: number;
    /** Aggregate records,strings,channels and samples,default4096,max32768. */ readonly maxItems?: number;
    /** Per native UTF8 byte string,default4096,max65507. */ readonly maxStringBytes?: number;
}
export interface NatNetOptions extends DatagramFeedOptions, NatNetDecodeOptions {
}
export interface NatNetReading {
    readonly source: SourceIdentity;
    readonly packet: NatNetPacket;
    readonly receivedTimeMs: number;
    readonly receivedDatagramIndex: number;
    readonly peer?: SourceDatagram["peer"];
    readonly clock: "natnet-native-timestamp-no-utc";
    readonly clockId: string;
}
export interface NatNetConnection extends DatagramFeed<NatNetReading> {
    readonly profile: typeof natNetProfile;
}
export declare const natNetSignalMetrics: readonly ["emg", "ecg", "eeg", "ppg", "eda", "pressure", "temperature", "accelerometer", "gyroscope", "magnetometer", "power", "respiration"];
export type NatNetSignalMetric = (typeof natNetSignalMetrics)[number];
/** Explicit source ID/channel binding. No force/voltage/sensor/unit inference. */
export interface NatNetChannel {
    readonly kind: "force-plate" | "device";
    readonly id: number;
    readonly channel: number;
}
export type NatNetChannels = Partial<{
    readonly [K in NatNetSignalMetric]: readonly NatNetChannel[];
}>;
export type NatNetMetric<C extends NatNetChannels> = "activity" | "events" | "profile" | Extract<keyof C, NatNetSignalMetric>;
export type NatNetAnyMetric = "activity" | "events" | "profile" | NatNetSignalMetric;
