import type { ViatomVentilatorFileData, ViatomVentilatorListRequest, ViatomVentilatorStatistics } from "./record-types.js";
/** Internal exact source body; trailing five reserved request bytes remain zero. */
export declare function ventilatorListBody(input: ViatomVentilatorListRequest): Uint8Array;
/** Readonly0x31 list query; explicit raw native start seconds, never implicit clock synchronization. */
export declare function encodeViatomVentilatorFileListQuery(input: ViatomVentilatorListRequest, counter?: number): Uint8Array<ArrayBufferLike>;
/** Internal source32-byte UTF8 filename plus zeroLE32 initial offset. No truncation, path, NUL or unpaired-surrogate replacement. */
export declare function ventilatorFileName(name: string): Uint8Array;
/** Internal finite transfer encoder. Does not expose therapy, deletion, WiFi or auth writes. */
export declare function encodeVentilatorFileCommand(command: number, body: Uint8Array, counter: number): Uint8Array;
/** Internal parsing of an already validated, owned plaintext frame body. */
export declare function decodeVentilatorFileData(command: number, raw: Uint8Array, maxRecords?: number): ViatomVentilatorFileData | null;
/** Complete native statistics, including all five slots per metric, ignored bytes and suffix. Raw unsigned and source signed/float projections are separate. */
export declare function decodeViatomVentilatorStatistics(input: Uint8Array, maxBytes?: number): ViatomVentilatorStatistics;
