import type { ViatomBs1FileName, ViatomBs1FileList, ViatomBs1FileData, ViatomBs1FileContent } from "./record-types.js";
/** Internal source-specific label; do not turn SDK byte-char names into UTF8 for wire selection. */
export declare function bs1FileDisplayName(selection: ViatomBs1FileName): string;
/** Snapshot a source directory selector so caller mutation cannot change an awaiting transfer. */
export declare function snapshotBs1FileName(selection: ViatomBs1FileName): ViatomBs1FileName;
/** Source F2:16 exact name bytes + zeroLE32 initial offset. String overflow/lossy text is rejected rather than SDK truncation. */
export declare function bs1FileNameBody(selection: ViatomBs1FileName): Uint8Array;
/** Internal finite F2/F3/F4 selector only; no delete/reset/auth/clock commands. */
export declare function encodeBs1FileCommand(command: number, body: Uint8Array, counter: number): Uint8Array<ArrayBufferLike>;
/** Complete unsigned directory, exact source signed-byte/text views and unknown suffix. No cross-request accumulation or filename/date inference. */
export declare function decodeViatomBs1FileList(input: Uint8Array, maxFiles?: number): ViatomBs1FileList;
/** Internal reader of validated owned plaintext body; caller owns header policy. */
export declare function decodeBs1FileData(command: number, raw: Uint8Array, maxFiles: number): ViatomBs1FileData | null;
/** Source DTO only: preserves the entire bounded opaque file; no sensor schema or integrity/clock invented. */
export declare function decodeViatomBs1FileContent(fileName: string, input: Uint8Array, maxBytes?: number): ViatomBs1FileContent;
/** Internal owned-data path: the bounded transfer already allocated/copies exactly once. DTO and download share that authoritative buffer. */
export declare function bs1OwnedFileContent(fileName: string, content: Uint8Array): ViatomBs1FileContent;
/** Dynamic source string storage retained by a parsed directory (all typed arrays charged by the session). */
export declare function bs1FileStringBytes(data: unknown): number;
