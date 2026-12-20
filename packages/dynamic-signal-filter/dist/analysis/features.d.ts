/** Small explicit feature catalog, computed in physical time, with no fitted/global normalization. */
export declare const eventFeatureNames: readonly ['mean', 'standardDeviation', 'rms', 'peakToPeak', 'lineLengthPerSecond', 'derivativeRms', 'zeroCrossingsPerSecond', 'spectralCentroidHz', 'lowPowerFraction', 'middlePowerFraction', 'highPowerFraction'];
export declare function eventFeatures(channels: readonly Float64Array[], sampleRateHz: number): Float64Array;
