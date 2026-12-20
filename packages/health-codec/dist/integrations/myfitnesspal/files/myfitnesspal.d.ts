import { csvCells } from '../../../files/csv.js';
import type { CsvReadOptions, CsvEvent } from '../../../files/csv.js';
export type MyFitnessPalExportKind = 'nutrition' | 'progress' | 'exercise';
export type MyFitnessPalImportErrorCode = 'input' | 'format' | 'capacity' | 'aborted' | 'deadline' | 'worker';
/** Diagnostics contain only codes and positions, never food names, notes or source bytes. */
export declare class MyFitnessPalImportError extends Error {
    readonly code: MyFitnessPalImportErrorCode;
    readonly line: number;
    constructor(code: MyFitnessPalImportErrorCode, line?: number);
}
export interface MyFitnessPalCsvOptions extends Omit<CsvReadOptions, 'kind'> {
    readonly kind: MyFitnessPalExportKind;
}
export type MyFitnessPalCsvEvent = (Omit<Extract<CsvEvent, {
    type: 'header';
}>, 'kind'> & {
    readonly kind: MyFitnessPalExportKind;
}) | (Omit<Extract<CsvEvent, {
    type: 'row';
}>, 'kind'> & {
    readonly kind: MyFitnessPalExportKind;
});
export declare function readMyFitnessPalCsv(input: Uint8Array | string, o: MyFitnessPalCsvOptions): Generator<MyFitnessPalCsvEvent>;
export declare function readMyFitnessPalCsvStream(input: AsyncIterable<Uint8Array>, o: MyFitnessPalCsvOptions): AsyncGenerator<MyFitnessPalCsvEvent>;
export declare const myFitnessPalCells: typeof csvCells;
export interface MyFitnessPalImportSource {
    readonly exportId: string;
    readonly ownerId: string;
    readonly targetUserId: string;
    readonly importedTimeMs: number;
}
export interface MyFitnessPalImportBatch {
    readonly source: MyFitnessPalImportSource & {
        readonly providerId: 'myfitnesspal';
        readonly transport: 'file';
        readonly identityBinding: 'host-asserted-export';
    };
    readonly sequence: number;
    readonly events: readonly MyFitnessPalCsvEvent[];
}
/** Persistence stays host-owned: stage batches, then publish only if the returned summary says complete. */
export declare function createMyFitnessPalImportClient(options: {
    readonly source: MyFitnessPalImportSource;
    readonly authorize: (source: MyFitnessPalImportBatch['source']) => void | Promise<void>;
    readonly onBatch: (batch: MyFitnessPalImportBatch) => void | Promise<void>;
    readonly batchSize?: number;
}): Readonly<{
    importCsv: (input: Uint8Array | string, o: MyFitnessPalCsvOptions) => Promise<Readonly<{
        complete: true;
        source: Readonly<{
            exportId: string;
            ownerId: string;
            targetUserId: string;
            importedTimeMs: number;
            providerId: 'myfitnesspal';
            transport: 'file';
            identityBinding: 'host-asserted-export';
        }>;
        rows: number;
        batches: number;
    }>>;
    importCsvStream: (input: AsyncIterable<Uint8Array>, o: MyFitnessPalCsvOptions) => Promise<Readonly<{
        complete: true;
        source: Readonly<{
            exportId: string;
            ownerId: string;
            targetUserId: string;
            importedTimeMs: number;
            providerId: 'myfitnesspal';
            transport: 'file';
            identityBinding: 'host-asserted-export';
        }>;
        rows: number;
        batches: number;
    }>>;
}>;
