import { type SourceIdentity } from '../core/source.js';
import { type FilterSpec } from './filters.js';
import { type SignalBlock } from './block.js';
export { validateBlock } from './block.js';
export type { Samples, SignalChannel, SignalBlock } from './block.js';
export interface ProcessorOptions {
    channels: Readonly<Record<string, readonly FilterSpec[]>>;
    maxStreams?: number;
    maxSamplesPerBlock?: number;
    /** Total float64 state slots across all streams (default 1,048,576, about 8 MiB). */
    maxStateSamples?: number;
    /** Timestamp deviation allowed before reset; default is half of one sample interval. */
    gapToleranceMs?: number;
}
export interface ProcessedBlock extends SignalBlock {
    processing: {
        resetReason?: 'initial' | 'sequence-gap' | 'clock-gap' | 'format-change';
        invalidSamples: number;
        /** Values made non-finite by arithmetic or Float32 overflow, separate from invalid input. */
        overflowSamples: number;
        transformedChannels: readonly string[];
    };
}
/** Stateful per participant/connection/device/stream. Retains filter state, never historical raw blocks. */
export declare class SignalProcessor {
    private states;
    private options;
    constructor(options: ProcessorOptions);
    get streamCount(): number;
    reset(): void;
    release(source: SourceIdentity, streamId: string): void;
    private key;
    process(block: SignalBlock, options?: {
        inPlace?: boolean;
    }): ProcessedBlock;
}
