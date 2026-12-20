import type { ViatomSdkText } from "../sdk-info.js";
import type { ViatomA5FileOptions, ViatomA5FileDownload } from "../file-transfer.js";
import type { ViatomBs1Frame } from "./types.js";
export interface ViatomBs1FileEntry {
    /** Complete16-byte directory name; native readFile(entry) sends these bytes unchanged. */
    readonly raw: Uint8Array;
    readonly index: number;
    /** Source signed-byte-to-char then Java U+0000..U+0020 edge trim, not UTF8 or NUL termination. */
    readonly sdkName: string;
    /** Strict nullable UTF8 and explicitly labelled Web replacement decoding; independently retained for applications. */
    readonly utf8: ViatomSdkText;
    /** No file size, timestamp or sampling metadata is supplied by this directory format. */
    readonly size: null;
}
export interface ViatomBs1FileList {
    readonly kind: "file-list";
    readonly raw: Uint8Array;
    readonly countRaw: number;
    /** Source promotes the first byte as signed;128..255 become negative and skip the SDK loop. */
    readonly sdkCountSigned: number;
    readonly sdkWouldSkipEntries: boolean;
    /** All unsigned-count entries, including duplicates, unknown names and padding. */
    readonly files: readonly ViatomBs1FileEntry[];
    /** Exact source iteration projection; empty for count128..255. */
    readonly sdkFileNames: readonly string[];
    readonly clockBasis: "not-established";
    readonly extensions: Uint8Array;
}
export type ViatomBs1FileData = ViatomBs1FileList | {
    readonly kind: "file-start";
    readonly raw: Uint8Array;
    readonly declaredBytesRaw: number;
    readonly sdkDeclaredBytes: number;
    readonly extensions: Uint8Array;
} | {
    readonly kind: "file-data" | "file-end";
    readonly raw: Uint8Array;
};
/** Strings use strict UTF8 <=16bytes without truncation; a directory entry preserves exact wire bytes even for non-UTF8 names. */
export type ViatomBs1FileName = string | ViatomBs1FileEntry;
export type ViatomBs1FileOptions = ViatomA5FileOptions<"bbsm-bs1", ViatomBs1Frame>;
export type ViatomBs1FileDownload = ViatomA5FileDownload<"bbsm-bs1", ViatomBs1Frame>;
/** Complete source FileContent DTO. The public SDK does not specify/decode sensor rows, timestamps or whole-file integrity. */
export interface ViatomBs1FileContent {
    readonly kind: "file-content";
    readonly fileName: string;
    /** All original file bytes; no stripping, string conversion or inferred sensor projection. */
    readonly content: Uint8Array;
    readonly layout: "sdk139-uninterpreted-content";
    readonly clockBasis: "not-established";
    readonly integrity: "not-established";
}
