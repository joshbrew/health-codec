import type { ViatomCheckmeLeRecordingOptions, ViatomCheckmeLeRecording } from "./types.js";
/** LE profile over canonical21-byte ECG reader,with established LE1Hz HR/zero-invalid policy. */
export declare function openViatomCheckmeLeRecording(input: Uint8Array, options: ViatomCheckmeLeRecordingOptions): ViatomCheckmeLeRecording;
