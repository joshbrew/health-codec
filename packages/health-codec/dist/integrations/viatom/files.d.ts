import { type ViatomFamily, type ViatomFileEntry } from "./types.js";
/** Native names only. No separators/control bytes,lossy encoding,extension insertion or truncation. */
export declare function encodeViatomFileName(family: ViatomFamily, name: string): Uint8Array;
/** Strict selected file-list dialects;raw response remains separately available. */
export declare function decodeViatomFileList(family: ViatomFamily, input: Uint8Array | string): readonly ViatomFileEntry[];
