import { type ArtifactSignal, type ArtifactInterval, type ArtifactFilterOptions, type ArtifactFilterResult } from './artifacts.js';
export interface AdaptiveArtifactOptions {
    referenceCount: number;
    taps?: number;
    /** Normalized LMS update, 0 < stepSize < 2; default .05. */
    stepSize?: number;
    /** Multiplicative weight retention on UPDATE steps only, default .99999. */
    leakage?: number;
    epsilon?: number;
    weights?: ArrayLike<number>;
}
/** Allocation-free per sample multichannel normalized LMS. All inputs must be
 * AC-coupled and already aligned on the same regular sampling grid. Coefficients
 * are channel-major: channel0 current..past, channel1 current..past, etc.
 * `step` returns the residual BEFORE any adaptation. Updates default OFF; enabling
 * adaptation in signal/reference-correlated physiology can erase that physiology.
 * Gaps clear history and return NaN; weights survive. reset(true) clears weights too.
 */
export declare function createAdaptiveArtifactFilter(options: AdaptiveArtifactOptions): {
    step(value: number, references: ArrayLike<number>, adapt?: boolean): number;
    readonly prediction: number;
    readonly updates: number;
    snapshot: () => Float64Array<ArrayBuffer>;
    reset(clearWeights?: boolean): void;
};
export interface ArtifactFirModel {
    version: 1;
    kind: 'signed-reference-fir';
    signalChannel: string;
    referenceChannels: string[];
    referenceScales: number[];
    labels: string[];
    sampleRateHz: number;
    taps: number;
    coefficients: number[];
    trainingEpisodes: number;
    validationEpisodes: number;
}
export interface ArtifactFirCalibrationOptions {
    labels: readonly string[];
    backgroundLabels?: readonly string[];
    /** References must be pre-bandlimited. Default minimum native rate, <=250 Hz. */
    sampleRateHz?: number;
    taps?: number;
    epochs?: number;
    stepSize?: number;
    /** Proxy criterion: improvement predicting the contaminated signal, NOT clean recovery. Default .05. */
    minimumValidationReduction?: number;
    /** Predicted component RMS / recorded RMS on background examples; default .25. */
    maximumBackgroundChangeRatio?: number;
    receivedThroughTimeMs?: number;
}
export interface ArtifactFirCalibration {
    model: ArtifactFirModel | null;
    reason: 'accepted' | 'insufficient-episodes' | 'insufficient-data' | 'failed-validation' | 'background-distortion';
    trainingEpisodes: number;
    validationEpisodes: number;
    trainingSamples: number;
    validationReduction: number | null;
    backgroundChangeRatio: number | null;
}
/** Fit signed lagged coupling with explicit episode-level validation. Last third of
 * nonoverlapping motion episodes is NEVER adapted on; at least 4 train +2 validation
 * episodes and 2 background episodes are required. Coefficients remain frozen after
 * validation. Only caller-approved labels drive adaptation; no ECG/clean target API.
 * Validation reduction measures reference predictability, not artifact truth.
 */
export declare function fitArtifactFirModel(signal: ArtifactSignal, references: readonly ArtifactSignal[], intervals: readonly ArtifactInterval[], options: ArtifactFirCalibrationOptions): ArtifactFirCalibration;
/** Apply a frozen multiaxis FIR only inside approved artifact intervals. Does not
 * adapt on the test recording. Reference histories use past-only native timestamps;
 * the model tap spacing stays physical when signal/reference rates differ. Missing
 * references, incomplete context and excessive predicted removal leave explicit gaps.
 * AC-couple/band-limit inputs first, with the same units/placement as calibration.
 */
export declare function filterFirArtifacts(signal: ArtifactSignal, references: readonly ArtifactSignal[], intervals: readonly ArtifactInterval[], model: ArtifactFirModel, options: Omit<ArtifactFilterOptions, 'method'> & {
    maximumChangeRatio?: number;
    minimumResidualRatio?: number;
}): ArtifactFilterResult;
