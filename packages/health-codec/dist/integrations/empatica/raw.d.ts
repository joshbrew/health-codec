import { type AvroReadOptions, type AvroEvent } from '../../files/avro.js';
import type { BinaryFileSource } from '../../files/binary.js';
import { type EmbracePlusRecord, type EmbracePlusRawData, type EmbracePlusSensor } from './models.js';
export type EmbracePlusAvroHeader = Extract<AvroEvent, {
    type: 'header';
}>;
export interface EmbracePlusBlock extends Omit<Extract<AvroEvent, {
    type: 'block';
}>, 'records'> {
    readonly records: readonly EmbracePlusRecord[];
    readonly header: EmbracePlusAvroHeader;
}
/** Validate the published sensor subtree; all schema-specific metadata/extensions remain exactly as decoded. */
export declare function validateEmbracePlusRecord(value: unknown): asserts value is EmbracePlusRecord;
/** Self-contained Avro files, validated one block at a time. Header/schema and encoded blocks accompany every native record.
 * Raw array timestamps are UTC microseconds, tags UTC microseconds, peak positions UTC nanoseconds; no Number conversion.
 * Study/participant ownership must be authorized by the host before supplying a file. No entitlement is inferred from file contents. */
export declare function readEmbracePlus(input: Uint8Array | Blob | BinaryFileSource, options?: AvroReadOptions): AsyncGenerator<EmbracePlusBlock>;
/** Exact sensor selection, without cloning arrays, merging clocks or treating empty data as successful acquisition. */
export declare function embracePlusSensors<K extends EmbracePlusSensor>(block: EmbracePlusBlock, sensor: K): readonly NonNullable<EmbracePlusRawData[K]>[];
