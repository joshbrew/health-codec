import type { ViatomCheckmeMonitorOptions, ViatomCheckmeMonitorConnection } from "./types.js";
export declare const viatomCheckmeMonitorGatt: Readonly<{
    service: "14839ac4-7d7e-415c-9a42-167340cf2339";
    command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
    response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
/** Private common-factory snapshot. No serial/INFO semantics exist in the established stream. */
export declare function snapshotCheckmeMonitor(input: ViatomCheckmeMonitorOptions): {
    expectedDeviceId: string;
    device?: import("../../../transports/bluetooth/types.js").DeviceHandle;
    openLink?: (signal: AbortSignal, fail: (e?: unknown) => void) => import("../../../local/command-gatt.js").CommandGattLink | Promise<import("../../../local/command-gatt.js").CommandGattLink>;
    timeoutMs?: number;
    closeTimeoutMs?: number;
    maxBufferedFrames?: number;
    maxChunkBytes?: number;
    signal?: AbortSignal;
    startup: "passive" | "request-byte01";
    profile: "checkme-monitor-a55a43-v1";
    headerByte3: number | "preserve";
    calibration: import("./types.js").ViatomCheckmeMonitorCalibration;
    source: Readonly<import("../../../core/source.js").SourceIdentity>;
};
/** Monitor-only optional01 write policy over the shared bounded mixed-signal acquisition engine. */
export declare function createViatomCheckmeMonitor(input: ViatomCheckmeMonitorOptions): ViatomCheckmeMonitorConnection;
