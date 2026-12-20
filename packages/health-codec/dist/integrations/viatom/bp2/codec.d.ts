import type { ViatomBp2DecodeOptions, ViatomBp2Status, ViatomBp2Live } from "./types.js";
import type { ViatomBp2Info } from "./native-types.js";
export declare function bp2DecodePolicy(o: ViatomBp2DecodeOptions): {
    calibration: "native-counts" | "sdk-0.003098";
    max: number;
};
/** Exact nine-byte native06 status payload. Pure decode,no device I/O/CRC/identity attestation. */
export declare function decodeViatomBp2Status(input: Uint8Array, options: ViatomBp2DecodeOptions): ViatomBp2Status;
/** Exact BP2 realtime08 payload:9-byte status,type,20-byte parameters,u16 declared size,even signed16 tail.
 * Unknown parameter types stay opaque. Explicit profile selects SDK1.3.9 pulse semantics;not BP2W or old firmware.
 * Declared size is preserved without guessing its unit. Capacity checked before snapshots/arrays.
 */
export declare function decodeViatomBp2Live(input: Uint8Array, options: ViatomBp2DecodeOptions): ViatomBp2Live;
/** Selected SDK1.3.9 fixed38-byte INFO header plus declared ASCII serial (0..18 bytes).
 * Reuses canonical binary field extraction;reserved17..19 never become Oxy project/file fields.
 * Source calendar bytes stay unnormalized because month basis/timezone are not established here.
 */
export declare function decodeViatomBp2Info(input: Uint8Array): ViatomBp2Info;
