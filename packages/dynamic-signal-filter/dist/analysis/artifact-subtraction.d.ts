import { type ArtifactSignal, type ArtifactInterval, type ArtifactFilterOptions, type ArtifactFilterResult } from './artifacts.js';
/** Scalar coupling learned from explicitly labeled, artifact-only calibration episodes.
 * Keep this model specific to one sensor placement, signal units and reference units.
 * A changed device/placement requires recalibration. This is not a recovered measurement.
 */
export interface ArtifactReferenceModel {
    version: 1;
    signalChannel: string;
    referenceChannel: string;
    labels: string[];
    gain: number;
    calibrationEpisodes: number;
    maxLagMs: number;
}
export interface ArtifactReferenceCalibrationOptions {
    labels: readonly string[];
    /** Default 1000, maximum 10000. Positive lag means reference leads signal. */
    maxLagMs?: number;
    /** Default 3 independent labeled episodes; never fewer than 3. */
    minimumEpisodes?: number;
    /** Native-rate signal samples on each quiet side; default 3. */
    contextSamples?: number;
    receivedThroughTimeMs?: number;
}
/** Calibrate on isolated motion examples, never on pulse+motion overlaps. A robust
 * median of independently fitted episode gains prevents one label dominating.
 * No clean/truth channel is accepted. A null result means insufficient consistent
 * evidence; keep a gap instead. Inputs stay untouched. Bounded CPU work, no runtime deps.
 */
export declare function fitArtifactReferenceModel(signal: ArtifactSignal, reference: ArtifactSignal, intervals: readonly ArtifactInterval[], options: ArtifactReferenceCalibrationOptions): ArtifactReferenceModel | null;
/** Subtract only the motion component predicted by an independent reference.
 * Gain stays frozen from calibration: it is NEVER fitted to an overlapping pulse.
 * A bounded lag search minimizes residual curvature, retaining slower physiological
 * shape rather than flattening it. Native clocks/rates remain intact. Complete
 * context is required; missing reference/uncalibrated labels stay gaps, ongoing
 * intervals stay pending. Unmarked samples and all raw inputs are bit-identical.
 * This scalar coupling assumes a stable approximately linear sensor relationship;
 * nonlinear/saturated artifacts or shared physiology in the reference need a different model.
 */
export declare function filterReferenceArtifacts(signal: ArtifactSignal, reference: ArtifactSignal, intervals: readonly ArtifactInterval[], model: ArtifactReferenceModel, options: Omit<ArtifactFilterOptions, 'method'>): ArtifactFilterResult;
