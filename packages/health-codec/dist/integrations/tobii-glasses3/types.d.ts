import type { SourceIdentity } from "../../core/index.js";
import type { JsonValue, LosslessJsonValue } from "../../files/json.js";
import type { Glasses3Properties, Glasses3Actions, Glasses3Signals, Glasses3WritableProperties, Glasses3ObjectPath } from "./api-types.js";
export type Glasses3Json = JsonValue;
export type Glasses3JsonObject = {
    readonly [key: string]: Glasses3Json;
};
export type Glasses3Vector2 = readonly [number | null, number | null];
export type Glasses3Vector3 = readonly [
    number | null,
    number | null,
    number | null
];
export interface Glasses3EyeData {
    readonly gazeorigin?: Glasses3Vector3 | null;
    readonly gazedirection?: Glasses3Vector3 | null;
    readonly pupildiameter?: number | null;
    readonly [key: string]: Glasses3Json | undefined;
}
/** Missing/null fields retain native tracking-invalid meaning. No synthetic validity score,eye average or interpolation. */
export interface Glasses3GazeData {
    readonly gaze2d?: Glasses3Vector2 | null;
    readonly gaze3d?: Glasses3Vector3 | null;
    readonly eyeleft?: Glasses3EyeData | null;
    readonly eyeright?: Glasses3EyeData | null;
    readonly [key: string]: unknown;
}
/** Fields can arrive independently. Frame depends on firmware;the receiver never rotates axes. */
export interface Glasses3ImuData {
    readonly accelerometer?: Glasses3Vector3 | null;
    readonly gyroscope?: Glasses3Vector3 | null;
    readonly magnetometer?: Glasses3Vector3 | null;
    readonly [key: string]: Glasses3Json | undefined;
}
export interface Glasses3EventData {
    readonly tag: string;
    readonly object: Glasses3Json;
    readonly [key: string]: Glasses3Json;
}
export interface Glasses3SyncData {
    readonly direction: string;
    readonly value: number;
    readonly [key: string]: Glasses3Json;
}
export interface Glasses3Sample<K extends string, D> {
    readonly type: K;
    readonly timestamp: number;
    readonly data: D;
}
export interface Glasses3Response<T> {
    readonly data: T;
    /** Exact parsed message and original text;source-specific fields survive unchanged. */
    readonly raw: Glasses3JsonObject;
    readonly text: string;
}
export interface Glasses3Signal<P extends keyof Glasses3Signals = keyof Glasses3Signals> {
    readonly path: P;
    readonly signalId: number;
    readonly body: Glasses3Signals[P];
    readonly raw: Glasses3JsonObject;
    readonly text: string;
}
export interface Glasses3Subscription<P extends keyof Glasses3Signals> {
    readonly path: P;
    readonly signalId: number;
    /** Idempotent acknowledged native unsubscription. No reconnect/retry on ambiguous timeout. */
    stop(): Promise<Glasses3Response<boolean>>;
}
export interface Glasses3RequestOptions {
    readonly signal?: AbortSignal;
}
export interface Glasses3Socket {
    readonly readyState: number;
    readonly url: string;
    readonly protocol: string;
    readonly bufferedAmount: number;
    send(text: string): void;
    close(code?: number, reason?: string): void;
    addEventListener(type: string, listener: EventListener): void;
    removeEventListener(type: string, listener: EventListener): void;
}
export interface Glasses3Options {
    /** Explicit ws(s) URL,normally ws://selected-host/websocket. No discovery,credentials,redirects or plaintext fallback. */ readonly url: string;
    readonly socketFactory?: (url: string, protocol: "g3api") => Glasses3Socket;
    readonly fetch?: typeof fetch;
    readonly signal?: AbortSignal;
    /** Whole connect/each RPC/HTTP deadline,default5s,max120s. */ readonly timeoutMs?: number;
    /** Default2s,max30s. forced close reports an unacknowledged socket shutdown. */ readonly closeTimeoutMs?: number;
    /** Default1MiB,max8MiB,text bytes per message/HTTP body;bounded JSON has depth32/32768values. */ readonly maxMessageBytes?: number;
    /** Default16,max128 pending RPCs;no request backlog. */ readonly maxPendingRequests?: number;
    /** Default32,max128 exclusive native signal subscriptions. */ readonly maxSubscriptions?: number;
    /** Default64KiB,max1MiB including bufferedAmount. */ readonly maxSendBytes?: number;
    /** Callback promises are not awaited by the socket receiver;default64/max256 in flight before a visible capacity fault. */ readonly maxInFlightSignals?: number;
    /** Aggregate callback retention estimate (8bytes/text code unit+1024/message),default8MiB/max64MiB. */ readonly maxInFlightSignalBytes?: number;
}
export declare class Glasses3Error extends Error {
    readonly code: "input" | "format" | "capacity" | "ownership" | "closed" | "aborted" | "deadline" | "transport" | "remote" | "busy" | "identity";
    readonly remote?: {
        readonly code: number;
        readonly message: string;
    } | undefined;
    constructor(code: "input" | "format" | "capacity" | "ownership" | "closed" | "aborted" | "deadline" | "transport" | "remote" | "busy" | "identity", remote?: {
        readonly code: number;
        readonly message: string;
    } | undefined);
}
export interface Glasses3ObjectDescription {
    /** Native int64 range limits in firmware help remain exact bigint when outside the safe-number range. */
    readonly properties: {
        readonly [key: string]: LosslessJsonValue;
    };
    readonly actions: {
        readonly [key: string]: LosslessJsonValue;
    };
    readonly signals: {
        readonly [key: string]: LosslessJsonValue;
    };
    readonly children: readonly string[];
    readonly [key: string]: LosslessJsonValue;
}
export interface Glasses3Client {
    readonly closed: boolean;
    get<P extends keyof Glasses3Properties>(path: P, options?: Glasses3RequestOptions): Promise<Glasses3Response<Glasses3Properties[P]>>;
    set<P extends keyof Glasses3WritableProperties>(path: P, value: Glasses3WritableProperties[P], options?: Glasses3RequestOptions): Promise<Glasses3Response<boolean>>;
    call<P extends keyof Glasses3Actions>(path: P, args: Glasses3Actions[P]["args"], options?: Glasses3RequestOptions): Promise<Glasses3Response<Glasses3Actions[P]["result"]>>;
    /** One subscriber per native path. Subscribers must handle rejection;unknown/retired signal IDs are counted and ignored. */
    subscribe<P extends keyof Glasses3Signals>(path: P, onSignal: (signal: Glasses3Signal<P>) => void | Promise<void>, options?: Glasses3RequestOptions): Promise<Glasses3Subscription<P>>;
    /** Explicit HTTP help snapshot;enumerates current recordings/children without embedding observed IDs in the package. */
    describe(path: Glasses3ObjectPath, options?: Glasses3RequestOptions): Promise<{
        readonly data: Glasses3ObjectDescription;
        readonly text: string;
    }>;
    /** Native /logs is an encrypted opaque firmware diagnostic download. No decrypt,extract or automatic upload. Same byte/deadline bound. */
    downloadLogs(options?: Glasses3RequestOptions): Promise<{
        readonly data: Uint8Array;
        readonly contentType: string | null;
    }>;
    onFailure(callback: (error: Glasses3Error) => void): () => void;
    stats(): Readonly<{
        pendingRequests: number;
        subscriptions: number;
        inFlightSignals: number;
        ignoredMessages: number;
    }>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export type Glasses3Metric = "gaze" | "pupil" | "accelerometer" | "gyroscope" | "magnetometer" | "events";
export interface Glasses3DeviceConfig extends Omit<Glasses3Options, "signal"> {
    readonly source: SourceIdentity;
    /** Exact reported recording-unit serial checked before any stream is enabled. Not cryptographic identity. */ readonly serial: string;
    readonly expectedFirmware?: string;
    readonly maxBufferedReadings?: number;
    readonly maxBufferedBytes?: number;
}
export interface Glasses3Metadata {
    readonly serial: string;
    readonly firmware: string;
    /** Configured device setting,not an observed rudimentary emission rate. */ readonly configuredGazeFrequencyHz: number;
    readonly clock: "native-rudimentary-seconds-no-utc";
    readonly coordinateFrame: "native-unmodified";
}
interface Glasses3ReadingBase {
    readonly source: Readonly<SourceIdentity>;
    readonly sequence: number;
    readonly timestamp: number;
    readonly clockId: string;
    readonly metadata: Glasses3Metadata;
}
export type Glasses3Reading = Glasses3ReadingBase & ({
    readonly kind: "gaze";
    readonly native: Glasses3Signal<"/rudimentary:gaze">;
} | {
    readonly kind: "imu";
    readonly native: Glasses3Signal<"/rudimentary:imu">;
} | {
    readonly kind: "event";
    readonly native: Glasses3Signal<"/rudimentary:event">;
} | {
    readonly kind: "sync-port";
    readonly native: Glasses3Signal<"/rudimentary:sync-port">;
});
export interface Glasses3Connection {
    readonly closed: boolean;
    readonly client: Glasses3Client;
    readonly metadata: Glasses3Metadata;
    start(kind: "gaze" | "imu" | "events"): Promise<void>;
    stop(): Promise<void>;
    readonly lastCloseResult: {
        readonly forced: boolean;
    } | undefined;
    close(): Promise<void>;
}
export {};
