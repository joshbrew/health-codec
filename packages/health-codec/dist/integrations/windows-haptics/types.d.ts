/** Native TimeSpan ticks (100ns),not milliseconds. Unsafe signed64-bit values use canonical decimal text. */
export type WindowsHapticsTicks = number | string;
/** UInt16 HID waveform ID,including vendor IDs. Zero explicitly selects the SDK's device-specific default. */
export type WindowsHapticsWaveform = number;
export type WindowsInputHapticsPlay = {
    readonly kind: "waveform";
    readonly waveform: WindowsHapticsWaveform;
    /** Zero asks Windows for a category-appropriate fallback. Waveform0 requires fallback0. */
    readonly waveformFallback: WindowsHapticsWaveform;
    /** Omit to select the actual two-argument SDK overload;explicit0 stays zero. */
    readonly intensity?: number;
} | {
    readonly kind: "duration";
    readonly waveform: WindowsHapticsWaveform;
    readonly waveformFallback: WindowsHapticsWaveform;
    readonly intensity: number;
    /** Positive native TimeSpan ticks;only continuous waveforms support this SDK method. */
    readonly playDurationTicks: WindowsHapticsTicks;
} | {
    readonly kind: "play-count";
    readonly waveform: WindowsHapticsWaveform;
    readonly waveformFallback: WindowsHapticsWaveform;
    readonly intensity: number;
    /** Positive Int32 count. Only discrete waveforms support repetition. No JS replay loop. */
    readonly playCount: number;
    /** Nonnegative native TimeSpan ticks,including explicit zero. */
    readonly replayPauseIntervalTicks: WindowsHapticsTicks;
};
export type WindowsInputHapticsMethod = "waveform" | "waveform-intensity" | "duration" | "play-count" | "stop";
/** Unedited SDK controller metadata. Presence and individual features do not guarantee a successful cue. */
export interface WindowsHapticsController {
    readonly id: string;
    readonly isIntensitySupported: boolean;
    readonly isPlayCountSupported: boolean;
    readonly isPlayDurationSupported: boolean;
    readonly isReplayPauseIntervalSupported: boolean;
    readonly supportedFeedback: readonly {
        readonly waveform: number;
        readonly durationTicks: WindowsHapticsTicks;
    }[];
}
export interface WindowsInputHapticsState {
    readonly platform: "windows";
    readonly routing: "input-thread";
    /** Native input-owner thread,not a Node/browser worker ID or authenticated device identity. */
    readonly threadId: number;
    readonly apiPresent: boolean;
    readonly supported: boolean;
    /** IsHapticDevicePresent(),or null when that optional static method is unavailable. */
    readonly devicePresent: boolean | null;
    /** Runtime ApiInformation gates,not assumed from OS build strings. */
    readonly methods: readonly WindowsInputHapticsMethod[];
    /** Raw HapticDeviceType Int32. Known values:None0,Generic1,Pen2,Touchpad3,Mouse4;future values survive. */
    readonly currentDeviceType: number | null;
    /** CurrentHapticsController,not a persisted device selection;null is a genuine native result. */
    readonly controller: WindowsHapticsController | null;
    /** Available KnownSimpleHapticsControllerWaveforms property names and runtime values. No hardcoded vendor mapping. */
    readonly knownWaveforms: Readonly<Record<string, number>>;
    readonly hostActive: boolean;
}
export interface WindowsInputHapticsOpened {
    readonly session: string;
    readonly state: WindowsInputHapticsState;
    /** Native Unix milliseconds,not physical onset. */
    readonly nativeTimeMs: number;
}
export interface WindowsInputHapticsReceipt {
    readonly session: string;
    readonly method: "TrySendHapticWaveform" | "TrySendHapticWaveformForDuration" | "TrySendHapticWaveformForPlayCount";
    /** Original SDK boolean. False can mean no recent input,unsupported parameters/device or unavailable feedback. */
    readonly result: boolean;
    readonly nativeTimeMs: number;
}
export interface WindowsInputHapticsStop {
    readonly session: string;
    readonly method: "TryStopFeedback";
    /** False is ambiguous:never sent,already stopped,or stop failure. Never inferred as physical silence. */
    readonly result: boolean;
    readonly nativeTimeMs: number;
}
export type WindowsInputHapticsNativeClose = {
    readonly session: string;
    readonly released: true;
    /** Null means no potentially active owned output required an SDK stop. */
    readonly stopResult: true | null;
    readonly possibleOutput: false;
} | {
    readonly session: string;
    readonly released: false;
    readonly stopResult: false;
    /** Failed/ambiguous cancellation retains the native thread lease. */
    readonly possibleOutput: true;
};
export interface WindowsInputHapticsRequests {
    open: Record<string, never>;
    play: {
        readonly session: string;
        readonly cue: WindowsInputHapticsPlay;
        readonly expiresAtMs: number;
    };
    stop: {
        readonly session: string;
    };
    snapshot: {
        readonly session: string;
    };
    close: {
        readonly session: string;
    };
}
export interface WindowsInputHapticsResponses {
    open: WindowsInputHapticsOpened;
    play: WindowsInputHapticsReceipt;
    stop: WindowsInputHapticsStop;
    snapshot: WindowsInputHapticsOpened;
    close: WindowsInputHapticsNativeClose;
}
export interface WindowsInputHapticsBridge {
    readonly signal?: AbortSignal;
    request<M extends keyof WindowsInputHapticsRequests>(method: M, request: WindowsInputHapticsRequests[M]): Promise<WindowsInputHapticsResponses[M]>;
}
export interface WindowsInputHapticsHost {
    readonly signal?: AbortSignal;
    request(method: string, request: unknown): Promise<unknown>;
}
/** Canonical optional native envelope;HRESULT and exception identity remain raw. */
export type WindowsInputHapticsEnvelope<T> = {
    readonly ok: true;
    readonly value: T;
} | {
    readonly ok: false;
    readonly error: {
        readonly domain: string;
        readonly hresult: number;
        readonly className: string;
        readonly description: string;
    };
};
export interface WindowsInputHapticsOptions<B extends WindowsInputHapticsBridge = WindowsInputHapticsBridge> {
    readonly bridge: B;
    readonly signal?: AbortSignal;
    /** Scheduling/admission budget,default5000,max60000ms;not effect duration. */
    readonly requestTimeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Receiver-compatible Unix-ms clock;defaults Date.now. */
    readonly clock?: () => number;
}
export interface WindowsInputHapticsClose {
    readonly forced: boolean;
    readonly pendingRequests: number;
    readonly native: WindowsInputHapticsNativeClose | "not-opened" | "failed" | "deadline";
}
export interface WindowsInputHapticsConnection<B extends WindowsInputHapticsBridge = WindowsInputHapticsBridge> {
    readonly api: {
        readonly bridge: B;
        readonly opened: WindowsInputHapticsOpened;
        /** Exact response retained even if cancellation was ambiguous and closeResult.native is failed. */
        readonly lastNativeClose: WindowsInputHapticsNativeClose | undefined;
    };
    readonly closed: boolean;
    readonly closeResult: WindowsInputHapticsClose | undefined;
    profile(): WindowsInputHapticsOpened;
    play(cue: WindowsInputHapticsPlay, signal?: AbortSignal): Promise<WindowsInputHapticsReceipt>;
    stop(signal?: AbortSignal): Promise<WindowsInputHapticsStop>;
    snapshot(signal?: AbortSignal): Promise<WindowsInputHapticsOpened>;
    close(): Promise<WindowsInputHapticsClose>;
}
export declare class WindowsInputHapticsError extends Error {
    readonly code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol" | "unavailable" | "unsupported";
    readonly native?: unknown;
    constructor(code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol" | "unavailable" | "unsupported", native?: unknown);
}
