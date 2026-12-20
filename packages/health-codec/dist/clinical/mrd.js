// src/integrations/mrd/types.ts
var MrdError = class extends Error {
  constructor(code) {
    super(`MRD ${code}`);
    this.code = code;
    this.name = "MrdError";
  }
  code;
};

// src/integrations/mrd/model.ts
var mrdAcquisitionFlags = { "firstInEncodeStep1": 1n, "lastInEncodeStep1": 2n, "firstInEncodeStep2": 4n, "lastInEncodeStep2": 8n, "firstInAverage": 16n, "lastInAverage": 32n, "firstInSlice": 64n, "lastInSlice": 128n, "firstInContrast": 256n, "lastInContrast": 512n, "firstInPhase": 1024n, "lastInPhase": 2048n, "firstInRepetition": 4096n, "lastInRepetition": 8192n, "firstInSet": 16384n, "lastInSet": 32768n, "firstInSegment": 65536n, "lastInSegment": 131072n, "isNoiseMeasurement": 262144n, "isParallelCalibration": 524288n, "isParallelCalibrationAndImaging": 1048576n, "isReverse": 2097152n, "isNavigationData": 4194304n, "isPhasecorrData": 8388608n, "lastInMeasurement": 16777216n, "isHpfeedbackData": 33554432n, "isDummyscanData": 67108864n, "isRtfeedbackData": 134217728n, "isSurfacecoilcorrectionscanData": 268435456n, "isPhaseStabilizationReference": 536870912n, "isPhaseStabilization": 1073741824n };
var mrdCalibration = { "separable2D": 0, "full3D": 1, "other": 2 };
var mrdCalibrationMode = { "noacceleration": 0, "embedded": 1, "interleaved": 2, "separate": 3, "external": 4, "other": 5 };
var mrdDiffusionDimension = { "average": 0, "contrast": 1, "phase": 2, "repetition": 3, "set": 4, "segment": 5, "user0": 6, "user1": 7, "user2": 8, "user3": 9, "user4": 10, "user5": 11, "user6": 12, "user7": 13 };
var mrdImageFlags = { "isNavigationData": 1n, "firstInAverage": 16n, "lastInAverage": 32n, "firstInSlice": 64n, "lastInSlice": 128n, "firstInContrast": 256n, "lastInContrast": 512n, "firstInPhase": 1024n, "lastInPhase": 2048n, "firstInRepetition": 4096n, "lastInRepetition": 8192n, "firstInSet": 16384n, "lastInSet": 32768n };
var mrdImageType = { "magnitude": 1, "phase": 2, "real": 3, "imag": 4, "complex": 5 };
var mrdInterleavingDimension = { "phase": 0, "repetition": 1, "contrast": 2, "average": 3, "other": 4 };
var mrdPatientGender = { "m": 0, "f": 1, "o": 2 };
var mrdPatientPosition = { "hFP": 0, "hFS": 1, "hFDR": 2, "hFDL": 3, "fFP": 4, "fFS": 5, "fFDR": 6, "fFDL": 7 };
var mrdRFPulseUse = { "undefined": 0, "excitation": 1, "refocusing": 2, "inversion": 3, "saturation": 4, "preparation": 5, "other": 6 };
var mrdTrajectory = { "cartesian": 0, "epi": 1, "radial": 2, "goldenangle": 3, "spiral": 4, "other": 5 };
var mrdWaveformType = { "ecg": 0, "pulse": 1, "respiratory": 2, "trigger": 3, "gradientwaveform": 4, "other": 5 };

// src/integrations/mrd/schema.ts
var mrdProtocolSchema = '{"protocol":{"name":"Mrd","sequence":[{"name":"header","type":[null,"Mrd.Header"]},{"name":"data","type":{"stream":{"items":"Mrd.StreamItem"}}}]},"types":[{"name":"AccelerationFactorType","fields":[{"name":"kspaceEncodingStep1","type":"uint32"},{"name":"kspaceEncodingStep2","type":"uint32"}]},{"name":"Acquisition","fields":[{"name":"head","type":"Mrd.AcquisitionHeader"},{"name":"data","type":"Mrd.AcquisitionData"},{"name":"phase","type":[null,"Mrd.AcquisitionPhase"]},{"name":"trajectory","type":"Mrd.TrajectoryData"}]},{"name":"Acquisition","fields":[{"name":"head","type":"Mrd.AcquisitionHeader"},{"name":"data","type":"Mrd.AcquisitionData"},{"name":"phase","type":[null,"Mrd.AcquisitionPhase"]},{"name":"trajectory","type":"Mrd.TrajectoryData"}]},{"name":"AcquisitionBucket","fields":[{"name":"data","type":{"vector":{"items":"Mrd.Acquisition"}}},{"name":"ref","type":{"vector":{"items":"Mrd.Acquisition"}}},{"name":"datastats","type":{"vector":{"items":"Mrd.EncodingLimitsType"}}},{"name":"refstats","type":{"vector":{"items":"Mrd.EncodingLimitsType"}}},{"name":"waveforms","type":{"vector":{"items":"Mrd.WaveformUint32"}}}]},{"name":"AcquisitionData","type":{"array":{"items":"complexfloat32","dimensions":[{"name":"coils"},{"name":"samples"}]}}},{"name":"AcquisitionFlags","base":"uint64","values":[{"symbol":"firstInEncodeStep1","value":1},{"symbol":"lastInEncodeStep1","value":2},{"symbol":"firstInEncodeStep2","value":4},{"symbol":"lastInEncodeStep2","value":8},{"symbol":"firstInAverage","value":16},{"symbol":"lastInAverage","value":32},{"symbol":"firstInSlice","value":64},{"symbol":"lastInSlice","value":128},{"symbol":"firstInContrast","value":256},{"symbol":"lastInContrast","value":512},{"symbol":"firstInPhase","value":1024},{"symbol":"lastInPhase","value":2048},{"symbol":"firstInRepetition","value":4096},{"symbol":"lastInRepetition","value":8192},{"symbol":"firstInSet","value":16384},{"symbol":"lastInSet","value":32768},{"symbol":"firstInSegment","value":65536},{"symbol":"lastInSegment","value":131072},{"symbol":"isNoiseMeasurement","value":262144},{"symbol":"isParallelCalibration","value":524288},{"symbol":"isParallelCalibrationAndImaging","value":1048576},{"symbol":"isReverse","value":2097152},{"symbol":"isNavigationData","value":4194304},{"symbol":"isPhasecorrData","value":8388608},{"symbol":"lastInMeasurement","value":16777216},{"symbol":"isHpfeedbackData","value":33554432},{"symbol":"isDummyscanData","value":67108864},{"symbol":"isRtfeedbackData","value":134217728},{"symbol":"isSurfacecoilcorrectionscanData","value":268435456},{"symbol":"isPhaseStabilizationReference","value":536870912},{"symbol":"isPhaseStabilization","value":1073741824}]},{"name":"AcquisitionHeader","fields":[{"name":"flags","type":"Mrd.AcquisitionFlags"},{"name":"idx","type":"Mrd.EncodingCounters"},{"name":"measurementUid","type":"uint32"},{"name":"scanCounter","type":[null,"uint32"]},{"name":"acquisitionCenterFrequency","type":[null,"uint64"]},{"name":"acquisitionTimeStampNs","type":[null,"uint64"]},{"name":"physiologyTimeStampNs","type":{"vector":{"items":"uint64"}}},{"name":"channelOrder","type":{"vector":{"items":"uint32"}}},{"name":"discardPre","type":[null,"uint32"]},{"name":"discardPost","type":[null,"uint32"]},{"name":"centerSample","type":[null,"uint32"]},{"name":"encodingSpaceRef","type":[null,"uint32"]},{"name":"sampleTimeNs","type":[null,"uint64"]},{"name":"position","type":{"array":{"items":"float32","dimensions":[{"length":3}]}}},{"name":"readDir","type":{"array":{"items":"float32","dimensions":[{"length":3}]}}},{"name":"phaseDir","type":{"array":{"items":"float32","dimensions":[{"length":3}]}}},{"name":"sliceDir","type":{"array":{"items":"float32","dimensions":[{"length":3}]}}},{"name":"patientTablePosition","type":{"array":{"items":"float32","dimensions":[{"length":3}]}}},{"name":"userInt","type":{"vector":{"items":"int32"}}},{"name":"userFloat","type":{"vector":{"items":"float32"}}}]},{"name":"AcquisitionPhase","type":{"array":{"items":"float32","dimensions":[{"name":"samples"}]}}},{"name":"AcquisitionPrototype","fields":[{"name":"head","type":"Mrd.AcquisitionHeader"},{"name":"dataSampleCounts","type":{"array":{"items":"uint32","dimensions":1}}}]},{"name":"AcquisitionSystemInformationType","fields":[{"name":"systemVendor","type":[null,"string"]},{"name":"systemModel","type":[null,"string"]},{"name":"systemFieldStrengthT","type":[null,"float32"]},{"name":"relativeReceiverNoiseBandwidth","type":[null,"float32"]},{"name":"receiverChannels","type":[null,"uint32"]},{"name":"coilLabel","type":{"vector":{"items":"Mrd.CoilLabelType"}}},{"name":"institutionName","type":[null,"string"]},{"name":"stationName","type":[null,"string"]},{"name":"deviceID","type":[null,"string"]},{"name":"deviceSerialNumber","type":[null,"string"]}]},{"name":"Array","typeParameters":["T"],"type":{"array":{"items":"T"}}},{"name":"ArrayComplexFloat","type":{"name":"Mrd.Array","typeArguments":["complexfloat32"]}},{"name":"Calibration","values":[{"symbol":"separable2D","value":0},{"symbol":"full3D","value":1},{"symbol":"other","value":2}]},{"name":"CalibrationMode","values":[{"symbol":"noacceleration","value":0},{"symbol":"embedded","value":1},{"symbol":"interleaved","value":2},{"symbol":"separate","value":3},{"symbol":"external","value":4},{"symbol":"other","value":5}]},{"name":"CoilLabelType","fields":[{"name":"coilNumber","type":"uint32"},{"name":"coilName","type":"string"}]},{"name":"DiffusionDimension","values":[{"symbol":"average","value":0},{"symbol":"contrast","value":1},{"symbol":"phase","value":2},{"symbol":"repetition","value":3},{"symbol":"set","value":4},{"symbol":"segment","value":5},{"symbol":"user0","value":6},{"symbol":"user1","value":7},{"symbol":"user2","value":8},{"symbol":"user3","value":9},{"symbol":"user4","value":10},{"symbol":"user5","value":11},{"symbol":"user6","value":12},{"symbol":"user7","value":13}]},{"name":"DiffusionType","fields":[{"name":"gradientDirection","type":"Mrd.GradientDirectionType"},{"name":"bvalue","type":"float32"}]},{"name":"EncodingCounters","fields":[{"name":"kspaceEncodeStep1","type":[null,"uint32"]},{"name":"kspaceEncodeStep2","type":[null,"uint32"]},{"name":"average","type":[null,"uint32"]},{"name":"slice","type":[null,"uint32"]},{"name":"contrast","type":[null,"uint32"]},{"name":"phase","type":[null,"uint32"]},{"name":"repetition","type":[null,"uint32"]},{"name":"set","type":[null,"uint32"]},{"name":"segment","type":[null,"uint32"]},{"name":"user","type":{"vector":{"items":"uint32"}}}]},{"name":"EncodingLimitsType","fields":[{"name":"kspaceEncodingStep0","type":[null,"Mrd.LimitType"]},{"name":"kspaceEncodingStep1","type":[null,"Mrd.LimitType"]},{"name":"kspaceEncodingStep2","type":[null,"Mrd.LimitType"]},{"name":"average","type":[null,"Mrd.LimitType"]},{"name":"slice","type":[null,"Mrd.LimitType"]},{"name":"contrast","type":[null,"Mrd.LimitType"]},{"name":"phase","type":[null,"Mrd.LimitType"]},{"name":"repetition","type":[null,"Mrd.LimitType"]},{"name":"set","type":[null,"Mrd.LimitType"]},{"name":"segment","type":[null,"Mrd.LimitType"]},{"name":"user0","type":[null,"Mrd.LimitType"]},{"name":"user1","type":[null,"Mrd.LimitType"]},{"name":"user2","type":[null,"Mrd.LimitType"]},{"name":"user3","type":[null,"Mrd.LimitType"]},{"name":"user4","type":[null,"Mrd.LimitType"]},{"name":"user5","type":[null,"Mrd.LimitType"]},{"name":"user6","type":[null,"Mrd.LimitType"]},{"name":"user7","type":[null,"Mrd.LimitType"]}]},{"name":"EncodingSpaceType","fields":[{"name":"matrixSize","type":"Mrd.MatrixSizeType"},{"name":"fieldOfViewMm","type":"Mrd.FieldOfViewMm"}]},{"name":"EncodingType","fields":[{"name":"encodedSpace","type":"Mrd.EncodingSpaceType"},{"name":"reconSpace","type":"Mrd.EncodingSpaceType"},{"name":"encodingLimits","type":"Mrd.EncodingLimitsType"},{"name":"trajectory","type":"Mrd.Trajectory"},{"name":"trajectoryDescription","type":[null,"Mrd.TrajectoryDescriptionType"]},{"name":"parallelImaging","type":[null,"Mrd.ParallelImagingType"]},{"name":"echoTrainLength","type":[null,"int64"]}]},{"name":"ExperimentalConditionsType","fields":[{"name":"h1resonanceFrequencyHz","type":"int64"}]},{"name":"FieldOfViewMm","fields":[{"name":"x","type":"float32"},{"name":"y","type":"float32"},{"name":"z","type":"float32"}]},{"name":"GradientDirectionType","fields":[{"name":"rl","type":"float32"},{"name":"ap","type":"float32"},{"name":"fh","type":"float32"}]},{"name":"Header","fields":[{"name":"version","type":[null,"int64"]},{"name":"subjectInformation","type":[null,"Mrd.SubjectInformationType"]},{"name":"studyInformation","type":[null,"Mrd.StudyInformationType"]},{"name":"measurementInformation","type":[null,"Mrd.MeasurementInformationType"]},{"name":"acquisitionSystemInformation","type":[null,"Mrd.AcquisitionSystemInformationType"]},{"name":"experimentalConditions","type":"Mrd.ExperimentalConditionsType"},{"name":"encoding","type":{"vector":{"items":"Mrd.EncodingType"}}},{"name":"sequenceParameters","type":[null,"Mrd.SequenceParametersType"]},{"name":"userParameters","type":[null,"Mrd.UserParametersType"]},{"name":"waveformInformation","type":{"vector":{"items":"Mrd.WaveformInformationType"}}}]},{"name":"Image","typeParameters":["T"],"fields":[{"name":"head","type":"Mrd.ImageHeader"},{"name":"data","type":{"name":"Mrd.ImageData","typeArguments":["T"]}},{"name":"meta","type":"Mrd.ImageMeta"}]},{"name":"ImageArray","fields":[{"name":"data","type":{"array":{"items":"complexfloat32","dimensions":[{"name":"loc"},{"name":"s"},{"name":"n"},{"name":"channel"},{"name":"z"},{"name":"y"},{"name":"x"}]}}},{"name":"headers","type":{"array":{"items":"Mrd.ImageHeader","dimensions":[{"name":"loc"},{"name":"s"},{"name":"n"}]}}},{"name":"meta","type":{"array":{"items":"Mrd.ImageMeta","dimensions":[{"name":"loc"},{"name":"s"},{"name":"n"}]}}},{"name":"waveforms","type":{"vector":{"items":"Mrd.WaveformUint32"}}}]},{"name":"ImageComplexDouble","type":{"name":"Mrd.Image","typeArguments":["complexfloat64"]}},{"name":"ImageComplexFloat","type":{"name":"Mrd.Image","typeArguments":["complexfloat32"]}},{"name":"ImageData","typeParameters":["Y"],"type":{"array":{"items":"Y","dimensions":[{"name":"channel"},{"name":"z"},{"name":"y"},{"name":"x"}]}}},{"name":"ImageDouble","type":{"name":"Mrd.Image","typeArguments":["float64"]}},{"name":"ImageFlags","base":"uint64","values":[{"symbol":"isNavigationData","value":1},{"symbol":"firstInAverage","value":16},{"symbol":"lastInAverage","value":32},{"symbol":"firstInSlice","value":64},{"symbol":"lastInSlice","value":128},{"symbol":"firstInContrast","value":256},{"symbol":"lastInContrast","value":512},{"symbol":"firstInPhase","value":1024},{"symbol":"lastInPhase","value":2048},{"symbol":"firstInRepetition","value":4096},{"symbol":"lastInRepetition","value":8192},{"symbol":"firstInSet","value":16384},{"symbol":"lastInSet","value":32768}]},{"name":"ImageFloat","type":{"name":"Mrd.Image","typeArguments":["float32"]}},{"name":"ImageHeader","fields":[{"name":"flags","type":"Mrd.ImageFlags"},{"name":"measurementUid","type":"uint32"},{"name":"fieldOfView","type":{"array":{"items":"float32","dimensions":[{"length":3}]}}},{"name":"position","type":{"array":{"items":"float32","dimensions":[{"length":3}]}}},{"name":"colDir","type":{"array":{"items":"float32","dimensions":[{"length":3}]}}},{"name":"lineDir","type":{"array":{"items":"float32","dimensions":[{"length":3}]}}},{"name":"sliceDir","type":{"array":{"items":"float32","dimensions":[{"length":3}]}}},{"name":"patientTablePosition","type":{"array":{"items":"float32","dimensions":[{"length":3}]}}},{"name":"average","type":[null,"uint32"]},{"name":"slice","type":[null,"uint32"]},{"name":"contrast","type":[null,"uint32"]},{"name":"phase","type":[null,"uint32"]},{"name":"repetition","type":[null,"uint32"]},{"name":"set","type":[null,"uint32"]},{"name":"acquisitionTimeStampNs","type":[null,"uint64"]},{"name":"physiologyTimeStampNs","type":{"vector":{"items":"uint64"}}},{"name":"imageType","type":"Mrd.ImageType"},{"name":"imageIndex","type":[null,"uint32"]},{"name":"imageSeriesIndex","type":[null,"uint32"]},{"name":"userInt","type":{"vector":{"items":"int32"}}},{"name":"userFloat","type":{"vector":{"items":"float32"}}}]},{"name":"ImageInt16","type":{"name":"Mrd.Image","typeArguments":["int16"]}},{"name":"ImageInt32","type":{"name":"Mrd.Image","typeArguments":["int32"]}},{"name":"ImageMeta","type":{"map":{"keys":"string","values":{"vector":{"items":"Mrd.ImageMetaValue"}}}}},{"name":"ImageMetaValue","type":[{"tag":"string","type":"string"},{"tag":"int64","type":"int64"},{"tag":"float64","type":"float64"}]},{"name":"ImageType","values":[{"symbol":"magnitude","value":1},{"symbol":"phase","value":2},{"symbol":"real","value":3},{"symbol":"imag","value":4},{"symbol":"complex","value":5}]},{"name":"ImageUint16","type":{"name":"Mrd.Image","typeArguments":["uint16"]}},{"name":"ImageUint32","type":{"name":"Mrd.Image","typeArguments":["uint32"]}},{"name":"InterleavingDimension","values":[{"symbol":"phase","value":0},{"symbol":"repetition","value":1},{"symbol":"contrast","value":2},{"symbol":"average","value":3},{"symbol":"other","value":4}]},{"name":"LimitType","fields":[{"name":"minimum","type":"uint32"},{"name":"maximum","type":"uint32"},{"name":"center","type":"uint32"}]},{"name":"MatrixSizeType","fields":[{"name":"x","type":"uint32"},{"name":"y","type":"uint32"},{"name":"z","type":"uint32"}]},{"name":"MeasurementDependencyType","fields":[{"name":"dependencyType","type":"string"},{"name":"measurementID","type":"string"}]},{"name":"MeasurementInformationType","fields":[{"name":"measurementID","type":[null,"string"]},{"name":"seriesDate","type":[null,"date"]},{"name":"seriesTime","type":[null,"time"]},{"name":"patientPosition","type":"Mrd.PatientPosition"},{"name":"relativeTablePosition","type":[null,"Mrd.ThreeDimensionalFloat"]},{"name":"initialSeriesNumber","type":[null,"int64"]},{"name":"protocolName","type":[null,"string"]},{"name":"sequenceName","type":[null,"string"]},{"name":"seriesDescription","type":[null,"string"]},{"name":"measurementDependency","type":{"vector":{"items":"Mrd.MeasurementDependencyType"}}},{"name":"seriesInstanceUIDRoot","type":[null,"string"]},{"name":"frameOfReferenceUID","type":[null,"string"]},{"name":"referencedImageSequence","type":[null,"Mrd.ReferencedImageSequenceType"]}]},{"name":"MultibandSpacingType","fields":[{"name":"dZ","type":{"vector":{"items":"float32"}}}]},{"name":"MultibandType","fields":[{"name":"spacing","type":{"vector":{"items":"Mrd.MultibandSpacingType"}}},{"name":"deltaKz","type":"float32"},{"name":"multibandFactor","type":"uint32"},{"name":"calibration","type":"Mrd.Calibration"},{"name":"calibrationEncoding","type":"uint64"}]},{"name":"ParallelImagingType","fields":[{"name":"accelerationFactor","type":"Mrd.AccelerationFactorType"},{"name":"calibrationMode","type":[null,"Mrd.CalibrationMode"]},{"name":"interleavingDimension","type":[null,"Mrd.InterleavingDimension"]},{"name":"multiband","type":[null,"Mrd.MultibandType"]}]},{"name":"PatientGender","values":[{"symbol":"m","value":0},{"symbol":"f","value":1},{"symbol":"o","value":2}]},{"name":"PatientPosition","values":[{"symbol":"hFP","value":0},{"symbol":"hFS","value":1},{"symbol":"hFDR","value":2},{"symbol":"hFDL","value":3},{"symbol":"fFP","value":4},{"symbol":"fFS","value":5},{"symbol":"fFDR","value":6},{"symbol":"fFDL","value":7}]},{"name":"PulseqADCEvent","fields":[{"name":"id","type":"int32"},{"name":"num","type":"uint64"},{"name":"dwell","type":"float32"},{"name":"delay","type":"uint64"},{"name":"freqPPM","type":"float64"},{"name":"phasePPM","type":"float64"},{"name":"freq","type":"float64"},{"name":"phase","type":"float64"},{"name":"phaseShapeId","type":"int32"}]},{"name":"PulseqArbitraryGradient","fields":[{"name":"id","type":"int32"},{"name":"amp","type":"float64"},{"name":"first","type":"float64"},{"name":"last","type":"float64"},{"name":"shapeId","type":"int32"},{"name":"timeId","type":"int32"},{"name":"delay","type":"uint64"}]},{"name":"PulseqBlock","fields":[{"name":"id","type":"int32"},{"name":"duration","type":"uint64"},{"name":"rf","type":"int32"},{"name":"gx","type":"int32"},{"name":"gy","type":"int32"},{"name":"gz","type":"int32"},{"name":"adc","type":"int32"},{"name":"ext","type":"int32"}]},{"name":"PulseqDefinitions","fields":[{"name":"gradientRasterTime","type":"float64"},{"name":"radiofrequencyRasterTime","type":"float64"},{"name":"adcRasterTime","type":"float64"},{"name":"blockDurationRaster","type":"float64"},{"name":"name","type":[null,"string"]},{"name":"fov","type":[null,"Mrd.ThreeDimensionalFloat"]},{"name":"totalDuration","type":[null,"float64"]},{"name":"custom","type":{"map":{"keys":"string","values":"string"}}}]},{"name":"PulseqRFEvent","fields":[{"name":"id","type":"int32"},{"name":"amp","type":"float64"},{"name":"magId","type":"int32"},{"name":"phaseId","type":"int32"},{"name":"timeId","type":"int32"},{"name":"center","type":"float64"},{"name":"delay","type":"uint64"},{"name":"freqPPM","type":"float64"},{"name":"phasePPM","type":"float64"},{"name":"freqOffset","type":"float64"},{"name":"phaseOffset","type":"float64"},{"name":"use","type":"Mrd.RFPulseUse"}]},{"name":"PulseqShape","fields":[{"name":"id","type":"int32"},{"name":"numSamples","type":"uint64"},{"name":"data","type":{"array":{"items":"float64","dimensions":1}}}]},{"name":"PulseqTrapezoidalGradient","fields":[{"name":"id","type":"int32"},{"name":"amp","type":"float64"},{"name":"rise","type":"uint64"},{"name":"flat","type":"uint64"},{"name":"fall","type":"uint64"},{"name":"delay","type":"uint64"}]},{"name":"RFPulseUse","values":[{"symbol":"undefined","value":0},{"symbol":"excitation","value":1},{"symbol":"refocusing","value":2},{"symbol":"inversion","value":3},{"symbol":"saturation","value":4},{"symbol":"preparation","value":5},{"symbol":"other","value":6}]},{"name":"ReconAssembly","fields":[{"name":"data","type":"Mrd.ReconBuffer"},{"name":"ref","type":[null,"Mrd.ReconBuffer"]}]},{"name":"ReconBuffer","fields":[{"name":"data","type":{"array":{"items":"complexfloat32","dimensions":[{"name":"loc"},{"name":"s"},{"name":"n"},{"name":"chan"},{"name":"e2"},{"name":"e1"},{"name":"e0"}]}}},{"name":"trajectory","type":{"array":{"items":"float32","dimensions":[{"name":"loc"},{"name":"s"},{"name":"n"},{"name":"e2"},{"name":"e1"},{"name":"basis"},{"name":"samples"}]}}},{"name":"density","type":[null,{"array":{"items":"float32","dimensions":[{"name":"loc"},{"name":"s"},{"name":"n"},{"name":"e2"},{"name":"e1"},{"name":"e0"}]}}]},{"name":"headers","type":{"array":{"items":"Mrd.AcquisitionHeader","dimensions":[{"name":"loc"},{"name":"s"},{"name":"n"},{"name":"e2"},{"name":"e1"}]}}},{"name":"sampling","type":"Mrd.SamplingDescription"}]},{"name":"ReconData","fields":[{"name":"buffers","type":{"vector":{"items":"Mrd.ReconAssembly"}}}]},{"name":"ReferencedImageSequenceType","fields":[{"name":"referencedSOPInstanceUID","type":{"vector":{"items":"string"}}}]},{"name":"SamplingDescription","fields":[{"name":"encodedFOV","type":"Mrd.FieldOfViewMm"},{"name":"reconFOV","type":"Mrd.FieldOfViewMm"},{"name":"encodedMatrix","type":"Mrd.MatrixSizeType"},{"name":"reconMatrix","type":"Mrd.MatrixSizeType"},{"name":"samplingLimits","type":"Mrd.SamplingLimits"}]},{"name":"SamplingLimits","fields":[{"name":"kspaceEncodingStep0","type":"Mrd.LimitType"},{"name":"kspaceEncodingStep1","type":"Mrd.LimitType"},{"name":"kspaceEncodingStep2","type":"Mrd.LimitType"}]},{"name":"SequenceParametersType","fields":[{"name":"tR","type":{"vector":{"items":"float32"}}},{"name":"tE","type":{"vector":{"items":"float32"}}},{"name":"tI","type":{"vector":{"items":"float32"}}},{"name":"flipAngleDeg","type":{"vector":{"items":"float32"}}},{"name":"sequenceType","type":[null,"string"]},{"name":"echoSpacing","type":{"vector":{"items":"float32"}}},{"name":"diffusionDimension","type":[null,"Mrd.DiffusionDimension"]},{"name":"diffusion","type":{"vector":{"items":"Mrd.DiffusionType"}}},{"name":"diffusionScheme","type":[null,"string"]}]},{"name":"StreamItem","type":[{"tag":"acquisition","explicitTag":true,"type":"Mrd.Acquisition"},{"tag":"acquisitionPrototype","explicitTag":true,"type":"Mrd.AcquisitionPrototype"},{"tag":"waveformUint32","explicitTag":true,"type":"Mrd.WaveformUint32"},{"tag":"imageUint16","explicitTag":true,"type":"Mrd.ImageUint16"},{"tag":"imageInt16","explicitTag":true,"type":"Mrd.ImageInt16"},{"tag":"imageUint32","explicitTag":true,"type":"Mrd.ImageUint32"},{"tag":"imageInt32","explicitTag":true,"type":"Mrd.ImageInt32"},{"tag":"imageFloat","explicitTag":true,"type":"Mrd.ImageFloat"},{"tag":"imageDouble","explicitTag":true,"type":"Mrd.ImageDouble"},{"tag":"imageComplexFloat","explicitTag":true,"type":"Mrd.ImageComplexFloat"},{"tag":"imageComplexDouble","explicitTag":true,"type":"Mrd.ImageComplexDouble"},{"tag":"acquisitionBucket","explicitTag":true,"type":"Mrd.AcquisitionBucket"},{"tag":"reconData","explicitTag":true,"type":"Mrd.ReconData"},{"tag":"arrayComplexFloat","explicitTag":true,"type":"Mrd.ArrayComplexFloat"},{"tag":"imageArray","explicitTag":true,"type":"Mrd.ImageArray"},{"tag":"pulseqDefinitions","explicitTag":true,"type":"Mrd.PulseqDefinitions"},{"tag":"pulseqBlocks","explicitTag":true,"type":{"vector":{"items":"Mrd.PulseqBlock"}}},{"tag":"pulseqRfEvent","explicitTag":true,"type":"Mrd.PulseqRFEvent"},{"tag":"pulseqArbitraryGradient","explicitTag":true,"type":"Mrd.PulseqArbitraryGradient"},{"tag":"pulseqTrapezoidalGradient","explicitTag":true,"type":"Mrd.PulseqTrapezoidalGradient"},{"tag":"pulseqAdcEvent","explicitTag":true,"type":"Mrd.PulseqADCEvent"},{"tag":"pulseqShape","explicitTag":true,"type":"Mrd.PulseqShape"}]},{"name":"StudyInformationType","fields":[{"name":"studyDate","type":[null,"date"]},{"name":"studyTime","type":[null,"time"]},{"name":"studyID","type":[null,"string"]},{"name":"accessionNumber","type":[null,"int64"]},{"name":"referringPhysicianName","type":[null,"string"]},{"name":"studyDescription","type":[null,"string"]},{"name":"studyInstanceUID","type":[null,"string"]},{"name":"bodyPartExamined","type":[null,"string"]}]},{"name":"SubjectInformationType","fields":[{"name":"patientName","type":[null,"string"]},{"name":"patientWeightKg","type":[null,"float32"]},{"name":"patientHeightM","type":[null,"float32"]},{"name":"patientID","type":[null,"string"]},{"name":"patientBirthdate","type":[null,"date"]},{"name":"patientGender","type":[null,"Mrd.PatientGender"]}]},{"name":"ThreeDimensionalFloat","fields":[{"name":"x","type":"float32"},{"name":"y","type":"float32"},{"name":"z","type":"float32"}]},{"name":"Trajectory","values":[{"symbol":"cartesian","value":0},{"symbol":"epi","value":1},{"symbol":"radial","value":2},{"symbol":"goldenangle","value":3},{"symbol":"spiral","value":4},{"symbol":"other","value":5}]},{"name":"TrajectoryData","type":{"array":{"items":"float32","dimensions":[{"name":"basis"},{"name":"samples"}]}}},{"name":"TrajectoryDescriptionType","fields":[{"name":"identifier","type":"string"},{"name":"userParameterLong","type":{"vector":{"items":"Mrd.UserParameterLongType"}}},{"name":"userParameterDouble","type":{"vector":{"items":"Mrd.UserParameterDoubleType"}}},{"name":"userParameterString","type":{"vector":{"items":"Mrd.UserParameterStringType"}}},{"name":"comment","type":[null,"string"]}]},{"name":"UserParameterBase64Type","fields":[{"name":"name","type":"string"},{"name":"value","type":"string"}]},{"name":"UserParameterDoubleType","fields":[{"name":"name","type":"string"},{"name":"value","type":"float64"}]},{"name":"UserParameterLongType","fields":[{"name":"name","type":"string"},{"name":"value","type":"int64"}]},{"name":"UserParameterStringType","fields":[{"name":"name","type":"string"},{"name":"value","type":"string"}]},{"name":"UserParametersType","fields":[{"name":"userParameterLong","type":{"vector":{"items":"Mrd.UserParameterLongType"}}},{"name":"userParameterDouble","type":{"vector":{"items":"Mrd.UserParameterDoubleType"}}},{"name":"userParameterString","type":{"vector":{"items":"Mrd.UserParameterStringType"}}},{"name":"userParameterBase64","type":{"vector":{"items":"Mrd.UserParameterBase64Type"}}}]},{"name":"Waveform","typeParameters":["T"],"fields":[{"name":"flags","type":"uint64"},{"name":"measurementUid","type":"uint32"},{"name":"scanCounter","type":"uint32"},{"name":"timeStampNs","type":"uint64"},{"name":"sampleTimeNs","type":"uint64"},{"name":"waveformId","type":"uint32"},{"name":"data","type":{"name":"Mrd.WaveformSamples","typeArguments":["T"]}}]},{"name":"WaveformInformationType","fields":[{"name":"waveformName","type":"string"},{"name":"waveformType","type":"Mrd.WaveformType"},{"name":"userParameters","type":"Mrd.UserParametersType"}]},{"name":"WaveformSamples","typeParameters":["T"],"type":{"array":{"items":"T","dimensions":[{"name":"channels"},{"name":"samples"}]}}},{"name":"WaveformType","values":[{"symbol":"ecg","value":0},{"symbol":"pulse","value":1},{"symbol":"respiratory","value":2},{"symbol":"trigger","value":3},{"symbol":"gradientwaveform","value":4},{"symbol":"other","value":5}]},{"name":"WaveformUint32","type":{"name":"Mrd.Waveform","typeArguments":["uint32"]}},{"name":"WaveformUint32","type":{"name":"Mrd.Waveform","typeArguments":["uint32"]}}]}';
var mrdNoiseSchema = '{"protocol":{"name":"MrdNoiseCovariance","sequence":[{"name":"noiseCovariance","type":"Mrd.NoiseCovariance"}]},"types":[{"name":"CoilLabelType","fields":[{"name":"coilNumber","type":"uint32"},{"name":"coilName","type":"string"}]},{"name":"NoiseCovariance","fields":[{"name":"coilLabels","type":{"vector":{"items":"Mrd.CoilLabelType"}}},{"name":"receiverNoiseBandwidth","type":"float32"},{"name":"noiseDwellTimeNs","type":"uint64"},{"name":"sampleCount","type":"size"},{"name":"matrix","type":{"array":{"items":"complexfloat32","dimensions":2}}}]}]}';
var mrdTypes = {
  "AccelerationFactorType": {
    "name": "AccelerationFactorType",
    "fields": [
      {
        "name": "kspaceEncodingStep1",
        "type": "uint32"
      },
      {
        "name": "kspaceEncodingStep2",
        "type": "uint32"
      }
    ]
  },
  "Acquisition": {
    "name": "Acquisition",
    "fields": [
      {
        "name": "head",
        "type": "Mrd.AcquisitionHeader"
      },
      {
        "name": "data",
        "type": "Mrd.AcquisitionData"
      },
      {
        "name": "phase",
        "type": [
          null,
          "Mrd.AcquisitionPhase"
        ]
      },
      {
        "name": "trajectory",
        "type": "Mrd.TrajectoryData"
      }
    ]
  },
  "AcquisitionBucket": {
    "name": "AcquisitionBucket",
    "fields": [
      {
        "name": "data",
        "type": {
          "vector": {
            "items": "Mrd.Acquisition"
          }
        }
      },
      {
        "name": "ref",
        "type": {
          "vector": {
            "items": "Mrd.Acquisition"
          }
        }
      },
      {
        "name": "datastats",
        "type": {
          "vector": {
            "items": "Mrd.EncodingLimitsType"
          }
        }
      },
      {
        "name": "refstats",
        "type": {
          "vector": {
            "items": "Mrd.EncodingLimitsType"
          }
        }
      },
      {
        "name": "waveforms",
        "type": {
          "vector": {
            "items": "Mrd.WaveformUint32"
          }
        }
      }
    ]
  },
  "AcquisitionData": {
    "name": "AcquisitionData",
    "type": {
      "array": {
        "items": "complexfloat32",
        "dimensions": [
          {
            "name": "coils"
          },
          {
            "name": "samples"
          }
        ]
      }
    }
  },
  "AcquisitionFlags": {
    "name": "AcquisitionFlags",
    "base": "uint64",
    "values": [
      {
        "symbol": "firstInEncodeStep1",
        "value": 1
      },
      {
        "symbol": "lastInEncodeStep1",
        "value": 2
      },
      {
        "symbol": "firstInEncodeStep2",
        "value": 4
      },
      {
        "symbol": "lastInEncodeStep2",
        "value": 8
      },
      {
        "symbol": "firstInAverage",
        "value": 16
      },
      {
        "symbol": "lastInAverage",
        "value": 32
      },
      {
        "symbol": "firstInSlice",
        "value": 64
      },
      {
        "symbol": "lastInSlice",
        "value": 128
      },
      {
        "symbol": "firstInContrast",
        "value": 256
      },
      {
        "symbol": "lastInContrast",
        "value": 512
      },
      {
        "symbol": "firstInPhase",
        "value": 1024
      },
      {
        "symbol": "lastInPhase",
        "value": 2048
      },
      {
        "symbol": "firstInRepetition",
        "value": 4096
      },
      {
        "symbol": "lastInRepetition",
        "value": 8192
      },
      {
        "symbol": "firstInSet",
        "value": 16384
      },
      {
        "symbol": "lastInSet",
        "value": 32768
      },
      {
        "symbol": "firstInSegment",
        "value": 65536
      },
      {
        "symbol": "lastInSegment",
        "value": 131072
      },
      {
        "symbol": "isNoiseMeasurement",
        "value": 262144
      },
      {
        "symbol": "isParallelCalibration",
        "value": 524288
      },
      {
        "symbol": "isParallelCalibrationAndImaging",
        "value": 1048576
      },
      {
        "symbol": "isReverse",
        "value": 2097152
      },
      {
        "symbol": "isNavigationData",
        "value": 4194304
      },
      {
        "symbol": "isPhasecorrData",
        "value": 8388608
      },
      {
        "symbol": "lastInMeasurement",
        "value": 16777216
      },
      {
        "symbol": "isHpfeedbackData",
        "value": 33554432
      },
      {
        "symbol": "isDummyscanData",
        "value": 67108864
      },
      {
        "symbol": "isRtfeedbackData",
        "value": 134217728
      },
      {
        "symbol": "isSurfacecoilcorrectionscanData",
        "value": 268435456
      },
      {
        "symbol": "isPhaseStabilizationReference",
        "value": 536870912
      },
      {
        "symbol": "isPhaseStabilization",
        "value": 1073741824
      }
    ]
  },
  "AcquisitionHeader": {
    "name": "AcquisitionHeader",
    "fields": [
      {
        "name": "flags",
        "type": "Mrd.AcquisitionFlags"
      },
      {
        "name": "idx",
        "type": "Mrd.EncodingCounters"
      },
      {
        "name": "measurementUid",
        "type": "uint32"
      },
      {
        "name": "scanCounter",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "acquisitionCenterFrequency",
        "type": [
          null,
          "uint64"
        ]
      },
      {
        "name": "acquisitionTimeStampNs",
        "type": [
          null,
          "uint64"
        ]
      },
      {
        "name": "physiologyTimeStampNs",
        "type": {
          "vector": {
            "items": "uint64"
          }
        }
      },
      {
        "name": "channelOrder",
        "type": {
          "vector": {
            "items": "uint32"
          }
        }
      },
      {
        "name": "discardPre",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "discardPost",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "centerSample",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "encodingSpaceRef",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "sampleTimeNs",
        "type": [
          null,
          "uint64"
        ]
      },
      {
        "name": "position",
        "type": {
          "array": {
            "items": "float32",
            "dimensions": [
              {
                "length": 3
              }
            ]
          }
        }
      },
      {
        "name": "readDir",
        "type": {
          "array": {
            "items": "float32",
            "dimensions": [
              {
                "length": 3
              }
            ]
          }
        }
      },
      {
        "name": "phaseDir",
        "type": {
          "array": {
            "items": "float32",
            "dimensions": [
              {
                "length": 3
              }
            ]
          }
        }
      },
      {
        "name": "sliceDir",
        "type": {
          "array": {
            "items": "float32",
            "dimensions": [
              {
                "length": 3
              }
            ]
          }
        }
      },
      {
        "name": "patientTablePosition",
        "type": {
          "array": {
            "items": "float32",
            "dimensions": [
              {
                "length": 3
              }
            ]
          }
        }
      },
      {
        "name": "userInt",
        "type": {
          "vector": {
            "items": "int32"
          }
        }
      },
      {
        "name": "userFloat",
        "type": {
          "vector": {
            "items": "float32"
          }
        }
      }
    ]
  },
  "AcquisitionPhase": {
    "name": "AcquisitionPhase",
    "type": {
      "array": {
        "items": "float32",
        "dimensions": [
          {
            "name": "samples"
          }
        ]
      }
    }
  },
  "AcquisitionPrototype": {
    "name": "AcquisitionPrototype",
    "fields": [
      {
        "name": "head",
        "type": "Mrd.AcquisitionHeader"
      },
      {
        "name": "dataSampleCounts",
        "type": {
          "array": {
            "items": "uint32",
            "dimensions": 1
          }
        }
      }
    ]
  },
  "AcquisitionSystemInformationType": {
    "name": "AcquisitionSystemInformationType",
    "fields": [
      {
        "name": "systemVendor",
        "type": [
          null,
          "string"
        ]
      },
      {
        "name": "systemModel",
        "type": [
          null,
          "string"
        ]
      },
      {
        "name": "systemFieldStrengthT",
        "type": [
          null,
          "float32"
        ]
      },
      {
        "name": "relativeReceiverNoiseBandwidth",
        "type": [
          null,
          "float32"
        ]
      },
      {
        "name": "receiverChannels",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "coilLabel",
        "type": {
          "vector": {
            "items": "Mrd.CoilLabelType"
          }
        }
      },
      {
        "name": "institutionName",
        "type": [
          null,
          "string"
        ]
      },
      {
        "name": "stationName",
        "type": [
          null,
          "string"
        ]
      },
      {
        "name": "deviceID",
        "type": [
          null,
          "string"
        ]
      },
      {
        "name": "deviceSerialNumber",
        "type": [
          null,
          "string"
        ]
      }
    ]
  },
  "Array": {
    "name": "Array",
    "typeParameters": [
      "T"
    ],
    "type": {
      "array": {
        "items": "T"
      }
    }
  },
  "ArrayComplexFloat": {
    "name": "ArrayComplexFloat",
    "type": {
      "name": "Mrd.Array",
      "typeArguments": [
        "complexfloat32"
      ]
    }
  },
  "Calibration": {
    "name": "Calibration",
    "values": [
      {
        "symbol": "separable2D",
        "value": 0
      },
      {
        "symbol": "full3D",
        "value": 1
      },
      {
        "symbol": "other",
        "value": 2
      }
    ]
  },
  "CalibrationMode": {
    "name": "CalibrationMode",
    "values": [
      {
        "symbol": "noacceleration",
        "value": 0
      },
      {
        "symbol": "embedded",
        "value": 1
      },
      {
        "symbol": "interleaved",
        "value": 2
      },
      {
        "symbol": "separate",
        "value": 3
      },
      {
        "symbol": "external",
        "value": 4
      },
      {
        "symbol": "other",
        "value": 5
      }
    ]
  },
  "CoilLabelType": {
    "name": "CoilLabelType",
    "fields": [
      {
        "name": "coilNumber",
        "type": "uint32"
      },
      {
        "name": "coilName",
        "type": "string"
      }
    ]
  },
  "DiffusionDimension": {
    "name": "DiffusionDimension",
    "values": [
      {
        "symbol": "average",
        "value": 0
      },
      {
        "symbol": "contrast",
        "value": 1
      },
      {
        "symbol": "phase",
        "value": 2
      },
      {
        "symbol": "repetition",
        "value": 3
      },
      {
        "symbol": "set",
        "value": 4
      },
      {
        "symbol": "segment",
        "value": 5
      },
      {
        "symbol": "user0",
        "value": 6
      },
      {
        "symbol": "user1",
        "value": 7
      },
      {
        "symbol": "user2",
        "value": 8
      },
      {
        "symbol": "user3",
        "value": 9
      },
      {
        "symbol": "user4",
        "value": 10
      },
      {
        "symbol": "user5",
        "value": 11
      },
      {
        "symbol": "user6",
        "value": 12
      },
      {
        "symbol": "user7",
        "value": 13
      }
    ]
  },
  "DiffusionType": {
    "name": "DiffusionType",
    "fields": [
      {
        "name": "gradientDirection",
        "type": "Mrd.GradientDirectionType"
      },
      {
        "name": "bvalue",
        "type": "float32"
      }
    ]
  },
  "EncodingCounters": {
    "name": "EncodingCounters",
    "fields": [
      {
        "name": "kspaceEncodeStep1",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "kspaceEncodeStep2",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "average",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "slice",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "contrast",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "phase",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "repetition",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "set",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "segment",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "user",
        "type": {
          "vector": {
            "items": "uint32"
          }
        }
      }
    ]
  },
  "EncodingLimitsType": {
    "name": "EncodingLimitsType",
    "fields": [
      {
        "name": "kspaceEncodingStep0",
        "type": [
          null,
          "Mrd.LimitType"
        ]
      },
      {
        "name": "kspaceEncodingStep1",
        "type": [
          null,
          "Mrd.LimitType"
        ]
      },
      {
        "name": "kspaceEncodingStep2",
        "type": [
          null,
          "Mrd.LimitType"
        ]
      },
      {
        "name": "average",
        "type": [
          null,
          "Mrd.LimitType"
        ]
      },
      {
        "name": "slice",
        "type": [
          null,
          "Mrd.LimitType"
        ]
      },
      {
        "name": "contrast",
        "type": [
          null,
          "Mrd.LimitType"
        ]
      },
      {
        "name": "phase",
        "type": [
          null,
          "Mrd.LimitType"
        ]
      },
      {
        "name": "repetition",
        "type": [
          null,
          "Mrd.LimitType"
        ]
      },
      {
        "name": "set",
        "type": [
          null,
          "Mrd.LimitType"
        ]
      },
      {
        "name": "segment",
        "type": [
          null,
          "Mrd.LimitType"
        ]
      },
      {
        "name": "user0",
        "type": [
          null,
          "Mrd.LimitType"
        ]
      },
      {
        "name": "user1",
        "type": [
          null,
          "Mrd.LimitType"
        ]
      },
      {
        "name": "user2",
        "type": [
          null,
          "Mrd.LimitType"
        ]
      },
      {
        "name": "user3",
        "type": [
          null,
          "Mrd.LimitType"
        ]
      },
      {
        "name": "user4",
        "type": [
          null,
          "Mrd.LimitType"
        ]
      },
      {
        "name": "user5",
        "type": [
          null,
          "Mrd.LimitType"
        ]
      },
      {
        "name": "user6",
        "type": [
          null,
          "Mrd.LimitType"
        ]
      },
      {
        "name": "user7",
        "type": [
          null,
          "Mrd.LimitType"
        ]
      }
    ]
  },
  "EncodingSpaceType": {
    "name": "EncodingSpaceType",
    "fields": [
      {
        "name": "matrixSize",
        "type": "Mrd.MatrixSizeType"
      },
      {
        "name": "fieldOfViewMm",
        "type": "Mrd.FieldOfViewMm"
      }
    ]
  },
  "EncodingType": {
    "name": "EncodingType",
    "fields": [
      {
        "name": "encodedSpace",
        "type": "Mrd.EncodingSpaceType"
      },
      {
        "name": "reconSpace",
        "type": "Mrd.EncodingSpaceType"
      },
      {
        "name": "encodingLimits",
        "type": "Mrd.EncodingLimitsType"
      },
      {
        "name": "trajectory",
        "type": "Mrd.Trajectory"
      },
      {
        "name": "trajectoryDescription",
        "type": [
          null,
          "Mrd.TrajectoryDescriptionType"
        ]
      },
      {
        "name": "parallelImaging",
        "type": [
          null,
          "Mrd.ParallelImagingType"
        ]
      },
      {
        "name": "echoTrainLength",
        "type": [
          null,
          "int64"
        ]
      }
    ]
  },
  "ExperimentalConditionsType": {
    "name": "ExperimentalConditionsType",
    "fields": [
      {
        "name": "h1resonanceFrequencyHz",
        "type": "int64"
      }
    ]
  },
  "FieldOfViewMm": {
    "name": "FieldOfViewMm",
    "fields": [
      {
        "name": "x",
        "type": "float32"
      },
      {
        "name": "y",
        "type": "float32"
      },
      {
        "name": "z",
        "type": "float32"
      }
    ]
  },
  "GradientDirectionType": {
    "name": "GradientDirectionType",
    "fields": [
      {
        "name": "rl",
        "type": "float32"
      },
      {
        "name": "ap",
        "type": "float32"
      },
      {
        "name": "fh",
        "type": "float32"
      }
    ]
  },
  "Header": {
    "name": "Header",
    "fields": [
      {
        "name": "version",
        "type": [
          null,
          "int64"
        ]
      },
      {
        "name": "subjectInformation",
        "type": [
          null,
          "Mrd.SubjectInformationType"
        ]
      },
      {
        "name": "studyInformation",
        "type": [
          null,
          "Mrd.StudyInformationType"
        ]
      },
      {
        "name": "measurementInformation",
        "type": [
          null,
          "Mrd.MeasurementInformationType"
        ]
      },
      {
        "name": "acquisitionSystemInformation",
        "type": [
          null,
          "Mrd.AcquisitionSystemInformationType"
        ]
      },
      {
        "name": "experimentalConditions",
        "type": "Mrd.ExperimentalConditionsType"
      },
      {
        "name": "encoding",
        "type": {
          "vector": {
            "items": "Mrd.EncodingType"
          }
        }
      },
      {
        "name": "sequenceParameters",
        "type": [
          null,
          "Mrd.SequenceParametersType"
        ]
      },
      {
        "name": "userParameters",
        "type": [
          null,
          "Mrd.UserParametersType"
        ]
      },
      {
        "name": "waveformInformation",
        "type": {
          "vector": {
            "items": "Mrd.WaveformInformationType"
          }
        }
      }
    ]
  },
  "Image": {
    "name": "Image",
    "typeParameters": [
      "T"
    ],
    "fields": [
      {
        "name": "head",
        "type": "Mrd.ImageHeader"
      },
      {
        "name": "data",
        "type": {
          "name": "Mrd.ImageData",
          "typeArguments": [
            "T"
          ]
        }
      },
      {
        "name": "meta",
        "type": "Mrd.ImageMeta"
      }
    ]
  },
  "ImageArray": {
    "name": "ImageArray",
    "fields": [
      {
        "name": "data",
        "type": {
          "array": {
            "items": "complexfloat32",
            "dimensions": [
              {
                "name": "loc"
              },
              {
                "name": "s"
              },
              {
                "name": "n"
              },
              {
                "name": "channel"
              },
              {
                "name": "z"
              },
              {
                "name": "y"
              },
              {
                "name": "x"
              }
            ]
          }
        }
      },
      {
        "name": "headers",
        "type": {
          "array": {
            "items": "Mrd.ImageHeader",
            "dimensions": [
              {
                "name": "loc"
              },
              {
                "name": "s"
              },
              {
                "name": "n"
              }
            ]
          }
        }
      },
      {
        "name": "meta",
        "type": {
          "array": {
            "items": "Mrd.ImageMeta",
            "dimensions": [
              {
                "name": "loc"
              },
              {
                "name": "s"
              },
              {
                "name": "n"
              }
            ]
          }
        }
      },
      {
        "name": "waveforms",
        "type": {
          "vector": {
            "items": "Mrd.WaveformUint32"
          }
        }
      }
    ]
  },
  "ImageComplexDouble": {
    "name": "ImageComplexDouble",
    "type": {
      "name": "Mrd.Image",
      "typeArguments": [
        "complexfloat64"
      ]
    }
  },
  "ImageComplexFloat": {
    "name": "ImageComplexFloat",
    "type": {
      "name": "Mrd.Image",
      "typeArguments": [
        "complexfloat32"
      ]
    }
  },
  "ImageData": {
    "name": "ImageData",
    "typeParameters": [
      "Y"
    ],
    "type": {
      "array": {
        "items": "Y",
        "dimensions": [
          {
            "name": "channel"
          },
          {
            "name": "z"
          },
          {
            "name": "y"
          },
          {
            "name": "x"
          }
        ]
      }
    }
  },
  "ImageDouble": {
    "name": "ImageDouble",
    "type": {
      "name": "Mrd.Image",
      "typeArguments": [
        "float64"
      ]
    }
  },
  "ImageFlags": {
    "name": "ImageFlags",
    "base": "uint64",
    "values": [
      {
        "symbol": "isNavigationData",
        "value": 1
      },
      {
        "symbol": "firstInAverage",
        "value": 16
      },
      {
        "symbol": "lastInAverage",
        "value": 32
      },
      {
        "symbol": "firstInSlice",
        "value": 64
      },
      {
        "symbol": "lastInSlice",
        "value": 128
      },
      {
        "symbol": "firstInContrast",
        "value": 256
      },
      {
        "symbol": "lastInContrast",
        "value": 512
      },
      {
        "symbol": "firstInPhase",
        "value": 1024
      },
      {
        "symbol": "lastInPhase",
        "value": 2048
      },
      {
        "symbol": "firstInRepetition",
        "value": 4096
      },
      {
        "symbol": "lastInRepetition",
        "value": 8192
      },
      {
        "symbol": "firstInSet",
        "value": 16384
      },
      {
        "symbol": "lastInSet",
        "value": 32768
      }
    ]
  },
  "ImageFloat": {
    "name": "ImageFloat",
    "type": {
      "name": "Mrd.Image",
      "typeArguments": [
        "float32"
      ]
    }
  },
  "ImageHeader": {
    "name": "ImageHeader",
    "fields": [
      {
        "name": "flags",
        "type": "Mrd.ImageFlags"
      },
      {
        "name": "measurementUid",
        "type": "uint32"
      },
      {
        "name": "fieldOfView",
        "type": {
          "array": {
            "items": "float32",
            "dimensions": [
              {
                "length": 3
              }
            ]
          }
        }
      },
      {
        "name": "position",
        "type": {
          "array": {
            "items": "float32",
            "dimensions": [
              {
                "length": 3
              }
            ]
          }
        }
      },
      {
        "name": "colDir",
        "type": {
          "array": {
            "items": "float32",
            "dimensions": [
              {
                "length": 3
              }
            ]
          }
        }
      },
      {
        "name": "lineDir",
        "type": {
          "array": {
            "items": "float32",
            "dimensions": [
              {
                "length": 3
              }
            ]
          }
        }
      },
      {
        "name": "sliceDir",
        "type": {
          "array": {
            "items": "float32",
            "dimensions": [
              {
                "length": 3
              }
            ]
          }
        }
      },
      {
        "name": "patientTablePosition",
        "type": {
          "array": {
            "items": "float32",
            "dimensions": [
              {
                "length": 3
              }
            ]
          }
        }
      },
      {
        "name": "average",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "slice",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "contrast",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "phase",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "repetition",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "set",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "acquisitionTimeStampNs",
        "type": [
          null,
          "uint64"
        ]
      },
      {
        "name": "physiologyTimeStampNs",
        "type": {
          "vector": {
            "items": "uint64"
          }
        }
      },
      {
        "name": "imageType",
        "type": "Mrd.ImageType"
      },
      {
        "name": "imageIndex",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "imageSeriesIndex",
        "type": [
          null,
          "uint32"
        ]
      },
      {
        "name": "userInt",
        "type": {
          "vector": {
            "items": "int32"
          }
        }
      },
      {
        "name": "userFloat",
        "type": {
          "vector": {
            "items": "float32"
          }
        }
      }
    ]
  },
  "ImageInt16": {
    "name": "ImageInt16",
    "type": {
      "name": "Mrd.Image",
      "typeArguments": [
        "int16"
      ]
    }
  },
  "ImageInt32": {
    "name": "ImageInt32",
    "type": {
      "name": "Mrd.Image",
      "typeArguments": [
        "int32"
      ]
    }
  },
  "ImageMeta": {
    "name": "ImageMeta",
    "type": {
      "map": {
        "keys": "string",
        "values": {
          "vector": {
            "items": "Mrd.ImageMetaValue"
          }
        }
      }
    }
  },
  "ImageMetaValue": {
    "name": "ImageMetaValue",
    "type": [
      {
        "tag": "string",
        "type": "string"
      },
      {
        "tag": "int64",
        "type": "int64"
      },
      {
        "tag": "float64",
        "type": "float64"
      }
    ]
  },
  "ImageType": {
    "name": "ImageType",
    "values": [
      {
        "symbol": "magnitude",
        "value": 1
      },
      {
        "symbol": "phase",
        "value": 2
      },
      {
        "symbol": "real",
        "value": 3
      },
      {
        "symbol": "imag",
        "value": 4
      },
      {
        "symbol": "complex",
        "value": 5
      }
    ]
  },
  "ImageUint16": {
    "name": "ImageUint16",
    "type": {
      "name": "Mrd.Image",
      "typeArguments": [
        "uint16"
      ]
    }
  },
  "ImageUint32": {
    "name": "ImageUint32",
    "type": {
      "name": "Mrd.Image",
      "typeArguments": [
        "uint32"
      ]
    }
  },
  "InterleavingDimension": {
    "name": "InterleavingDimension",
    "values": [
      {
        "symbol": "phase",
        "value": 0
      },
      {
        "symbol": "repetition",
        "value": 1
      },
      {
        "symbol": "contrast",
        "value": 2
      },
      {
        "symbol": "average",
        "value": 3
      },
      {
        "symbol": "other",
        "value": 4
      }
    ]
  },
  "LimitType": {
    "name": "LimitType",
    "fields": [
      {
        "name": "minimum",
        "type": "uint32"
      },
      {
        "name": "maximum",
        "type": "uint32"
      },
      {
        "name": "center",
        "type": "uint32"
      }
    ]
  },
  "MatrixSizeType": {
    "name": "MatrixSizeType",
    "fields": [
      {
        "name": "x",
        "type": "uint32"
      },
      {
        "name": "y",
        "type": "uint32"
      },
      {
        "name": "z",
        "type": "uint32"
      }
    ]
  },
  "MeasurementDependencyType": {
    "name": "MeasurementDependencyType",
    "fields": [
      {
        "name": "dependencyType",
        "type": "string"
      },
      {
        "name": "measurementID",
        "type": "string"
      }
    ]
  },
  "MeasurementInformationType": {
    "name": "MeasurementInformationType",
    "fields": [
      {
        "name": "measurementID",
        "type": [
          null,
          "string"
        ]
      },
      {
        "name": "seriesDate",
        "type": [
          null,
          "date"
        ]
      },
      {
        "name": "seriesTime",
        "type": [
          null,
          "time"
        ]
      },
      {
        "name": "patientPosition",
        "type": "Mrd.PatientPosition"
      },
      {
        "name": "relativeTablePosition",
        "type": [
          null,
          "Mrd.ThreeDimensionalFloat"
        ]
      },
      {
        "name": "initialSeriesNumber",
        "type": [
          null,
          "int64"
        ]
      },
      {
        "name": "protocolName",
        "type": [
          null,
          "string"
        ]
      },
      {
        "name": "sequenceName",
        "type": [
          null,
          "string"
        ]
      },
      {
        "name": "seriesDescription",
        "type": [
          null,
          "string"
        ]
      },
      {
        "name": "measurementDependency",
        "type": {
          "vector": {
            "items": "Mrd.MeasurementDependencyType"
          }
        }
      },
      {
        "name": "seriesInstanceUIDRoot",
        "type": [
          null,
          "string"
        ]
      },
      {
        "name": "frameOfReferenceUID",
        "type": [
          null,
          "string"
        ]
      },
      {
        "name": "referencedImageSequence",
        "type": [
          null,
          "Mrd.ReferencedImageSequenceType"
        ]
      }
    ]
  },
  "MultibandSpacingType": {
    "name": "MultibandSpacingType",
    "fields": [
      {
        "name": "dZ",
        "type": {
          "vector": {
            "items": "float32"
          }
        }
      }
    ]
  },
  "MultibandType": {
    "name": "MultibandType",
    "fields": [
      {
        "name": "spacing",
        "type": {
          "vector": {
            "items": "Mrd.MultibandSpacingType"
          }
        }
      },
      {
        "name": "deltaKz",
        "type": "float32"
      },
      {
        "name": "multibandFactor",
        "type": "uint32"
      },
      {
        "name": "calibration",
        "type": "Mrd.Calibration"
      },
      {
        "name": "calibrationEncoding",
        "type": "uint64"
      }
    ]
  },
  "ParallelImagingType": {
    "name": "ParallelImagingType",
    "fields": [
      {
        "name": "accelerationFactor",
        "type": "Mrd.AccelerationFactorType"
      },
      {
        "name": "calibrationMode",
        "type": [
          null,
          "Mrd.CalibrationMode"
        ]
      },
      {
        "name": "interleavingDimension",
        "type": [
          null,
          "Mrd.InterleavingDimension"
        ]
      },
      {
        "name": "multiband",
        "type": [
          null,
          "Mrd.MultibandType"
        ]
      }
    ]
  },
  "PatientGender": {
    "name": "PatientGender",
    "values": [
      {
        "symbol": "m",
        "value": 0
      },
      {
        "symbol": "f",
        "value": 1
      },
      {
        "symbol": "o",
        "value": 2
      }
    ]
  },
  "PatientPosition": {
    "name": "PatientPosition",
    "values": [
      {
        "symbol": "hFP",
        "value": 0
      },
      {
        "symbol": "hFS",
        "value": 1
      },
      {
        "symbol": "hFDR",
        "value": 2
      },
      {
        "symbol": "hFDL",
        "value": 3
      },
      {
        "symbol": "fFP",
        "value": 4
      },
      {
        "symbol": "fFS",
        "value": 5
      },
      {
        "symbol": "fFDR",
        "value": 6
      },
      {
        "symbol": "fFDL",
        "value": 7
      }
    ]
  },
  "PulseqADCEvent": {
    "name": "PulseqADCEvent",
    "fields": [
      {
        "name": "id",
        "type": "int32"
      },
      {
        "name": "num",
        "type": "uint64"
      },
      {
        "name": "dwell",
        "type": "float32"
      },
      {
        "name": "delay",
        "type": "uint64"
      },
      {
        "name": "freqPPM",
        "type": "float64"
      },
      {
        "name": "phasePPM",
        "type": "float64"
      },
      {
        "name": "freq",
        "type": "float64"
      },
      {
        "name": "phase",
        "type": "float64"
      },
      {
        "name": "phaseShapeId",
        "type": "int32"
      }
    ]
  },
  "PulseqArbitraryGradient": {
    "name": "PulseqArbitraryGradient",
    "fields": [
      {
        "name": "id",
        "type": "int32"
      },
      {
        "name": "amp",
        "type": "float64"
      },
      {
        "name": "first",
        "type": "float64"
      },
      {
        "name": "last",
        "type": "float64"
      },
      {
        "name": "shapeId",
        "type": "int32"
      },
      {
        "name": "timeId",
        "type": "int32"
      },
      {
        "name": "delay",
        "type": "uint64"
      }
    ]
  },
  "PulseqBlock": {
    "name": "PulseqBlock",
    "fields": [
      {
        "name": "id",
        "type": "int32"
      },
      {
        "name": "duration",
        "type": "uint64"
      },
      {
        "name": "rf",
        "type": "int32"
      },
      {
        "name": "gx",
        "type": "int32"
      },
      {
        "name": "gy",
        "type": "int32"
      },
      {
        "name": "gz",
        "type": "int32"
      },
      {
        "name": "adc",
        "type": "int32"
      },
      {
        "name": "ext",
        "type": "int32"
      }
    ]
  },
  "PulseqDefinitions": {
    "name": "PulseqDefinitions",
    "fields": [
      {
        "name": "gradientRasterTime",
        "type": "float64"
      },
      {
        "name": "radiofrequencyRasterTime",
        "type": "float64"
      },
      {
        "name": "adcRasterTime",
        "type": "float64"
      },
      {
        "name": "blockDurationRaster",
        "type": "float64"
      },
      {
        "name": "name",
        "type": [
          null,
          "string"
        ]
      },
      {
        "name": "fov",
        "type": [
          null,
          "Mrd.ThreeDimensionalFloat"
        ]
      },
      {
        "name": "totalDuration",
        "type": [
          null,
          "float64"
        ]
      },
      {
        "name": "custom",
        "type": {
          "map": {
            "keys": "string",
            "values": "string"
          }
        }
      }
    ]
  },
  "PulseqRFEvent": {
    "name": "PulseqRFEvent",
    "fields": [
      {
        "name": "id",
        "type": "int32"
      },
      {
        "name": "amp",
        "type": "float64"
      },
      {
        "name": "magId",
        "type": "int32"
      },
      {
        "name": "phaseId",
        "type": "int32"
      },
      {
        "name": "timeId",
        "type": "int32"
      },
      {
        "name": "center",
        "type": "float64"
      },
      {
        "name": "delay",
        "type": "uint64"
      },
      {
        "name": "freqPPM",
        "type": "float64"
      },
      {
        "name": "phasePPM",
        "type": "float64"
      },
      {
        "name": "freqOffset",
        "type": "float64"
      },
      {
        "name": "phaseOffset",
        "type": "float64"
      },
      {
        "name": "use",
        "type": "Mrd.RFPulseUse"
      }
    ]
  },
  "PulseqShape": {
    "name": "PulseqShape",
    "fields": [
      {
        "name": "id",
        "type": "int32"
      },
      {
        "name": "numSamples",
        "type": "uint64"
      },
      {
        "name": "data",
        "type": {
          "array": {
            "items": "float64",
            "dimensions": 1
          }
        }
      }
    ]
  },
  "PulseqTrapezoidalGradient": {
    "name": "PulseqTrapezoidalGradient",
    "fields": [
      {
        "name": "id",
        "type": "int32"
      },
      {
        "name": "amp",
        "type": "float64"
      },
      {
        "name": "rise",
        "type": "uint64"
      },
      {
        "name": "flat",
        "type": "uint64"
      },
      {
        "name": "fall",
        "type": "uint64"
      },
      {
        "name": "delay",
        "type": "uint64"
      }
    ]
  },
  "RFPulseUse": {
    "name": "RFPulseUse",
    "values": [
      {
        "symbol": "undefined",
        "value": 0
      },
      {
        "symbol": "excitation",
        "value": 1
      },
      {
        "symbol": "refocusing",
        "value": 2
      },
      {
        "symbol": "inversion",
        "value": 3
      },
      {
        "symbol": "saturation",
        "value": 4
      },
      {
        "symbol": "preparation",
        "value": 5
      },
      {
        "symbol": "other",
        "value": 6
      }
    ]
  },
  "ReconAssembly": {
    "name": "ReconAssembly",
    "fields": [
      {
        "name": "data",
        "type": "Mrd.ReconBuffer"
      },
      {
        "name": "ref",
        "type": [
          null,
          "Mrd.ReconBuffer"
        ]
      }
    ]
  },
  "ReconBuffer": {
    "name": "ReconBuffer",
    "fields": [
      {
        "name": "data",
        "type": {
          "array": {
            "items": "complexfloat32",
            "dimensions": [
              {
                "name": "loc"
              },
              {
                "name": "s"
              },
              {
                "name": "n"
              },
              {
                "name": "chan"
              },
              {
                "name": "e2"
              },
              {
                "name": "e1"
              },
              {
                "name": "e0"
              }
            ]
          }
        }
      },
      {
        "name": "trajectory",
        "type": {
          "array": {
            "items": "float32",
            "dimensions": [
              {
                "name": "loc"
              },
              {
                "name": "s"
              },
              {
                "name": "n"
              },
              {
                "name": "e2"
              },
              {
                "name": "e1"
              },
              {
                "name": "basis"
              },
              {
                "name": "samples"
              }
            ]
          }
        }
      },
      {
        "name": "density",
        "type": [
          null,
          {
            "array": {
              "items": "float32",
              "dimensions": [
                {
                  "name": "loc"
                },
                {
                  "name": "s"
                },
                {
                  "name": "n"
                },
                {
                  "name": "e2"
                },
                {
                  "name": "e1"
                },
                {
                  "name": "e0"
                }
              ]
            }
          }
        ]
      },
      {
        "name": "headers",
        "type": {
          "array": {
            "items": "Mrd.AcquisitionHeader",
            "dimensions": [
              {
                "name": "loc"
              },
              {
                "name": "s"
              },
              {
                "name": "n"
              },
              {
                "name": "e2"
              },
              {
                "name": "e1"
              }
            ]
          }
        }
      },
      {
        "name": "sampling",
        "type": "Mrd.SamplingDescription"
      }
    ]
  },
  "ReconData": {
    "name": "ReconData",
    "fields": [
      {
        "name": "buffers",
        "type": {
          "vector": {
            "items": "Mrd.ReconAssembly"
          }
        }
      }
    ]
  },
  "ReferencedImageSequenceType": {
    "name": "ReferencedImageSequenceType",
    "fields": [
      {
        "name": "referencedSOPInstanceUID",
        "type": {
          "vector": {
            "items": "string"
          }
        }
      }
    ]
  },
  "SamplingDescription": {
    "name": "SamplingDescription",
    "fields": [
      {
        "name": "encodedFOV",
        "type": "Mrd.FieldOfViewMm"
      },
      {
        "name": "reconFOV",
        "type": "Mrd.FieldOfViewMm"
      },
      {
        "name": "encodedMatrix",
        "type": "Mrd.MatrixSizeType"
      },
      {
        "name": "reconMatrix",
        "type": "Mrd.MatrixSizeType"
      },
      {
        "name": "samplingLimits",
        "type": "Mrd.SamplingLimits"
      }
    ]
  },
  "SamplingLimits": {
    "name": "SamplingLimits",
    "fields": [
      {
        "name": "kspaceEncodingStep0",
        "type": "Mrd.LimitType"
      },
      {
        "name": "kspaceEncodingStep1",
        "type": "Mrd.LimitType"
      },
      {
        "name": "kspaceEncodingStep2",
        "type": "Mrd.LimitType"
      }
    ]
  },
  "SequenceParametersType": {
    "name": "SequenceParametersType",
    "fields": [
      {
        "name": "tR",
        "type": {
          "vector": {
            "items": "float32"
          }
        }
      },
      {
        "name": "tE",
        "type": {
          "vector": {
            "items": "float32"
          }
        }
      },
      {
        "name": "tI",
        "type": {
          "vector": {
            "items": "float32"
          }
        }
      },
      {
        "name": "flipAngleDeg",
        "type": {
          "vector": {
            "items": "float32"
          }
        }
      },
      {
        "name": "sequenceType",
        "type": [
          null,
          "string"
        ]
      },
      {
        "name": "echoSpacing",
        "type": {
          "vector": {
            "items": "float32"
          }
        }
      },
      {
        "name": "diffusionDimension",
        "type": [
          null,
          "Mrd.DiffusionDimension"
        ]
      },
      {
        "name": "diffusion",
        "type": {
          "vector": {
            "items": "Mrd.DiffusionType"
          }
        }
      },
      {
        "name": "diffusionScheme",
        "type": [
          null,
          "string"
        ]
      }
    ]
  },
  "StreamItem": {
    "name": "StreamItem",
    "type": [
      {
        "tag": "acquisition",
        "explicitTag": true,
        "type": "Mrd.Acquisition"
      },
      {
        "tag": "acquisitionPrototype",
        "explicitTag": true,
        "type": "Mrd.AcquisitionPrototype"
      },
      {
        "tag": "waveformUint32",
        "explicitTag": true,
        "type": "Mrd.WaveformUint32"
      },
      {
        "tag": "imageUint16",
        "explicitTag": true,
        "type": "Mrd.ImageUint16"
      },
      {
        "tag": "imageInt16",
        "explicitTag": true,
        "type": "Mrd.ImageInt16"
      },
      {
        "tag": "imageUint32",
        "explicitTag": true,
        "type": "Mrd.ImageUint32"
      },
      {
        "tag": "imageInt32",
        "explicitTag": true,
        "type": "Mrd.ImageInt32"
      },
      {
        "tag": "imageFloat",
        "explicitTag": true,
        "type": "Mrd.ImageFloat"
      },
      {
        "tag": "imageDouble",
        "explicitTag": true,
        "type": "Mrd.ImageDouble"
      },
      {
        "tag": "imageComplexFloat",
        "explicitTag": true,
        "type": "Mrd.ImageComplexFloat"
      },
      {
        "tag": "imageComplexDouble",
        "explicitTag": true,
        "type": "Mrd.ImageComplexDouble"
      },
      {
        "tag": "acquisitionBucket",
        "explicitTag": true,
        "type": "Mrd.AcquisitionBucket"
      },
      {
        "tag": "reconData",
        "explicitTag": true,
        "type": "Mrd.ReconData"
      },
      {
        "tag": "arrayComplexFloat",
        "explicitTag": true,
        "type": "Mrd.ArrayComplexFloat"
      },
      {
        "tag": "imageArray",
        "explicitTag": true,
        "type": "Mrd.ImageArray"
      },
      {
        "tag": "pulseqDefinitions",
        "explicitTag": true,
        "type": "Mrd.PulseqDefinitions"
      },
      {
        "tag": "pulseqBlocks",
        "explicitTag": true,
        "type": {
          "vector": {
            "items": "Mrd.PulseqBlock"
          }
        }
      },
      {
        "tag": "pulseqRfEvent",
        "explicitTag": true,
        "type": "Mrd.PulseqRFEvent"
      },
      {
        "tag": "pulseqArbitraryGradient",
        "explicitTag": true,
        "type": "Mrd.PulseqArbitraryGradient"
      },
      {
        "tag": "pulseqTrapezoidalGradient",
        "explicitTag": true,
        "type": "Mrd.PulseqTrapezoidalGradient"
      },
      {
        "tag": "pulseqAdcEvent",
        "explicitTag": true,
        "type": "Mrd.PulseqADCEvent"
      },
      {
        "tag": "pulseqShape",
        "explicitTag": true,
        "type": "Mrd.PulseqShape"
      }
    ]
  },
  "StudyInformationType": {
    "name": "StudyInformationType",
    "fields": [
      {
        "name": "studyDate",
        "type": [
          null,
          "date"
        ]
      },
      {
        "name": "studyTime",
        "type": [
          null,
          "time"
        ]
      },
      {
        "name": "studyID",
        "type": [
          null,
          "string"
        ]
      },
      {
        "name": "accessionNumber",
        "type": [
          null,
          "int64"
        ]
      },
      {
        "name": "referringPhysicianName",
        "type": [
          null,
          "string"
        ]
      },
      {
        "name": "studyDescription",
        "type": [
          null,
          "string"
        ]
      },
      {
        "name": "studyInstanceUID",
        "type": [
          null,
          "string"
        ]
      },
      {
        "name": "bodyPartExamined",
        "type": [
          null,
          "string"
        ]
      }
    ]
  },
  "SubjectInformationType": {
    "name": "SubjectInformationType",
    "fields": [
      {
        "name": "patientName",
        "type": [
          null,
          "string"
        ]
      },
      {
        "name": "patientWeightKg",
        "type": [
          null,
          "float32"
        ]
      },
      {
        "name": "patientHeightM",
        "type": [
          null,
          "float32"
        ]
      },
      {
        "name": "patientID",
        "type": [
          null,
          "string"
        ]
      },
      {
        "name": "patientBirthdate",
        "type": [
          null,
          "date"
        ]
      },
      {
        "name": "patientGender",
        "type": [
          null,
          "Mrd.PatientGender"
        ]
      }
    ]
  },
  "ThreeDimensionalFloat": {
    "name": "ThreeDimensionalFloat",
    "fields": [
      {
        "name": "x",
        "type": "float32"
      },
      {
        "name": "y",
        "type": "float32"
      },
      {
        "name": "z",
        "type": "float32"
      }
    ]
  },
  "Trajectory": {
    "name": "Trajectory",
    "values": [
      {
        "symbol": "cartesian",
        "value": 0
      },
      {
        "symbol": "epi",
        "value": 1
      },
      {
        "symbol": "radial",
        "value": 2
      },
      {
        "symbol": "goldenangle",
        "value": 3
      },
      {
        "symbol": "spiral",
        "value": 4
      },
      {
        "symbol": "other",
        "value": 5
      }
    ]
  },
  "TrajectoryData": {
    "name": "TrajectoryData",
    "type": {
      "array": {
        "items": "float32",
        "dimensions": [
          {
            "name": "basis"
          },
          {
            "name": "samples"
          }
        ]
      }
    }
  },
  "TrajectoryDescriptionType": {
    "name": "TrajectoryDescriptionType",
    "fields": [
      {
        "name": "identifier",
        "type": "string"
      },
      {
        "name": "userParameterLong",
        "type": {
          "vector": {
            "items": "Mrd.UserParameterLongType"
          }
        }
      },
      {
        "name": "userParameterDouble",
        "type": {
          "vector": {
            "items": "Mrd.UserParameterDoubleType"
          }
        }
      },
      {
        "name": "userParameterString",
        "type": {
          "vector": {
            "items": "Mrd.UserParameterStringType"
          }
        }
      },
      {
        "name": "comment",
        "type": [
          null,
          "string"
        ]
      }
    ]
  },
  "UserParameterBase64Type": {
    "name": "UserParameterBase64Type",
    "fields": [
      {
        "name": "name",
        "type": "string"
      },
      {
        "name": "value",
        "type": "string"
      }
    ]
  },
  "UserParameterDoubleType": {
    "name": "UserParameterDoubleType",
    "fields": [
      {
        "name": "name",
        "type": "string"
      },
      {
        "name": "value",
        "type": "float64"
      }
    ]
  },
  "UserParameterLongType": {
    "name": "UserParameterLongType",
    "fields": [
      {
        "name": "name",
        "type": "string"
      },
      {
        "name": "value",
        "type": "int64"
      }
    ]
  },
  "UserParameterStringType": {
    "name": "UserParameterStringType",
    "fields": [
      {
        "name": "name",
        "type": "string"
      },
      {
        "name": "value",
        "type": "string"
      }
    ]
  },
  "UserParametersType": {
    "name": "UserParametersType",
    "fields": [
      {
        "name": "userParameterLong",
        "type": {
          "vector": {
            "items": "Mrd.UserParameterLongType"
          }
        }
      },
      {
        "name": "userParameterDouble",
        "type": {
          "vector": {
            "items": "Mrd.UserParameterDoubleType"
          }
        }
      },
      {
        "name": "userParameterString",
        "type": {
          "vector": {
            "items": "Mrd.UserParameterStringType"
          }
        }
      },
      {
        "name": "userParameterBase64",
        "type": {
          "vector": {
            "items": "Mrd.UserParameterBase64Type"
          }
        }
      }
    ]
  },
  "Waveform": {
    "name": "Waveform",
    "typeParameters": [
      "T"
    ],
    "fields": [
      {
        "name": "flags",
        "type": "uint64"
      },
      {
        "name": "measurementUid",
        "type": "uint32"
      },
      {
        "name": "scanCounter",
        "type": "uint32"
      },
      {
        "name": "timeStampNs",
        "type": "uint64"
      },
      {
        "name": "sampleTimeNs",
        "type": "uint64"
      },
      {
        "name": "waveformId",
        "type": "uint32"
      },
      {
        "name": "data",
        "type": {
          "name": "Mrd.WaveformSamples",
          "typeArguments": [
            "T"
          ]
        }
      }
    ]
  },
  "WaveformInformationType": {
    "name": "WaveformInformationType",
    "fields": [
      {
        "name": "waveformName",
        "type": "string"
      },
      {
        "name": "waveformType",
        "type": "Mrd.WaveformType"
      },
      {
        "name": "userParameters",
        "type": "Mrd.UserParametersType"
      }
    ]
  },
  "WaveformSamples": {
    "name": "WaveformSamples",
    "typeParameters": [
      "T"
    ],
    "type": {
      "array": {
        "items": "T",
        "dimensions": [
          {
            "name": "channels"
          },
          {
            "name": "samples"
          }
        ]
      }
    }
  },
  "WaveformType": {
    "name": "WaveformType",
    "values": [
      {
        "symbol": "ecg",
        "value": 0
      },
      {
        "symbol": "pulse",
        "value": 1
      },
      {
        "symbol": "respiratory",
        "value": 2
      },
      {
        "symbol": "trigger",
        "value": 3
      },
      {
        "symbol": "gradientwaveform",
        "value": 4
      },
      {
        "symbol": "other",
        "value": 5
      }
    ]
  },
  "WaveformUint32": {
    "name": "WaveformUint32",
    "type": {
      "name": "Mrd.Waveform",
      "typeArguments": [
        "uint32"
      ]
    }
  },
  "NoiseCovariance": {
    "name": "NoiseCovariance",
    "fields": [
      {
        "name": "coilLabels",
        "type": {
          "vector": {
            "items": "Mrd.CoilLabelType"
          }
        }
      },
      {
        "name": "receiverNoiseBandwidth",
        "type": "float32"
      },
      {
        "name": "noiseDwellTimeNs",
        "type": "uint64"
      },
      {
        "name": "sampleCount",
        "type": "size"
      },
      {
        "name": "matrix",
        "type": {
          "array": {
            "items": "complexfloat32",
            "dimensions": 2
          }
        }
      }
    ]
  }
};

// src/integrations/mrd/shared.ts
var fail = (code) => {
  throw new MrdError(code);
};
var bound = (n, def, max) => {
  n ??= def;
  return Number.isSafeInteger(n) && n > 0 && n <= max ? n : fail("input");
};
function limits(options) {
  if (!options || !["binary", "ndjson"].includes(options.format) || options.protocol !== void 0 && !["Mrd", "MrdNoiseCovariance"].includes(options.protocol))
    fail("input");
  return {
    maxRecordBytes: bound(options.maxRecordBytes, 16777216, 268435456),
    maxDecodedBytes: bound(options.maxDecodedBytes, 67108864, 268435456),
    maxSchemaBytes: bound(options.maxSchemaBytes, 1048576, 16777216),
    maxStringBytes: bound(options.maxStringBytes, 1048576, 16777216),
    maxValues: bound(options.maxValues, 1048576, 8388608),
    maxChunkBytes: bound(options.maxChunkBytes, 65536, 16777216),
    maxDimensions: bound(options.maxDimensions, 16, 32),
    maxDepth: bound(options.maxDepth, 64, 128)
  };
}
var definitions = mrdTypes;
var range = {
  int8: [-128n, 127n],
  uint8: [0n, 255n],
  int16: [-32768n, 32767n],
  uint16: [0n, 65535n],
  int32: [-2147483648n, 2147483647n],
  uint32: [0n, 4294967295n],
  int64: [-(1n << 63n), (1n << 63n) - 1n],
  uint64: [0n, (1n << 64n) - 1n],
  size: [0n, (1n << 64n) - 1n]
};
var numeric = {
  int8: { bytes: 1, components: 1, ctor: Int8Array },
  uint8: { bytes: 1, components: 1, ctor: Uint8Array },
  int16: { bytes: 2, components: 1, ctor: Int16Array },
  uint16: { bytes: 2, components: 1, ctor: Uint16Array },
  int32: { bytes: 4, components: 1, ctor: Int32Array },
  uint32: { bytes: 4, components: 1, ctor: Uint32Array },
  int64: { bytes: 8, components: 1, ctor: BigInt64Array },
  uint64: { bytes: 8, components: 1, ctor: BigUint64Array },
  float32: { bytes: 4, components: 1, ctor: Float32Array },
  float64: { bytes: 8, components: 1, ctor: Float64Array },
  complexfloat32: { bytes: 4, components: 2, ctor: Float32Array },
  complexfloat64: { bytes: 8, components: 2, ctor: Float64Array }
};
function substitute(t, env) {
  return typeof t === "string" && Object.hasOwn(env, t) ? env[t] : t;
}
function argumentsFor(d, args, env) {
  if (args.length !== (d.typeParameters?.length ?? 0)) return fail("schema");
  return Object.fromEntries(
    args.map((t, i) => [d.typeParameters[i], substitute(t, env)])
  );
}
var Budget = class {
  constructor(limits2) {
    this.limits = limits2;
  }
  limits;
  values = 0;
  bytes = 0;
  add(count, bytes = count * 16) {
    if (!Number.isSafeInteger(count) || count < 0 || !Number.isSafeInteger(bytes) || bytes < 0 || this.values + count > this.limits.maxValues || this.bytes + bytes > this.limits.maxDecodedBytes)
      fail("bounds");
    this.values += count;
    this.bytes += bytes;
  }
  depth(n) {
    if (n > this.limits.maxDepth) fail("bounds");
  }
  shape(shape) {
    if (shape.length > this.limits.maxDimensions || shape.some((v) => v < 0n || v > range.uint64[1]))
      fail("bounds");
    const n = shape.reduce((a, b) => a * b, 1n);
    if (n > BigInt(this.limits.maxValues)) fail("bounds");
    return Number(n);
  }
};
function arrayStorage(type, count, budget) {
  const d = numeric[type];
  budget.add(count, count * d.bytes * d.components);
  return new d.ctor(count * d.components);
}
var utf8 = (bytes) => {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      bytes
    );
  } catch {
    return fail("format");
  }
};

// src/integrations/mrd/binary.ts
var Cursor = class {
  constructor(source, options, signal) {
    this.source = source;
    this.options = options;
    this.signal = signal;
  }
  source;
  options;
  signal;
  buffer = new Uint8Array(0);
  at = 0;
  received = 0;
  captureBuffer = new Uint8Array(0);
  used = 0;
  eof = false;
  begin() {
    this.captureBuffer = new Uint8Array(0);
    this.used = 0;
  }
  reserve(n) {
    const required = this.used + n;
    if (!Number.isSafeInteger(required) || required > this.options.maxRecordBytes)
      fail("bounds");
    if (required <= this.captureBuffer.length) return;
    const capacity = Math.min(
      this.options.maxRecordBytes,
      Math.max(4096, required, this.captureBuffer.length * 2)
    );
    const grown = new Uint8Array(capacity);
    grown.set(this.captureBuffer.subarray(0, this.used));
    this.captureBuffer = grown;
  }
  capture(bytes) {
    this.reserve(bytes.length);
    this.captureBuffer.set(bytes, this.used);
    this.used += bytes.length;
  }
  bufferedByte() {
    this.reserve(1);
    const byte = this.buffer[this.at++];
    this.captureBuffer[this.used++] = byte;
    return byte;
  }
  release() {
    this.buffer = new Uint8Array(0);
    this.at = 0;
    this.captureBuffer = new Uint8Array(0);
    this.used = 0;
  }
  async fill() {
    if (this.signal.aborted) fail("aborted");
    if (this.at < this.buffer.length) return true;
    if (this.eof) return false;
    let input;
    try {
      input = await this.source.read(this.options.maxChunkBytes, this.signal);
    } catch {
      return fail(this.signal.aborted ? "aborted" : "io");
    }
    if (this.signal.aborted) fail("aborted");
    if (input === null) {
      this.eof = true;
      this.buffer = new Uint8Array(0);
      this.at = 0;
      return false;
    }
    if (!(input instanceof Uint8Array) || !input.length || input.length > this.options.maxChunkBytes || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer)
      fail("input");
    this.received += input.length;
    if (!Number.isSafeInteger(this.received)) fail("bounds");
    this.buffer = new Uint8Array(input);
    this.at = 0;
    return true;
  }
  async take(n) {
    if (!Number.isSafeInteger(n) || n < 0 || this.used + n > this.options.maxRecordBytes)
      fail("bounds");
    if (n === 0) return new Uint8Array(0);
    if (!await this.fill()) return fail("truncated");
    if (n <= this.buffer.length - this.at) {
      const v = this.buffer.subarray(this.at, this.at + n);
      this.at += n;
      this.capture(v);
      return v;
    }
    const out = new Uint8Array(n);
    let at = 0;
    while (at < n) {
      if (!await this.fill()) fail("truncated");
      const size = Math.min(n - at, this.buffer.length - this.at);
      out.set(this.buffer.subarray(this.at, this.at + size), at);
      this.at += size;
      at += size;
    }
    this.capture(out);
    return out;
  }
  async byte() {
    if (this.at === this.buffer.length && !await this.fill())
      return fail("truncated");
    return this.bufferedByte();
  }
  async unsigned() {
    let value = 0n;
    for (let i = 0; i < 10; i++) {
      if (this.at === this.buffer.length && !await this.fill())
        return fail("truncated");
      const b = this.bufferedByte();
      if (i === 9 && b > 1) fail("value");
      value |= BigInt(b & 127) << BigInt(i * 7);
      if (!(b & 128)) return value;
    }
    return fail("value");
  }
  async signed() {
    const n = await this.unsigned();
    return n >> 1n ^ -(n & 1n);
  }
  async string(max) {
    const n = await this.unsigned();
    if (n > BigInt(max)) fail("bounds");
    return utf8(await this.take(Number(n)));
  }
  end() {
    const out = new Uint8Array(this.used);
    out.set(this.captureBuffer.subarray(0, this.used));
    this.captureBuffer = new Uint8Array(0);
    this.used = 0;
    return out;
  }
  async line() {
    while (await this.fill()) {
      const end = this.buffer.indexOf(10, this.at), n = end < 0 ? this.buffer.length - this.at : end - this.at + 1;
      await this.take(n);
      if (end >= 0) return true;
    }
    if (this.used) fail("truncated");
    return false;
  }
  buffered() {
    return this.buffer.length - this.at;
  }
};
async function binaryValue(c, t, b, env = {}, depth = 0) {
  b.depth(depth);
  t = substitute(t, env);
  if (t === null) return null;
  if (typeof t === "string") {
    if (t.startsWith("Mrd."))
      return definitionValue(c, definitions[t.slice(4)], b, env, depth + 1);
    if (t === "string") {
      const s = await c.string(b.limits.maxStringBytes);
      b.add(1, s.length * 2);
      return s;
    }
    if (t === "bool") {
      const x = await c.byte();
      if (x > 1) fail("value");
      return !!x;
    }
    if (t === "date") return { daysSinceEpoch: await c.signed() };
    if (t === "datetime") return { nanosecondsSinceEpoch: await c.signed() };
    if (t === "time") {
      const n2 = await c.signed();
      if (n2 < 0n || n2 >= 86400000000000n) fail("value");
      return n2;
    }
    if (t === "float32" || t === "float64" || t === "complexfloat32" || t === "complexfloat64") {
      const n2 = t.includes("32") ? 4 : 8, complex = t.startsWith("complex"), bytes = await c.take(n2 * (complex ? 2 : 1)), v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const get = (at) => n2 === 4 ? v.getFloat32(at, true) : v.getFloat64(at, true);
      return complex ? [get(0), get(n2)] : get(0);
    }
    if (!Object.hasOwn(range, t)) return fail("schema");
    let n;
    if (t === "int8") {
      const byte = await c.byte();
      n = BigInt(byte > 127 ? byte - 256 : byte);
    } else
      n = t === "uint8" ? BigInt(await c.byte()) : t.startsWith("int") ? await c.signed() : await c.unsigned();
    if (n < range[t][0] || n > range[t][1]) fail("value");
    return t === "int64" || t === "uint64" || t === "size" ? n : Number(n);
  }
  if (Array.isArray(t)) {
    const cases = t, tag = await c.byte();
    if (tag >= cases.length) fail("value");
    if (cases.length === 2 && cases[0] === null)
      return tag === 0 ? null : binaryValue(c, cases[1], b, env, depth + 1);
    const item = cases[tag];
    if (!item || typeof item.tag !== "string") return fail("schema");
    return {
      kind: item.tag,
      value: await binaryValue(c, item.type, b, env, depth + 1)
    };
  }
  const r = t;
  if (r.name) {
    const d = definitions[r.name.slice(4)];
    if (!d) return fail("schema");
    return definitionValue(
      c,
      d,
      b,
      argumentsFor(d, r.typeArguments ?? [], env),
      depth + 1
    );
  }
  if (r.vector) {
    const n = r.vector.length === void 0 ? await c.unsigned() : BigInt(r.vector.length);
    if (n > BigInt(b.limits.maxValues)) fail("bounds");
    b.add(Number(n));
    const out = [];
    for (let i = 0; i < Number(n); i++)
      out.push(await binaryValue(c, r.vector.items, b, env, depth + 1));
    return out;
  }
  if (r.map) {
    const n = await c.unsigned();
    if (n > BigInt(b.limits.maxValues)) fail("bounds");
    b.add(Number(n), Number(n) * 48);
    const out = /* @__PURE__ */ new Map();
    for (let i = 0; i < Number(n); i++) {
      const key = await binaryValue(c, r.map.keys, b, env, depth + 1);
      if (out.has(key)) fail("value");
      out.set(key, await binaryValue(c, r.map.values, b, env, depth + 1));
    }
    return out;
  }
  if (r.array) {
    const a = r.array, dims = a.dimensions;
    let shape;
    if (Array.isArray(dims) && dims.every((d) => d.length !== void 0))
      shape = dims.map((d) => BigInt(d.length));
    else {
      const rank = dims === void 0 ? await c.unsigned() : BigInt(typeof dims === "number" ? dims : dims.length);
      if (rank > BigInt(b.limits.maxDimensions)) fail("bounds");
      shape = [];
      for (let i = 0; i < Number(rank); i++) shape.push(await c.unsigned());
    }
    const count = b.shape(shape), item = substitute(a.items, env);
    if (typeof item === "string" && Object.hasOwn(numeric, item)) {
      const type = item, d = numeric[type];
      if ((type.startsWith("float") || type.startsWith("complex")) && c.used + count * d.bytes * d.components > c.options.maxRecordBytes)
        fail("bounds");
      const data2 = arrayStorage(type, count, b);
      if (type.startsWith("float") || type.startsWith("complex")) {
        const bytes = await c.take(count * d.bytes * d.components);
        new Uint8Array(data2.buffer).set(bytes);
        if (new Uint8Array(new Uint16Array([1]).buffer)[0] !== 1) {
          const bytes2 = new Uint8Array(data2.buffer);
          for (let i = 0; i < bytes2.length; i += d.bytes)
            for (let j = 0; j < d.bytes / 2; j++) {
              const v = bytes2[i + j];
              bytes2[i + j] = bytes2[i + d.bytes - 1 - j];
              bytes2[i + d.bytes - 1 - j] = v;
            }
        }
      } else {
        for (let i = 0; i < count; i++) {
          const value = await binaryValue(c, type, b, env, depth + 1);
          if (data2 instanceof BigInt64Array || data2 instanceof BigUint64Array)
            data2[i] = value;
          else data2[i] = value;
        }
      }
      return { kind: "numeric", type, shape, data: data2, components: d.components };
    }
    b.add(count);
    const data = [];
    for (let i = 0; i < count; i++)
      data.push(await binaryValue(c, a.items, b, env, depth + 1));
    return { kind: "objects", shape, data };
  }
  return fail("schema");
}
async function definitionValue(c, d, b, env, depth) {
  if (!d) return fail("schema");
  b.depth(depth);
  if (d.fields) {
    b.add(d.fields.length, d.fields.length * 32);
    const out = /* @__PURE__ */ Object.create(null);
    for (const f of d.fields)
      out[f.name] = await binaryValue(c, f.type, b, env, depth + 1);
    return out;
  }
  if (d.values) return binaryValue(c, d.base ?? "int32", b, env, depth + 1);
  if (d.type !== void 0) return binaryValue(c, d.type, b, env, depth + 1);
  return fail("schema");
}

// src/files/binary.ts
var HealthImportError = class extends Error {
  constructor(code, offset = 0) {
    super(`Health file import failed: ${code} at ${offset}`);
    this.code = code;
    this.offset = offset;
    this.name = "HealthImportError";
  }
  code;
  offset;
};
function utf8Length(text) {
  let length = 0;
  for (const c of text) {
    const n = c.codePointAt(0);
    if (n >= 55296 && n <= 57343) throw new HealthImportError("format");
    length += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
  }
  return length;
}

// src/integrations/mrd/ndjson.ts
var NumberToken = class {
  constructor(text) {
    this.text = text;
  }
  text;
};
function parseLine(text, b) {
  let at = 0;
  const ws = () => {
    while (at < text.length && /[\x20\t\r\n]/.test(text[at])) at++;
  };
  function string() {
    const start = at++;
    let escaped = false;
    while (at < text.length) {
      const c = text[at++];
      if (!escaped && c === '"') {
        let value2;
        try {
          value2 = JSON.parse(text.slice(start, at));
          if (utf8Length(value2) > b.limits.maxStringBytes) fail("bounds");
        } catch (e) {
          if (e instanceof Error && e.name === "MrdError") throw e;
          return fail("format");
        }
        b.add(1, value2.length * 2);
        return value2;
      }
      if (c === "\\" && !escaped) escaped = true;
      else escaped = false;
    }
    return fail("truncated");
  }
  function value(depth) {
    b.depth(depth);
    b.add(1, 32);
    ws();
    const c = text[at];
    if (c === '"') return string();
    if (c === "{" || c === "[") {
      at++;
      const object2 = c === "{", out = object2 ? /* @__PURE__ */ Object.create(null) : [];
      ws();
      const end = object2 ? "}" : "]";
      if (text[at] === end) {
        at++;
        return out;
      }
      while (true) {
        if (object2) {
          if (text[at] !== '"') fail("format");
          const key = string();
          if (Object.hasOwn(out, key)) fail("format");
          ws();
          if (text[at++] !== ":") fail("format");
          out[key] = value(depth + 1);
        } else out.push(value(depth + 1));
        ws();
        const next = text[at++];
        if (next === end) return out;
        if (next !== ",") fail("format");
        ws();
      }
    }
    for (const [token, result2] of [
      ["true", true],
      ["false", false],
      ["null", null]
    ])
      if (text.startsWith(token, at)) {
        at += token.length;
        return result2;
      }
    const match = /^(?:-Infinity|Infinity|NaN|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(
      text.slice(at)
    );
    if (!match) return fail("format");
    at += match[0].length;
    return new NumberToken(match[0]);
  }
  const result = value(0);
  ws();
  if (at !== text.length) fail("format");
  return result;
}
function object(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) && !(value instanceof NumberToken) ? value : fail("value");
}
function int(value, type) {
  if (!(value instanceof NumberToken) || !/^-?(?:0|[1-9]\d*)$/.test(value.text) || value.text.replace("-", "").length > 20)
    fail("value");
  const n = BigInt(value.text), r = range[type];
  if (!r || n < r[0] || n > r[1]) fail("value");
  return n;
}
function float(value, type) {
  if (!(value instanceof NumberToken)) return fail("value");
  const n = Number(value.text);
  return type === "float32" ? Math.fround(n) : n;
}
function calendar(value) {
  if (typeof value !== "string") return fail("value");
  const m = /^(-?\d{4,})-(\d{2})-(\d{2})$/.exec(value);
  if (!m || m[1].replace("-", "").length > 10) fail("value");
  let y = BigInt(m[1]);
  const month = Number(m[2]), day = Number(m[3]), leap = y % 4n === 0n && (y % 100n !== 0n || y % 400n === 0n), days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (month < 1 || month > 12 || day < 1 || day > days[month - 1])
    fail("value");
  y -= month <= 2 ? 1n : 0n;
  const era = (y >= 0n ? y : y - 399n) / 400n, yoe = y - era * 400n, doy = BigInt(
    Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1
  );
  return {
    daysSinceEpoch: era * 146097n + yoe * 365n + yoe / 4n - yoe / 100n + doy - 719468n,
    lexical: value
  };
}
function time(value) {
  if (typeof value !== "string") return fail("value");
  const m = /^(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?$/.exec(value);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59 || Number(m[3]) > 59)
    fail("value");
  return BigInt(Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])) * 1000000000n + BigInt((m[4] ?? "").padEnd(9, "0"));
}
function schemaEqual(actual, expected) {
  if (typeof expected === "number")
    return actual instanceof NumberToken && actual.text === String(expected);
  if (expected === null || typeof expected !== "object")
    return actual === expected;
  if (Array.isArray(expected))
    return Array.isArray(actual) && actual.length === expected.length && expected.every((e2, i) => schemaEqual(actual[i], e2));
  if (!actual || typeof actual !== "object" || Array.isArray(actual) || actual instanceof NumberToken)
    return false;
  const a = actual, e = expected, keys = Object.keys(e);
  return Object.keys(a).length === keys.length && keys.every((k) => Object.hasOwn(a, k) && schemaEqual(a[k], e[k]));
}
function jsonValue(value, t, b, env = {}, depth = 0) {
  b.depth(depth);
  t = substitute(t, env);
  if (t === null) {
    if (value !== null) fail("value");
    return null;
  }
  if (typeof t === "string") {
    if (t.startsWith("Mrd."))
      return definitionValue2(value, definitions[t.slice(4)], b, env, depth + 1);
    if (t === "string") {
      if (typeof value !== "string") fail("value");
      return value;
    }
    if (t === "bool") {
      if (typeof value !== "boolean") fail("value");
      return value;
    }
    if (t === "date") return calendar(value);
    if (t === "time") return time(value);
    if (t === "float32" || t === "float64") return float(value, t);
    if (t.startsWith("complexfloat")) {
      if (!Array.isArray(value) || value.length !== 2) fail("value");
      const v = value;
      return [
        float(v[0], t.endsWith("32") ? "float32" : "float64"),
        float(v[1], t.endsWith("32") ? "float32" : "float64")
      ];
    }
    if (!Object.hasOwn(range, t)) return fail("schema");
    const n = int(value, t);
    return ["uint64", "int64", "size"].includes(t) ? n : Number(n);
  }
  if (Array.isArray(t)) {
    if (t.length === 2 && t[0] === null)
      return value === null ? null : jsonValue(value, t[1], b, env, depth + 1);
    const v = object(value), keys = Object.keys(v);
    if (keys.length !== 1) fail("value");
    const entry = t.find(
      (e) => e.tag === keys[0]
    );
    if (!entry) return fail("value");
    return {
      kind: entry.tag,
      value: jsonValue(v[keys[0]], entry.type, b, env, depth + 1)
    };
  }
  const r = t;
  if (r.name) {
    const d = definitions[r.name.slice(4)];
    if (!d) return fail("schema");
    return definitionValue2(
      value,
      d,
      b,
      argumentsFor(d, r.typeArguments ?? [], env),
      depth + 1
    );
  }
  if (r.vector) {
    if (!Array.isArray(value) || r.vector.length !== void 0 && value.length !== r.vector.length)
      fail("value");
    const a = value;
    b.add(a.length);
    return a.map((v) => jsonValue(v, r.vector.items, b, env, depth + 1));
  }
  if (r.map) {
    const v = object(value), keys = Object.keys(v);
    b.add(keys.length, keys.length * 48);
    return new Map(
      keys.map((k) => [k, jsonValue(v[k], r.map.values, b, env, depth + 1)])
    );
  }
  if (r.array) {
    const a = r.array, dims = a.dimensions;
    let shape, values;
    if (Array.isArray(dims) && dims.every((d) => d.length !== void 0)) {
      shape = dims.map((d) => BigInt(d.length));
      if (!Array.isArray(value)) fail("value");
      values = value;
    } else {
      const v = object(value);
      if (Object.keys(v).length !== 2 || !Object.hasOwn(v, "shape") || !Object.hasOwn(v, "data") || !Array.isArray(v.shape) || !Array.isArray(v.data))
        fail("value");
      const s = v.shape;
      if (s.length > b.limits.maxDimensions) fail("bounds");
      if (dims !== void 0 && s.length !== (typeof dims === "number" ? dims : dims.length))
        fail("value");
      shape = s.map((v2) => int(v2, "uint64"));
      values = v.data;
    }
    const count = b.shape(shape);
    if (values.length !== count) fail("value");
    const item = substitute(a.items, env);
    if (typeof item === "string" && Object.hasOwn(numeric, item)) {
      const type = item, d = numeric[type], data = arrayStorage(type, count, b);
      for (let i = 0; i < count; i++) {
        const v = jsonValue(values[i], item, b, env, depth + 1);
        if (d.components === 2) {
          const pair = v;
          data[i * 2] = pair[0];
          data[i * 2 + 1] = pair[1];
        } else if (data instanceof BigInt64Array || data instanceof BigUint64Array)
          data[i] = v;
        else data[i] = v;
      }
      return { kind: "numeric", type, shape, data, components: d.components };
    }
    b.add(count);
    return {
      kind: "objects",
      shape,
      data: values.map((v) => jsonValue(v, a.items, b, env, depth + 1))
    };
  }
  return fail("schema");
}
function definitionValue2(value, d, b, env, depth) {
  if (!d) return fail("schema");
  b.depth(depth);
  if (d.fields) {
    const v = object(value), allowed = new Set(d.fields.map((f) => f.name));
    if (Object.keys(v).some((k) => !allowed.has(k))) fail("schema");
    b.add(d.fields.length, d.fields.length * 32);
    const out = /* @__PURE__ */ Object.create(null);
    for (const f of d.fields) {
      let x = v[f.name];
      if (!Object.hasOwn(v, f.name)) {
        if (Array.isArray(f.type) && f.type[0] === null) x = null;
        else fail("schema");
      }
      out[f.name] = jsonValue(x, f.type, b, env, depth + 1);
    }
    return out;
  }
  if (d.values) {
    const type = d.base ?? "int32";
    if (d.base && Array.isArray(value)) {
      let flags = 0n;
      for (const v of value) {
        const entry = d.values.find((e) => e.symbol === v);
        if (!entry) fail("value");
        flags |= BigInt(entry.value);
      }
      return flags;
    }
    if (typeof value === "string") {
      const entry = d.values.find((e) => e.symbol === value);
      if (!entry) fail("value");
      return d.base === "uint64" ? BigInt(entry.value) : entry.value;
    }
    const n = int(value, type);
    return type === "uint64" || type === "int64" ? n : Number(n);
  }
  if (d.type !== void 0) return jsonValue(value, d.type, b, env, depth + 1);
  return fail("schema");
}

// src/integrations/mrd/stream.ts
function openMrd(source, options) {
  const lim = limits(options);
  if (!source || typeof source.read !== "function" || typeof source.close !== "function")
    fail("input");
  if (options.signal?.aborted) fail("aborted");
  const controller = new AbortController(), c = new Cursor(source, lim, controller.signal), protocol = options.protocol ?? "Mrd", schema = protocol === "Mrd" ? mrdProtocolSchema : mrdNoiseSchema;
  let closed = false, ended = false, reading = false, closing, records = 0;
  const abort = () => void close().catch(() => {
  });
  options.signal?.addEventListener("abort", abort, { once: true });
  function close() {
    if (closing) return closing;
    closed = true;
    controller.abort();
    c.release();
    options.signal?.removeEventListener("abort", abort);
    return closing = Promise.resolve().then(() => source.close()).catch(() => fail("io"));
  }
  const budget = () => new Budget(lim);
  async function line() {
    c.begin();
    if (!await c.line()) return null;
    return c.end();
  }
  const valueLine = (raw, b) => parseLine(utf8(raw), b);
  async function* iterate() {
    try {
      if (options.format === "binary") {
        c.begin();
        const prefix = await c.take(9);
        if (String.fromCharCode(...prefix.subarray(0, 5)) !== "yardl")
          fail("format");
        if (new DataView(prefix.buffer, prefix.byteOffset + 5, 4).getInt32(
          0,
          true
        ) !== 1)
          fail("version");
        const actual = await c.string(lim.maxSchemaBytes);
        if (actual !== schema) fail("schema");
        yield {
          kind: "schema",
          format: "binary",
          protocol,
          schema: actual,
          raw: c.end()
        };
        c.begin();
        if (protocol === "Mrd") {
          const data = await binaryValue(
            c,
            [null, "Mrd.Header"],
            budget()
          );
          yield { kind: "header", data, raw: c.end() };
          let block = 0n, index = 0n;
          while (true) {
            c.begin();
            if (block === 0n) block = await c.unsigned();
            if (block === 0n) break;
            const data2 = await binaryValue(
              c,
              "Mrd.StreamItem",
              budget()
            );
            block--;
            yield { kind: "data", index: index++, data: data2, raw: c.end() };
          }
        } else {
          const data = await binaryValue(
            c,
            "Mrd.NoiseCovariance",
            budget()
          );
          yield { kind: "noiseCovariance", data, raw: c.end() };
          c.begin();
        }
        if (c.buffered()) fail("format");
        const raw = c.end();
        ended = true;
        await close();
        yield { kind: "end", raw };
      } else {
        const raw = await line();
        if (!raw) return fail("truncated");
        if (raw.length > lim.maxSchemaBytes) fail("bounds");
        const v = object(valueLine(raw, budget())), yardl = object(v.yardl);
        if (Object.keys(v).length !== 1 || Object.keys(yardl).length !== 2)
          fail("schema");
        if (!schemaEqual(yardl.version, 1)) fail("version");
        if (!schemaEqual(yardl.schema, JSON.parse(schema))) fail("schema");
        yield { kind: "schema", format: "ndjson", protocol, schema, raw };
        const rawValue = await line();
        if (!rawValue) return fail("truncated");
        const b = budget(), container = object(valueLine(rawValue, b)), field = protocol === "Mrd" ? "header" : "noiseCovariance";
        if (Object.keys(container).length !== 1 || !Object.hasOwn(container, field))
          fail("schema");
        if (protocol === "Mrd") {
          const data = jsonValue(
            container.header,
            [null, "Mrd.Header"],
            b
          );
          yield { kind: "header", data, raw: rawValue };
          let index = 0n;
          while (true) {
            const raw2 = await line();
            if (!raw2) break;
            const b2 = budget(), v2 = object(valueLine(raw2, b2));
            if (Object.keys(v2).length !== 1 || !Object.hasOwn(v2, "data"))
              fail("schema");
            yield {
              kind: "data",
              index: index++,
              data: jsonValue(v2.data, "Mrd.StreamItem", b2),
              raw: raw2
            };
          }
        } else {
          yield {
            kind: "noiseCovariance",
            data: jsonValue(
              container.noiseCovariance,
              "Mrd.NoiseCovariance",
              b
            ),
            raw: rawValue
          };
          if (await line()) fail("format");
        }
        ended = true;
        await close();
        yield { kind: "end", raw: new Uint8Array(0) };
      }
    } catch (e) {
      if (e instanceof MrdError) throw e;
      throw new MrdError(options.signal?.aborted ? "aborted" : "io");
    } finally {
      await close();
    }
  }
  const iterator = iterate();
  const messages = {
    [Symbol.asyncIterator]() {
      return this;
    },
    async next() {
      if (reading) fail("busy");
      if (ended) return { done: true, value: void 0 };
      if (closed) fail(options.signal?.aborted ? "aborted" : "closed");
      reading = true;
      try {
        const r = await iterator.next();
        if (!r.done) {
          records++;
          if (r.value.kind === "end") await iterator.return(void 0);
        }
        return r;
      } finally {
        reading = false;
      }
    },
    async return() {
      ended = true;
      await close();
      await iterator.return(void 0);
      return { done: true, value: void 0 };
    }
  };
  return Object.freeze({
    messages,
    get closed() {
      return closed;
    },
    close,
    stats: () => Object.freeze({
      records,
      receivedBytes: c.received,
      bufferedBytes: c.buffered(),
      reading,
      closed
    })
  });
}
function mrdBlobSource(blob) {
  if (typeof Blob === "undefined" || !(blob instanceof Blob) || !Number.isSafeInteger(blob.size))
    return fail("input");
  let at = 0, closed = false;
  return {
    async read(max, signal) {
      if (!Number.isSafeInteger(max) || max <= 0) fail("input");
      if (signal?.aborted) fail("aborted");
      if (closed) fail("closed");
      if (at === blob.size) return null;
      const end = Math.min(blob.size, at + max), bytes = new Uint8Array(await blob.slice(at, end).arrayBuffer());
      if (signal?.aborted) fail("aborted");
      at = end;
      return bytes;
    },
    async close() {
      closed = true;
    }
  };
}

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/integrations/mrd/device.ts
function mrdDevice(options) {
  if (typeof options?.open !== "function" || options.transport !== void 0 && !["file", "tcp", "native"].includes(options.transport))
    throw new MrdError("input");
  let active;
  const connection = (context) => {
    if (context.signal.aborted) throw new MrdError("aborted");
    if (!context.session || context.session !== active)
      throw new MrdError("closed");
    return context.session;
  };
  const watch = (c, context) => {
    const abort = () => void c.close().catch(() => {
    });
    context.signal.addEventListener("abort", abort, { once: true });
    if (context.signal.aborted) abort();
    return () => context.signal.removeEventListener("abort", abort);
  };
  return Object.freeze({
    id: "mrd",
    transport: options.transport ?? "file",
    api: Object.freeze({ connection: () => active }),
    async setup(input, context) {
      if (active && !active.closed) throw new MrdError("busy");
      const c = await options.open(input, context.signal);
      if (context.signal.aborted) {
        await c.close();
        throw new MrdError("aborted");
      }
      active = c;
      return healthReady(c);
    },
    async disconnect(context) {
      await context.session?.close();
    },
    async getImaging(_request, context) {
      const c = connection(context), unwatch = watch(c, context);
      try {
        const result = await c.messages.next();
        if (result.done) throw new MrdError("closed");
        return healthReading(result.value);
      } finally {
        unwatch();
      }
    },
    streams: Object.freeze({
      async *imaging(_request, context) {
        const c = connection(context), unwatch = watch(c, context);
        try {
          while (true) {
            connection(context);
            const result = await c.messages.next();
            if (result.done) return;
            yield healthReading(result.value);
          }
        } finally {
          unwatch();
        }
      }
    })
  });
}
export {
  MrdError,
  mrdAcquisitionFlags,
  mrdBlobSource,
  mrdCalibration,
  mrdCalibrationMode,
  mrdDevice,
  mrdDiffusionDimension,
  mrdImageFlags,
  mrdImageType,
  mrdInterleavingDimension,
  mrdPatientGender,
  mrdPatientPosition,
  mrdRFPulseUse,
  mrdTrajectory,
  mrdWaveformType,
  openMrd
};
