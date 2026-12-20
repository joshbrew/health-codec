import type { AndroidVibratorEnvelope, AndroidVibratorFiniteTimeline, AndroidVibratorTimeline, AndroidVibratorFloat, AndroidVibratorPresetId, AndroidVibratorFrequencyRequest, AndroidVibratorFrequencyResponse, AndroidVibratorPresetResponse } from "./envelope-types.js";
export type * from "./envelope-types.js";
/** Native Android constants. Numeric identifiers, including zero, retain SDK meanings. */
export type AndroidVibratorEffectId = 0 | 1 | 2 | 5;
export type AndroidVibratorPrimitiveId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export interface AndroidVibratorPrimitive {
    /** CLICK=1,THUD=2,SPIN=3,QUICK_RISE=4,SLOW_RISE=5,QUICK_FALL=6,TICK=7,LOW_TICK=8. */
    readonly id: AndroidVibratorPrimitiveId;
    /** Native perceptual scale [0,1], default1; not a measured acceleration. */
    readonly scale?: number;
    /** Integer ms, default0. */
    readonly delayMs?: number;
    /** SDK36+:0 PAUSE,1 RELATIVE_START_OFFSET. Omission selects the original three-argument overload. */
    readonly delayType?: 0 | 1;
}
export type AndroidVibratorFiniteEffect = AndroidVibratorEnvelope | AndroidVibratorFiniteTimeline | {
    readonly kind: "one-shot";
    readonly durationMs: number;
    readonly amplitude: number;
} | {
    readonly kind: "waveform";
    readonly timingsMs: readonly number[];
    readonly amplitudes?: readonly number[];
    readonly repeat?: -1;
} | {
    readonly kind: "predefined";
    readonly id: AndroidVibratorEffectId;
} | {
    readonly kind: "composition";
    readonly primitives: readonly AndroidVibratorPrimitive[];
};
/** All times are native milliseconds. Waveforms without amplitudes alternate OFF/ON, starting OFF.
 * With amplitudes each timing has an explicit strength0..255 or DEFAULT_AMPLITUDE=-1.
 * Repeat is an index into timings, -1 (default) is finite. Never infer completion from request acceptance. */
export type AndroidVibratorEffect = Exclude<AndroidVibratorFiniteEffect, {
    kind: "waveform" | "timeline";
}> | AndroidVibratorTimeline | {
    readonly kind: "waveform";
    readonly timingsMs: readonly number[];
    readonly amplitudes?: readonly number[];
    readonly repeat?: number;
} | {
    readonly kind: "repeating";
    readonly effect: AndroidVibratorFiniteEffect;
    readonly preamble?: AndroidVibratorFiniteEffect;
};
/** Selects an actual SDK overload. No automatic conversion between audio and vibration usage namespaces. */
export type AndroidVibratorAttributes = {
    readonly kind: "vibration";
    /** SDK33+, native VibrationAttributes.USAGE_* integer. */ readonly usage: number;
    /** Native FLAG_BYPASS_INTERRUPTION_POLICY; requires native authorization and OS permission/policy. */ readonly flags?: 0 | 1;
} | {
    readonly kind: "audio";
    /** Native AudioAttributes.USAGE_* integer. */ readonly usage: number;
    readonly contentType?: 0 | 1 | 2 | 3 | 4;
    /** Native SDK bit mask; not permission to bypass policy. */ readonly flags?: number;
};
export interface AndroidVibratorPlay {
    readonly effect: AndroidVibratorEffect;
    readonly attributes?: AndroidVibratorAttributes;
}
export interface AndroidVibratorCapabilities {
    readonly platform: "android";
    readonly sdkInt: number;
    /** SDK36+: raw VERSION.SDK_INT_FULL; 37.2 is3700002, not decimal37.2. */ readonly sdkIntFull?: number;
    readonly watchDevice: boolean;
    readonly hasVibrator: boolean;
    readonly hasAmplitudeControl: boolean;
    readonly vibratePermissionGranted: boolean;
    /** SDK31+. -1 is the SDK's unassigned/composite ID; omission means API unavailable. */
    readonly vibratorId?: number;
    readonly effectSupportQuery: boolean;
    readonly primitiveSupportQuery: boolean;
    /** Android30 returns general composition support, not reliable individual primitive support. */
    readonly individualPrimitiveSupportReliable: boolean;
    readonly primitiveDurationsQuery: boolean;
    readonly vibrationAttributes: boolean;
    readonly relativePrimitiveDelays: boolean;
    readonly repeatingEffects: boolean;
    readonly envelopeEffects: boolean;
    readonly frequencyProfileQuery: boolean;
    readonly timelineEffects: boolean;
    readonly presetQueries: boolean;
    /** SDK34+, native NaN retained as JSON-safe 'NaN'. */ readonly resonantFrequencyHz?: AndroidVibratorFloat;
    readonly qFactor?: AndroidVibratorFloat;
    readonly maxEnvelopeControlPoints: 256;
    readonly maxEffectDepth: 8;
    readonly maxEffectEntries: 8192;
    readonly completion: false;
    readonly physicalOutput: "unknown";
    readonly maximumFutureDeadlineMs: 60000;
    readonly maxWaveformEntries: 4096;
    readonly maxCompositionPrimitives: 256;
    readonly maxSupportIds: 64;
}
export interface AndroidVibratorOpened {
    readonly session: string;
    readonly capabilities: AndroidVibratorCapabilities;
    readonly hostActive: boolean;
    /** System.currentTimeMillis(): not effect onset/completion. */ readonly nativeTimeMs: number;
}
export interface AndroidVibratorReceipt {
    readonly session: string;
    readonly method: "vibrate";
    readonly accepted: true;
    readonly nativeTimeMs: number;
    readonly completion: "unobserved";
}
export interface AndroidVibratorCancellation {
    readonly session: string;
    readonly method: "cancel";
    /** SDK void return acknowledged; does not measure physical settling. */
    readonly cancelRequested: true;
    readonly nativeTimeMs: number;
}
export interface AndroidVibratorNativeClose extends AndroidVibratorCancellation {
    readonly released: true;
}
export interface AndroidVibratorSnapshot extends AndroidVibratorOpened {
    /** SystemClock.elapsedRealtime(), separate from Unix time. No invented isVibrating state. */ readonly uptimeMs: number;
}
export interface AndroidVibratorEffectSupport {
    readonly session: string;
    readonly ids: readonly AndroidVibratorEffectId[];
    /** Ordered native VIBRATION_EFFECT_SUPPORT:0 UNKNOWN,1 YES,2 NO. NO may still permit a platform predefined fallback. */
    readonly support: readonly (0 | 1 | 2)[];
}
export interface AndroidVibratorPrimitiveSupport {
    readonly session: string;
    readonly ids: readonly AndroidVibratorPrimitiveId[];
    readonly supported: readonly boolean[];
    readonly individualResultsReliable: boolean;
}
export interface AndroidVibratorPrimitiveDurations {
    readonly session: string;
    readonly ids: readonly AndroidVibratorPrimitiveId[];
    /** SDK31+, ordered native milliseconds. Zero means unsupported, not an estimated duration. */
    readonly durationsMs: readonly number[];
}
export interface AndroidVibratorRequests {
    open: Record<string, never>;
    play: AndroidVibratorPlay & {
        readonly session: string;
        readonly expiresAtMs: number;
    };
    stop: {
        readonly session: string;
    };
    snapshot: {
        readonly session: string;
    };
    effectSupport: {
        readonly session: string;
        readonly ids: readonly AndroidVibratorEffectId[];
    };
    primitiveSupport: {
        readonly session: string;
        readonly ids: readonly AndroidVibratorPrimitiveId[];
    };
    primitiveDurations: {
        readonly session: string;
        readonly ids: readonly AndroidVibratorPrimitiveId[];
    };
    close: {
        readonly session: string;
    };
    frequencyProfile: AndroidVibratorFrequencyRequest & {
        readonly session: string;
    };
    presetSupport: {
        readonly session: string;
        readonly ids: readonly AndroidVibratorPresetId[];
    };
}
export interface AndroidVibratorResponses {
    open: AndroidVibratorOpened;
    play: AndroidVibratorReceipt;
    stop: AndroidVibratorCancellation;
    snapshot: AndroidVibratorSnapshot;
    effectSupport: AndroidVibratorEffectSupport;
    primitiveSupport: AndroidVibratorPrimitiveSupport;
    primitiveDurations: AndroidVibratorPrimitiveDurations;
    close: AndroidVibratorNativeClose;
    frequencyProfile: AndroidVibratorFrequencyResponse;
    presetSupport: AndroidVibratorPresetResponse;
}
export interface AndroidVibratorBridge {
    readonly signal?: AbortSignal;
    request<M extends keyof AndroidVibratorRequests>(method: M, request: AndroidVibratorRequests[M]): Promise<AndroidVibratorResponses[M]>;
}
export interface AndroidVibratorHost {
    readonly signal?: AbortSignal;
    /** Authenticated caller-owned transport to the selected AndroidActuatorSession.request implementation;
     * native {ok,value|error} envelopes. Each host selects one direct or manager protocol explicitly. */
    request(method: string, request: unknown): Promise<unknown>;
}
export interface AndroidVibratorOptions<B extends AndroidVibratorBridge = AndroidVibratorBridge> {
    readonly bridge: B;
    readonly signal?: AbortSignal;
    readonly requestTimeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Unix-ms compatible with receiver; defaults Date.now. Not a monotonic onset clock. */ readonly clock?: () => number;
}
export interface AndroidVibratorClose {
    readonly forced: boolean;
    readonly pendingRequests: number;
    readonly native: AndroidVibratorNativeClose | "not-opened" | "failed" | "deadline";
}
export interface AndroidVibratorConnection<B extends AndroidVibratorBridge = AndroidVibratorBridge> {
    readonly api: {
        readonly bridge: B;
        readonly opened: AndroidVibratorOpened;
    };
    readonly closed: boolean;
    readonly closeResult: AndroidVibratorClose | undefined;
    profile(): AndroidVibratorOpened;
    /** Request an effect once; later play may replace it. Repeat continues until stop/close or native policy cancels it. */
    play(request: AndroidVibratorPlay, signal?: AbortSignal): Promise<AndroidVibratorReceipt>;
    /** Cancels this native target; retains the session. App must coordinate other native uses of the same motor. */
    stop(signal?: AbortSignal): Promise<AndroidVibratorCancellation>;
    snapshot(signal?: AbortSignal): Promise<AndroidVibratorSnapshot>;
    getEffectSupport(ids: readonly AndroidVibratorEffectId[], signal?: AbortSignal): Promise<AndroidVibratorEffectSupport>;
    getPrimitiveSupport(ids: readonly AndroidVibratorPrimitiveId[], signal?: AbortSignal): Promise<AndroidVibratorPrimitiveSupport>;
    getPrimitiveDurations(ids: readonly AndroidVibratorPrimitiveId[], signal?: AbortSignal): Promise<AndroidVibratorPrimitiveDurations>;
    close(): Promise<AndroidVibratorClose>;
    /** SDK36+: native frequency profile, envelope bounds and ordered interpolation/range queries. */
    getFrequencyProfile(request?: AndroidVibratorFrequencyRequest, signal?: AbortSignal): Promise<AndroidVibratorFrequencyResponse>;
    /** SDK37.2+: native preset support and estimated Duration for supported IDs. */
    getPresetSupport(ids: readonly AndroidVibratorPresetId[], signal?: AbortSignal): Promise<AndroidVibratorPresetResponse>;
}
export declare class AndroidVibratorError extends Error {
    readonly code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol" | "unsupported" | "unavailable";
    readonly native?: unknown;
    constructor(code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol" | "unsupported" | "unavailable", native?: unknown);
}
