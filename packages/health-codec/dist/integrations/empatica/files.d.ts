import { type CsvReadOptions, type CsvEvent } from '../../files/csv.js';
import { type EmpaticaCsvInput, type E4Kind, type E4Batch, type EmpaticaBiomarkerKind, type EmpaticaBiomarkerRow } from './models.js';
export interface EmpaticaCsvOptions extends Pick<CsvReadOptions, 'maxBytes' | 'maxRows' | 'maxChunkBytes' | 'maxCellChars' | 'maxRowChars' | 'maxColumns' | 'signal'> {
    readonly batchSize?: number;
}
/** Stream one extracted E4 CSV, not a ZIP. Header timestamps/rates must agree across all ACC axes. EOF is normal iterator completion.
 * Sample indices and decimal headers are retained. No resampling, zero filling, beat repair, artifact removal or BVP LED reconstruction. */
export declare function readEmpaticaE4<K extends E4Kind>(input: EmpaticaCsvInput, kind: K, options?: EmpaticaCsvOptions): AsyncGenerator<E4Batch<K>>;
/** Explicit E4-only projection: native ADC counts / 64 = g. Never applied to EmbracePlus IMU values. */
export declare function empaticaE4AccelerationG(batch: E4Batch<'ACC'>): Float64Array;
/** Publicly documented aggregated-per-minute CSVs. Exact columns/cells survive beside the typed numeric projection.
 * Missing/blank cells remain null; unknown columns remain raw strings. Repeated column names are rejected rather than collapsed. */
export declare function readEmpaticaBiomarker<K extends EmpaticaBiomarkerKind>(input: EmpaticaCsvInput, kind: K, options?: EmpaticaCsvOptions): AsyncGenerator<EmpaticaBiomarkerRow<K>>;
/** Metadata, demographics and heterogeneous daily/weekly reports: positional cells only, with no guessed time/unit conversions. */
export declare function readEmpaticaTable(input: EmpaticaCsvInput, options?: Omit<CsvReadOptions, 'kind'>): AsyncGenerator<CsvEvent>;
