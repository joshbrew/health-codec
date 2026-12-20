import type { WfdbFlacInfo } from "./types.js";
export declare const wfdbFlacFormats: readonly [508, 516, 524];
/** Parse only the42-byte FLAC prefix. Codec selection is explicit;WFDB's clock is never replaced by the audio sample-rate field. RFC9639 section8.2. */
export declare function parseWfdbFlacInfo(bytes: Uint8Array): WfdbFlacInfo;
