import type { GamepadEffect, GamepadHapticResult, GamepadNativeActuator, GamepadPlayRequest } from "../gamepad/types.js";
export type { GamepadEffect, GamepadHapticResult, GamepadPlayRequest };
export type WebXrHapticsKind = "pulse" | "effect";
/** Legacy/browser-extension API. Boolean receipt has native semantics;it is not relabeled effect completion. */
export interface WebXrPulseActuator {
    readonly type?: string;
    pulse(value: number, duration: number): Promise<boolean>;
}
export type WebXrGamepad = Omit<Gamepad, "vibrationActuator"> & {
    readonly vibrationActuator?: GamepadNativeActuator | null;
    readonly hapticActuators?: readonly WebXrPulseActuator[];
};
/** Minimal structural contract. Generic I preserves the host's complete XRInputSource type on .api.inputSource. */
export interface WebXrHapticInput {
    readonly handedness: string;
    readonly targetRayMode: string;
    readonly profiles: readonly string[];
    readonly gamepad?: WebXrGamepad | null;
}
/** Borrowed session,never ended by the adapter. Generic S preserves additional native methods/fields. */
export interface WebXrHapticSession {
    readonly inputSources: ArrayLike<WebXrHapticInput>;
    readonly visibilityState: string;
    addEventListener: EventTarget["addEventListener"];
    removeEventListener: EventTarget["removeEventListener"];
}
export interface WebXrPulseRequest {
    /** Dimensionless finite0..1 native request. */ readonly value: number;
    /** Finite nonnegative milliseconds;fractions stay native,not rounded. */ readonly duration: number;
}
export type WebXrPlayRequest<K extends WebXrHapticsKind> = K extends "pulse" ? WebXrPulseRequest : GamepadPlayRequest;
export type WebXrNativeResult<K extends WebXrHapticsKind> = K extends "pulse" ? boolean : GamepadHapticResult;
export type WebXrActuator<K extends WebXrHapticsKind> = K extends "pulse" ? WebXrPulseActuator : GamepadNativeActuator;
export type WebXrHapticsOptions<K extends WebXrHapticsKind, S extends WebXrHapticSession = WebXrHapticSession, I extends WebXrHapticInput = WebXrHapticInput> = {
    readonly session: S;
    readonly inputSource: I;
    readonly targetUserId: string;
    readonly connectionId: string;
    /** Default5000,max60000ms requested duration+delay. Native browser/runtime may clamp more tightly. */ readonly maxEffectMs?: number;
    /** Default1000,max10000ms promise grace and cleanup budget. */ readonly settleTimeoutMs?: number;
    /** Default4,max64 outstanding native play calls. No application queue. */ readonly maxPendingEffects?: number;
    /** Default current Window. Injection is explicit trusted host infrastructure for embedding/tests. */ readonly windowEvents?: Pick<EventTarget, "addEventListener" | "removeEventListener">;
} & (K extends "pulse" ? {
    /** Exact hapticActuators slot;zero valid. Never inferred from handedness. */ readonly actuatorIndex: number;
} : {
    readonly actuatorIndex?: never;
});
export interface WebXrHapticsSource {
    readonly transport: "webxr";
    readonly targetUserId: string;
    readonly connectionId: string;
    readonly kind: WebXrHapticsKind;
    readonly actuatorIndex?: number;
}
export interface WebXrHapticsProfile<K extends WebXrHapticsKind> {
    readonly source: WebXrHapticsSource;
    readonly sessionVisibility: string;
    readonly input: {
        readonly handedness: string;
        readonly targetRayMode: string;
        readonly profiles: readonly string[];
    };
    /** Native empty id,index-1 and non-UTC timestamp are preserved. */ readonly gamepad: {
        readonly id: string;
        readonly index: number;
        readonly connected: boolean;
        readonly mapping: string;
        readonly timestamp: number;
    };
    readonly actuator: {
        readonly kind: K;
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
export interface WebXrHapticReceipt<K extends WebXrHapticsKind> {
    readonly operation: "play" | "stop";
    readonly source: WebXrHapticsSource;
    readonly kind: K;
    readonly request?: WebXrPlayRequest<K>;
    /** Verbatim boolean or effect enum,depending on the selected native API. */ readonly result: WebXrNativeResult<K>;
    readonly raw: WebXrNativeResult<K>;
}
export interface WebXrHapticsClose<K extends WebXrHapticsKind> {
    readonly forced: boolean;
    readonly pendingRequests: number;
    /** Boolean here acknowledges only a native zero-intensity pulse request,not measured physical stop. */ readonly reset: WebXrNativeResult<K> | "not-needed" | "failed" | "deadline";
}
export declare class WebXrHapticsError extends Error {
    readonly code: "input" | "unavailable" | "unsupported" | "identity" | "busy" | "closed" | "aborted" | "deadline" | "native";
    constructor(code: "input" | "unavailable" | "unsupported" | "identity" | "busy" | "closed" | "aborted" | "deadline" | "native", cause?: unknown);
}
export interface WebXrHapticsConnection<K extends WebXrHapticsKind, S extends WebXrHapticSession, I extends WebXrHapticInput> {
    readonly closed: boolean;
    readonly source: WebXrHapticsSource;
    readonly closeResult: WebXrHapticsClose<K> | undefined;
    /** Original borrowed objects. Direct calls bypass owned limits and command authorization. */ readonly api: {
        readonly session: S;
        readonly inputSource: I;
        readonly gamepad: WebXrGamepad;
        readonly actuator: WebXrActuator<K>;
    };
    profile(): WebXrHapticsProfile<K>;
    play(request: WebXrPlayRequest<K>, signal?: AbortSignal): Promise<WebXrHapticReceipt<K>>;
    /** Pulse mode sends pulse(0,0);effect mode sends reset(). Their receipts remain distinct. */ stop(signal?: AbortSignal): Promise<WebXrHapticReceipt<K>>;
    close(): Promise<WebXrHapticsClose<K>>;
    stats(): Readonly<{
        closed: boolean;
        pendingNativeRequests: number;
        pendingWaiters: number;
        ownedEffectMayBeActive: boolean;
    }>;
}
