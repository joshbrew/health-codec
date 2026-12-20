import type { AhapDocument, AhapDynamicParameterId } from "./types.js";
/** Exact NSError fields emitted by the optional native host; not converted to generic error codes. */
export interface CoreHapticsNativeError {
    readonly domain: string;
    readonly code: number;
    readonly description: string;
    readonly failureReason?: string;
    readonly recoverySuggestion?: string;
}
export interface CoreHapticsCapabilitiesBase {
    readonly supportsHaptics: boolean;
    readonly supportsAudio: boolean | "unknown";
    readonly scope: "device" | "controller-locality";
    readonly maxPlayers: number;
}
export interface CoreHapticsCapabilities extends CoreHapticsCapabilitiesBase {
    readonly supportsHaptics: boolean;
    readonly supportsAudio: boolean;
    /** Device capabilities only. Controller locality engines use a different adapter. */
    readonly scope: "device";
    readonly maxPlayers: number;
}
export interface CoreHapticsEngineOptions {
    /** Engine construction only; no output on setup. Defaults false. */
    readonly playsHapticsOnly?: boolean;
    readonly playsAudioOnly?: boolean;
    readonly autoShutdown?: boolean;
    readonly mutedForAudio?: boolean;
    readonly mutedForHaptics?: boolean;
}
export interface CoreHapticsOpened<C extends CoreHapticsCapabilitiesBase = CoreHapticsCapabilities> {
    readonly session: string;
    readonly generation: number;
    readonly capabilities: C;
}
export interface CoreHapticsPlayer {
    readonly session: string;
    readonly player: string;
    readonly generation: number;
    /** Native CHHapticPattern.duration in seconds. */ readonly duration: number;
}
export interface CoreHapticsPlayerRequest {
    readonly player: string;
    /** Reject stale handles after an engine reset. */ readonly generation: number;
    /** Prepared descriptors can be passed directly. If present, must match the owned session. */
    readonly session?: string;
    /** Native prepared descriptor metadata; never sent as a playback option. */
    readonly duration?: number;
}
export interface CoreHapticsAtTime extends CoreHapticsPlayerRequest {
    /** Engine-relative seconds; zero means native immediate scheduling. Not UTC. */ readonly atTime?: number;
}
export interface CoreHapticsPlayerOptions extends CoreHapticsPlayerRequest {
    readonly loopEnabled?: boolean;
    readonly loopEnd?: number;
    readonly playbackRate?: number;
    readonly muted?: boolean;
}
export interface CoreHapticsParameter {
    readonly id: AhapDynamicParameterId;
    readonly value: number;
    /** Native seconds relative to the pattern start, separate from sendParameters.atTime. */ readonly relativeTime: number;
}
export interface CoreHapticsCurve {
    readonly id: AhapDynamicParameterId;
    /** Native seconds relative to the pattern start. */
    readonly relativeTime: number;
    readonly points: readonly {
        /** Seconds relative to this curve's start. */
        readonly relativeTime: number;
        readonly value: number;
    }[];
}
export interface CoreHapticsAck {
    readonly session: string;
    readonly generation: number;
    /** Native command returned successfully; not measured output or completion. */ readonly accepted: true;
}
export interface CoreHapticsSnapshot {
    readonly session: string;
    readonly generation: number;
    readonly currentTime: number;
    readonly running: boolean;
    readonly players: number;
    readonly audioResources: number;
    /** Implicit AHAP audio preparation attempts retained until engine close/reset. */
    readonly customAudioPreparations: number;
}
export interface CoreHapticsCloseNative {
    readonly session: string;
    readonly stopped: boolean;
    readonly playersReleased: number;
    readonly audioReleased: number;
    readonly audioRequested: number;
    readonly errors: readonly CoreHapticsNativeError[];
}
export interface CoreHapticsEvent {
    readonly kind: "completed" | "stopped" | "reset" | "closed";
    readonly session: string;
    readonly generation: number;
    readonly sequence: number;
    readonly player?: string;
    readonly reason?: number;
    readonly error?: CoreHapticsNativeError;
    readonly close?: CoreHapticsCloseNative;
}
export interface CoreHapticsRequests {
    capabilities: Record<string, never>;
    open: CoreHapticsEngineOptions;
    prepare: {
        readonly session: string;
        readonly ahap: string;
    };
    play: CoreHapticsAtTime & {
        readonly session: string;
    };
    stop: CoreHapticsAtTime & {
        readonly session: string;
    };
    pause: CoreHapticsAtTime & {
        readonly session: string;
    };
    resume: CoreHapticsAtTime & {
        readonly session: string;
    };
    seek: CoreHapticsPlayerRequest & {
        readonly session: string;
        readonly offset: number;
    };
    configure: CoreHapticsPlayerOptions & {
        readonly session: string;
    };
    sendParameters: CoreHapticsAtTime & {
        readonly session: string;
        readonly parameters: readonly CoreHapticsParameter[];
    };
    scheduleCurve: CoreHapticsAtTime & {
        readonly session: string;
        readonly curve: CoreHapticsCurve;
    };
    releasePlayer: CoreHapticsPlayerRequest & {
        readonly session: string;
    };
    /** Allowlisted native resource name, never an arbitrary URL. Used by native host extensions. */
    registerAudio: {
        readonly session: string;
        readonly name: string;
        readonly loopEnabled?: boolean;
        readonly useVolumeEnvelope?: boolean;
    };
    unregisterAudio: {
        readonly session: string;
        readonly resource: string;
    };
    parameterAttributes: {
        readonly session: string;
        readonly id: AhapDynamicParameterId;
    };
    snapshot: {
        readonly session: string;
    };
    close: {
        readonly session: string;
    };
}
export interface CoreHapticsResponses<C extends CoreHapticsCapabilitiesBase = CoreHapticsCapabilities> {
    capabilities: C;
    open: CoreHapticsOpened<C>;
    prepare: CoreHapticsPlayer;
    play: CoreHapticsAck;
    stop: CoreHapticsAck;
    pause: CoreHapticsAck;
    resume: CoreHapticsAck;
    seek: CoreHapticsAck;
    configure: CoreHapticsAck;
    sendParameters: CoreHapticsAck;
    scheduleCurve: CoreHapticsAck;
    releasePlayer: CoreHapticsAck;
    registerAudio: {
        readonly session: string;
        readonly resource: string;
        readonly generation: number;
    };
    unregisterAudio: CoreHapticsAck;
    parameterAttributes: {
        readonly minimumValue: number;
        readonly maximumValue: number;
        readonly defaultValue: number;
    };
    snapshot: CoreHapticsSnapshot;
    close: CoreHapticsCloseNative;
}
/** Host protocol, independent of Capacitor/WebKit/Node. Extensions stay visible on concrete .api.bridge. */
export interface CoreHapticsBridge<C extends CoreHapticsCapabilitiesBase = CoreHapticsCapabilities> {
    request<M extends keyof CoreHapticsRequests>(method: M, request: CoreHapticsRequests[M]): Promise<CoreHapticsResponses<C>[M]>;
    /** Passive low-frequency native callbacks; return an idempotent detach function. */
    subscribe(callback: (event: CoreHapticsEvent) => void): () => void;
}
export interface AppleHapticsOptions<B extends CoreHapticsBridge<CoreHapticsCapabilitiesBase> = CoreHapticsBridge> {
    readonly bridge: B;
    readonly engine?: CoreHapticsEngineOptions;
    /** Per request deadline, default 5000ms. No hidden request queue. */
    readonly requestTimeoutMs?: number;
    /** Close acknowledgment budget, default 2000ms. Unsettled work keeps its lease. */
    readonly closeTimeoutMs?: number;
    readonly signal?: AbortSignal;
    /** Invoked in source order without blocking the engine. Async rejections go to onCallbackError. */
    readonly onEvent?: (event: CoreHapticsEvent) => void;
    /** Error reporting is isolated from playback;rejected reporting promises are consumed. */
    readonly onCallbackError?: (error: unknown) => void;
}
export interface AppleHapticsClose {
    readonly forced: boolean;
    readonly pendingRequests: number;
    readonly native: CoreHapticsCloseNative | "not-opened" | "failed" | "deadline";
}
export declare class AppleHapticsError extends Error {
    readonly code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "unavailable" | "protocol";
    readonly native?: unknown;
    constructor(code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "unavailable" | "protocol", native?: unknown);
}
export type AppleHapticsCommands = Exclude<keyof CoreHapticsRequests, "capabilities" | "open" | "close" | "prepare">;
export type AppleHapticsCommandRequest<M extends AppleHapticsCommands> = keyof Omit<CoreHapticsRequests[M], "session"> extends never ? Record<string, never> : Omit<CoreHapticsRequests[M], "session">;
export interface AppleHapticsConnection<B extends CoreHapticsBridge<CoreHapticsCapabilitiesBase> = CoreHapticsBridge> {
    readonly api: {
        readonly bridge: B;
        readonly opened: CoreHapticsOpened<CoreHapticsCapabilitiesFor<B>>;
    };
    readonly closed: boolean;
    readonly closeResult: AppleHapticsClose | undefined;
    profile(): CoreHapticsOpened<CoreHapticsCapabilitiesFor<B>>;
    /** Strict bounded snapshot before a native player is allocated; does not start output. */
    prepare(request: {
        readonly ahap: AhapDocument | string;
    }, signal?: AbortSignal): Promise<CoreHapticsPlayer>;
    command<M extends AppleHapticsCommands>(method: M, request: AppleHapticsCommandRequest<M>, signal?: AbortSignal): Promise<CoreHapticsResponses<CoreHapticsCapabilitiesFor<B>>[M]>;
    play(request: CoreHapticsAtTime, signal?: AbortSignal): Promise<CoreHapticsAck>;
    stop(request: CoreHapticsAtTime, signal?: AbortSignal): Promise<CoreHapticsAck>;
    close(): Promise<AppleHapticsClose>;
}
/** Retain source-specific capability hints without widening the default device profile. */
/** Extract the declared capability response directly;generic interface inference widens intersections. */
export type CoreHapticsCapabilitiesFor<B extends CoreHapticsBridge<CoreHapticsCapabilitiesBase>> = Extract<Awaited<ReturnType<B["request"]>>, CoreHapticsCapabilitiesBase>;
