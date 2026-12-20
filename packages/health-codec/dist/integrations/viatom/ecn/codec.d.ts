import type { ViatomEcnState, ViatomEcnLive, ViatomEcnDiagnosis, ViatomEcnFileEntry } from "./types.js";
/** Status03 has a four-byte minimum; preserve any extension. Waveforms reserve ten bytes separately. */
export declare function decodeViatomEcnState(bytes: Uint8Array, maxBytes?: number): ViatomEcnState;
/** Exact13+channels*points bytes; no tail repair, interleaving, signed16 or cadence inference. Default8192/hard65535. */
export declare function decodeViatomEcnLive(bytes: Uint8Array, maxBytes?: number): ViatomEcnLive;
/** Strict JSON text (no implicit NUL padding); max256 reported entries, depth32/4096 nodes, finite numbers. Unknown JSON fields survive. */
export declare function decodeViatomEcnDiagnosis(bytes: Uint8Array, maxBytes?: number): ViatomEcnDiagnosis;
/** Exact UTF-8 name16 +zero resume offset; rejects truncation and malformed Unicode. */
export declare function encodeViatomEcnFileName(name: string): Uint8Array;
/** Unsigned count +exact16-byte slots; preserve ordering/duplicates and reject nonzero bytes after NUL. */
export declare function decodeViatomEcnFileList(bytes: Uint8Array): readonly ViatomEcnFileEntry[];
