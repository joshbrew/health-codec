import { type MrdOptions, type MrdByteSource, type MrdRecording } from "./types.js";
/** Owned finite/session parser; one outstanding next(), no prefetch, no schema evaluation or external dependencies. Source close/read must cooperate with cancellation. */
export declare function openMrd(source: MrdByteSource, options: MrdOptions): MrdRecording;
/** Browser Blob/File input. Reads only requested slices; no whole-recording snapshot or extension sniffing. */
export declare function mrdBlobSource(blob: Blob): MrdByteSource;
