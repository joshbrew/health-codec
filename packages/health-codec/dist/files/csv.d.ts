export type CsvImportErrorCode = 'input' | 'format' | 'capacity' | 'aborted' | 'deadline' | 'worker';
/** Diagnostics contain only codes and positions, never food names, notes or source bytes. */
export declare class CsvImportError extends Error {
    readonly code: CsvImportErrorCode;
    readonly line: number;
    constructor(code: CsvImportErrorCode, line?: number);
}
export interface CsvReadOptions {
    readonly kind: string;
    readonly delimiter?: ',' | ';' | '\t';
    readonly header?: boolean;
    readonly columnPolicy?: 'strict' | 'preserve-ragged';
    readonly maxBytes?: number;
    readonly maxRows?: number;
    readonly maxChunkBytes?: number;
    readonly maxColumns?: number;
    readonly maxCellChars?: number;
    readonly maxRowChars?: number;
    readonly signal?: AbortSignal;
}
export type CsvEvent = {
    readonly type: 'header';
    readonly kind: string;
    readonly columns: readonly string[];
} | {
    readonly type: 'row';
    readonly kind: string;
    readonly rowIndex: number;
    readonly lineStart: number;
    readonly lineEnd: number;
    readonly cells: readonly string[];
};
/** Lossless cells and positional headers: no column-name guessing, numeric coercion, timezone inference or duplicate removal. */
export declare function readCsv(input: Uint8Array | string, options: CsvReadOptions): Generator<CsvEvent>;
/** Incremental UTF-8, O(one chunk + one row) parser memory. Backpressure follows the consumer's next() calls. */
export declare function readCsvStream(input: AsyncIterable<Uint8Array>, options: CsvReadOptions): AsyncGenerator<CsvEvent>;
export declare function csvCells(header: Extract<CsvEvent, {
    type: 'header';
}>, row: Extract<CsvEvent, {
    type: 'row';
}>, name: string): readonly string[];
