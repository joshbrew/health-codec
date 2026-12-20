import type { ViatomCheckmeStreamDecoder } from "../checkme/stream-types.js";
import type { ViatomCheckmeMonitorDecodeOptions, ViatomCheckmeMonitorDecoderOptions, ViatomCheckmeMonitorData } from "./types.js";
/** Private strict option snapshot,also used by the native session before I/O. */
export declare function monitorPolicy(options: ViatomCheckmeMonitorDecodeOptions): {
    profile: "checkme-monitor-a55a43-v1";
    headerByte3: number | "preserve";
    calibration: import("./types.js").ViatomCheckmeMonitorCalibration;
};
/** Monitor-specific policy over the one inspected43-byte field/framing implementation. */
export declare function decodeViatomCheckmeMonitor(input: Uint8Array, options: ViatomCheckmeMonitorDecodeOptions): ViatomCheckmeMonitorData;
export declare function createViatomCheckmeMonitorDecoder(options: ViatomCheckmeMonitorDecoderOptions): ViatomCheckmeStreamDecoder;
