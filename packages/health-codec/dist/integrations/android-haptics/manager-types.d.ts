import type { AndroidVibratorFrequencyRequest, AndroidVibratorFrequencyResponse, AndroidVibratorPresetId, AndroidVibratorPresetResponse } from "./envelope-types.js";
import type { AndroidVibratorEffect, AndroidVibratorCapabilities, AndroidVibratorEffectId, AndroidVibratorPrimitiveId, AndroidVibratorCancellation, AndroidVibratorNativeClose, AndroidVibratorClose } from "./vibrator-types.js";
/** Explicit target IDs come from getVibratorIds; default denotes the SDK composite/default target for queries only. */
export type AndroidVibratorTarget = number | "default";
export type AndroidVibratorCombination = {
    readonly kind: "all";
    readonly effect: AndroidVibratorEffect;
} | {
    readonly kind: "parallel";
    /** Unique enumerated IDs, preserving caller order. No implicit builder replacement. */ readonly effects: readonly {
        readonly vibratorId: number;
        readonly effect: AndroidVibratorEffect;
    }[];
};
export interface AndroidVibratorManagerPlay {
    readonly combination: AndroidVibratorCombination;
    /** Manager's actual VibrationAttributes overload exists on SDK31. AudioAttributes has no manager overload. */
    readonly attributes?: {
        readonly kind: "vibration";
        readonly usage: number;
        readonly flags?: 0 | 1;
    };
}
export interface AndroidVibratorManagerCapabilities {
    readonly platform: "android";
    readonly sdkInt: number;
    /** Raw SDK_INT_FULL on SDK36+, including minor API level. */ readonly sdkIntFull?: number;
    readonly watchDevice: boolean;
    readonly vibratePermissionGranted: boolean;
    /** Exact native enumeration order; may be empty. ID0 is valid. */
    readonly vibratorIds: readonly number[];
    readonly vibrators: readonly {
        readonly id: number;
        readonly capabilities: AndroidVibratorCapabilities;
    }[];
    /** Actual getDefaultVibrator capabilities; ID-1 remains a native composite/unassigned identifier. */
    readonly defaultVibrator: AndroidVibratorCapabilities;
    readonly vibrationAttributes: true;
    readonly maxTargets: 64;
    /** Sum of waveform segments/composition primitives/atomic effects across a combined request. */ readonly maxTotalEffectEntries: 8192;
    readonly maximumFutureDeadlineMs: 60000;
    readonly completion: false;
    readonly physicalOutput: "unknown";
}
export interface AndroidVibratorManagerOpened {
    readonly session: string;
    readonly capabilities: AndroidVibratorManagerCapabilities;
    readonly hostActive: boolean;
    /** Native Unix ms, not physical onset. */ readonly nativeTimeMs: number;
}
export interface AndroidVibratorManagerReceipt {
    readonly session: string;
    readonly method: "vibrate";
    readonly accepted: true;
    readonly completion: "unobserved";
    readonly nativeTimeMs: number;
    readonly kind: "all" | "parallel";
    readonly vibratorIds: readonly number[];
}
export interface AndroidVibratorManagerSnapshot extends AndroidVibratorManagerOpened {
    /** elapsedRealtime(), not UTC. Snapshot does not rebase the session's private target set. */ readonly uptimeMs: number;
}
export interface AndroidVibratorTargetProfile {
    readonly session: string;
    readonly vibratorId: AndroidVibratorTarget;
    readonly capabilities: AndroidVibratorCapabilities;
    readonly nativeTimeMs: number;
}
export interface AndroidVibratorManagerEffectSupport {
    readonly session: string;
    readonly vibratorId: AndroidVibratorTarget;
    readonly ids: readonly AndroidVibratorEffectId[];
    /** Native0 UNKNOWN,1 YES,2 NO; do not suppress native predefined fallback based on NO. */ readonly support: readonly (0 | 1 | 2)[];
}
export interface AndroidVibratorManagerPrimitiveSupport {
    readonly session: string;
    readonly vibratorId: AndroidVibratorTarget;
    readonly ids: readonly AndroidVibratorPrimitiveId[];
    readonly supported: readonly boolean[];
    readonly individualResultsReliable: true;
}
export interface AndroidVibratorManagerPrimitiveDurations {
    readonly session: string;
    readonly vibratorId: AndroidVibratorTarget;
    readonly ids: readonly AndroidVibratorPrimitiveId[];
    /** Native ms, zero means unsupported. */ readonly durationsMs: readonly number[];
}
export interface AndroidVibratorManagerRequests {
    frequencyProfile: AndroidVibratorFrequencyRequest & {
        readonly session: string;
        readonly vibratorId: AndroidVibratorTarget;
    };
    presetSupport: {
        readonly session: string;
        readonly vibratorId: AndroidVibratorTarget;
        readonly ids: readonly AndroidVibratorPresetId[];
    };
    open: Record<string, never>;
    play: AndroidVibratorManagerPlay & {
        readonly session: string;
        readonly expiresAtMs: number;
    };
    stop: {
        readonly session: string;
    };
    close: {
        readonly session: string;
    };
    snapshot: {
        readonly session: string;
    };
    targetProfile: {
        readonly session: string;
        readonly vibratorId: AndroidVibratorTarget;
    };
    effectSupport: {
        readonly session: string;
        readonly vibratorId: AndroidVibratorTarget;
        readonly ids: readonly AndroidVibratorEffectId[];
    };
    primitiveSupport: {
        readonly session: string;
        readonly vibratorId: AndroidVibratorTarget;
        readonly ids: readonly AndroidVibratorPrimitiveId[];
    };
    primitiveDurations: {
        readonly session: string;
        readonly vibratorId: AndroidVibratorTarget;
        readonly ids: readonly AndroidVibratorPrimitiveId[];
    };
}
export interface AndroidVibratorManagerResponses {
    frequencyProfile: AndroidVibratorFrequencyResponse & {
        readonly vibratorId: AndroidVibratorTarget;
    };
    presetSupport: AndroidVibratorPresetResponse & {
        readonly vibratorId: AndroidVibratorTarget;
    };
    open: AndroidVibratorManagerOpened;
    play: AndroidVibratorManagerReceipt;
    stop: AndroidVibratorCancellation;
    close: AndroidVibratorNativeClose;
    snapshot: AndroidVibratorManagerSnapshot;
    targetProfile: AndroidVibratorTargetProfile;
    effectSupport: AndroidVibratorManagerEffectSupport;
    primitiveSupport: AndroidVibratorManagerPrimitiveSupport;
    primitiveDurations: AndroidVibratorManagerPrimitiveDurations;
}
export interface AndroidVibratorManagerBridge {
    readonly signal?: AbortSignal;
    request<M extends keyof AndroidVibratorManagerRequests>(method: M, request: AndroidVibratorManagerRequests[M]): Promise<AndroidVibratorManagerResponses[M]>;
}
export interface AndroidVibratorManagerOptions<B extends AndroidVibratorManagerBridge = AndroidVibratorManagerBridge> {
    readonly bridge: B;
    readonly signal?: AbortSignal;
    readonly requestTimeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Receiver-compatible Unix-ms clock; defaults Date.now. */ readonly clock?: () => number;
}
export interface AndroidVibratorManagerConnection<B extends AndroidVibratorManagerBridge = AndroidVibratorManagerBridge> {
    readonly api: {
        readonly bridge: B;
        readonly opened: AndroidVibratorManagerOpened;
    };
    readonly closed: boolean;
    readonly closeResult: AndroidVibratorClose | undefined;
    profile(): AndroidVibratorManagerOpened;
    play(request: AndroidVibratorManagerPlay, signal?: AbortSignal): Promise<AndroidVibratorManagerReceipt>;
    /** Manager cancel affects its whole native scope, not an individual array entry. Session retained. */
    stop(signal?: AbortSignal): Promise<AndroidVibratorCancellation>;
    snapshot(signal?: AbortSignal): Promise<AndroidVibratorManagerSnapshot>;
    getVibratorProfile(vibratorId: AndroidVibratorTarget, signal?: AbortSignal): Promise<AndroidVibratorTargetProfile>;
    getEffectSupport(vibratorId: AndroidVibratorTarget, ids: readonly AndroidVibratorEffectId[], signal?: AbortSignal): Promise<AndroidVibratorManagerEffectSupport>;
    getPrimitiveSupport(vibratorId: AndroidVibratorTarget, ids: readonly AndroidVibratorPrimitiveId[], signal?: AbortSignal): Promise<AndroidVibratorManagerPrimitiveSupport>;
    getPrimitiveDurations(vibratorId: AndroidVibratorTarget, ids: readonly AndroidVibratorPrimitiveId[], signal?: AbortSignal): Promise<AndroidVibratorManagerPrimitiveDurations>;
    close(): Promise<AndroidVibratorClose>;
    /** SDK36+ per-target hardware envelope/frequency profile and ordered native queries. */
    getFrequencyProfile(vibratorId: AndroidVibratorTarget, request?: AndroidVibratorFrequencyRequest, signal?: AbortSignal): Promise<AndroidVibratorFrequencyResponse & {
        readonly vibratorId: AndroidVibratorTarget;
    }>;
    /** SDK37.2+ supported presets retain native Duration seconds/nano fields. */
    getPresetSupport(vibratorId: AndroidVibratorTarget, ids: readonly AndroidVibratorPresetId[], signal?: AbortSignal): Promise<AndroidVibratorPresetResponse & {
        readonly vibratorId: AndroidVibratorTarget;
    }>;
}
