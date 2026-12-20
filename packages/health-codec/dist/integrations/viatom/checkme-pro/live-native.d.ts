import type { ViatomCheckmeProLiveOptions, ViatomCheckmeProLiveConnection } from "./live-types.js";
export declare const viatomCheckmeProLiveGatt: Readonly<{
    service: "14839ac4-7d7e-415c-9a42-167340cf2339";
    command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
    response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
/** Private shared factory snapshot;selected-device identity only,not INFO/serial authentication. */
export declare function snapshotProLive(input: ViatomCheckmeProLiveOptions): {
    expectedDeviceId: string;
    device?: import("../../../transports/bluetooth/types.js").DeviceHandle;
    openLink?: (signal: AbortSignal, fail: (e?: unknown) => void) => import("../../../local/command-gatt.js").CommandGattLink | Promise<import("../../../local/command-gatt.js").CommandGattLink>;
    timeoutMs?: number;
    closeTimeoutMs?: number;
    maxBufferedFrames?: number;
    maxChunkBytes?: number;
    signal?: AbortSignal;
    startup: "passive";
    profile: "checkme-pro-live-a55a43-v1";
    headerByte3: number | "preserve";
    calibration: import("./live-types.js").ViatomCheckmeProLiveCalibration;
    source: Readonly<import("../../../core/source.js").SourceIdentity>;
};
/** Passive Pro stream on the canonical43-byte bounded engine. No start/stop/query/INFO/file methods are exposed or written. */
export declare function createViatomCheckmeProLive(input: ViatomCheckmeProLiveOptions): ViatomCheckmeProLiveConnection;
