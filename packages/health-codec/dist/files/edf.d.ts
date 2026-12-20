import { type BinaryFileSource } from './binary.js';
export { binaryFile, HealthImportError, type BinaryFileSource } from './binary.js';
export interface EdfSignal {
    readonly index: number;
    readonly label: string;
    readonly transducer: string;
    readonly unit: string;
    readonly physicalMin: number;
    readonly physicalMax: number;
    readonly digitalMin: number;
    readonly digitalMax: number;
    readonly prefilter: string;
    readonly samplesPerRecord: number;
    readonly sampleRateHz: number;
    readonly reserved: string;
    readonly annotation: boolean;
}
export interface EdfHeader {
    readonly kind: 'header';
    readonly format: 'edf' | 'bdf';
    readonly version: Uint8Array;
    /** Original local identification strings. These may contain sensitive participant information. */
    readonly patient: string;
    readonly recording: string;
    /** Calendar strings, not UTC. EDF carries no timezone. No century or offset is guessed. */
    readonly startDate: string;
    readonly startTime: string;
    readonly reserved: string;
    readonly continuity: 'continuous' | 'discontinuous' | 'unspecified';
    readonly headerBytes: number;
    readonly declaredRecords: number;
    readonly records: number;
    readonly recordDurationSeconds: number;
    readonly recordBytes: number;
    readonly signals: readonly EdfSignal[];
    readonly raw: Uint8Array;
}
export interface EdfAnnotation {
    readonly onsetSeconds: number;
    readonly durationSeconds?: number;
    /** Empty strings in a timekeeping TAL remain present. UTF-8 annotations are not medical interpretations. */
    readonly texts: readonly string[];
    readonly raw: Uint8Array;
}
export interface EdfSignalBlock {
    readonly signalIndex: number;
    /** Signed16 EDF or signed24 BDF counts, never a resampled matrix across unequal rates. */
    readonly digital: Int16Array | Int32Array;
    /** Omitted for annotation channels. Other channels use the explicit header's affine calibration. */
    readonly physical?: Float64Array;
    readonly annotations?: readonly EdfAnnotation[];
    readonly raw: Uint8Array;
}
export interface EdfRecord {
    readonly kind: 'record';
    readonly index: number;
    readonly offset: number;
    /** EDF+/BDF+ first-channel timekeeping TAL, or nominal record time for ordinary continuous EDF/BDF. */
    readonly onsetSeconds: number;
    readonly onsetSource: 'annotation' | 'nominal';
    readonly signals: readonly EdfSignalBlock[];
}
export interface EdfOptions {
    readonly maxFileBytes?: number;
    readonly maxSignals?: number;
    readonly maxRecordBytes?: number;
    readonly maxRecords?: number;
    readonly maxSamplesPerRecord?: number;
    readonly signal?: AbortSignal;
}
export interface EdfRecordOptions {
    readonly fromRecord?: number;
    readonly toRecord?: number;
    readonly physical?: boolean;
    readonly signal?: AbortSignal;
}
/** Parse EDF+/BDF+ TAL separators exactly; no annotation/status bytes are discarded or converted to signal amplitudes. */
export declare function edfAnnotations(raw: Uint8Array): readonly EdfAnnotation[];
/** Bounded random-access EDF/BDF reader. Does not open files, infer UTC, merge channels or execute annotations. */
export declare function openEdf(input: BinaryFileSource | Uint8Array | Blob, options?: EdfOptions): Promise<Readonly<{
    header: EdfHeader;
    records(o?: EdfRecordOptions): AsyncGenerator<EdfRecord>;
}>>;
