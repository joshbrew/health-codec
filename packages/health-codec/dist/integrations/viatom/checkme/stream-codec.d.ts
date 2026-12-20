import type { ViatomCheckmeStreamDecoder } from "../checkme/stream-types.js";
import type { ViatomCheckmeStreamFramingOptions } from "./stream-types.js";
export interface Checkme43Policy<P extends string, R extends number, C extends string, PR extends number | null> {
    readonly profile: P;
    readonly sampleRateHz: R;
    readonly calibration: C;
    readonly headerByte3: "preserve" | number;
    readonly scale: readonly [number, number, number] | null;
    readonly ppgSampleRateHz: PR;
}
/** Canonical inspected43-byte payload. Family policy supplies rate and explicit scale;no checksum/clock inference. */
export declare function decodeCheckme43<P extends string, R extends number, C extends string, PR extends number | null>(input: Uint8Array, o: Checkme43Policy<P, R, C, PR>): {
    profile: P;
    headerByte3: number;
    integrity: "not-established";
    raw: Uint8Array<ArrayBufferLike>;
    parameters: {
        heartRate: number;
        qrsRaw: number;
        stRaw: number;
        pvcsRaw: number;
        rWaveMarkCode: number;
        rWaveMark: boolean;
        ecgNote: number;
        pulseRate: number;
        oxygenSaturation: number;
        perfusionIndexRaw: number;
        perfusionIndexPercent: number;
        pulseMarkCode: number;
        pulseMark: boolean;
        oxygenNote: number;
        batteryPercent: number;
        reserved: Uint8Array<ArrayBuffer>;
    };
    ecg: {
        values: Int16Array<ArrayBuffer>;
        millivolts: Float64Array<ArrayBuffer> | null;
        calibration: C;
        raw: Uint8Array<ArrayBuffer>;
        unit: "native-count";
        sampleRateHz: R;
        clockBasis: "sample-index-within-frame";
    };
    ppg: {
        values: Uint16Array<ArrayBuffer>;
        raw: Uint8Array<ArrayBuffer>;
        unit: "native-count";
        sampleRateHz: PR;
        clockBasis: "sample-index-within-frame";
    };
};
/** Canonical bounded43-byte framer;strict prefix/length,raw owned packets,no resync or checksum fiction. */
export declare function createCheckme43Decoder(options: ViatomCheckmeStreamFramingOptions): ViatomCheckmeStreamDecoder;
