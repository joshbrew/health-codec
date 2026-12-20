// src/integrations/bids/types.ts
var BidsError = class extends Error {
  constructor(code) {
    super(`BIDS ${code}`);
    this.code = code;
    this.name = "BidsError";
  }
  code;
};

// src/integrations/bids/path.ts
import { utf8Length } from "./binary.js";

// src/integrations/bids/runtime.ts
var bidsMetadataShapes = { "ACCELChannelCount": [{ "type": "integer", "minimum": 0 }], "AnchorCoordinates": [{ "type": "array", "minItems": 1, "maxItems": 3, "items": { "type": "number" } }], "AnchorElectrode": [{ "type": "string" }], "Acknowledgements": [{ "type": "string" }], "AcquisitionDuration": [{ "type": "number", "exclusiveMinimum": 0 }], "AcquisitionMode": [{ "type": "string" }], "AcquisitionVoxelSize": [{ "type": "array", "minItems": 3, "maxItems": 3, "items": { "type": "number", "exclusiveMinimum": 0 } }], "Anaesthesia": [{ "type": "string" }], "AnalyticalApproach": [{ "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] }], "AnatomicalImage": [{ "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] }], "AnatomicalLandmarkCoordinateSystem": [{ "type": "string", "enum": ["CTF", "ElektaNeuromag", "NeuromagElektaMEGIN", "4DBti", "KitYokogawa", "ChietiItab", "Other", "CapTrak", "EEGLAB", "EEGLAB-HJ", "ICBM452AirSpace", "ICBM452Warp5Space", "IXI549Space", "fsaverage", "fsaverageSym", "fsLR", "MNIColin27", "MNI152Lin", "MNI152NLin2009aSym", "MNI152NLin2009bSym", "MNI152NLin2009cSym", "MNI152NLin2009aAsym", "MNI152NLin2009bAsym", "MNI152NLin2009cAsym", "MNI152NLin6Sym", "MNI152NLin6Asym", "MNI305", "NIHPD", "OASIS30AntsOASISAnts", "OASIS30Atropos", "Talairach", "UNCInfant", "fsaverage3", "fsaverage4", "fsaverage5", "fsaverage6", "fsaveragesym", "UNCInfant0V21", "UNCInfant1V21", "UNCInfant2V21", "UNCInfant0V22", "UNCInfant1V22", "UNCInfant2V22", "UNCInfant0V23", "UNCInfant1V23", "UNCInfant2V23"] }], "AnatomicalLandmarkCoordinateSystemDescription": [{ "type": "string" }], "AnatomicalLandmarkCoordinateUnits": [{ "type": "string", "enum": ["m", "mm", "cm", "n/a"] }], "AnatomicalLandmarkCoordinates": [{ "type": "object", "additionalProperties": { "type": "array", "minItems": 3, "maxItems": 3, "items": { "type": "number" } } }, { "type": "object", "additionalProperties": { "type": "array", "minItems": 3, "maxItems": 3, "items": { "type": "number" } } }], "ANGACCELChannelCount": [{ "type": "integer", "minimum": 0 }], "ArterialSpinLabelingType": [{ "type": "string", "enum": ["CASL", "PCASL", "PASL"] }], "AssociatedEmptyRoom": [{ "anyOf": [{ "type": "array", "items": { "anyOf": [{ "type": "string" }, { "type": "string" }] } }, { "type": "string" }, { "type": "string" }] }], "Name": [{ "type": "string" }, { "type": "string" }, { "type": "string" }], "SampleSize": [{ "type": "number" }], "AttenuationCorrection": [{ "type": "string" }], "AttenuationCorrectionMethodReference": [{ "type": "string" }], "Authors": [{ "type": "array", "items": { "type": "string" } }], "AverageCalibrationError": [{ "type": "number" }], "B0FieldIdentifier": [{ "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] }], "B0FieldSource": [{ "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] }], "B0ShimmingTechnique": [{ "type": "string" }], "B1ShimmingTechnique": [{ "type": "string" }], "BIDSVersion": [{ "type": "string" }], "BackgroundSuppression": [{ "type": "boolean" }], "BackgroundSuppressionNumberPulses": [{ "type": "number", "minimum": 0 }], "BackgroundSuppressionPulseTime": [{ "type": "array", "items": { "type": "number", "minimum": 0 } }], "BasedOn": [{ "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] }], "BigDelta": [{ "anyOf": [{ "type": "number", "exclusiveMinimum": 0 }, { "type": "array", "items": { "type": "number", "exclusiveMinimum": 0 } }] }], "BloodDensity": [{ "type": "number" }], "BodyPart": [{ "type": "string" }], "BodyPartDetails": [{ "type": "string" }], "BodyPartDetailsOntology": [{ "type": "string" }], "BolusCutOffDelayTime": [{ "anyOf": [{ "type": "number", "minimum": 0 }, { "type": "array", "items": { "type": "number", "minimum": 0 } }] }], "BolusCutOffFlag": [{ "type": "boolean" }], "BolusCutOffTechnique": [{ "type": "string" }], "BrainLocation": [{ "type": "string" }], "CalibrationCount": [{ "type": "integer", "minimum": 0 }], "CalibrationPosition": [{ "type": "array", "items": { "type": "array", "minItems": 2, "maxItems": 2, "items": { "type": "number" } } }], "CalibrationType": [{ "type": "string" }], "CalibrationUnit": [{ "type": "string", "enum": ["pixel", "mm", "cm"] }], "CASLType": [{ "type": "string", "enum": ["single-coil", "double-coil"] }], "CapManufacturer": [{ "type": "string" }], "CapManufacturersModelName": [{ "type": "string" }], "CellType": [{ "type": "string" }], "ChemicalShiftOffset": [{ "type": "number" }], "ChemicalShiftReference": [{ "type": "number" }], "ChunkTransformationMatrix": [{ "anyOf": [{ "type": "array", "minItems": 3, "maxItems": 3, "items": { "type": "array", "minItems": 3, "maxItems": 3, "items": { "type": "number" } } }, { "type": "array", "minItems": 4, "maxItems": 4, "items": { "type": "array", "minItems": 4, "maxItems": 4, "items": { "type": "number" } } }] }], "ChunkTransformationMatrixAxis": [{ "type": "array", "minItems": 2, "maxItems": 3, "items": { "type": "string" } }], "Code": [{ "type": "string" }], "CodeValue": [{ "type": "string" }], "CodeMeaning": [{ "type": "string" }], "CodingSchemeDesignator": [{ "type": "string" }], "CodingSchemeVersion": [{ "type": "string" }], "CodeURL": [{ "type": "string" }], "CogAtlasID": [{ "type": "string" }], "CogPOID": [{ "type": "string" }], "CoilCombinationMethod": [{ "type": "string" }], "Columns": [{ "type": "array", "items": { "type": "string" } }], "Container": [{ "type": "object", "properties": { "Type": { "type": "string" }, "Tag": { "type": "string" }, "URI": { "type": "string" } } }], "ContainerTag": [{ "type": "string" }], "ContainerType": [{ "type": "string" }], "ContainerURI": [{ "type": "string" }], "ContinuousHeadLocalization": [{ "type": "boolean" }], "ContrastBolusIngredient": [{ "type": "string", "enum": ["IODINE", "GADOLINIUM", "CARBON DIOXIDE", "BARIUM", "XENON", "UNKNOWN", "NONE"] }], "CoordinateReportStrategy": [{ "type": "string", "enum": ["peak", "center_of_mass", "other"] }], "Curators": [{ "type": "array", "items": { "type": "string" } }], "DCOffsetCorrection": [{ "type": "string" }], "Database": [{ "type": "string" }], "Dataset": [{ "type": "string" }], "DatasetDOI": [{ "type": "string" }], "DatasetLinks": [{ "type": "object", "additionalProperties": { "type": "string" } }], "DatasetType": [{ "type": "string", "enum": ["raw", "derivative", "study"] }], "DecayCorrectionFactor": [{ "type": "array", "items": { "type": "number" } }], "DeidentificationMethod": [{ "type": "array", "items": { "type": "string" } }], "DeidentificationMethodCodeSequence": [{ "type": "array", "items": { "type": "object", "properties": { "CodeValue": { "type": "string" }, "CodeMeaning": { "type": "string" }, "CodingSchemeDesignator": { "type": "string" }, "CodingSchemeVersion": { "type": "string" } } } }], "DelayAfterTrigger": [{ "type": "number" }], "DelayTime": [{ "type": "number" }], "Delimiter": [{ "type": "string" }], "Density": [{ "anyOf": [{ "type": "string" }, { "type": "object", "additionalProperties": { "type": "string" } }] }], "Derivative": [{ "type": "boolean" }], "DerivedFrom": [{ "type": "string" }], "Description": [{ "type": "string" }, { "type": "string" }], "DetectorType": [{ "anyOf": [{ "type": "string" }, { "type": "string", "enum": ["mixed"] }] }], "Descriptors": [{ "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] }], "DeviceSerialNumber": [{ "type": "string" }], "DewarPosition": [{ "type": "string" }], "DigitizedHeadPoints": [{ "type": "boolean" }, { "type": "string" }], "DigitizedHeadPointsCoordinateSystem": [{ "type": "string", "enum": ["CTF", "ElektaNeuromag", "NeuromagElektaMEGIN", "4DBti", "KitYokogawa", "ChietiItab", "Other", "CapTrak", "EEGLAB", "EEGLAB-HJ", "ICBM452AirSpace", "ICBM452Warp5Space", "IXI549Space", "fsaverage", "fsaverageSym", "fsLR", "MNIColin27", "MNI152Lin", "MNI152NLin2009aSym", "MNI152NLin2009bSym", "MNI152NLin2009cSym", "MNI152NLin2009aAsym", "MNI152NLin2009bAsym", "MNI152NLin2009cAsym", "MNI152NLin6Sym", "MNI152NLin6Asym", "MNI305", "NIHPD", "OASIS30AntsOASISAnts", "OASIS30Atropos", "Talairach", "UNCInfant", "fsaverage3", "fsaverage4", "fsaverage5", "fsaverage6", "fsaveragesym", "UNCInfant0V21", "UNCInfant1V21", "UNCInfant2V21", "UNCInfant0V22", "UNCInfant1V22", "UNCInfant2V22", "UNCInfant0V23", "UNCInfant1V23", "UNCInfant2V23"] }], "DigitizedHeadPointsCoordinateSystemDescription": [{ "type": "string" }], "DigitizedHeadPointsCoordinateUnits": [{ "type": "string", "enum": ["m", "mm", "cm", "n/a"] }], "DigitizedLandmarks": [{ "type": "boolean" }], "DispersionConstant": [{ "type": "number" }], "DispersionCorrected": [{ "type": "boolean" }], "DOI": [{ "type": "string" }], "DoseCalibrationFactor": [{ "type": "number" }], "DwellTime": [{ "type": "number" }], "ECGChannelCount": [{ "type": "integer", "minimum": 0 }], "ECOGChannelCount": [{ "type": "integer", "minimum": 0 }], "EEGChannelCount": [{ "type": "integer", "minimum": 0 }], "EEGCoordinateSystem": [{ "type": "string", "enum": ["CTF", "ElektaNeuromag", "NeuromagElektaMEGIN", "4DBti", "KitYokogawa", "ChietiItab", "Other", "CapTrak", "EEGLAB", "EEGLAB-HJ", "ICBM452AirSpace", "ICBM452Warp5Space", "IXI549Space", "fsaverage", "fsaverageSym", "fsLR", "MNIColin27", "MNI152Lin", "MNI152NLin2009aSym", "MNI152NLin2009bSym", "MNI152NLin2009cSym", "MNI152NLin2009aAsym", "MNI152NLin2009bAsym", "MNI152NLin2009cAsym", "MNI152NLin6Sym", "MNI152NLin6Asym", "MNI305", "NIHPD", "OASIS30AntsOASISAnts", "OASIS30Atropos", "Talairach", "UNCInfant", "fsaverage3", "fsaverage4", "fsaverage5", "fsaverage6", "fsaveragesym", "UNCInfant0V21", "UNCInfant1V21", "UNCInfant2V21", "UNCInfant0V22", "UNCInfant1V22", "UNCInfant2V22", "UNCInfant0V23", "UNCInfant1V23", "UNCInfant2V23"] }], "EEGCoordinateSystemDescription": [{ "type": "string" }], "EEGCoordinateUnits": [{ "type": "string", "enum": ["m", "mm", "cm", "n/a"] }], "EEGGround": [{ "type": "string" }], "EEGPlacementScheme": [{ "type": "string" }], "EEGReference": [{ "type": "string" }], "ElectrodeMaterial": [{ "type": "string" }], "ElectrodeType": [{ "type": "string" }], "EMGChannelCount": [{ "type": "integer", "minimum": 0 }], "EMGCoordinateSystem": [{ "type": "string", "enum": ["Other"] }], "EMGCoordinateSystemDescription": [{ "type": "string" }], "EMGCoordinateUnits": [{ "type": "string", "enum": ["m", "mm", "cm", "percent", "n/a"] }], "EMGGround": [{ "type": "string" }], "EMGPlacementScheme": [{ "type": "string", "enum": ["ChannelSpecific", "Measured", "Other"] }], "EMGPlacementSchemeDescription": [{ "type": "string" }], "EMGReference": [{ "type": "string" }], "EOGChannelCount": [{ "type": "integer", "minimum": 0 }], "EchoAcquisition": [{ "type": "string" }], "EchoTime": [{ "anyOf": [{ "type": "number", "exclusiveMinimum": 0 }, { "type": "array", "items": { "type": "number", "exclusiveMinimum": 0 } }] }, { "type": "number", "exclusiveMinimum": 0 }], "EchoTime1": [{ "type": "number", "exclusiveMinimum": 0 }], "EchoTime2": [{ "type": "number", "exclusiveMinimum": 0 }], "EditCondition": [{ "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] }], "EditPulse": [{ "type": "object", "additionalProperties": { "type": "object", "properties": { "FrequencyOffset": { "anyOf": [{ "type": "number" }, { "type": "array", "items": { "type": "number" } }] }, "PulseDuration": { "type": "number" } } } }], "EditTarget": [{ "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] }], "EffectiveEchoSpacing": [{ "type": "number", "exclusiveMinimum": 0 }], "ElectricalStimulation": [{ "type": "boolean" }], "ElectricalStimulationParameters": [{ "type": "string" }], "ElectrodeManufacturer": [{ "type": "string" }], "ElectrodeManufacturersModelName": [{ "type": "string" }], "EncodingTechnique": [{ "type": "string" }], "EpochLength": [{ "type": "number", "minimum": 0 }], "EstimationAlgorithm": [{ "type": "string" }], "EstimationReference": [{ "type": "string" }], "EthicsApprovals": [{ "type": "array", "items": { "type": "string" } }], "EyeTrackerDistance": [{ "anyOf": [{ "type": "number" }, { "type": "array", "minItems": 3, "maxItems": 3, "items": { "type": "number" } }] }], "EyeTrackingMethod": [{ "type": "string" }], "FiducialsCoordinateSystem": [{ "type": "string", "enum": ["CTF", "ElektaNeuromag", "NeuromagElektaMEGIN", "4DBti", "KitYokogawa", "ChietiItab", "Other", "CapTrak", "EEGLAB", "EEGLAB-HJ", "ICBM452AirSpace", "ICBM452Warp5Space", "IXI549Space", "fsaverage", "fsaverageSym", "fsLR", "MNIColin27", "MNI152Lin", "MNI152NLin2009aSym", "MNI152NLin2009bSym", "MNI152NLin2009cSym", "MNI152NLin2009aAsym", "MNI152NLin2009bAsym", "MNI152NLin2009cAsym", "MNI152NLin6Sym", "MNI152NLin6Asym", "MNI305", "NIHPD", "OASIS30AntsOASISAnts", "OASIS30Atropos", "Talairach", "UNCInfant", "fsaverage3", "fsaverage4", "fsaverage5", "fsaverage6", "fsaveragesym", "UNCInfant0V21", "UNCInfant1V21", "UNCInfant2V21", "UNCInfant0V22", "UNCInfant1V22", "UNCInfant2V22", "UNCInfant0V23", "UNCInfant1V23", "UNCInfant2V23"] }], "FiducialsCoordinateSystemDescription": [{ "type": "string" }], "FiducialsCoordinateUnits": [{ "type": "string", "enum": ["m", "mm", "cm", "n/a"] }], "FiducialsCoordinates": [{ "type": "object", "additionalProperties": { "type": "array", "minItems": 3, "maxItems": 3, "items": { "type": "number" } } }], "FiducialsDescription": [{ "type": "string" }], "FlipAngle": [{ "anyOf": [{ "type": "number", "maximum": 360, "exclusiveMinimum": 0 }, { "type": "array", "items": { "type": "number", "maximum": 360, "exclusiveMinimum": 0 } }] }], "OnsetSource": [{ "type": "string" }], "Format": [{ "type": "string", "enum": ["string", "number", "integer", "boolean", "index", "label", "date", "datetime", "time", "unit", "uri", "rrid", "bids_uri", "dataset_relative", "file_relative", "participant_relative", "stimuli_relative", "hed_version"] }], "FrameAcquisitionDuration": [{ "type": "number", "exclusiveMinimum": 0 }], "FrameDuration": [{ "type": "array", "items": { "type": "number" } }], "FrameTimesStart": [{ "type": "array", "items": { "type": "number" } }], "FrequencyOffset": [{ "anyOf": [{ "type": "number" }, { "type": "array", "items": { "type": "number" } }] }], "Funding": [{ "type": "array", "items": { "type": "string" } }], "Gain": [{ "type": "number" }], "GeneratedBy": [{ "type": "array", "minItems": 1, "items": { "type": "object", "required": ["Name"], "properties": { "Name": { "type": "string" }, "Version": { "type": "string" }, "Description": { "type": "string" }, "CodeURL": { "type": "string" }, "Container": { "type": "object", "properties": { "Type": { "type": "string" }, "Tag": { "type": "string" }, "URI": { "type": "string" } } } } } }], "GeneticLevel": [{ "anyOf": [{ "type": "string", "enum": ["Genetic", "Genomic", "Epigenomic", "Transcriptomic", "Metabolomic", "Proteomic"] }, { "type": "array", "items": { "type": "string", "enum": ["Genetic", "Genomic", "Epigenomic", "Transcriptomic", "Metabolomic", "Proteomic"] } }] }], "Genetics": [{ "type": "object", "required": ["Dataset"], "properties": { "Dataset": { "type": "string" }, "Database": { "type": "string" }, "Descriptors": { "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] } } }], "GradientSetType": [{ "type": "string" }], "GYROChannelCount": [{ "type": "integer", "minimum": 0 }], "HED": [{ "anyOf": [{ "type": "string" }, { "type": "object", "additionalProperties": { "type": "string" } }] }], "HEDVersion": [{ "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] }], "Haematocrit": [{ "type": "number" }], "HardcopyDeviceSoftwareVersion": [{ "type": "string" }], "HardwareFilters": [{ "anyOf": [{ "type": "object", "additionalProperties": { "type": "object" } }, { "type": "string", "enum": ["n/a"] }] }], "HeadCircumference": [{ "type": "number", "exclusiveMinimum": 0 }], "HeadCoilCoordinateSystem": [{ "type": "string", "enum": ["CTF", "ElektaNeuromag", "NeuromagElektaMEGIN", "4DBti", "KitYokogawa", "ChietiItab", "Other", "CapTrak", "EEGLAB", "EEGLAB-HJ", "ICBM452AirSpace", "ICBM452Warp5Space", "IXI549Space", "fsaverage", "fsaverageSym", "fsLR", "MNIColin27", "MNI152Lin", "MNI152NLin2009aSym", "MNI152NLin2009bSym", "MNI152NLin2009cSym", "MNI152NLin2009aAsym", "MNI152NLin2009bAsym", "MNI152NLin2009cAsym", "MNI152NLin6Sym", "MNI152NLin6Asym", "MNI305", "NIHPD", "OASIS30AntsOASISAnts", "OASIS30Atropos", "Talairach", "UNCInfant", "fsaverage3", "fsaverage4", "fsaverage5", "fsaverage6", "fsaveragesym", "UNCInfant0V21", "UNCInfant1V21", "UNCInfant2V21", "UNCInfant0V22", "UNCInfant1V22", "UNCInfant2V22", "UNCInfant0V23", "UNCInfant1V23", "UNCInfant2V23"] }], "HeadCoilCoordinateSystemDescription": [{ "type": "string" }], "HeadCoilCoordinateUnits": [{ "type": "string", "enum": ["m", "mm", "cm", "n/a"] }], "HeadCoilCoordinates": [{ "type": "object", "additionalProperties": { "type": "array", "minItems": 3, "maxItems": 3, "items": { "type": "number" } } }], "HeadCoilFrequency": [{ "anyOf": [{ "type": "number" }, { "type": "array", "items": { "type": "number" } }] }], "HeadStabilization": [{ "type": "string" }], "HowToAcknowledge": [{ "type": "string" }], "ImageAcquisitionProtocol": [{ "type": "string" }], "ImageDecayCorrected": [{ "type": "boolean" }], "ImageDecayCorrectionTime": [{ "type": "number" }], "Immersion": [{ "type": "string" }], "InfusionRadioactivity": [{ "type": "number" }], "InfusionSpeed": [{ "type": "number" }], "InfusionSpeedUnits": [{ "type": "string" }], "InfusionStart": [{ "type": "number" }], "InjectedMass": [{ "anyOf": [{ "type": "number" }, { "type": "string", "enum": ["n/a"] }] }], "InjectedMassPerWeight": [{ "type": "number" }], "InjectedMassPerWeightUnits": [{ "type": "string" }], "InjectedMassUnits": [{ "anyOf": [{ "type": "string" }, { "type": "string", "enum": ["n/a"] }] }], "InjectedRadioactivity": [{ "type": "number" }], "InjectedRadioactivityUnits": [{ "type": "string" }], "InjectedVolume": [{ "type": "number" }], "InjectionEnd": [{ "type": "number" }], "InjectionStart": [{ "type": "number" }], "InstitutionAddress": [{ "type": "string" }], "InstitutionName": [{ "type": "string" }], "InstitutionalDepartmentName": [{ "type": "string" }], "Instructions": [{ "type": "string" }], "IntendedFor": [{ "anyOf": [{ "type": "string" }, { "type": "string" }, { "type": "array", "items": { "anyOf": [{ "type": "string" }, { "type": "string" }] } }] }, { "anyOf": [{ "type": "string" }, { "type": "string" }, { "type": "array", "items": { "anyOf": [{ "type": "string" }, { "type": "string" }] } }] }], "InterelectrodeDistance": [{ "type": "number" }], "InversionTime": [{ "type": "number", "exclusiveMinimum": 0 }], "JNTANGChannelCount": [{ "type": "integer", "minimum": 0 }], "Keywords": [{ "type": "array", "items": { "type": "string" } }], "LabelingDistance": [{ "type": "number" }], "LabelingDuration": [{ "anyOf": [{ "type": "number", "minimum": 0 }, { "type": "array", "items": { "type": "number", "minimum": 0 } }] }], "LabelingEfficiency": [{ "type": "number", "exclusiveMinimum": 0 }], "LabelingLocationDescription": [{ "type": "string" }], "LabelingOrientation": [{ "type": "array", "items": { "type": "number" } }], "LabelingPulseAverageB1": [{ "type": "number", "exclusiveMinimum": 0 }], "LabelingPulseAverageGradient": [{ "type": "number", "exclusiveMinimum": 0 }], "LabelingPulseDuration": [{ "type": "number", "exclusiveMinimum": 0 }], "LabelingPulseFlipAngle": [{ "type": "number", "maximum": 360, "exclusiveMinimum": 0 }], "LabelingPulseInterval": [{ "type": "number", "exclusiveMinimum": 0 }], "LabelingPulseMaximumGradient": [{ "type": "number", "exclusiveMinimum": 0 }], "LabelingSlabThickness": [{ "type": "number", "exclusiveMinimum": 0 }], "LATENCYChannelCount": [{ "type": "integer", "minimum": 0 }], "Levels": [{ "type": "object", "additionalProperties": { "anyOf": [{ "type": "string" }, { "type": "object", "properties": { "TermURL": { "type": "string" }, "Description": { "type": "string" } } }] } }], "LevelType": [{ "type": "string" }], "License": [{ "type": "string" }], "LongName": [{ "type": "string" }], "LookLocker": [{ "type": "boolean" }], "M0Estimate": [{ "type": "number", "exclusiveMinimum": 0 }], "M0Type": [{ "type": "string", "enum": ["Separate", "Included", "Estimate", "Absent"] }], "MAGNChannelCount": [{ "type": "integer", "minimum": 0 }], "MEGChannelCount": [{ "type": "integer", "minimum": 0 }], "MEGCoordinateSystem": [{ "type": "string", "enum": ["CTF", "ElektaNeuromag", "NeuromagElektaMEGIN", "4DBti", "KitYokogawa", "ChietiItab", "Other", "CapTrak", "EEGLAB", "EEGLAB-HJ", "ICBM452AirSpace", "ICBM452Warp5Space", "IXI549Space", "fsaverage", "fsaverageSym", "fsLR", "MNIColin27", "MNI152Lin", "MNI152NLin2009aSym", "MNI152NLin2009bSym", "MNI152NLin2009cSym", "MNI152NLin2009aAsym", "MNI152NLin2009bAsym", "MNI152NLin2009cAsym", "MNI152NLin6Sym", "MNI152NLin6Asym", "MNI305", "NIHPD", "OASIS30AntsOASISAnts", "OASIS30Atropos", "Talairach", "UNCInfant", "fsaverage3", "fsaverage4", "fsaverage5", "fsaverage6", "fsaveragesym", "UNCInfant0V21", "UNCInfant1V21", "UNCInfant2V21", "UNCInfant0V22", "UNCInfant1V22", "UNCInfant2V22", "UNCInfant0V23", "UNCInfant1V23", "UNCInfant2V23"] }], "MEGCoordinateSystemDescription": [{ "type": "string" }], "MEGCoordinateUnits": [{ "type": "string", "enum": ["m", "mm", "cm", "n/a"] }], "MEGREFChannelCount": [{ "type": "integer", "minimum": 0 }], "MISCChannelCount": [{ "type": "integer", "minimum": 0 }], "MotionChannelCount": [{ "type": "integer", "minimum": 0 }], "MRAcquisitionType": [{ "type": "string", "enum": ["1D", "2D", "3D"] }], "MRTransmitCoilSequence": [{ "type": "string" }], "MTNumberOfPulses": [{ "type": "number" }], "MTOffsetFrequency": [{ "type": "number" }], "MTPulseBandwidth": [{ "type": "number" }], "MTPulseDuration": [{ "type": "number" }], "MTPulseShape": [{ "type": "string", "enum": ["HARD", "GAUSSIAN", "GAUSSHANN", "SINC", "SINCHANN", "SINCGAUSS", "FERMI"] }], "MTState": [{ "type": "boolean" }], "MagneticFieldStrength": [{ "type": "number" }], "Magnification": [{ "type": "number", "exclusiveMinimum": 0 }], "Manual": [{ "type": "boolean" }], "Manufacturer": [{ "type": "string" }], "ManufacturersModelName": [{ "type": "string" }], "MatrixCoilMode": [{ "type": "string" }], "MatrixSize": [{ "type": "array", "minItems": 3, "maxItems": 3, "items": { "type": "integer", "minimum": 1 } }], "MaxMovement": [{ "type": "number" }], "MaximalCalibrationError": [{ "type": "number" }], "Maximum": [{ "type": "number" }], "MeasurementToolMetadata": [{ "type": "object", "properties": { "TermURL": { "type": "string" }, "Description": { "type": "string" } } }], "MetaboliteAvail": [{ "type": "boolean" }], "MetaboliteMethod": [{ "type": "string" }], "MetaboliteRecoveryCorrectionApplied": [{ "type": "boolean" }], "Minimum": [{ "type": "number" }], "MiscChannelCount": [{ "type": "integer", "minimum": 0 }], "MissingValues": [{ "type": "string" }], "MixingTime": [{ "type": "number" }], "ModeOfAdministration": [{ "type": "string" }], "MolarActivity": [{ "type": "number" }], "MolarActivityMeasTime": [{ "type": "string" }], "MolarActivityUnits": [{ "type": "string" }], "MultibandAccelerationFactor": [{ "type": "number" }], "MultipartID": [{ "type": "string" }], "NegativeContrast": [{ "type": "boolean" }], "NIRSChannelCount": [{ "type": "integer", "minimum": 0 }], "NIRSSourceOptodeCount": [{ "type": "integer", "minimum": 1 }], "NIRSDetectorOptodeCount": [{ "type": "integer", "minimum": 1 }], "NIRSPlacementScheme": [{ "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] }], "NIRSCoordinateSystem": [{ "type": "string", "enum": ["CTF", "ElektaNeuromag", "NeuromagElektaMEGIN", "4DBti", "KitYokogawa", "ChietiItab", "Other", "CapTrak", "EEGLAB", "EEGLAB-HJ", "ICBM452AirSpace", "ICBM452Warp5Space", "IXI549Space", "fsaverage", "fsaverageSym", "fsLR", "MNIColin27", "MNI152Lin", "MNI152NLin2009aSym", "MNI152NLin2009bSym", "MNI152NLin2009cSym", "MNI152NLin2009aAsym", "MNI152NLin2009bAsym", "MNI152NLin2009cAsym", "MNI152NLin6Sym", "MNI152NLin6Asym", "MNI305", "NIHPD", "OASIS30AntsOASISAnts", "OASIS30Atropos", "Talairach", "UNCInfant", "fsaverage3", "fsaverage4", "fsaverage5", "fsaverage6", "fsaveragesym", "UNCInfant0V21", "UNCInfant1V21", "UNCInfant2V21", "UNCInfant0V22", "UNCInfant1V22", "UNCInfant2V22", "UNCInfant0V23", "UNCInfant1V23", "UNCInfant2V23"] }], "NIRSCoordinateSystemDescription": [{ "type": "string" }], "NIRSCoordinateUnits": [{ "type": "string", "enum": ["m", "mm", "cm", "n/a"] }], "NIRSCoordinateProcessingDescription": [{ "type": "string" }], "NonlinearGradientCorrection": [{ "type": "boolean" }], "NumberOfSpectralPoints": [{ "type": "integer" }], "NumberOfTransients": [{ "type": "integer" }], "NumberOfVolumesDiscardedByScanner": [{ "type": "integer", "minimum": 0 }], "NumberOfVolumesDiscardedByUser": [{ "type": "integer", "minimum": 0 }], "NumberReceiveCoilActiveElements": [{ "type": "integer" }], "NumberShots": [{ "anyOf": [{ "type": "number" }, { "type": "array", "items": { "type": "number" } }] }], "NumberTransmitCoilActiveElements": [{ "type": "integer" }], "NumericalAperture": [{ "type": "number", "exclusiveMinimum": 0 }], "OperatingSystem": [{ "type": "string" }], "ORNTChannelCount": [{ "type": "integer", "minimum": 0 }], "OtherAcquisitionParameters": [{ "type": "string" }], "OuterVolumeSuppression": [{ "type": "boolean" }], "PASLType": [{ "type": "string" }], "PCASLType": [{ "type": "string", "enum": ["balanced", "unbalanced"] }], "ParallelAcquisitionTechnique": [{ "type": "string" }], "ParallelReductionFactorInPlane": [{ "type": "number" }], "ParallelReductionFactorOutOfPlane": [{ "type": "number" }], "ParentCoordinateSystem": [{ "type": "string" }], "PartialFourier": [{ "type": "number" }], "PartialFourierDirection": [{ "type": "string" }], "PharmaceuticalDoseAmount": [{ "anyOf": [{ "type": "number" }, { "type": "array", "items": { "type": "number" } }] }], "PharmaceuticalDoseRegimen": [{ "type": "string" }], "PharmaceuticalDoseTime": [{ "anyOf": [{ "type": "number" }, { "type": "array", "items": { "type": "number" } }] }], "PharmaceuticalDoseUnits": [{ "type": "string" }], "PharmaceuticalName": [{ "type": "string" }], "PhaseEncodingDirection": [{ "type": "string", "enum": ["i", "i-", "j", "j-", "k", "k-"] }], "PhotoDescription": [{ "type": "string" }], "PhysioType": [{ "type": "string", "enum": ["generic", "eyetrack"] }], "PixelSize": [{ "type": "array", "minItems": 2, "maxItems": 3, "items": { "type": "number", "minimum": 0 } }], "PixelSizeUnits": [{ "type": "string", "enum": ["mm", "um", "nm"] }], "PlasmaAvail": [{ "type": "boolean" }], "PlasmaFreeFraction": [{ "type": "number", "minimum": 0, "maximum": 100 }], "PlasmaFreeFractionMethod": [{ "type": "string" }], "POSChannelCount": [{ "type": "integer", "minimum": 0 }], "PostLabelingDelay": [{ "anyOf": [{ "type": "number", "minimum": 0 }, { "type": "array", "items": { "type": "number", "minimum": 0 } }] }], "PowerLineFrequency": [{ "anyOf": [{ "type": "number", "exclusiveMinimum": 0 }, { "type": "string", "enum": ["n/a"] }] }], "Preamplification": [{ "type": "number" }], "PromptRate": [{ "type": "array", "items": { "type": "number" } }], "PulseDuration": [{ "type": "number" }], "PulseSequenceDetails": [{ "type": "string" }], "PulseSequencePulses": [{ "type": "array", "items": { "type": "string" } }], "PulseSequenceTiming": [{ "type": "array", "items": { "type": "number" } }], "PulseSequenceType": [{ "type": "string" }], "PupilFitMethod": [{ "type": "string" }], "Purity": [{ "type": "number", "minimum": 0, "maximum": 100 }], "RRID": [{ "type": "string" }], "RandomRate": [{ "type": "array", "items": { "type": "number" } }], "RawDataFilters": [{ "type": "string" }], "RawSources": [{ "type": "array", "items": { "type": "string" } }], "ReceiveCoilActiveElements": [{ "type": "string" }], "ReceiveCoilName": [{ "type": "string" }], "ReceiveGain": [{ "anyOf": [{ "type": "number" }, { "type": "array", "items": { "type": "number" } }] }], "ReconFilterSize": [{ "anyOf": [{ "type": "number" }, { "type": "array", "items": { "type": "number" } }] }], "ReconFilterType": [{ "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] }], "ReconMethodImplementationVersion": [{ "type": "string" }], "ReconMethodName": [{ "type": "string" }], "ReconMethodParameterLabels": [{ "type": "array", "items": { "type": "string" } }], "ReconMethodParameterUnits": [{ "type": "array", "items": { "type": "string" } }], "ReconMethodParameterValues": [{ "type": "array", "items": { "type": "number" } }], "RecordedEye": [{ "type": "string", "enum": ["left", "right", "cyclopean"] }], "RecordingDuration": [{ "type": "number" }], "RecordingType": [{ "type": "string", "enum": ["continuous", "epoched", "discontinuous"] }], "ReferencesAndLinks": [{ "type": "array", "items": { "type": "string" } }], "ReferenceSignal": [{ "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] }], "RepetitionTime": [{ "type": "number", "exclusiveMinimum": 0 }], "RepetitionTimeExcitation": [{ "type": "number", "minimum": 0 }], "RepetitionTimePreparation": [{ "anyOf": [{ "type": "number", "minimum": 0 }, { "type": "array", "items": { "type": "number", "minimum": 0 } }] }], "Resolution": [{ "anyOf": [{ "type": "string" }, { "type": "object", "additionalProperties": { "type": "string" } }] }], "ResonantNucleus": [{ "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string", "minItems": 1, "maxItems": 2 } }] }], "RotationOrder": [{ "type": "string", "enum": ["XYZ", "XZY", "YXZ", "YZX", "ZXY", "ZYX", "n/a"] }], "RotationRule": [{ "type": "string", "enum": ["left-hand", "right-hand", "n/a"] }], "SEEGChannelCount": [{ "type": "integer", "minimum": 0 }], "SampleCoordinateSystem": [{ "type": "string", "enum": ["gaze-on-screen", "eye-in-head", "gaze-in-world", "custom"] }], "SampleEmbedding": [{ "type": "string" }], "SampleEnvironment": [{ "type": "string", "enum": ["in vivo", "ex vivo", "in vitro"] }], "SampleExtractionInstitution": [{ "type": "string" }], "SampleExtractionProtocol": [{ "type": "string" }], "SampleFixation": [{ "type": "string" }], "SampleOrigin": [{ "type": "string", "enum": ["blood", "saliva", "brain", "csf", "breast milk", "bile", "amniotic fluid", "other biospecimen"] }], "SamplePrimaryAntibody": [{ "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] }], "SampleSecondaryAntibody": [{ "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] }], "SampleStaining": [{ "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] }], "SamplingFrequency": [{ "type": "number" }, { "anyOf": [{ "type": "number" }, { "type": "string", "enum": ["n/a"] }] }], "SamplingFrequencyEffective": [{ "type": "number" }], "ScaleFactor": [{ "type": "array", "items": { "type": "number" } }], "ScanDate": [{ "type": "string" }], "ScanOptions": [{ "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] }], "ScanStart": [{ "type": "number" }], "ScanningSequence": [{ "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] }, { "type": "string", "enum": ["SVS", "MRSI", "Unlocalized MRS"] }], "ScatterFraction": [{ "type": "array", "items": { "type": "number", "minimum": 0, "maximum": 100 } }], "ScreenDistance": [{ "anyOf": [{ "type": "number" }, { "type": "array", "minItems": 3, "maxItems": 3, "items": { "type": "number" } }, { "type": "string", "enum": ["n/a"] }] }], "ScreenOrigin": [{ "type": "array", "minItems": 2, "maxItems": 2, "items": { "type": "string", "enum": ["top", "bottom", "left", "right", "center"] } }], "ScreenRefreshRate": [{ "type": "number" }], "ScreenResolution": [{ "anyOf": [{ "type": "array", "minItems": 2, "maxItems": 2, "items": { "type": "integer" } }, { "type": "string", "enum": ["n/a"] }] }], "ScreenSize": [{ "anyOf": [{ "type": "array", "minItems": 2, "maxItems": 2, "items": { "type": "number" } }, { "type": "string", "enum": ["n/a"] }] }], "SequenceName": [{ "type": "string" }], "SequenceVariant": [{ "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] }], "ShortChannelCount": [{ "type": "integer", "minimum": 0 }], "SinglesRate": [{ "type": "array", "items": { "type": "number" } }], "SkinPreparation": [{ "type": "string" }], "SkullStripped": [{ "type": "boolean" }], "SliceEncodingDirection": [{ "type": "string", "enum": ["i", "i-", "j", "j-", "k", "k-"] }], "SliceThickness": [{ "type": "number", "exclusiveMinimum": 0 }], "SliceTiming": [{ "type": "array", "items": { "type": "number", "minimum": 0 } }], "SmallDelta": [{ "anyOf": [{ "type": "number", "exclusiveMinimum": 0 }, { "type": "array", "items": { "type": "number", "exclusiveMinimum": 0 } }] }], "SoftwareFilters": [{ "anyOf": [{ "type": "object", "additionalProperties": { "type": "object" } }, { "type": "string", "enum": ["n/a"] }] }], "SoftwareName": [{ "type": "string" }], "SoftwareRRID": [{ "type": "string" }], "SoftwareVersion": [{ "type": "string" }], "SoftwareVersions": [{ "type": "string" }], "SourceDatasets": [{ "type": "array", "items": { "type": "object", "properties": { "URL": { "type": "string" }, "DOI": { "type": "string" }, "Version": { "type": "string" } } } }], "Sources": [{ "type": "array", "items": { "type": "string" } }], "SourceType": [{ "type": "string" }], "SpatialAxes": [{ "type": "string" }], "SpatialReference": [{ "anyOf": [{ "type": "string", "enum": ["orig"] }, { "type": "string" }, { "type": "string" }, { "type": "object", "additionalProperties": { "anyOf": [{ "type": "string", "enum": ["orig"] }, { "type": "string" }, { "type": "string" }] } }] }], "Species": [{ "type": "string" }], "SpecificRadioactivity": [{ "anyOf": [{ "type": "number" }, { "type": "string", "enum": ["n/a"] }] }], "SpecificRadioactivityMeasTime": [{ "type": "string" }], "SpecificRadioactivityUnits": [{ "anyOf": [{ "type": "string" }, { "type": "string", "enum": ["n/a"] }] }], "SpectralWidth": [{ "type": "number" }], "SpectrometerFrequency": [{ "anyOf": [{ "type": "number" }, { "type": "array", "items": { "type": "number", "minItems": 1, "maxItems": 2 } }] }], "SpoilingGradientDuration": [{ "type": "number" }], "SpoilingGradientMoment": [{ "type": "number" }], "SpoilingRFPhaseIncrement": [{ "type": "number" }], "SpoilingState": [{ "type": "boolean" }], "SpoilingType": [{ "type": "string", "enum": ["RF", "GRADIENT", "COMBINED"] }], "StartTime": [{ "type": "number" }], "StationName": [{ "type": "string" }], "StimulusPresentation": [{ "type": "object", "properties": { "OperatingSystem": { "type": "string" }, "ScreenDistance": { "anyOf": [{ "type": "number" }, { "type": "array", "minItems": 3, "maxItems": 3, "items": { "type": "number" } }, { "type": "string", "enum": ["n/a"] }] }, "ScreenOrigin": { "type": "array", "minItems": 2, "maxItems": 2, "items": { "type": "string", "enum": ["top", "bottom", "left", "right", "center"] } }, "ScreenRefreshRate": { "type": "number" }, "ScreenResolution": { "anyOf": [{ "type": "array", "minItems": 2, "maxItems": 2, "items": { "type": "integer" } }, { "type": "string", "enum": ["n/a"] }] }, "ScreenSize": { "anyOf": [{ "type": "array", "minItems": 2, "maxItems": 2, "items": { "type": "number" } }, { "type": "string", "enum": ["n/a"] }] }, "SoftwareName": { "type": "string" }, "SoftwareRRID": { "type": "string" }, "SoftwareVersion": { "type": "string" }, "Code": { "type": "string" } } }], "SubjectArtefactDescription": [{ "type": "string" }], "TablePosition": [{ "type": "array", "minItems": 3, "maxItems": 3, "items": { "type": "number" } }], "TaskDescription": [{ "type": "string" }], "TaskName": [{ "type": "string" }], "TermURL": [{ "type": "string" }], "TimeZero": [{ "type": "string" }], "TissueDeformationScaling": [{ "type": "number", "exclusiveMinimum": 0 }], "TissueOrigin": [{ "type": "string", "enum": ["gray matter", "white matter", "csf", "meninges", "macrovascular", "microvascular"] }], "TotalAcquiredPairs": [{ "type": "number", "exclusiveMinimum": 0 }], "TotalReadoutTime": [{ "type": "number" }], "TracerMolecularWeight": [{ "type": "number" }], "TracerMolecularWeightUnits": [{ "type": "string" }], "TracerName": [{ "type": "string" }], "TracerRadLex": [{ "type": "string" }], "TracerRadionuclide": [{ "type": "string" }], "TracerSNOMED": [{ "type": "string" }], "TubingLength": [{ "type": "number" }], "TriggerChannelCount": [{ "type": "integer", "minimum": 0 }], "TrackedPointsCount": [{ "type": "number" }], "TrackingSystemName": [{ "type": "string" }], "TubingType": [{ "type": "string" }], "Type": [{ "type": "string", "enum": ["Brain", "Lesion", "Face", "ROI"] }], "Units": [{ "type": "string" }], "URL": [{ "type": "string" }], "VascularCrushing": [{ "type": "boolean" }], "VascularCrushingVENC": [{ "anyOf": [{ "type": "number" }, { "type": "array", "items": { "type": "number" } }] }], "Version": [{ "type": "string" }, { "type": "string" }], "VolumeAffineMatrix": [{ "type": "array", "minItems": 4, "maxItems": 4, "items": { "type": "array", "minItems": 4, "maxItems": 4, "items": { "type": "number" } } }], "VELChannelCount": [{ "type": "integer", "minimum": 0 }], "VisionCorrection": [{ "type": "string" }], "VolumeTiming": [{ "type": "array", "minItems": 1, "items": { "type": "number" } }], "WaterSuppression": [{ "type": "boolean" }], "WaterSuppressionTechnique": [{ "type": "string" }], "WholeBloodAvail": [{ "type": "boolean" }], "WithdrawalRate": [{ "type": "number" }], "iEEGCoordinateProcessingDescription": [{ "type": "string" }], "iEEGCoordinateProcessingReference": [{ "type": "string" }], "iEEGCoordinateSystem": [{ "type": "string", "enum": ["Pixels", "ACPC", "ScanRAS", "Other", "ICBM452AirSpace", "ICBM452Warp5Space", "IXI549Space", "fsaverage", "fsaverageSym", "fsLR", "MNIColin27", "MNI152Lin", "MNI152NLin2009aSym", "MNI152NLin2009bSym", "MNI152NLin2009cSym", "MNI152NLin2009aAsym", "MNI152NLin2009bAsym", "MNI152NLin2009cAsym", "MNI152NLin6Sym", "MNI152NLin6Asym", "MNI305", "NIHPD", "OASIS30AntsOASISAnts", "OASIS30Atropos", "Talairach", "UNCInfant", "fsaverage3", "fsaverage4", "fsaverage5", "fsaverage6", "fsaveragesym", "UNCInfant0V21", "UNCInfant1V21", "UNCInfant2V21", "UNCInfant0V22", "UNCInfant1V22", "UNCInfant2V22", "UNCInfant0V23", "UNCInfant1V23", "UNCInfant2V23"] }], "iEEGCoordinateSystemDescription": [{ "type": "string" }], "iEEGCoordinateUnits": [{ "type": "string", "enum": ["pixels", "m", "mm", "cm", "n/a"] }], "iEEGElectrodeGroups": [{ "type": "string" }], "iEEGGround": [{ "type": "string" }], "iEEGPlacementScheme": [{ "type": "string" }], "iEEGReference": [{ "type": "string" }] };
var bidsEntityNames = ["sub", "tpl", "ses", "cohort", "sample", "task", "tracksys", "acq", "nuc", "voi", "ce", "trc", "stain", "rec", "dir", "run", "mod", "echo", "flip", "inv", "mt", "part", "proc", "hemi", "space", "split", "recording", "chunk", "atlas", "seg", "scale", "res", "den", "label", "desc"];
var bidsIndexNames = ["chunk", "echo", "flip", "inv", "run", "split"];
var bidsFileExtensions = [".dlabel.nii", ".label.gii", ".ome.zarr/", ".func.gii", ".ome.btf", ".ome.tif", ".nii.gz", ".tsv.gz", ".mefd/", ".snirf", ".bval", ".bvec", ".json", ".vhdr", ".vmrk", ".ave", ".bdf", ".chn", ".con", ".dat", ".ds/", ".edf", ".eeg", ".fdt", ".fif", ".jpg", ".kdf", ".mhd", ".mrk", ".nii", ".nwb", ".png", ".pos", ".raw", ".rst", ".set", ".sqd", ".tif", ".trg", ".tsv", ".txt", ".md"];

// src/integrations/bids/schema.ts
var bidsVersion = "1.11.2";
var bidsEntityOrder = Object.freeze(bidsEntityNames);
var bidsIndexEntities = new Set(bidsIndexNames);
var bidsExtensions = Object.freeze(bidsFileExtensions);
var known = new Map(Object.entries(bidsMetadataShapes));
function matches(value, s) {
  if (s.anyOf) return s.anyOf.some((x) => matches(value, x));
  if (s.enum && !s.enum.some((x) => Object.is(x, value))) return false;
  if (s.type === "string") return typeof value === "string";
  if (s.type === "boolean") return typeof value === "boolean";
  if (s.type === "number" || s.type === "integer")
    return typeof value === "number" && (s.type !== "integer" || Number.isSafeInteger(value)) && (s.minimum === void 0 || value >= s.minimum) && (s.maximum === void 0 || value <= s.maximum) && (s.exclusiveMinimum === void 0 || value > s.exclusiveMinimum);
  if (s.type === "array")
    return Array.isArray(value) && (s.minItems === void 0 || value.length >= s.minItems) && (s.maxItems === void 0 || value.length <= s.maxItems) && value.every((x) => matches(x, s.items));
  if (s.type === "object") {
    if (!isObject(value)) return false;
    if (s.required?.some((k) => !Object.hasOwn(value, k))) return false;
    return Object.entries(value).every(
      ([k, v]) => s.properties && Object.hasOwn(s.properties, k) ? matches(v, s.properties[k]) : typeof s.additionalProperties === "object" ? matches(v, s.additionalProperties) : s.additionalProperties !== false
    );
  }
  return false;
}
function isObject(v) {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
function validateBidsObject(value, dataset = false) {
  if (!isObject(value)) throw new BidsError("schema");
  const unknown = [];
  for (const [k, v] of Object.entries(value)) {
    const specs = known.get(k);
    if (!specs) unknown.push(k);
    else if (!specs.some((s) => matches(v, s))) throw new BidsError("schema");
  }
  if (dataset) {
    if (typeof value.Name !== "string" || !value.Name || typeof value.BIDSVersion !== "string" || !/^\d+\.\d+\.\d+(?:[+-][A-Za-z0-9.-]+)?$/.test(value.BIDSVersion))
      throw new BidsError("schema");
    if (value.DatasetType === "derivative" && !Object.hasOwn(value, "GeneratedBy"))
      throw new BidsError("schema");
    if (isObject(value.DatasetLinks) && Object.hasOwn(value.DatasetLinks, ""))
      throw new BidsError("schema");
  }
  return Object.freeze(unknown);
}

// src/integrations/bids/path.ts
function bidsPath(input) {
  if (typeof input !== "string" || input.length === 0 || input.length > 4096 || /[\\:%?#\x00-\x1f\x7f]/.test(input))
    throw new BidsError("path");
  try {
    utf8Length(input);
  } catch {
    throw new BidsError("path");
  }
  const parts = input.split("/");
  if (parts.length > 64 || parts.some(
    (p) => !p || p === "." || p === ".." || p.endsWith(".") || p.endsWith(" ") || /[<>"|*]/.test(p) || /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(p)
  ))
    throw new BidsError("path");
  return input;
}
function parseBidsName(input) {
  const path = bidsPath(input), slash = path.lastIndexOf("/"), directory = path.slice(0, slash < 0 ? 0 : slash), filename = path.slice(slash + 1);
  const extension = bidsExtensions.find((ext) => filename.endsWith(ext)) ?? filename.slice(
    filename.indexOf(".") < 0 ? filename.length : filename.indexOf(".")
  );
  if (!extension || extension === ".") throw new BidsError("path");
  const fields = filename.slice(0, -extension.length).split("_"), suffix = fields.pop();
  if (!/^[A-Za-z0-9]+$/.test(suffix)) throw new BidsError("path");
  const entities = /* @__PURE__ */ Object.create(null);
  let last = -1;
  for (const field of fields) {
    const m = /^([a-z]+)-([A-Za-z0-9+]+)$/.exec(field);
    if (!m) throw new BidsError("path");
    const index = bidsEntityOrder.indexOf(m[1]);
    if (index <= last || index < 0 || bidsIndexEntities.has(m[1]) && !/^\d+$/.test(m[2]))
      throw new BidsError("path");
    last = index;
    entities[m[1]] = m[2];
  }
  for (const part of directory.split("/")) {
    const m = /^(sub|ses)-([A-Za-z0-9+]+)$/.exec(part);
    if (m && entities[m[1]] !== m[2]) throw new BidsError("path");
  }
  return Object.freeze({
    path,
    directory,
    suffix,
    extension,
    entities: Object.freeze(entities)
  });
}

// src/integrations/bids/dataset.ts
import { binaryFile, fileBytes, utf8, utf8Length as utf8Length3 } from "./binary.js";

// src/files/json.ts
import { utf8Length as utf8Length2 } from "./binary.js";
function parseBoundedJson(text, maxValues, maxDepth, error, options) {
  let at = 0, count = 0;
  const fail = () => {
    throw error("format");
  };
  const ws = () => {
    while (at < text.length && " \r\n	".includes(text[at])) at++;
  };
  const charge = () => {
    if (++count > maxValues) throw error("capacity");
  };
  const string = () => {
    const start = at++;
    let escaped = false;
    while (at < text.length) {
      const c = text[at++];
      if (!escaped && c === '"') {
        try {
          const s = JSON.parse(text.slice(start, at));
          utf8Length2(s);
          return s;
        } catch {
          return fail();
        }
      }
      if (!escaped && c === "\\") escaped = true;
      else escaped = false;
    }
    return fail();
  };
  const numeric = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;
  const read = (depth) => {
    if (depth > maxDepth) throw error("capacity");
    charge();
    ws();
    const c = text[at];
    if (c === '"') return string();
    if (options?.nonFinite === "number")
      for (const [token, value2] of [
        ["NaN", NaN],
        ["Infinity", Infinity],
        ["-Infinity", -Infinity]
      ]) {
        if (text.startsWith(token, at)) {
          at += token.length;
          return value2;
        }
      }
    if (c === "{" || c === "[") {
      const object = c === "{", result = object ? /* @__PURE__ */ Object.create(null) : [];
      at++;
      ws();
      if (text[at] === (object ? "}" : "]")) {
        at++;
        return Object.freeze(result);
      }
      while (true) {
        if (object) {
          if (text[at] !== '"') return fail();
          charge();
          const k = string();
          ws();
          if (text[at++] !== ":" || Object.hasOwn(result, k)) return fail();
          result[k] = read(depth + 1);
        } else result.push(read(depth + 1));
        ws();
        const next = text[at++];
        if (next === (object ? "}" : "]")) return Object.freeze(result);
        if (next !== ",") return fail();
        ws();
      }
    }
    for (const [token, value2] of [
      ["true", true],
      ["false", false],
      ["null", null]
    ])
      if (text.startsWith(token, at)) {
        at += token.length;
        return value2;
      }
    numeric.lastIndex = at;
    const m = numeric.exec(text);
    if (!m) return fail();
    at = numeric.lastIndex;
    const n = Number(m[0]);
    if (!Number.isFinite(n) || Number.isInteger(n) && !Number.isSafeInteger(n) && options?.unsafeIntegers !== "number") {
      if (options?.unsafeIntegers === "bigint" && /^-?\d+$/.test(m[0])) {
        if (m[0].length > 4096) throw error("capacity");
        return BigInt(m[0]);
      }
      return fail();
    }
    const [mantissa, exponent = "0"] = m[0].toLowerCase().split("e"), digits = mantissa.replace("-", "").replace(".", ""), scale = Number(exponent) - (mantissa.split(".")[1]?.length ?? 0);
    if (Number.isInteger(n) && scale < 0) {
      const tail = -scale;
      if (tail > digits.length ? !/^0+$/.test(digits) : !/^0*$/.test(digits.slice(-tail)))
        return fail();
    }
    return n;
  };
  const value = read(0);
  ws();
  if (at !== text.length) return fail();
  return value;
}

// src/integrations/bids/json.ts
function parseBidsJson(text, maxValues, maxDepth) {
  return parseBoundedJson(
    text,
    maxValues,
    maxDepth,
    (code) => new BidsError(code === "capacity" ? "bounds" : "json")
  );
}

// src/integrations/bids/dataset.ts
function bidsBlobFile(path, blob) {
  return Object.freeze({ path: bidsPath(path), source: binaryFile(blob) });
}
function bidsBrowserFiles(input, root, maxFiles = 1e4) {
  const prefix = bidsPath(root) + "/", max = limit(maxFiles, 1e4, 1e5), result = [];
  for (const file of input) {
    if (result.length >= max) throw new BidsError("bounds");
    if (typeof file.webkitRelativePath !== "string" || !file.webkitRelativePath.startsWith(prefix))
      throw new BidsError("path");
    result.push(
      bidsBlobFile(file.webkitRelativePath.slice(prefix.length), file)
    );
  }
  return Object.freeze(result);
}
var limit = (n, d, max) => {
  n ??= d;
  if (!Number.isSafeInteger(n) || n < 1 || n > max)
    throw new BidsError("bounds");
  return n;
};
var applicable = (side, target) => side.suffix === target.suffix && Object.entries(side.entities).every(([k, v]) => target.entities[k] === v);
async function openBidsDataset(input, options = {}) {
  const maxFiles = limit(options.maxFiles, 1e4, 1e5), maxPathBytes = limit(options.maxPathBytes, 4194304, 33554432), maxJson = limit(options.maxJsonBytes, 1048576, 16777216), maxTotal = limit(options.maxTotalJsonBytes, 8388608, 67108864), maxValues = limit(options.maxValues, 1e5, 1e6), maxDepth = limit(options.maxDepth, 32, 64), timeout = limit(options.timeoutMs, 3e4, 12e4);
  if (options.signal?.aborted) throw new BidsError("aborted");
  if (!input || typeof input[Symbol.iterator] !== "function")
    throw new BidsError("input");
  const files = /* @__PURE__ */ new Map(), casePaths = /* @__PURE__ */ new Map(), directories = /* @__PURE__ */ new Set(), bySuffix = /* @__PURE__ */ new Map(), unparsed = [];
  let pathBytes = 0;
  for (const entry of input) {
    if (files.size >= maxFiles) throw new BidsError("bounds");
    const path = bidsPath(entry?.path), source = entry.source;
    try {
      pathBytes += utf8Length3(path);
    } catch {
      throw new BidsError("path");
    }
    if (pathBytes > maxPathBytes) throw new BidsError("bounds");
    if (!source || !Number.isSafeInteger(source.size) || source.size < 0 || typeof source.read !== "function")
      throw new BidsError("input");
    const parts = path.split("/");
    for (let i = 1; i <= parts.length; i++) {
      const prefix = parts.slice(0, i).join("/"), key = prefix.toLowerCase(), prior = casePaths.get(key);
      if (prior !== void 0 && prior !== prefix)
        throw new BidsError("collision");
      if (i < parts.length && files.has(prefix))
        throw new BidsError("collision");
      casePaths.set(key, prefix);
      if (i < parts.length) directories.add(prefix);
    }
    if (files.has(path) || directories.has(path))
      throw new BidsError("collision");
    const size = source.size, read = source.read.bind(source);
    files.set(path, Object.freeze({ size, read }));
    try {
      const parsed = parseBidsName(path), dirs = bySuffix.get(parsed.suffix) ?? /* @__PURE__ */ new Map(), list = dirs.get(parsed.directory) ?? [];
      list.push(parsed);
      dirs.set(parsed.directory, list);
      bySuffix.set(parsed.suffix, dirs);
    } catch (error) {
      if (!(error instanceof BidsError)) throw error;
      unparsed.push(path);
    }
  }
  if (!files.has("dataset_description.json")) throw new BidsError("missing");
  let closed = false, busy = false, active;
  const ensure = () => {
    if (closed) throw new BidsError("closed");
  };
  const checkPath = (path) => {
    ensure();
    bidsPath(path);
    const parts = path.split("/");
    for (let i = 1; i < parts.length; i++)
      if (files.has(parts.slice(0, i).join("/") + "/dataset_description.json"))
        throw new BidsError("boundary");
    return path;
  };
  const operation = async (signal, run) => {
    ensure();
    if (busy) throw new BidsError("busy");
    if (signal?.aborted) throw new BidsError("aborted");
    busy = true;
    const controller = new AbortController();
    active = controller;
    const deadline = performance.now() + timeout;
    let timer, abort = () => {
    };
    const forward = () => controller.abort(new BidsError("aborted"));
    signal?.addEventListener("abort", forward, { once: true });
    const stopped = new Promise((_, reject) => {
      abort = () => {
        closed = true;
        reject(
          controller.signal.reason instanceof BidsError ? controller.signal.reason : new BidsError("aborted")
        );
      };
      controller.signal.addEventListener("abort", abort, { once: true });
    });
    timer = setTimeout(
      () => controller.abort(new BidsError("timeout")),
      timeout
    );
    try {
      const result = await Promise.race([run(controller.signal), stopped]);
      if (performance.now() >= deadline) {
        closed = true;
        throw new BidsError("timeout");
      }
      return result;
    } finally {
      clearTimeout(timer);
      controller.signal.removeEventListener("abort", abort);
      signal?.removeEventListener("abort", forward);
      if (active === controller) active = void 0;
      busy = false;
    }
  };
  const document = async (path, signal, budget, dataset = false) => {
    const source = files.get(path);
    if (!source) throw new BidsError("missing");
    if (source.size > maxJson || budget.bytes + source.size > maxTotal)
      throw new BidsError("bounds");
    budget.bytes += source.size;
    try {
      const raw = (await fileBytes(source, 0, source.size, signal)).slice();
      if (signal.aborted) throw signal.reason;
      if (raw[0] === 239 && raw[1] === 187 && raw[2] === 191)
        throw new BidsError("json");
      let text;
      try {
        text = utf8(raw, 0);
      } catch {
        throw new BidsError("json");
      }
      const value = parseBidsJson(text, maxValues, maxDepth), unknownFields = validateBidsObject(value, dataset);
      return Object.freeze({ path, raw, data: value, unknownFields });
    } catch (error) {
      if (error instanceof BidsError) throw error;
      if (signal.aborted) throw signal.reason;
      throw new BidsError("io");
    }
  };
  const description = await operation(
    options.signal,
    (signal) => document(
      "dataset_description.json",
      signal,
      { bytes: 0 },
      true
    )
  );
  const paths = Object.freeze([...files.keys()].sort());
  const select = (path, extension) => {
    checkPath(path);
    if (!files.has(path)) throw new BidsError("missing");
    const target = parseBidsName(path), found = [];
    const dirs = bySuffix.get(target.suffix), parts = target.directory ? target.directory.split("/") : [];
    for (let depth = 0; depth <= parts.length; depth++) {
      const directory = parts.slice(0, depth).join("/"), candidates = (dirs?.get(directory) ?? []).filter(
        (s) => s.extension === extension && applicable(s, target)
      );
      if (candidates.length > 1) throw new BidsError("ambiguous");
      if (candidates[0]) found.push(candidates[0]);
    }
    return { target, found };
  };
  return Object.freeze({
    description,
    paths,
    unparsedPaths: Object.freeze(unparsed.sort()),
    get closed() {
      return closed;
    },
    async close() {
      closed = true;
      active?.abort(new BidsError("closed"));
    },
    file(path) {
      checkPath(path);
      const source = files.get(path);
      if (!source) throw new BidsError("missing");
      return Object.freeze({
        size: source.size,
        async read(offset, length, signal) {
          ensure();
          try {
            const bytes = await fileBytes(source, offset, length, signal);
            ensure();
            return bytes.slice();
          } catch (error) {
            if (error instanceof BidsError) throw error;
            if (signal?.aborted) throw new BidsError("aborted");
            throw new BidsError("io");
          }
        }
      });
    },
    async metadata(path, request = {}) {
      return operation(request.signal, async (signal) => {
        const { target, found } = select(path, ".json"), sidecars = [], data = /* @__PURE__ */ Object.create(null), origins = /* @__PURE__ */ Object.create(null), budget = { bytes: 0 };
        for (const candidate of found) {
          const doc = await document(
            candidate.path,
            signal,
            budget
          );
          sidecars.push(doc);
          for (const [k, v] of Object.entries(doc.data)) {
            const prior = origins[k];
            data[k] = v;
            origins[k] = Object.freeze({
              path: doc.path,
              overridden: Object.freeze(
                prior ? [...prior.overridden, prior.path] : []
              )
            });
          }
        }
        if (signal.aborted) throw signal.reason;
        return Object.freeze({
          ...target,
          dataset: description,
          sidecars: Object.freeze(sidecars),
          data: Object.freeze(data),
          origins: Object.freeze(origins)
        });
      });
    },
    associated(path, extension) {
      if (typeof extension !== "string" || !/^\.[A-Za-z0-9]+(?:\.[A-Za-z0-9]+)*$/.test(extension) || extension === ".json")
        throw new BidsError("input");
      const { found } = select(path, extension);
      return found.at(-1)?.path;
    },
    reference(uri) {
      ensure();
      if (typeof uri !== "string" || uri.length > 8192)
        throw new BidsError("path");
      const m = /^bids:([^:/?#\\]*):(.*)$/.exec(uri);
      if (!m) throw new BidsError("path");
      const path = bidsPath(m[2]);
      if (!m[1])
        return Object.freeze({
          kind: "local",
          dataset: "",
          path,
          exists: files.has(path)
        });
      const links = description.data.DatasetLinks;
      if (!isObject(links) || !Object.hasOwn(links, m[1]) || typeof links[m[1]] !== "string" || !links[m[1]])
        throw new BidsError("missing");
      return Object.freeze({
        kind: "linked",
        dataset: m[1],
        base: links[m[1]],
        path
      });
    }
  });
}

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/integrations/bids/device.ts
function bidsDevice(options = {}) {
  let active;
  const connection = (c) => {
    if (c.signal.aborted) throw new BidsError("aborted");
    if (!c.session || c.session !== active || c.session.closed)
      throw new BidsError("closed");
    return c.session;
  };
  return Object.freeze({
    id: "bids",
    transport: "file",
    api: Object.freeze({ connection: () => active }),
    async setup(files, context) {
      if (active && !active.closed) throw new BidsError("busy");
      const c = await openBidsDataset(files, {
        ...options,
        signal: context.signal
      });
      if (context.signal.aborted) {
        await c.close();
        throw new BidsError("aborted");
      }
      active = c;
      return healthReady(c);
    },
    async disconnect(context) {
      await context.session?.close();
    },
    async getImaging(request, context) {
      const c = connection(context);
      const data = await c.metadata(request.path, { signal: context.signal });
      connection(context);
      return healthReading(data);
    },
    streams: Object.freeze({
      async *imaging(request, context) {
        for (const item of request) {
          const c = connection(context);
          const data = await c.metadata(item.path, { signal: context.signal });
          connection(context);
          yield healthReading(data);
        }
      }
    })
  });
}
export {
  BidsError,
  bidsBlobFile,
  bidsBrowserFiles,
  bidsDevice,
  bidsPath,
  bidsVersion,
  openBidsDataset,
  parseBidsName
};
