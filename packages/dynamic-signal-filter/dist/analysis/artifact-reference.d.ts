import type { ArtifactInterval, ArtifactSignal } from './artifacts.js';
export interface ArtifactReferenceOptions {
    /** RMS threshold in the reference channel's units; calibrate per device. */
    minimumRms: number;
    minimumCorrelation?: number;
    minimumSamples?: number;
    maxLagMs?: number;
    receivedThroughTimeMs?: number;
}
export interface ArtifactReferenceEvidence {
    confirmed: boolean;
    reason: 'correlated-motion' | 'insufficient-data' | 'low-motion' | 'low-correlation';
    correlation: number | null;
    rms: number | null;
    lagMs: number | null;
    samples: number;
}
export interface ArtifactBoundaryOptions {
    /** Dynamic-reference level considered quiet, in reference units. Calibrate per sensor. */
    quietThreshold: number;
    /** Require both a duration and a count of consecutive quiet readings. Defaults 1s / 3. */
    minimumQuietMs?: number;
    minimumQuietSamples?: number;
    /** Bounded search around the matching window; default 10s, maximum 60s. */
    maxSearchMs?: number;
    receivedThroughTimeMs?: number;
}
export interface ArtifactBoundaryEstimate {
    interval: ArtifactInterval;
    status: 'bounded' | 'pending' | 'unresolved';
    /** Motion extent mapped into the main signal clock, using the measured lag. */
    referencePeakTimeMs?: number;
}
/** Refine a corroborated artifact to the full connected motion episode. This avoids
 * treating each lobe as a different artifact and putting interpolation anchors inside
 * a still-contaminated section. Quiet readings on both sides are required. A live
 * episode without a quiet right boundary remains pending; gaps are never bridged.
 * Input candidate/evidence and raw reference stay unchanged. No clean target is used.
 */
export declare function refineArtifactBoundaries(reference: ArtifactSignal, candidate: ArtifactInterval, evidence: ArtifactReferenceEvidence, options: ArtifactBoundaryOptions): ArtifactBoundaryEstimate;
/** Corroborate a candidate with a separately measured motion/reference channel.
 * Channels retain their native rates; sample pairs use physical timestamps on an
 * explicitly shared clock. Positive lag means the reference leads the main signal.
 * Remove a linear trend from both windows, then test bounded lagged correlation.
 * This is evidence for an artifact, not proof or adaptive cancellation. No clean
 * target/truth is accepted. Missing/future context cannot confirm a candidate.
 * Reference must be dynamic acceleration (gravity removed) or another calibrated
 * noise reference. Band-limit channels before comparing unequal native rates.
 */
export declare function correlateArtifactReference(signal: ArtifactSignal, reference: ArtifactSignal, interval: ArtifactInterval, options: ArtifactReferenceOptions): ArtifactReferenceEvidence;
