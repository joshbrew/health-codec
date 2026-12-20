import type { ClariusQuantity, ClariusTgcPoint, ClariusSidecarParseOptions, ClariusMetadataRecord, ClariusImuRecord, ClariusTgcRecord, ClariusMetadataMatch } from "./sidecar-types.js";
import type { ClariusRawHeader } from "./types.js";
export declare function timestamp(value: unknown): bigint;
export declare function known(record: unknown, checks: Readonly<Record<string, (v: unknown) => boolean>>): void;
/** Decode a native numeric/unit token without rescaling. Unknown unit spellings remain exact. */
export declare function clariusQuantity(value: unknown): ClariusQuantity | undefined;
export declare function parseTgcCurve(text: string, maxValues?: number): readonly ClariusTgcPoint[];
/** Native acquisition metadata with typed known fields,unknown extensions and original text.
 * Shapes/units are inspected without deriving frequency,scan geometry,calibration or a new clock. */
export declare function parseClariusMetadata(text: string, input?: ClariusSidecarParseOptions): ClariusMetadataRecord;
/** One native IMU YAML document. Preserve Euler/temperature/stationary/extensions and q0..q3;
 * no quaternion normalization,gravity subtraction,Euler conversion or guessed magnetometer unit. */
export declare function parseClariusImu(text: string, input?: ClariusSidecarParseOptions): ClariusImuRecord;
/** One TGC timestamp row,including an explicitly empty curve. No nominal-curve fallback. */
export declare function parseClariusTgcRecord(text: string, input?: ClariusSidecarParseOptions): ClariusTgcRecord;
/** Explicit same-capture structural match. No field overwrite,unit conversion or kind inference. */
export declare function checkClariusMetadata(header: ClariusRawHeader, metadata: ClariusMetadataRecord): ClariusMetadataMatch;
