import type { ViatomPc300Frame, ViatomPc300Data, ViatomPc300Info } from "./types.js";
export declare const createViatomPc300Decoder: () => {
    readonly bufferedBytes: number;
    reset: () => void;
    finish: () => {
        frames: number;
    };
    push(bytes: Uint8Array): {
        family: "pc300";
        command: number;
        parameterRaw: number;
        declaredLength: number;
        payload: Uint8Array<ArrayBufferLike>;
        raw: Uint8Array<ArrayBufferLike>;
    }[];
};
export declare const pc300RequestTable: {
    readonly identity: readonly [255, 1];
    readonly "native-id": readonly [255, 16];
    readonly "info-ff02": readonly [255, 2];
    readonly "info-ff04": readonly [255, 4];
    readonly "ecg-status": readonly [49, 2];
    readonly "bp-mode-read": readonly [64, 3];
    readonly "bp-mode-write": readonly [64, 3];
    readonly "temp-mode-read": readonly [114, 3];
    readonly "temp-mode-write": readonly [114, 2];
    readonly "glucometer-type": readonly [228, 1];
    readonly "ecg-start": readonly [48, 1];
    readonly "ecg-stop": readonly [48, 2];
    readonly "bp-start": readonly [64, 1];
    readonly "bp-stop": readonly [64, 2];
    readonly "ecg-digit": readonly [48, 5];
};
export type ViatomPc300Request = keyof typeof pc300RequestTable;
/** Finite read/explicit control/settings vocabulary;no clock,deletion,shutdown,calibration or arbitrary command writer. */
export declare function encodeViatomPc300Request(operation: ViatomPc300Request, value?: number): Uint8Array<ArrayBufferLike>;
/** Exact SDK length-dependent INFO layouts. Missing battery fields stay absent rather than SDK zero defaults. */
export declare function decodeViatomPc300Info(input: Uint8Array): ViatomPc300Info;
/** SDK ECG packet projection:all raw25 BE words plus source8/12bit amplitudes,centered counts and float32 SDK mV view. */
export declare function decodeViatomPc300Ecg(input: Uint8Array): {
    kind: "ecg";
    raw: Uint8Array<ArrayBufferLike>;
    sequenceRaw: number;
    preparingReport: boolean;
    digit: 0 | 1;
    sampleBytes: Uint8Array<ArrayBuffer>;
    sourceWords: Uint16Array<ArrayBuffer>;
    counts: Uint16Array<ArrayBuffer>;
    centeredCounts: Int16Array<ArrayBuffer>;
    values: Float32Array<ArrayBuffer>;
    unit: "mV";
    scaleBasis: "sdk-packet-digit";
    reservedRaw: number;
    statusRaw: number;
    probeOff: boolean;
    extensions: Uint8Array<ArrayBuffer>;
    documentedNominalRateHz: 150;
    cadenceVerified: false;
};
/** All selected PC300 sensor/native reports. Unknown messages/codes remain raw;invalid packed decimal is not fabricated zero. */
export declare function decodeViatomPc300Data(frame: ViatomPc300Frame): ViatomPc300Data;
