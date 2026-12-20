import { type SourceIdentity } from '../core/source.js';
export type Samples = Float32Array | Float64Array;
export interface SignalChannel {
    key: string;
    unit: string;
    label?: string;
    values: Samples;
}
/** One uniformly sampled channel group. Different sampling rates or clocks require separate streams. */
export interface SignalBlock {
    source: SourceIdentity;
    streamId: string;
    sequence: number;
    sampleRateHz: number;
    startTimeMs: number;
    /** Clock domain, e.g. device:boot-id or unix:host. startTimeMs is never assumed to be Unix. */
    clockId: string;
    channels: readonly SignalChannel[];
}
export declare function validateBlock(block: SignalBlock, maxSamples?: number): void;
