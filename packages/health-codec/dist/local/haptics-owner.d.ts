/** On-demand ownership accounting, not physical output telemetry. No GC/timer-based release. */
export declare function hapticsOwnership(): Readonly<{
    unreleasedLeases: number;
    unconfirmedLeases: number;
}>;
/** Mark observed cleanup/open uncertainty, never mere concurrent acquisition. */
export declare function markHapticLeaseUnconfirmed(target: object): void;
/** Shared object reservation for protocols whose cleanup/stop semantics differ. */
export declare function reserveHapticLease(target: object, error: () => Error): () => void;
export type HapticsOwnerCode = "busy" | "closed" | "aborted" | "deadline" | "native";
export interface HapticsOwnerClose<R> {
    readonly forced: boolean;
    readonly pendingRequests: number;
    readonly reset: R | "not-needed" | "failed" | "deadline";
}
export declare function ownHaptics<R>(options: {
    actuator: object;
    maxPending: number;
    settleMs: number;
    error: (code: HapticsOwnerCode, cause?: unknown) => Error;
    result: (raw: unknown) => R;
    stop: () => Promise<R>;
    /** True only when this backend's result acknowledges its stop request;not a physical measurement. */
    stopAccepted: (result: R) => boolean;
    /** Pulse booleans need not mean completion,so pulse drivers return false here. */
    playSettled: (result: R) => boolean;
    cleanup: () => void;
    released?: () => void;
}): Readonly<{
    check: () => void;
    close: () => Promise<HapticsOwnerClose<R>>;
    readonly closed: boolean;
    readonly closeResult: HapticsOwnerClose<R> | undefined;
    play(call: () => Promise<R>, waitMs: number, signal?: AbortSignal): Promise<R>;
    stop(signal?: AbortSignal): Promise<R>;
    stats: () => Readonly<{
        closed: boolean;
        pendingNativeRequests: number;
        pendingWaiters: number;
        ownedEffectMayBeActive: boolean;
    }>;
}>;
