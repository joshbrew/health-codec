import type { Json } from '../../../cloud/types.js';
import { csvCells } from '../../../files/csv.js';
import type { CsvReadOptions, CsvEvent } from '../../../files/csv.js';
export type CronometerExportKind = 'servings' | 'daily-nutrition' | 'biometrics' | 'exercises' | 'notes' | 'food' | 'recipe' | 'chart';
export type CronometerImportErrorCode = 'input' | 'format' | 'capacity' | 'aborted' | 'deadline' | 'worker';
/** Diagnostics contain only codes and positions, never food names, notes or source bytes. */
export declare class CronometerImportError extends Error {
    readonly code: CronometerImportErrorCode;
    readonly line: number;
    constructor(code: CronometerImportErrorCode, line?: number);
}
export interface CronometerCsvOptions extends Omit<CsvReadOptions, 'kind'> {
    readonly kind: CronometerExportKind;
}
export type CronometerCsvEvent = (Omit<Extract<CsvEvent, {
    type: 'header';
}>, 'kind'> & {
    readonly kind: CronometerExportKind;
}) | (Omit<Extract<CsvEvent, {
    type: 'row';
}>, 'kind'> & {
    readonly kind: CronometerExportKind;
});
export declare function readCronometerCsv(input: Uint8Array | string, o: CronometerCsvOptions): Generator<CronometerCsvEvent>;
export declare function readCronometerCsvStream(input: AsyncIterable<Uint8Array>, o: CronometerCsvOptions): AsyncGenerator<CronometerCsvEvent>;
export declare const cronometerCells: typeof csvCells;
export interface CronometerRecipeJson {
    readonly kind: 'recipe';
    readonly raw: Json; /** Exact original JSON text, including decimals, whitespace, repeated object keys and escaped spellings. */
    readonly sourceText: string;
}
/** Schema-neutral recipe envelope: Cronometer publishes an export feature, not a stable JSON schema. */
export declare function readCronometerRecipeJson(input: Uint8Array | string, options?: {
    readonly maxBytes?: number;
}): CronometerRecipeJson;
export interface CronometerImportSource {
    readonly exportId: string;
    readonly ownerId: string;
    readonly targetUserId: string;
    readonly importedTimeMs: number;
}
export interface CronometerImportBatch {
    readonly source: CronometerImportSource & {
        readonly providerId: 'cronometer';
        readonly transport: 'file';
        readonly identityBinding: 'host-asserted-export';
    };
    readonly sequence: number;
    readonly events: readonly CronometerCsvEvent[];
}
/** Persistence stays host-owned: stage batches, then publish only if the returned summary says complete. */
export declare function createCronometerImportClient(options: {
    readonly source: CronometerImportSource;
    readonly authorize: (source: CronometerImportBatch['source']) => void | Promise<void>;
    readonly onBatch: (batch: CronometerImportBatch) => void | Promise<void>;
    readonly batchSize?: number;
}): Readonly<{
    importCsv: (input: Uint8Array | string, o: CronometerCsvOptions) => Promise<Readonly<{
        complete: true;
        source: Readonly<{
            exportId: string;
            ownerId: string;
            targetUserId: string;
            importedTimeMs: number;
            providerId: 'cronometer';
            transport: 'file';
            identityBinding: 'host-asserted-export';
        }>;
        rows: number;
        batches: number;
    }>>;
    importCsvStream: (input: AsyncIterable<Uint8Array>, o: CronometerCsvOptions) => Promise<Readonly<{
        complete: true;
        source: Readonly<{
            exportId: string;
            ownerId: string;
            targetUserId: string;
            importedTimeMs: number;
            providerId: 'cronometer';
            transport: 'file';
            identityBinding: 'host-asserted-export';
        }>;
        rows: number;
        batches: number;
    }>>;
}>;
