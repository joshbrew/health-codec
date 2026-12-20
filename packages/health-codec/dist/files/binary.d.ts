/** Random-access input. Implementations must return exactly the requested owned bytes or fail. No filesystem paths are accepted by browser parsers. */
export interface BinaryFileSource {
    readonly size: number;
    read(offset: number, length: number, signal?: AbortSignal): Promise<Uint8Array>;
}
export type ImportErrorCode = 'input' | 'format' | 'capacity' | 'truncated' | 'unsupported' | 'aborted' | 'deadline' | 'worker';
/** Diagnostics deliberately contain no source text, participant names, paths or sensor data. */
export declare class HealthImportError extends Error {
    readonly code: ImportErrorCode;
    readonly offset: number;
    constructor(code: ImportErrorCode, offset?: number);
}
export declare function importInteger(n: number, min: number, max: number): number;
export declare function checkImportAbort(signal?: AbortSignal): void;
export declare function utf8Length(text: string): number;
/** Uint8Array input is snapshotted once; Blob input is read in bounded ranges without loading the whole recording. */
export declare function binaryFile(input: Uint8Array | Blob): BinaryFileSource;
export declare function fileBytes(source: BinaryFileSource, offset: number, length: number, signal?: AbortSignal): Promise<Uint8Array>;
export declare function utf8(bytes: Uint8Array, offset?: number): string;
