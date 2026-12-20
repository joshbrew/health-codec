import type { EdfHeader, EdfRecord, EdfOptions } from './edf.js';
import type { XdfEvent, XdfOptions } from './xdf.js';
import type { AppleHealthXmlEvent, FitnessXmlEvent, HealthXmlOptions } from './health-xml.js';
import type { FitWorkerLike, FitWorkerPort } from './fit-worker.js';
import type { AvroEvent, AvroReadOptions } from './avro.js';
import type { EmpaticaCsvOptions, EmbracePlusBlock, E4Batch, E4Kind, EmpaticaBiomarkerRow, EmpaticaBiomarkerKind, EmpaticaReportRow, EmpaticaReportKind } from './empatica.js';
export interface HealthFileEvents {
    edf: EdfHeader | EdfRecord;
    xdf: XdfEvent;
    'apple-health': AppleHealthXmlEvent;
    gpx: FitnessXmlEvent;
    tcx: FitnessXmlEvent;
    avro: AvroEvent;
    embraceplus: EmbracePlusBlock;
    'empatica-e4': E4Batch;
    'empatica-biomarker': EmpaticaBiomarkerRow;
    'empatica-report': EmpaticaReportRow;
}
export interface HealthFileOptions {
    edf: EdfOptions;
    xdf: XdfOptions;
    'apple-health': HealthXmlOptions;
    gpx: HealthXmlOptions;
    tcx: HealthXmlOptions;
    avro: AvroReadOptions;
    embraceplus: AvroReadOptions;
    'empatica-e4': EmpaticaCsvOptions & {
        readonly kind: E4Kind;
    };
    'empatica-biomarker': EmpaticaCsvOptions & {
        readonly kind: EmpaticaBiomarkerKind;
    };
    'empatica-report': EmpaticaCsvOptions & {
        readonly kind: EmpaticaReportKind;
    };
}
export type HealthFileFormat = keyof HealthFileEvents;
export type RecordingInput = Uint8Array | Blob | string;
/** Direct iterator is also useful inside a caller-owned worker. EDF input auto-detects16-bit EDF or24-bit BDF. */
export declare function readHealthFile<F extends HealthFileFormat>(input: RecordingInput, format: F, options?: HealthFileOptions[F]): AsyncGenerator<HealthFileEvents[F]>;
export interface RecordingWorkerOptions<F extends HealthFileFormat> {
    readonly format: F;
    readonly options?: Omit<HealthFileOptions[F], 'signal' | 'decompress'>;
    /** At most one unacknowledged batch. Resolving this callback grants the next batch. */
    readonly onBatch: (events: readonly HealthFileEvents[F][]) => void | Promise<void>;
    readonly batchSize?: number;
    readonly timeoutMs?: number;
    readonly signal?: AbortSignal;
    readonly workerFactory?: () => FitWorkerLike;
}
/** One worker per explicit import. Blob input stays range-read inside the worker; byte input is snapshotted and transferred. Abort/deadline terminates stalled parsing or consumers. */
export declare function readRecordingInWorker<F extends HealthFileFormat>(input: RecordingInput, options: RecordingWorkerOptions<F>): Promise<void>;
/** Shared browser/Node worker runtime. Batches stop at16 events by default or a4MiB approximate output target; a single bounded record can exceed that target. */
export declare function startRecordingWorker(port: FitWorkerPort): void;
