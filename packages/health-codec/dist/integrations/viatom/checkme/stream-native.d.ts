import type { ViatomCheckmeStreamPortOptions, ViatomCheckmeStreamClose } from "./stream-types.js";
/** Private bounded acquisition engine;family wrappers snapshot policy and expose only their established controls. */
export declare function createCheckme43Stream<const P extends string, const R extends number, const C extends string, const K extends string, D>(input: ViatomCheckmeStreamPortOptions & {
    readonly profile: P;
    readonly sampleRateHz: R;
    readonly calibration: C;
    readonly headerByte3: "preserve" | number;
    readonly startup: "passive" | "request-byte01";
}, kind: K, decode: (raw: Uint8Array) => D): Readonly<{
    ready: Promise<void>;
    readonly closed: boolean;
    read(): Promise<{
        kind: K;
        source: import("../../../core/source.js").SourceIdentity;
        index: number;
        receivedTimeMs: number;
        data: D;
    } | null>;
    requestStream(): Promise<{
        raw: Uint8Array<ArrayBuffer>;
        acknowledgement: "transport-write-only";
    }>;
    metadata(): {
        profile: P;
        deviceId: string;
        source: import("../../../core/source.js").SourceIdentity;
        headerByte3: number | "preserve";
        calibration: C;
        identity: "selected-device-only";
        frameIntegrity: "not-established";
        documentedSampleRateHz: R;
        startup: "passive" | "request-byte01";
        readyScope: "request-byte01-written" | "subscribed";
        failureCode: "aborted" | "access-required" | "busy" | "capacity" | "closed" | "deadline" | "device" | "format" | "input" | "ownership" | "transport" | "unsupported" | null;
    };
    stats: () => {
        receivedFrames: number;
        deliveredFrames: number;
        bufferedFrames: number;
        pendingBytes: number;
        requestWrites: number;
        discardedFrames: number;
        discardedPartialBytes: number;
    };
    close: () => Promise<ViatomCheckmeStreamClose>;
}>;
