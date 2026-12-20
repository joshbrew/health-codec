import { type ViatomOptions } from "./types.js";
/** One selected A5 demand binding policy;product tables/profile restrictions remain in their own folders. */
export declare function snapshotViatomA5Binding(input: Omit<ViatomOptions, "family" | "expectedSerial" | "expectedInfo" | "hid" | "waveform"> & {
    readonly expectedInfoPayload: Uint8Array;
}): {
    expectedDeviceId: string;
    device?: import("../../transports/bluetooth/types.js").DeviceHandle;
    openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => import("../../local/command-gatt.js").CommandGattLink | Promise<import("../../local/command-gatt.js").CommandGattLink>;
    timeoutMs?: number;
    closeTimeoutMs?: number;
    maxPayloadBytes?: number;
    writePauseMs?: number;
    signal?: AbortSignal;
    source: Readonly<import("../../core/source.js").SourceIdentity>;
    expectedInfoPayload: Uint8Array<ArrayBufferLike>;
    fileAccess: import("./types.js").ViatomFileAccess | undefined;
};
