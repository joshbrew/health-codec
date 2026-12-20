import { openCommandGatt, type CommandGattLink } from "../../transports/bluetooth/command-gatt.js";
import type { DeviceHandle } from "../../transports/bluetooth/types.js";
export interface ViatomCommandFrame {
    readonly command?: number;
    readonly receivedTimeMs?: number;
    readonly raw?: Uint8Array;
    readonly payload?: Uint8Array;
}
type Exchange<F> = (command: number, body?: Uint8Array, sequence?: number) => Promise<F>;
/** Internal owned command/push lifecycle. Protocol facades own wire encoding,matching and payload/status policy.
 * One pending request and one public operation;push acceptance is explicit and bounded by the facade.
 */
export declare function createViatomCommandSession<F extends ViatomCommandFrame>(input: {
    readonly decoder: {
        push(bytes: Uint8Array, channel?: string): readonly F[];
        readonly bufferedBytes: number;
        readonly reset?: () => void;
    };
    readonly encode: (command: number, sequence: number, body: Uint8Array) => Uint8Array | Promise<Uint8Array>;
    /** Optional ordered async frame transform;plaintext callers retain the synchronous receive path. */
    readonly transformFrame?: (frame: F) => F | Promise<F>;
    readonly frameBytes?: (frame: F) => number;
    readonly maxPendingFrames?: number;
    readonly maxPendingBytes?: number;
    readonly sensitiveCommands?: readonly number[];
    /** Returns false when owned backend disposal was not acknowledged. Covered by the close deadline. */
    readonly dispose?: () => Promise<boolean>;
    readonly matches: (frame: F, sequence: number) => boolean;
    readonly validate: (frame: F) => void;
    readonly onUnsolicited?: (frame: F) => boolean;
    readonly rejectPartialWithoutRequest?: boolean;
    readonly expectedDeviceId: string;
    /** Optional family-specific GATT;facades pin their reviewed protocol instead of accepting caller overrides. */
    readonly protocol?: Parameters<typeof openCommandGatt>[0]["protocol"];
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly writePauseMs?: number;
    readonly initialSequence?: number;
    readonly initialize: (exchange: Exchange<F>) => Promise<void>;
}): Readonly<{
    ready: Promise<void>;
    readonly closed: boolean;
    exchange: Exchange<F>;
    send: (command: number, body?: Uint8Array<ArrayBuffer>) => Promise<{
        raw: Uint8Array<ArrayBufferLike>;
        acknowledgement: "transport-write-only";
    }>;
    signal: AbortSignal;
    operation: <T>(fn: () => Promise<T>, signal?: AbortSignal) => Promise<T>;
    bounded: <T>(fn: () => Promise<T>, ms?: number) => Promise<T>;
    fail: (e?: unknown) => void;
    check: () => void;
    close: () => Promise<{
        forced: boolean;
        linkClosed: boolean;
    }>;
    stats: () => {
        frames: number;
        pendingTransformFrames?: number | undefined;
        pendingTransformBytes?: number | undefined;
    };
}>;
export {};
