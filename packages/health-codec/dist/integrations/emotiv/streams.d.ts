import { type SourceIdentity } from '../../core/index.js';
import type { SignalBlock } from '../../processing/processor.js';
import { type CortexStream, type CortexColumn, type CortexDescriptor, type CortexSample, type CortexJson, type CortexHeadset } from './models.js';
export type CortexBatch<K extends CortexStream = CortexStream> = K extends CortexStream ? {
    readonly kind: K;
    readonly source: SourceIdentity;
    readonly sessionId: string;
    readonly sequence: number;
    /** Original subscription descriptor snapshot. Nested contact-quality columns are retained. */
    readonly descriptor: CortexDescriptor;
    /** Original parsed native sample objects and original text; no counter/interpolation/marker/null fields dropped. */
    readonly samples: readonly CortexSample<K>[];
    readonly frames: readonly string[];
    readonly receivedTimeMs: number;
    readonly sampleRateHz: number | undefined;
    readonly clock: 'cortex-utc-seconds';
    readonly lossDetection: 'native-counter-interpolation-and-quality-only';
} : never;
export declare function validateCortexColumns(columns: unknown, depth?: number): asserts columns is readonly CortexColumn[];
export declare function validateCortexDescriptor(value: unknown, sessionId: string): asserts value is CortexDescriptor;
/** A stream sample is validated against its returned layout, never fixed model column offsets. System events keep their native array contract. */
export declare function validateCortexSample(value: unknown, descriptor: CortexDescriptor): asserts value is CortexSample;
/** Explicit label-to-value view beside the original sample. Nested column groups become nested views, not flattened/converted values. */
export declare function cortexSampleView<K extends CortexStream>(sample: CortexSample<K>, descriptor: CortexDescriptor): Readonly<Record<string, CortexJson>>;
/** Only EEG/motion time-domain batches. Native channel list/rate must be known; quality/counters/markers stay in raw rather than becoming amplitudes. */
export declare function cortexBatchToSignalBlock<K extends 'eeg' | 'mot'>(batch: CortexBatch<K>, options: {
    readonly channels: readonly string[];
    readonly unit: string;
    readonly allowInterpolated?: boolean;
    readonly timingToleranceMs?: number;
}): SignalBlock;
export declare function cortexSampleRate(headset: CortexHeadset, kind: CortexStream): number | undefined;
