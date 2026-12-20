/** Host-fed Samsung RUNNING commands. Sampling/recording remain separate from exercise control. */
export interface WearCadenceInput {
    /** Explicit watch wall-clock mapping;elapsed nanoseconds and phone clocks are not accepted implicitly. */
    readonly clock: 'watch-system-epoch-ms';
    /** Native float input,finite/nonnegative;up to200 values per call. No clipping or interpolation. */
    readonly values: readonly number[];
    /** Exact,nondecreasing watch epoch milliseconds;duplicates remain ordered. */
    readonly timestampsEpochMs: readonly bigint[];
    readonly signal?: AbortSignal;
}
export interface WearExerciseReceipt {
    readonly commandIndex: number;
    readonly phase: 'running' | 'finishing' | 'result-ready';
    /** Watch wall clock sampled after the SDK call;not an exact SDK start time or clock synchronization. */
    readonly watchEpochMs: bigint;
}
export interface WearRunningSession {
    readonly phase: 'prepared' | 'running' | 'finishing' | 'result-ready' | 'closed';
    /** Invoke only after the host's running exercise/cadence source has started. Does not start Health Services. */
    beginRunning(options?: {
        signal?: AbortSignal;
    }): Promise<WearExerciseReceipt>;
    feedCadence(input: WearCadenceInput): Promise<WearExerciseReceipt>;
    /** Requests SDK STOP but keeps the result listener and session alive. Read the final batch before stop/disconnect. */
    finishRunning(options?: {
        signal?: AbortSignal;
    }): Promise<WearExerciseReceipt>;
    /** Replays only the last unresolved immutable request at its original index. Never synthesizes another command. */
    retry(options?: {
        signal?: AbortSignal;
    }): Promise<WearExerciseReceipt>;
}
export declare function runningSession(send: (request: Record<string, unknown>, signal?: AbortSignal) => Promise<Record<string, any>>, closed: () => boolean): {
    api: WearRunningSession;
    resultReceived(): void;
};
