import type { ViatomCheckmeProRecordingOptions, ViatomCheckmeProRecording, ViatomCheckmeProSleepOptions, ViatomCheckmeProSleep } from "./recording-types.js";
/** Internal validation/snapshot used before finite/native common setup. */
export declare function proRecordingPolicy(options: ViatomCheckmeProRecordingOptions): {
    profile: "checkme-pro-ecg-21-v1";
    checksum: "preserve";
    maxBytes?: number;
    maxSamples?: number;
    calibration: import("./recording-types.js").ViatomCheckmeProRecordingCalibration;
};
/** Selected Pro stored500Hz ECG+u16 HR on canonical strict21-byte file engine. Original stored samples only;no SDK interpolation. */
export declare function openViatomCheckmeProRecording(input: Uint8Array, options: ViatomCheckmeProRecordingOptions): ViatomCheckmeProRecording;
export declare function proSleepPolicy(options: ViatomCheckmeProSleepOptions): {
    profile: "checkme-pro-sleep-2byte-v1";
    checksum: "preserve";
    maxBytes: number;
    maxPoints: number;
};
/** Selected headerless Pro sleep file:one native SpO2/pulse u8 pair every two seconds. No stage/threshold/UTC/validity inference. */
export declare function openViatomCheckmeProSleep(input: Uint8Array, options: ViatomCheckmeProSleepOptions): ViatomCheckmeProSleep;
