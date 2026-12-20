import type { ManusSdk } from './types.js';
import type { ManusHapticsStatus } from './native-haptics.js';
/** SDK callback data copied before returning to the SDK. Native clocks/identities/units are retained. */
export interface ManusNativePayloads {
    readonly connected: ManusSdk.ManusHost;
    /** Source loss is terminal;the copied host is retained in close.lastDisconnect. */
    readonly disconnected: ManusSdk.ManusHost;
    /** Explicit SDK byte length;bytes may contain NUL or non-UTF8 data. Never logged implicitly. */
    readonly log: {
        readonly severity: ManusSdk.LogSeverity;
        readonly length: number;
        readonly bytes: Uint8Array;
    };
    readonly landscape: {
        readonly landscape: ManusSdk.Landscape;
        readonly gestureNames?: readonly ManusSdk.GestureLandscapeData[];
    };
    readonly ergonomics: ManusSdk.ErgonomicsStream;
    readonly system: ManusSdk.SystemMessage;
    readonly trackers: {
        readonly info: ManusSdk.TrackerStreamInfo;
        readonly trackers: readonly ManusSdk.TrackerData[];
    };
    readonly skeletons: {
        readonly info: ManusSdk.SkeletonStreamInfo;
        readonly skeletons: readonly {
            readonly info: ManusSdk.SkeletonInfo;
            readonly nodes: readonly ManusSdk.SkeletonNode[];
        }[];
    };
    readonly rawSkeletons: {
        readonly info: ManusSdk.SkeletonStreamInfo;
        readonly skeletons: readonly {
            readonly info: ManusSdk.RawSkeletonInfo;
            readonly nodes: readonly ManusSdk.SkeletonNode[];
            readonly nodeInfo?: readonly ManusSdk.NodeInfo[];
        }[];
    };
    readonly rawDevices: {
        readonly info: ManusSdk.RawDeviceDataInfo;
        readonly devices: readonly ManusSdk.RawDeviceData[];
    };
    /** Preserves callback index,each64-element native chunk's identity/counts,and user-vs-glove sets. */
    readonly gestures: {
        readonly info: ManusSdk.GestureStreamInfo;
        readonly sets: readonly {
            readonly sourceIndex: number;
            readonly chunks: readonly ManusSdk.GestureProbabilities[];
        }[];
    };
}
export type ManusNativeStream = keyof ManusNativePayloads;
export type ManusNativeRecord<S extends ManusNativeStream = ManusNativeStream> = {
    [K in S]: {
        readonly stream: K;
        /** Owner delivery order,not an SDK packet or acquisition counter. */ readonly sequence: number;
        /** Callback entry time in this process's monotonic clock domain;not UTC or interchangeable with another process. */ readonly receivedMonotonicNs: bigint;
        readonly payload: ManusNativePayloads[K];
    };
}[S];
export interface ManusNativeConnectionInfo {
    readonly sdkVersion: string;
    readonly coreVersion: string;
    readonly sessionId: number;
    readonly compatible: boolean;
    readonly host: ManusSdk.ManusHost;
}
/** Local SDK cleanup progress. No physical actuation/acquisition acknowledgment is implied. */
export interface ManusNativeClose {
    /** Present when the host explicitly configured native haptic ownership. Uncertain cues remain visible. */
    readonly haptics?: ManusHapticsStatus;
    readonly forced: boolean;
    readonly initialized: boolean;
    readonly callbacksDrained: boolean;
    readonly disconnectAttempted: boolean;
    readonly shutdownAttempted: boolean;
    readonly initializeCode?: ManusSdk.SDKReturnCode;
    readonly disconnectCode?: ManusSdk.SDKReturnCode;
    readonly shutdownCode?: ManusSdk.SDKReturnCode;
    readonly lastDisconnect?: ManusSdk.ManusHost;
    readonly physicalConfirmation: 'not-reported';
}
