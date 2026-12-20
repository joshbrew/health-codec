import type { ManusDecodeOptions } from "./reader.js";
import type { ManusFingerPowers } from "./types.js";
/** A native owner receipt,not a physical observation. cueId and expiry retain the native uint64 domain. */
export interface ManusStopReceipt {
    readonly gloveId: number;
    readonly cueId: bigint;
    readonly reason: string;
    readonly outcome: "idle" | "sdk-zero-dispatched" | "unconfirmed";
    readonly attempted: boolean;
    readonly identityVerified: boolean;
    readonly lookupCode?: number;
    readonly sdkCode?: number;
    readonly physicalConfirmation: "not-reported";
}
export interface ManusVibrationReceipt {
    readonly gloveId: number;
    readonly cueId: bigint;
    /** Native process monotonic clock,not UTC or a JavaScript timer deadline. */
    readonly expiresMonotonicNs: bigint;
    readonly sdkCode: 0;
    readonly accepted: true;
    readonly replaced?: ManusStopReceipt;
    /** Actual dispatched native float32 values in thumb..pinky order. */ readonly powers: ManusFingerPowers;
    readonly physicalConfirmation: "not-reported";
}
export interface ManusHapticsStatus {
    readonly enabled: boolean;
    readonly quarantined: boolean;
    readonly active: readonly {
        readonly gloveId: number;
        readonly cueId: bigint;
        readonly expiresMonotonicNs: bigint;
        readonly uncertain: boolean;
    }[];
    /** Bounded one-entry-per-authorized-glove history. idle stop requests do not overwrite a real stop record. */
    readonly lastStops: readonly ManusStopReceipt[];
}
/** Internal projection of one already bounded snapshot;shared by the close reader. */
export declare function projectManusHapticsStatus(input: unknown): ManusHapticsStatus;
/** Validate an owned native finite-output stop receipt. No native/physical command is executed. */
export declare function decodeManusStopReceipt(input: unknown, options?: ManusDecodeOptions): ManusStopReceipt;
/** Validate native finite-output status,including unresolved cues and sticky quarantine. */
export declare function decodeManusHapticsStatus(input: unknown, options?: ManusDecodeOptions): ManusHapticsStatus;
/** Successful dispatch only. A rejected SDK call throws in the native owner;it is not fabricated as accepted:false. */
export declare function decodeManusVibrationReceipt(input: unknown, options?: ManusDecodeOptions): ManusVibrationReceipt;
