/** Shared owned-body PC100/PC300 packed BP result. Unit/validity are not inferred from numeric magnitude. */
export declare function projectViatomPackedBp(raw: Uint8Array): {
    kind: "blood-pressure";
    raw: Uint8Array<ArrayBufferLike>;
    systolicRaw: number;
    meanRaw: number;
    diastolicRaw: number;
    pulseRate: number;
    flagsRaw: number;
    irregularPulseRaw: 0 | 1;
    extensions: Uint8Array<ArrayBuffer>;
    pressureUnit: "unestablished";
};
