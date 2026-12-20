/** Internal finite owner for native discrete cues. No output/stop semantics imposed on a source. */
export declare function ownCueSession<S extends {
    readonly session: string;
}, C>(options: {
    target: object;
    open: () => Promise<S>;
    close: (session: string) => Promise<C>;
    validOpen: (value: S) => boolean;
    validClose: (value: C, session: string) => boolean;
    requestMs: number;
    closeMs: number;
    /** Native hosts that serialize their own work may admit a bounded number of in-flight requests. */
    maxPending?: number;
    signals: readonly AbortSignal[];
    /** Internal bookkeeping, called once only after all native work and cleanup are confirmed. */
    released?: () => void;
    error: (code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol", raw?: unknown) => Error;
}): Promise<Readonly<{
    opened: S;
    session: string;
    readonly closed: boolean;
    readonly closeResult: {
        readonly forced: boolean;
        readonly pendingRequests: number;
        readonly native: C | "not-opened" | "failed" | "deadline";
    } | undefined;
    close: () => Promise<{
        readonly forced: boolean;
        readonly pendingRequests: number;
        readonly native: C | "not-opened" | "failed" | "deadline";
    }>;
    run<T>(fn: (session: string) => Promise<T>, signal?: AbortSignal): Promise<T>;
}>>;
