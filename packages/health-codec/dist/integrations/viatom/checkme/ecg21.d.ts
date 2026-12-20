import type { ViatomCheckmeEcgDiagnosis } from "./ecg-types.js";
/** Canonical strict21-byte-header ECG file machinery. Family wrappers own profile/scale and metadata/HR interpretation. */
export declare function openCheckmeEcg21<const P extends string, const C extends string>(input: Uint8Array, options: {
    readonly profile: P;
    readonly calibration: C;
    readonly maxBytes?: number;
    readonly maxSamples?: number;
    readonly scale: ((n: number) => number) | null;
}): {
    readonly closed: boolean;
    metadata(): {
        profile: P;
        bytes: number;
        header: Uint8Array<ArrayBuffer>;
        integrity: "unverified";
        heartRateBytes: number;
        waveBytes: number;
        heartRateSamples: number;
        samples: number;
        recordingSeconds: number;
        documentedSampleRateHz: 500;
        heartRateSampleRateHz: 1;
        clockBasis: "sample-index";
        calibration: C;
        summary: {
            heartRate: number;
            stRaw: number;
            stMillivolts: number;
            qrsMilliseconds: number;
            pvcs: number;
            qtcMilliseconds: number;
            diagnosis: ViatomCheckmeEcgDiagnosis;
            measureMode: number;
            filterMode: number;
            qtMilliseconds: number;
        };
    };
    bytes(): Uint8Array<ArrayBuffer>;
    readBlock(count?: number): {
        start: number;
        count: number;
        done: boolean;
        data: {
            values: Int16Array<ArrayBuffer>;
            millivolts: Float64Array<ArrayBuffer> | null;
            raw: Uint8Array<ArrayBuffer>;
            unit: "native-count";
            sampleRateHz: 500;
            clockBasis: "sample-index";
        };
    };
    readHeartRateBlock(count?: number): {
        start: number;
        count: number;
        done: boolean;
        data: {
            values: Uint16Array<ArrayBuffer>;
            invalid: Uint8Array<ArrayBuffer>;
            raw: Uint8Array<ArrayBuffer>;
            unit: "bpm";
            sampleRateHz: 1;
            clockBasis: "sample-index";
        };
    };
    close(): {
        forced: false;
    };
};
