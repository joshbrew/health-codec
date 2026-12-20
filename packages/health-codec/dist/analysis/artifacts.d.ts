import type { DetectedEvent } from './types.js';
export interface ArtifactSignal {
    recordingId: string;
    clockId: string;
    channelKey: string;
    startTimeMs: number;
    sampleRateHz: number;
    values: ArrayLike<number>;
}
export type ArtifactInterval = Pick<DetectedEvent, 'recordingId' | 'clockId' | 'label' | 'startTimeMs' | 'endTimeMs' | 'channelKeys'>;
export interface ArtifactFilterOptions {
    /** Only these explicitly designated classes are artifacts. Other events are untouched. */
    labels: readonly string[];
    /** Mask is conservative. Interpolation estimates missing signal; it cannot recover measurements. */
    method?: 'mask' | 'interpolate';
    /** Default 2000 ms. Longer intervals stay masked rather than inventing long waveforms. */
    maxInterpolationMs?: number;
    /** Minimum finite, unmasked samples on EACH side; default 3. */
    contextSamples?: number;
    /** Live arrival boundary. Later readings are never used as interpolation anchors. */
    receivedThroughTimeMs?: number;
}
export interface ArtifactReplacement {
    startTimeMs: number;
    endTimeMs: number;
    labels: string[];
    status: 'estimated' | 'masked' | 'pending';
    reason?: 'mask-requested' | 'too-long' | 'missing-context' | 'missing-reference' | 'excessive-removal';
    referenceMethod?: 'signed-fir';
    /** Present for calibrated reference subtraction; positive lag means reference leads. */
    referenceGain?: number;
    referenceLagMs?: number;
}
export interface ArtifactFilterResult {
    /** Fresh array; raw values are never modified. */
    values: Float64Array;
    /** 0 original, 1 masked/unavailable, 2 estimated. Same native sampling grid. */
    mask: Uint8Array;
    replacements: ArtifactReplacement[];
}
/** Apply learned artifact detections (or human intervals) to one native-rate channel.
 * Overlapping intervals merge before choosing clean anchors. Different recordings,
 * clocks and channels are excluded. Gaps/insufficient anchors stay masked. Re-run on
 * bounded live windows as detections change; incomplete right context stays pending.
 * This is optional reconstruction after classification, never automatic retraining.
 */
export declare function filterLabeledArtifacts(signal: ArtifactSignal, intervals: readonly ArtifactInterval[], options: ArtifactFilterOptions): ArtifactFilterResult;
