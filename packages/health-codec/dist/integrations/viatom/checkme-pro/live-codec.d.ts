import type { ViatomCheckmeStreamDecoder } from "../checkme/stream-types.js";
import type { ViatomCheckmeProLiveDecodeOptions, ViatomCheckmeProLiveDecoderOptions, ViatomCheckmeProLiveData } from "./live-types.js";
/** Private explicit Pro policy. No Monitor25Hz or Monitor README scale inference. */
export declare function proLivePolicy(o: ViatomCheckmeProLiveDecodeOptions): {
    profile: "checkme-pro-live-a55a43-v1";
    headerByte3: number | "preserve";
    calibration: import("./live-types.js").ViatomCheckmeProLiveCalibration;
};
/** Exact43-byte unsolicited Pro frame,five signed ECG/five unsigned pulse words,raw native status/analysis and separate optional scale. */
export declare function decodeViatomCheckmeProLive(input: Uint8Array, options: ViatomCheckmeProLiveDecodeOptions): ViatomCheckmeProLiveData;
/** Same bounded prefix/framing grammar as the inspected Monitor dialect;family policy remains explicit. */
export declare function createViatomCheckmeProLiveDecoder(options: ViatomCheckmeProLiveDecoderOptions): ViatomCheckmeStreamDecoder;
