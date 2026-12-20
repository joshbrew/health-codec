import type { ViatomBp2StoredKind, ViatomBp2RecordingOptions, ViatomBp2Recording, ViatomBp2Diagnosis } from "./recording-types.js";
export declare function bp2StoredPolicy<K extends ViatomBp2StoredKind>(input: ViatomBp2RecordingOptions<K>): {
    profile: "bp2-sdk139-stored";
    kind: K;
    checksum: "preserve";
    expectedVersion: number;
    calibration: "native-counts" | "sdk-0.003098";
    maxBytes: number;
    maxSamples: number;
};
/** Manufacturer-authored diagnostic bits with FFFFFFFF/FFFFFFFE sentinel precedence. No clinical computation. */
export declare function bp2Diagnosis(n: number): ViatomBp2Diagnosis;
/** Selected SDK1.3.9 stored file:BP audited19-byte prefix or ECG48-byte header+even LE16 tail.
 * Explicit version/type;single owned snapshot,bounded sequential ECG decode,independent summary-HR cursor.
 */
export declare function openViatomBp2Recording<const K extends ViatomBp2StoredKind>(input: Uint8Array, options: ViatomBp2RecordingOptions<K>): ViatomBp2Recording<K>;
