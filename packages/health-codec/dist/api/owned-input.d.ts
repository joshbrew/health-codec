/** Canonical structural input owner shared by file parsers and supplied native sources. */
export interface OwnedInput<Payload> {
    readonly input: Payload;
    readonly close?: () => unknown | Promise<unknown>;
}
export interface OwnedInputOptions<Input, State, Payload> {
    readonly open: (input: Input, signal: AbortSignal) => OwnedInput<Payload> | Promise<OwnedInput<Payload>>;
    readonly initialize: (input: Payload, signal: AbortSignal) => Promise<State>;
    readonly finalize?: (state: State) => Promise<unknown>;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
}
export interface OwnedInputErrors {
    readonly create: (code: "input" | "closed" | "busy" | "aborted" | "deadline" | "source-error") => Error;
    readonly sanitize: (error: unknown) => Error;
}
/** One owner,one operation,late-open fencing and bounded cleanup receipts. No protocol/parser or backend imports. */
export declare function createOwnedInputSession<Input, State, Payload>(input: Input, configuration: OwnedInputOptions<Input, State, Payload>, signal: AbortSignal, errors: OwnedInputErrors): Readonly<{
    ready: Promise<void>;
    readonly cleanupConfirmed: boolean;
    readonly closed: boolean;
    state: () => NonNullable<State>;
    run: <T>(operation: (state: State, signal: AbortSignal) => Promise<T>) => Promise<T>;
    close: () => Promise<{
        readonly forced: boolean;
    }>;
}>;
