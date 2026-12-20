import type { DeviceHandle } from "./types.js";
export type CommandGattCode = "input" | "ownership" | "aborted" | "closed" | "busy" | "format";
export interface CommandGattLink {
    readonly id: string;
    readonly maxWriteBytes: number;
    readonly ready: Promise<void>;
    readonly closed: boolean;
    subscribe(receive: (bytes: Uint8Array, receivedTimeMs?: number, channel?: string) => void): Promise<void>;
    write(bytes: Uint8Array): Promise<void>;
    /** Explicit bounded GATT identity/status read,not a protocol register transaction. */
    read(service: string, characteristic: string, limits?: {
        readonly maxBytes?: number;
        readonly allowEmpty?: boolean;
    }): Promise<Uint8Array>;
    close(): Promise<{
        forced: boolean;
    }>;
}
export interface CommandGattProtocol {
    readonly service: string;
    readonly command: string;
    readonly response: string;
    readonly maxWriteBytes: number;
    readonly maxNotifyBytes: number;
}
export interface CommandGattChannel {
    readonly id: string;
    readonly protocol: CommandGattProtocol;
    /** Explicit read/write-only channel;defaults to notification subscription. */
    readonly notify?: boolean;
    /** Require GATT write-with-response instead of preferring write-without-response. */
    readonly writeWithResponse?: boolean;
    /** Only protocols whose empty notification is a valid message may opt in. */
    readonly allowEmptyNotifications?: boolean;
}
export interface CommandGattChannelLink extends CommandGattLink {
    writeChannel(channel: string, bytes: Uint8Array): Promise<void>;
    /** Removes listeners first,then awaits stopNotifications;session remains owned. */
    unsubscribe(): Promise<void>;
}
type GattError = new (code: CommandGattCode) => Error;
/** One selected-device lease across bounded channel pairs. No automatic service discovery/fallback.
 * Each callback retains its channel label;pending native work is fenced before releasing ownership.
 */
export declare function openCommandGattChannels(input: {
    device?: DeviceHandle;
    expectedDeviceId: string;
    channels: readonly CommandGattChannel[];
    Error: GattError;
}, signal: AbortSignal, fail: (error?: unknown) => void): CommandGattChannelLink;
/** Shared single-pair selected-device GATT link;uses the same multi-channel ownership/cleanup engine. */
export declare function openCommandGatt(options: {
    device?: DeviceHandle;
    expectedDeviceId: string;
    protocol: CommandGattProtocol;
    Error: GattError;
}, signal: AbortSignal, fail: (error?: unknown) => void): CommandGattLink;
export {};
