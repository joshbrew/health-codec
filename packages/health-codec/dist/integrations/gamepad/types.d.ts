/** Browser-native effects. Magnitudes are dimensionless requests,not force or dose. */
export type GamepadEffect = "dual-rumble" | "trigger-rumble";
/** Native promise outcome,not independent measurement of physical output. */
/** The last two outcomes are Chromium extensions retained verbatim. */
export type GamepadHapticResult = "complete" | "preempted" | "invalid-parameter" | "not-supported";
export interface GamepadEffectParameters {
    /** Integer milliseconds;omission keeps the native zero default. */ readonly duration?: number;
    /** Integer milliseconds;delay+duration must fit the configured effect budget. */ readonly startDelay?: number;
    /** Low-frequency motor request,finite0..1. */ readonly strongMagnitude?: number;
    /** High-frequency motor request,finite0..1. */ readonly weakMagnitude?: number;
    /** Trigger motor requests,finite0..1;used only by trigger-rumble. */ readonly leftTrigger?: number;
    readonly rightTrigger?: number;
}
export type GamepadPlayRequest = {
    readonly effect: "dual-rumble";
    readonly parameters?: Omit<GamepadEffectParameters, "leftTrigger" | "rightTrigger">;
} | {
    readonly effect: "trigger-rumble";
    readonly parameters?: GamepadEffectParameters;
};
/** Structural browser interface,including the older type hint only as observed metadata.
 * No pulse fallback or assumed effects are synthesized when effects is absent. */
export interface GamepadNativeActuator {
    readonly effects?: readonly string[];
    readonly type?: string;
    playEffect(effect: GamepadEffect, parameters?: GamepadEffectParameters): Promise<GamepadHapticResult>;
    reset(): Promise<GamepadHapticResult>;
    /** Nonstandard/older native pulse,when supplied. This privileged escape is outside owned play/stop limits. */
    pulse?(value: number, duration: number): Promise<boolean>;
}
/** Full original input object;axes/buttons/timestamp keep their browser meanings. */
export type HapticGamepad = Omit<Gamepad, "vibrationActuator"> & {
    readonly vibrationActuator?: GamepadNativeActuator | null;
};
export interface GamepadEnvironment {
    readonly navigator: {
        getGamepads(): readonly (HapticGamepad | null)[];
    };
    readonly events: Pick<EventTarget, "addEventListener" | "removeEventListener">;
    readonly document: Pick<Document, "visibilityState" | "addEventListener" | "removeEventListener">;
}
export interface GamepadHapticsOptions {
    /** Exact browser index,not the first connected controller. No automatic retargeting. */ readonly index: number;
    /** Optional exact browser-reported ID consistency check;not authenticated hardware identity. */ readonly expectedId?: string;
    readonly targetUserId: string;
    readonly connectionId: string;
    /** Optional explicitly supplied Window-side host for testing/embedding. No global access until connect/discover. */ readonly environment?: GamepadEnvironment;
    /** Default5000,max60000 integer milliseconds,including startDelay. Browser may impose a shorter limit. */ readonly maxEffectMs?: number;
    /** Default1000,max10000ms native completion grace and reset/close budget. */ readonly settleTimeoutMs?: number;
    /** Default4,max64 outstanding native play promises. No application queue. */ readonly maxPendingEffects?: number;
}
export interface GamepadHapticsSource {
    readonly transport: "browser-gamepad";
    readonly targetUserId: string;
    readonly connectionId: string;
    readonly index: number;
    readonly id: string;
}
export interface GamepadHapticsProfile {
    readonly source: GamepadHapticsSource;
    /** Original browser identity/input clock fields. timestamp is not UTC. */
    readonly device: {
        readonly index: number;
        readonly id: string;
        readonly connected: boolean;
        readonly mapping: string;
        readonly timestamp: number;
    };
    readonly actuator: {
        readonly type?: string;
        readonly effects?: readonly string[];
        readonly supportedEffects: readonly GamepadEffect[];
    };
    readonly limits: {
        readonly maxEffectMs: number;
        readonly settleTimeoutMs: number;
        readonly maxPendingEffects: number;
    };
}
export interface GamepadHapticReceipt {
    readonly operation: "play" | "stop";
    readonly source: GamepadHapticsSource;
    readonly request?: GamepadPlayRequest;
    /** Native result verbatim. complete/preempted have browser meanings,not clinical or measured-output guarantees. */ readonly result: GamepadHapticResult;
    readonly raw: GamepadHapticResult;
}
export interface GamepadHapticsClose {
    readonly forced: boolean;
    /** Owned native promises still unsettled when the cleanup budget expired. Lease stays reserved until these settle. */ readonly pendingRequests: number;
    readonly reset: "not-needed" | GamepadHapticResult | "failed" | "deadline";
}
export type GamepadHapticsErrorCode = "input" | "unavailable" | "unsupported" | "identity" | "busy" | "closed" | "aborted" | "deadline" | "native";
export declare class GamepadHapticsError extends Error {
    readonly code: GamepadHapticsErrorCode;
    constructor(code: GamepadHapticsErrorCode, cause?: unknown);
}
export interface GamepadHapticsConnection {
    readonly closed: boolean;
    readonly source: GamepadHapticsSource;
    readonly closeResult: GamepadHapticsClose | undefined;
    /** Original selected browser objects,not wrappers. Direct calls bypass owned limits,bookkeeping and authorization. */
    readonly api: {
        readonly gamepad: HapticGamepad;
        readonly actuator: GamepadNativeActuator;
        readonly navigator: GamepadEnvironment["navigator"];
    };
    /** Demand-only profile/identity check. No polling,animation frame or synthetic stream. */ profile(): GamepadHapticsProfile;
    /** Native dispatch happens before the first await;explicit supported effect only. Another call may natively preempt it. */ play(request: GamepadPlayRequest, signal?: AbortSignal): Promise<GamepadHapticReceipt>;
    /** Explicit native reset;joins an already running reset,with bounded waiter credits. */ stop(signal?: AbortSignal): Promise<GamepadHapticReceipt>;
    close(): Promise<GamepadHapticsClose>;
    stats(): Readonly<{
        closed: boolean;
        pendingNativeRequests: number;
        pendingWaiters: number;
        ownedEffectMayBeActive: boolean;
    }>;
}
