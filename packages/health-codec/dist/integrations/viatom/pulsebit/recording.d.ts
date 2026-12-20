import { type ViatomPulsebitModel, type ViatomPulsebitIndexOptions, type ViatomPulsebitIndex, type ViatomPulsebitRecordingOptions, type ViatomPulsebitRecording } from "./types.js";
/** Strict17-byte native index records. Raw calendars/slot/reserved fields survive;no date or user-slot filtering. */
export declare function openViatomPulsebitIndex<const N extends ViatomPulsebitModel>(input: Uint8Array, options: ViatomPulsebitIndexOptions<N>): ViatomPulsebitIndex<N>;
/** Shared policy snapshot before any file/provider/native I/O. */
export declare function snapshotPulsebitRecordingOptions<N extends ViatomPulsebitModel>(options: ViatomPulsebitRecordingOptions<N>): {
    profile: "pulsebit-sdk139-ecg44";
    model: N;
    checksum: "preserve";
    waveform: import("./types.js").ViatomPulsebitWaveform;
    calibration: import("./types.js").ViatomPulsebitCalibration;
    maxBytes: number;
    maxSamples: number;
    indexRow?: Uint8Array<ArrayBufferLike> | undefined;
};
/** Native44-byte header +u16 HR +signed16 ECG words. No SDK partial-body repair/interpolation runs by default;bounded batches preserve original bytes. */
export declare function openViatomPulsebitRecording<const N extends ViatomPulsebitModel>(input: Uint8Array, options: ViatomPulsebitRecordingOptions<N>): ViatomPulsebitRecording<N>;
