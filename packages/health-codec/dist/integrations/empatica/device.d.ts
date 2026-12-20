import { healthGetters, type HealthMetric, type HealthOperationContext, type HealthPayload } from '../../api/types.js';
import type { AvroReadOptions } from '../../files/avro.js';
import type { BinaryFileSource } from '../../files/binary.js';
import { type EmpaticaCsvOptions } from './files.js';
import { type EmbracePlusBlock } from './raw.js';
import { type E4Kind, type E4Batch, type EmpaticaCsvInput, type EmpaticaBiomarkerKind, type EmpaticaBiomarkerRow } from './models.js';
export interface EmpaticaFileSession {
    readonly route: 'file';
    readonly closed: boolean;
}
/** Fresh, replayable source per operation. A browser File can be opened with () => file.stream(); no prefetch/background acquisition. */
export type EmpaticaOpen<T> = (signal: AbortSignal) => T | Promise<T>;
type Definition<R> = {
    readonly id: string;
    readonly transport: 'file';
    setup(input: Record<string, never>, context: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: EmpaticaFileSession;
    }>;
    disconnect(context: HealthOperationContext<EmpaticaFileSession>): Promise<void>;
    readonly api: {
        readonly route: 'file';
    };
    readonly streams: {
        readonly [K in keyof R]: (request: undefined, context: HealthOperationContext<EmpaticaFileSession>) => AsyncGenerator<HealthPayload<R[K], R[K]>>;
    };
} & {
    readonly [K in keyof R as K extends HealthMetric ? (typeof healthGetters)[K] : never]: (request: undefined, context: HealthOperationContext<EmpaticaFileSession>) => Promise<HealthPayload<R[K], R[K]>>;
};
declare const e4Metrics: {
    readonly ACC: 'accelerometer';
    readonly BVP: 'ppg';
    readonly EDA: 'eda';
    readonly TEMP: 'temperature';
    readonly HR: 'heartRate';
    readonly IBI: 'hrv';
};
type E4Files = Partial<{
    [K in E4Kind]: EmpaticaOpen<EmpaticaCsvInput>;
}>;
type E4Routes<F extends E4Files> = {
    [K in Extract<keyof F, E4Kind> as (typeof e4Metrics)[K]]: E4Batch<K>;
};
/** Available getters follow exactly the supplied files. getPpg()/other getters replay the FIRST bounded batch; streams replay the complete file.
 * IBI routes use the shared hrv vocabulary but return native irregular beat intervals, not computed RMSSD or repaired beats. */
export declare function empaticaE4Device<const F extends E4Files>(files: F, options?: Omit<EmpaticaCsvOptions, 'signal'>): Definition<E4Routes<F>>;
/** Explicit metric mapping for derived biomarker CSVs; e.g. {sleep:{kind:'sleep-detection',open}}. No waveform/biomarker equivalence inferred. */
export declare function empaticaBiomarkerDevice<const M extends Partial<Record<HealthMetric, {
    readonly kind: EmpaticaBiomarkerKind;
    readonly open: EmpaticaOpen<EmpaticaCsvInput>;
}>>>(mapping: M, options?: Omit<EmpaticaCsvOptions, 'signal'>): Definition<{
    [K in keyof M]: EmpaticaBiomarkerRow<Extract<M[K], {
        kind: EmpaticaBiomarkerKind;
    }>['kind']>;
}>;
/** Explicitly advertised metrics all retain the complete Avro block; each sensor's independent clock/rate stays on records[].rawData.
 * A study may omit a requested sensor: inspect its optional native field. No fake samples or inferred capabilities. */
export type EmbracePlusMetric = 'ppg' | 'accelerometer' | 'gyroscope' | 'eda' | 'temperature' | 'steps' | 'hrv' | 'events';
export declare function empaticaRawDevice<const M extends readonly EmbracePlusMetric[]>(metrics: M, open: EmpaticaOpen<Uint8Array | Blob | BinaryFileSource>, options?: Omit<AvroReadOptions, 'signal'>): Definition<{
    [K in M[number]]: EmbracePlusBlock;
}>;
export {};
