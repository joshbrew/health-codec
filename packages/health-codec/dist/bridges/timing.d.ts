import type { SignalBlock } from '../processing/index.js';
import type { BridgeBatch } from './types.js';
/** Explicit conversion, with original timestamps retained. No clocksync, dejitter or unsafe int64 rounding. */
export declare function bridgeBatchToSignalBlock(batch: BridgeBatch, options: {
    channels: readonly string[];
    sampleRateHz: number;
    toleranceMs: number;
    originSeconds: number;
}, 
/** Borrow timestamps when both views intentionally share ownership. Waveform buffers remain independent. */
ownership?: {
    shareTimestamps?: boolean;
}): SignalBlock & {
    bridge: {
        timestamps: Float64Array;
        originSeconds: number;
        native: BridgeBatch['native'];
    };
};
