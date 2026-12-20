export interface HapticsPortSpec {
    readonly protocol: string;
    readonly channel: string;
    readonly armName: string;
    readonly maxUnits: number;
    readonly maxValues: number;
    readonly maxDepth: number;
    /** Explicit native IEEE754 boundary. Other protocols retain strict safe JSON integer handling. */
    readonly nativeFloats?: boolean;
    readonly capture: (method: string, value: unknown) => unknown;
    readonly error: new (code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol" | "unavailable" | "unsupported", raw?: unknown) => Error;
}
export interface HapticsMessageHost {
    readonly signal?: AbortSignal;
    request(method: string, request: unknown): Promise<unknown>;
}
/** Explicit caller-owned MessagePort. No global discovery and no native SDK is imported. */
export interface HapticsMessagePort {
    postMessage(value: string): void;
    start(): void;
    close(): void;
    addEventListener(type: "message" | "messageerror", listener: EventListener): void;
    removeEventListener(type: "message" | "messageerror", listener: EventListener): void;
}
export interface HapticsMessagePortHost<P extends HapticsMessagePort = HapticsMessagePort> extends HapticsMessageHost {
    readonly port: P;
    readonly protocol: string;
    readonly signal: AbortSignal;
    readonly closed: boolean;
    /** Reject pending calls,detach listeners and close this port. Does not assert native release/cue cancellation. */
    close(): void;
}
/** One token/host per port,16 slots (15 work+one reserved close),no polling or transport timeout/retry queue.
 * Device deadlines retain pending work until its actual reply;native lifecycle bounds abandoned channels. */
export declare function createHapticsMessagePortHost<P extends HapticsMessagePort>(port: P, token: string, spec: HapticsPortSpec): HapticsMessagePortHost<P>;
export interface HapticsBootstrapOptions {
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
}
export interface HapticsBootstrapCallbacks {
    readonly onHost: (host: HapticsMessagePortHost<MessagePort>) => void | Promise<void>;
    readonly onError?: (error: unknown) => void;
    readonly signal?: AbortSignal;
    /** Native arm-to-port handoff budget,default10s. No timer runs while idle. */ readonly transferTimeoutMs?: number;
}
export interface HapticsBootstrap {
    readonly closed: boolean;
    close(): void;
}
/** Persistent top-frame bootstrap. Native must explicitly offer a fresh exact-origin channel after lifecycle loss.
 * No playback is replayed and no idle polling/reconnect timer runs. Callbacks may start their own device owner. */
export declare function installHapticsBootstrap(window: Window, options: HapticsBootstrapCallbacks, spec: HapticsPortSpec): HapticsBootstrap;
/** One-shot convenience;install before page load completes. Native arms a token in the top frame,then transfers one port. */
export declare function waitForHapticsHost(window: Window, options: HapticsBootstrapOptions, spec: HapticsPortSpec): Promise<HapticsMessagePortHost<MessagePort>>;
