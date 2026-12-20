import type { SignalBlock } from '../../processing/processor.js';
import { type NeuroSkyBatch } from './models.js';
/** Explicit received-order nominal clock. Neither protocol has sample counters/acquisition timestamps,so continuity cannot be verified.
 * Host anchors/clock ID and consent to this timing approximation are required; units stay native counts. No µV scaling is guessed.
 */
export declare function neuroSkyBatchToSignalBlock(batch: NeuroSkyBatch, options: {
    readonly channels: readonly string[];
    readonly startTimeMs: number;
    readonly clockId: string;
    readonly allowUnverifiedContinuity: true;
}): SignalBlock;
