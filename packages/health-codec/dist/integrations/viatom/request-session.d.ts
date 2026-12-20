import type { CommandGattLink } from "../../transports/bluetooth/command-gatt.js";
import type { DeviceHandle } from "../../transports/bluetooth/types.js";
import { type ViatomFrame, type ViatomWireFamily } from "./types.js";
type Exchange = (command: number, body?: Uint8Array, sequence?: number) => Promise<ViatomFrame>;
/** Strict reviewed A5 request facade on the shared command/push lifecycle. */
export declare function createViatomRequestSession(input: {
    readonly family: Exclude<ViatomWireFamily, "oxy" | "oxy2" | "pf10aw1">;
    readonly expectedDeviceId: string;
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly writePauseMs?: number;
    readonly maxPayloadBytes?: number;
    readonly initialSequence?: number;
    readonly responseCounter?: "echo-request" | "preserve";
    readonly responseStatus: number;
    readonly accessRequiredStatus?: number;
    readonly initialize: (exchange: Exchange) => Promise<void>;
}, pushBinding?: (frame: ViatomFrame) => boolean): Readonly<{
    ready: Promise<void>;
    readonly closed: boolean;
    exchange: (command: number, body?: Uint8Array, sequence?: number) => Promise<ViatomFrame>;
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
