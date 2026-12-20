import type { BioGraphInput, BioGraphFile, BioGraphReadOptions } from "./types.js";
export declare function bioGraphSettings(input: BioGraphReadOptions): Readonly<{
    mode: import("./types.js").BioGraphMode;
    sampleRateHz?: number;
    toleranceSeconds?: number;
    signal?: AbortSignal;
    expectedHeader: readonly any[] | undefined;
    maxFileBytes: number;
    maxHeaderBytes: number;
    maxRows: number;
    chunkBytes: number;
    maxCellChars: number;
}>;
/** Independent bounded reader for the selected header-bearing BioGraph export layout.
 * UTF-8 only (optional BOM), LF/CRLF, two finite decimal/scientific numeric cells.
 * No header-number scraping, sensor inference, sample synthesis or timestamp expansion.
 */
export declare function openBioGraph(input: BioGraphInput, options: BioGraphReadOptions): Promise<BioGraphFile>;
