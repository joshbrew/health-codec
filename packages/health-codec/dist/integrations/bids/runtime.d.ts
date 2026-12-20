/** Generated validation-only projection; descriptions stay in model.ts and source schema.json. CC BY 4.0 BIDS Contributors. */
export declare const bidsMetadataShapes: {
    ACCELChannelCount: {
        type: string;
        minimum: number;
    }[];
    AnchorCoordinates: {
        type: string;
        minItems: number;
        maxItems: number;
        items: {
            type: string;
        };
    }[];
    AnchorElectrode: {
        type: string;
    }[];
    Acknowledgements: {
        type: string;
    }[];
    AcquisitionDuration: {
        type: string;
        exclusiveMinimum: number;
    }[];
    AcquisitionMode: {
        type: string;
    }[];
    AcquisitionVoxelSize: {
        type: string;
        minItems: number;
        maxItems: number;
        items: {
            type: string;
            exclusiveMinimum: number;
        };
    }[];
    Anaesthesia: {
        type: string;
    }[];
    AnalyticalApproach: {
        anyOf: ({
            type: string;
            items?: undefined;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    AnatomicalImage: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    AnatomicalLandmarkCoordinateSystem: {
        type: string;
        enum: string[];
    }[];
    AnatomicalLandmarkCoordinateSystemDescription: {
        type: string;
    }[];
    AnatomicalLandmarkCoordinateUnits: {
        type: string;
        enum: string[];
    }[];
    AnatomicalLandmarkCoordinates: {
        type: string;
        additionalProperties: {
            type: string;
            minItems: number;
            maxItems: number;
            items: {
                type: string;
            };
        };
    }[];
    ANGACCELChannelCount: {
        type: string;
        minimum: number;
    }[];
    ArterialSpinLabelingType: {
        type: string;
        enum: string[];
    }[];
    AssociatedEmptyRoom: {
        anyOf: ({
            type: string;
            items: {
                anyOf: {
                    type: string;
                }[];
            };
        } | {
            items?: undefined;
            type: string;
        })[];
    }[];
    Name: {
        type: string;
    }[];
    SampleSize: {
        type: string;
    }[];
    AttenuationCorrection: {
        type: string;
    }[];
    AttenuationCorrectionMethodReference: {
        type: string;
    }[];
    Authors: {
        type: string;
        items: {
            type: string;
        };
    }[];
    AverageCalibrationError: {
        type: string;
    }[];
    B0FieldIdentifier: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    B0FieldSource: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    B0ShimmingTechnique: {
        type: string;
    }[];
    B1ShimmingTechnique: {
        type: string;
    }[];
    BIDSVersion: {
        type: string;
    }[];
    BackgroundSuppression: {
        type: string;
    }[];
    BackgroundSuppressionNumberPulses: {
        type: string;
        minimum: number;
    }[];
    BackgroundSuppressionPulseTime: {
        type: string;
        items: {
            type: string;
            minimum: number;
        };
    }[];
    BasedOn: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    BigDelta: {
        anyOf: ({
            items?: undefined;
            type: string;
            exclusiveMinimum: number;
        } | {
            exclusiveMinimum?: undefined;
            type: string;
            items: {
                type: string;
                exclusiveMinimum: number;
            };
        })[];
    }[];
    BloodDensity: {
        type: string;
    }[];
    BodyPart: {
        type: string;
    }[];
    BodyPartDetails: {
        type: string;
    }[];
    BodyPartDetailsOntology: {
        type: string;
    }[];
    BolusCutOffDelayTime: {
        anyOf: ({
            items?: undefined;
            type: string;
            minimum: number;
        } | {
            minimum?: undefined;
            type: string;
            items: {
                type: string;
                minimum: number;
            };
        })[];
    }[];
    BolusCutOffFlag: {
        type: string;
    }[];
    BolusCutOffTechnique: {
        type: string;
    }[];
    BrainLocation: {
        type: string;
    }[];
    CalibrationCount: {
        type: string;
        minimum: number;
    }[];
    CalibrationPosition: {
        type: string;
        items: {
            type: string;
            minItems: number;
            maxItems: number;
            items: {
                type: string;
            };
        };
    }[];
    CalibrationType: {
        type: string;
    }[];
    CalibrationUnit: {
        type: string;
        enum: string[];
    }[];
    CASLType: {
        type: string;
        enum: string[];
    }[];
    CapManufacturer: {
        type: string;
    }[];
    CapManufacturersModelName: {
        type: string;
    }[];
    CellType: {
        type: string;
    }[];
    ChemicalShiftOffset: {
        type: string;
    }[];
    ChemicalShiftReference: {
        type: string;
    }[];
    ChunkTransformationMatrix: {
        anyOf: {
            type: string;
            minItems: number;
            maxItems: number;
            items: {
                type: string;
                minItems: number;
                maxItems: number;
                items: {
                    type: string;
                };
            };
        }[];
    }[];
    ChunkTransformationMatrixAxis: {
        type: string;
        minItems: number;
        maxItems: number;
        items: {
            type: string;
        };
    }[];
    Code: {
        type: string;
    }[];
    CodeValue: {
        type: string;
    }[];
    CodeMeaning: {
        type: string;
    }[];
    CodingSchemeDesignator: {
        type: string;
    }[];
    CodingSchemeVersion: {
        type: string;
    }[];
    CodeURL: {
        type: string;
    }[];
    CogAtlasID: {
        type: string;
    }[];
    CogPOID: {
        type: string;
    }[];
    CoilCombinationMethod: {
        type: string;
    }[];
    Columns: {
        type: string;
        items: {
            type: string;
        };
    }[];
    Container: {
        type: string;
        properties: {
            Type: {
                type: string;
            };
            Tag: {
                type: string;
            };
            URI: {
                type: string;
            };
        };
    }[];
    ContainerTag: {
        type: string;
    }[];
    ContainerType: {
        type: string;
    }[];
    ContainerURI: {
        type: string;
    }[];
    ContinuousHeadLocalization: {
        type: string;
    }[];
    ContrastBolusIngredient: {
        type: string;
        enum: string[];
    }[];
    CoordinateReportStrategy: {
        type: string;
        enum: string[];
    }[];
    Curators: {
        type: string;
        items: {
            type: string;
        };
    }[];
    DCOffsetCorrection: {
        type: string;
    }[];
    Database: {
        type: string;
    }[];
    Dataset: {
        type: string;
    }[];
    DatasetDOI: {
        type: string;
    }[];
    DatasetLinks: {
        type: string;
        additionalProperties: {
            type: string;
        };
    }[];
    DatasetType: {
        type: string;
        enum: string[];
    }[];
    DecayCorrectionFactor: {
        type: string;
        items: {
            type: string;
        };
    }[];
    DeidentificationMethod: {
        type: string;
        items: {
            type: string;
        };
    }[];
    DeidentificationMethodCodeSequence: {
        type: string;
        items: {
            type: string;
            properties: {
                CodeValue: {
                    type: string;
                };
                CodeMeaning: {
                    type: string;
                };
                CodingSchemeDesignator: {
                    type: string;
                };
                CodingSchemeVersion: {
                    type: string;
                };
            };
        };
    }[];
    DelayAfterTrigger: {
        type: string;
    }[];
    DelayTime: {
        type: string;
    }[];
    Delimiter: {
        type: string;
    }[];
    Density: {
        anyOf: ({
            type: string;
            additionalProperties?: undefined;
        } | {
            type: string;
            additionalProperties: {
                type: string;
            };
        })[];
    }[];
    Derivative: {
        type: string;
    }[];
    DerivedFrom: {
        type: string;
    }[];
    Description: {
        type: string;
    }[];
    DetectorType: {
        anyOf: ({
            type: string;
            enum?: undefined;
        } | {
            type: string;
            enum: string[];
        })[];
    }[];
    Descriptors: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    DeviceSerialNumber: {
        type: string;
    }[];
    DewarPosition: {
        type: string;
    }[];
    DigitizedHeadPoints: {
        type: string;
    }[];
    DigitizedHeadPointsCoordinateSystem: {
        type: string;
        enum: string[];
    }[];
    DigitizedHeadPointsCoordinateSystemDescription: {
        type: string;
    }[];
    DigitizedHeadPointsCoordinateUnits: {
        type: string;
        enum: string[];
    }[];
    DigitizedLandmarks: {
        type: string;
    }[];
    DispersionConstant: {
        type: string;
    }[];
    DispersionCorrected: {
        type: string;
    }[];
    DOI: {
        type: string;
    }[];
    DoseCalibrationFactor: {
        type: string;
    }[];
    DwellTime: {
        type: string;
    }[];
    ECGChannelCount: {
        type: string;
        minimum: number;
    }[];
    ECOGChannelCount: {
        type: string;
        minimum: number;
    }[];
    EEGChannelCount: {
        type: string;
        minimum: number;
    }[];
    EEGCoordinateSystem: {
        type: string;
        enum: string[];
    }[];
    EEGCoordinateSystemDescription: {
        type: string;
    }[];
    EEGCoordinateUnits: {
        type: string;
        enum: string[];
    }[];
    EEGGround: {
        type: string;
    }[];
    EEGPlacementScheme: {
        type: string;
    }[];
    EEGReference: {
        type: string;
    }[];
    ElectrodeMaterial: {
        type: string;
    }[];
    ElectrodeType: {
        type: string;
    }[];
    EMGChannelCount: {
        type: string;
        minimum: number;
    }[];
    EMGCoordinateSystem: {
        type: string;
        enum: string[];
    }[];
    EMGCoordinateSystemDescription: {
        type: string;
    }[];
    EMGCoordinateUnits: {
        type: string;
        enum: string[];
    }[];
    EMGGround: {
        type: string;
    }[];
    EMGPlacementScheme: {
        type: string;
        enum: string[];
    }[];
    EMGPlacementSchemeDescription: {
        type: string;
    }[];
    EMGReference: {
        type: string;
    }[];
    EOGChannelCount: {
        type: string;
        minimum: number;
    }[];
    EchoAcquisition: {
        type: string;
    }[];
    EchoTime: ({
        exclusiveMinimum?: undefined;
        anyOf: ({
            items?: undefined;
            type: string;
            exclusiveMinimum: number;
        } | {
            exclusiveMinimum?: undefined;
            type: string;
            items: {
                type: string;
                exclusiveMinimum: number;
            };
        })[];
        type?: undefined;
    } | {
        anyOf?: undefined;
        type: string;
        exclusiveMinimum: number;
    })[];
    EchoTime1: {
        type: string;
        exclusiveMinimum: number;
    }[];
    EchoTime2: {
        type: string;
        exclusiveMinimum: number;
    }[];
    EditCondition: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    EditPulse: {
        type: string;
        additionalProperties: {
            type: string;
            properties: {
                FrequencyOffset: {
                    anyOf: ({
                        items?: undefined;
                        type: string;
                    } | {
                        type: string;
                        items: {
                            type: string;
                        };
                    })[];
                };
                PulseDuration: {
                    type: string;
                };
            };
        };
    }[];
    EditTarget: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    EffectiveEchoSpacing: {
        type: string;
        exclusiveMinimum: number;
    }[];
    ElectricalStimulation: {
        type: string;
    }[];
    ElectricalStimulationParameters: {
        type: string;
    }[];
    ElectrodeManufacturer: {
        type: string;
    }[];
    ElectrodeManufacturersModelName: {
        type: string;
    }[];
    EncodingTechnique: {
        type: string;
    }[];
    EpochLength: {
        type: string;
        minimum: number;
    }[];
    EstimationAlgorithm: {
        type: string;
    }[];
    EstimationReference: {
        type: string;
    }[];
    EthicsApprovals: {
        type: string;
        items: {
            type: string;
        };
    }[];
    EyeTrackerDistance: {
        anyOf: ({
            items?: undefined;
            type: string;
            minItems?: undefined;
            maxItems?: undefined;
        } | {
            type: string;
            minItems: number;
            maxItems: number;
            items: {
                type: string;
            };
        })[];
    }[];
    EyeTrackingMethod: {
        type: string;
    }[];
    FiducialsCoordinateSystem: {
        type: string;
        enum: string[];
    }[];
    FiducialsCoordinateSystemDescription: {
        type: string;
    }[];
    FiducialsCoordinateUnits: {
        type: string;
        enum: string[];
    }[];
    FiducialsCoordinates: {
        type: string;
        additionalProperties: {
            type: string;
            minItems: number;
            maxItems: number;
            items: {
                type: string;
            };
        };
    }[];
    FiducialsDescription: {
        type: string;
    }[];
    FlipAngle: {
        anyOf: ({
            items?: undefined;
            type: string;
            maximum: number;
            exclusiveMinimum: number;
        } | {
            exclusiveMinimum?: undefined;
            maximum?: undefined;
            type: string;
            items: {
                type: string;
                maximum: number;
                exclusiveMinimum: number;
            };
        })[];
    }[];
    OnsetSource: {
        type: string;
    }[];
    Format: {
        type: string;
        enum: string[];
    }[];
    FrameAcquisitionDuration: {
        type: string;
        exclusiveMinimum: number;
    }[];
    FrameDuration: {
        type: string;
        items: {
            type: string;
        };
    }[];
    FrameTimesStart: {
        type: string;
        items: {
            type: string;
        };
    }[];
    FrequencyOffset: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    Funding: {
        type: string;
        items: {
            type: string;
        };
    }[];
    Gain: {
        type: string;
    }[];
    GeneratedBy: {
        type: string;
        minItems: number;
        items: {
            type: string;
            required: string[];
            properties: {
                Name: {
                    type: string;
                };
                Version: {
                    type: string;
                };
                Description: {
                    type: string;
                };
                CodeURL: {
                    type: string;
                };
                Container: {
                    type: string;
                    properties: {
                        Type: {
                            type: string;
                        };
                        Tag: {
                            type: string;
                        };
                        URI: {
                            type: string;
                        };
                    };
                };
            };
        };
    }[];
    GeneticLevel: {
        anyOf: ({
            items?: undefined;
            type: string;
            enum: string[];
        } | {
            enum?: undefined;
            type: string;
            items: {
                type: string;
                enum: string[];
            };
        })[];
    }[];
    Genetics: {
        type: string;
        required: string[];
        properties: {
            Dataset: {
                type: string;
            };
            Database: {
                type: string;
            };
            Descriptors: {
                anyOf: ({
                    items?: undefined;
                    type: string;
                } | {
                    type: string;
                    items: {
                        type: string;
                    };
                })[];
            };
        };
    }[];
    GradientSetType: {
        type: string;
    }[];
    GYROChannelCount: {
        type: string;
        minimum: number;
    }[];
    HED: {
        anyOf: ({
            additionalProperties?: undefined;
            type: string;
        } | {
            type: string;
            additionalProperties: {
                type: string;
            };
        })[];
    }[];
    HEDVersion: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    Haematocrit: {
        type: string;
    }[];
    HardcopyDeviceSoftwareVersion: {
        type: string;
    }[];
    HardwareFilters: {
        anyOf: ({
            enum?: undefined;
            type: string;
            additionalProperties: {
                type: string;
            };
        } | {
            additionalProperties?: undefined;
            type: string;
            enum: string[];
        })[];
    }[];
    HeadCircumference: {
        type: string;
        exclusiveMinimum: number;
    }[];
    HeadCoilCoordinateSystem: {
        type: string;
        enum: string[];
    }[];
    HeadCoilCoordinateSystemDescription: {
        type: string;
    }[];
    HeadCoilCoordinateUnits: {
        type: string;
        enum: string[];
    }[];
    HeadCoilCoordinates: {
        type: string;
        additionalProperties: {
            type: string;
            minItems: number;
            maxItems: number;
            items: {
                type: string;
            };
        };
    }[];
    HeadCoilFrequency: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    HeadStabilization: {
        type: string;
    }[];
    HowToAcknowledge: {
        type: string;
    }[];
    ImageAcquisitionProtocol: {
        type: string;
    }[];
    ImageDecayCorrected: {
        type: string;
    }[];
    ImageDecayCorrectionTime: {
        type: string;
    }[];
    Immersion: {
        type: string;
    }[];
    InfusionRadioactivity: {
        type: string;
    }[];
    InfusionSpeed: {
        type: string;
    }[];
    InfusionSpeedUnits: {
        type: string;
    }[];
    InfusionStart: {
        type: string;
    }[];
    InjectedMass: {
        anyOf: ({
            enum?: undefined;
            type: string;
        } | {
            type: string;
            enum: string[];
        })[];
    }[];
    InjectedMassPerWeight: {
        type: string;
    }[];
    InjectedMassPerWeightUnits: {
        type: string;
    }[];
    InjectedMassUnits: {
        anyOf: ({
            enum?: undefined;
            type: string;
        } | {
            type: string;
            enum: string[];
        })[];
    }[];
    InjectedRadioactivity: {
        type: string;
    }[];
    InjectedRadioactivityUnits: {
        type: string;
    }[];
    InjectedVolume: {
        type: string;
    }[];
    InjectionEnd: {
        type: string;
    }[];
    InjectionStart: {
        type: string;
    }[];
    InstitutionAddress: {
        type: string;
    }[];
    InstitutionName: {
        type: string;
    }[];
    InstitutionalDepartmentName: {
        type: string;
    }[];
    Instructions: {
        type: string;
    }[];
    IntendedFor: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                anyOf: {
                    type: string;
                }[];
            };
        })[];
    }[];
    InterelectrodeDistance: {
        type: string;
    }[];
    InversionTime: {
        type: string;
        exclusiveMinimum: number;
    }[];
    JNTANGChannelCount: {
        type: string;
        minimum: number;
    }[];
    Keywords: {
        type: string;
        items: {
            type: string;
        };
    }[];
    LabelingDistance: {
        type: string;
    }[];
    LabelingDuration: {
        anyOf: ({
            items?: undefined;
            type: string;
            minimum: number;
        } | {
            minimum?: undefined;
            type: string;
            items: {
                type: string;
                minimum: number;
            };
        })[];
    }[];
    LabelingEfficiency: {
        type: string;
        exclusiveMinimum: number;
    }[];
    LabelingLocationDescription: {
        type: string;
    }[];
    LabelingOrientation: {
        type: string;
        items: {
            type: string;
        };
    }[];
    LabelingPulseAverageB1: {
        type: string;
        exclusiveMinimum: number;
    }[];
    LabelingPulseAverageGradient: {
        type: string;
        exclusiveMinimum: number;
    }[];
    LabelingPulseDuration: {
        type: string;
        exclusiveMinimum: number;
    }[];
    LabelingPulseFlipAngle: {
        type: string;
        maximum: number;
        exclusiveMinimum: number;
    }[];
    LabelingPulseInterval: {
        type: string;
        exclusiveMinimum: number;
    }[];
    LabelingPulseMaximumGradient: {
        type: string;
        exclusiveMinimum: number;
    }[];
    LabelingSlabThickness: {
        type: string;
        exclusiveMinimum: number;
    }[];
    LATENCYChannelCount: {
        type: string;
        minimum: number;
    }[];
    Levels: {
        type: string;
        additionalProperties: {
            anyOf: ({
                type: string;
                properties?: undefined;
            } | {
                type: string;
                properties: {
                    TermURL: {
                        type: string;
                    };
                    Description: {
                        type: string;
                    };
                };
            })[];
        };
    }[];
    LevelType: {
        type: string;
    }[];
    License: {
        type: string;
    }[];
    LongName: {
        type: string;
    }[];
    LookLocker: {
        type: string;
    }[];
    M0Estimate: {
        type: string;
        exclusiveMinimum: number;
    }[];
    M0Type: {
        type: string;
        enum: string[];
    }[];
    MAGNChannelCount: {
        type: string;
        minimum: number;
    }[];
    MEGChannelCount: {
        type: string;
        minimum: number;
    }[];
    MEGCoordinateSystem: {
        type: string;
        enum: string[];
    }[];
    MEGCoordinateSystemDescription: {
        type: string;
    }[];
    MEGCoordinateUnits: {
        type: string;
        enum: string[];
    }[];
    MEGREFChannelCount: {
        type: string;
        minimum: number;
    }[];
    MISCChannelCount: {
        type: string;
        minimum: number;
    }[];
    MotionChannelCount: {
        type: string;
        minimum: number;
    }[];
    MRAcquisitionType: {
        type: string;
        enum: string[];
    }[];
    MRTransmitCoilSequence: {
        type: string;
    }[];
    MTNumberOfPulses: {
        type: string;
    }[];
    MTOffsetFrequency: {
        type: string;
    }[];
    MTPulseBandwidth: {
        type: string;
    }[];
    MTPulseDuration: {
        type: string;
    }[];
    MTPulseShape: {
        type: string;
        enum: string[];
    }[];
    MTState: {
        type: string;
    }[];
    MagneticFieldStrength: {
        type: string;
    }[];
    Magnification: {
        type: string;
        exclusiveMinimum: number;
    }[];
    Manual: {
        type: string;
    }[];
    Manufacturer: {
        type: string;
    }[];
    ManufacturersModelName: {
        type: string;
    }[];
    MatrixCoilMode: {
        type: string;
    }[];
    MatrixSize: {
        type: string;
        minItems: number;
        maxItems: number;
        items: {
            type: string;
            minimum: number;
        };
    }[];
    MaxMovement: {
        type: string;
    }[];
    MaximalCalibrationError: {
        type: string;
    }[];
    Maximum: {
        type: string;
    }[];
    MeasurementToolMetadata: {
        type: string;
        properties: {
            TermURL: {
                type: string;
            };
            Description: {
                type: string;
            };
        };
    }[];
    MetaboliteAvail: {
        type: string;
    }[];
    MetaboliteMethod: {
        type: string;
    }[];
    MetaboliteRecoveryCorrectionApplied: {
        type: string;
    }[];
    Minimum: {
        type: string;
    }[];
    MiscChannelCount: {
        type: string;
        minimum: number;
    }[];
    MissingValues: {
        type: string;
    }[];
    MixingTime: {
        type: string;
    }[];
    ModeOfAdministration: {
        type: string;
    }[];
    MolarActivity: {
        type: string;
    }[];
    MolarActivityMeasTime: {
        type: string;
    }[];
    MolarActivityUnits: {
        type: string;
    }[];
    MultibandAccelerationFactor: {
        type: string;
    }[];
    MultipartID: {
        type: string;
    }[];
    NegativeContrast: {
        type: string;
    }[];
    NIRSChannelCount: {
        type: string;
        minimum: number;
    }[];
    NIRSSourceOptodeCount: {
        type: string;
        minimum: number;
    }[];
    NIRSDetectorOptodeCount: {
        type: string;
        minimum: number;
    }[];
    NIRSPlacementScheme: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    NIRSCoordinateSystem: {
        type: string;
        enum: string[];
    }[];
    NIRSCoordinateSystemDescription: {
        type: string;
    }[];
    NIRSCoordinateUnits: {
        type: string;
        enum: string[];
    }[];
    NIRSCoordinateProcessingDescription: {
        type: string;
    }[];
    NonlinearGradientCorrection: {
        type: string;
    }[];
    NumberOfSpectralPoints: {
        type: string;
    }[];
    NumberOfTransients: {
        type: string;
    }[];
    NumberOfVolumesDiscardedByScanner: {
        type: string;
        minimum: number;
    }[];
    NumberOfVolumesDiscardedByUser: {
        type: string;
        minimum: number;
    }[];
    NumberReceiveCoilActiveElements: {
        type: string;
    }[];
    NumberShots: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    NumberTransmitCoilActiveElements: {
        type: string;
    }[];
    NumericalAperture: {
        type: string;
        exclusiveMinimum: number;
    }[];
    OperatingSystem: {
        type: string;
    }[];
    ORNTChannelCount: {
        type: string;
        minimum: number;
    }[];
    OtherAcquisitionParameters: {
        type: string;
    }[];
    OuterVolumeSuppression: {
        type: string;
    }[];
    PASLType: {
        type: string;
    }[];
    PCASLType: {
        type: string;
        enum: string[];
    }[];
    ParallelAcquisitionTechnique: {
        type: string;
    }[];
    ParallelReductionFactorInPlane: {
        type: string;
    }[];
    ParallelReductionFactorOutOfPlane: {
        type: string;
    }[];
    ParentCoordinateSystem: {
        type: string;
    }[];
    PartialFourier: {
        type: string;
    }[];
    PartialFourierDirection: {
        type: string;
    }[];
    PharmaceuticalDoseAmount: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    PharmaceuticalDoseRegimen: {
        type: string;
    }[];
    PharmaceuticalDoseTime: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    PharmaceuticalDoseUnits: {
        type: string;
    }[];
    PharmaceuticalName: {
        type: string;
    }[];
    PhaseEncodingDirection: {
        type: string;
        enum: string[];
    }[];
    PhotoDescription: {
        type: string;
    }[];
    PhysioType: {
        type: string;
        enum: string[];
    }[];
    PixelSize: {
        type: string;
        minItems: number;
        maxItems: number;
        items: {
            type: string;
            minimum: number;
        };
    }[];
    PixelSizeUnits: {
        type: string;
        enum: string[];
    }[];
    PlasmaAvail: {
        type: string;
    }[];
    PlasmaFreeFraction: {
        type: string;
        minimum: number;
        maximum: number;
    }[];
    PlasmaFreeFractionMethod: {
        type: string;
    }[];
    POSChannelCount: {
        type: string;
        minimum: number;
    }[];
    PostLabelingDelay: {
        anyOf: ({
            items?: undefined;
            type: string;
            minimum: number;
        } | {
            minimum?: undefined;
            type: string;
            items: {
                type: string;
                minimum: number;
            };
        })[];
    }[];
    PowerLineFrequency: {
        anyOf: ({
            enum?: undefined;
            type: string;
            exclusiveMinimum: number;
        } | {
            exclusiveMinimum?: undefined;
            type: string;
            enum: string[];
        })[];
    }[];
    Preamplification: {
        type: string;
    }[];
    PromptRate: {
        type: string;
        items: {
            type: string;
        };
    }[];
    PulseDuration: {
        type: string;
    }[];
    PulseSequenceDetails: {
        type: string;
    }[];
    PulseSequencePulses: {
        type: string;
        items: {
            type: string;
        };
    }[];
    PulseSequenceTiming: {
        type: string;
        items: {
            type: string;
        };
    }[];
    PulseSequenceType: {
        type: string;
    }[];
    PupilFitMethod: {
        type: string;
    }[];
    Purity: {
        type: string;
        minimum: number;
        maximum: number;
    }[];
    RRID: {
        type: string;
    }[];
    RandomRate: {
        type: string;
        items: {
            type: string;
        };
    }[];
    RawDataFilters: {
        type: string;
    }[];
    RawSources: {
        type: string;
        items: {
            type: string;
        };
    }[];
    ReceiveCoilActiveElements: {
        type: string;
    }[];
    ReceiveCoilName: {
        type: string;
    }[];
    ReceiveGain: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    ReconFilterSize: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    ReconFilterType: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    ReconMethodImplementationVersion: {
        type: string;
    }[];
    ReconMethodName: {
        type: string;
    }[];
    ReconMethodParameterLabels: {
        type: string;
        items: {
            type: string;
        };
    }[];
    ReconMethodParameterUnits: {
        type: string;
        items: {
            type: string;
        };
    }[];
    ReconMethodParameterValues: {
        type: string;
        items: {
            type: string;
        };
    }[];
    RecordedEye: {
        type: string;
        enum: string[];
    }[];
    RecordingDuration: {
        type: string;
    }[];
    RecordingType: {
        type: string;
        enum: string[];
    }[];
    ReferencesAndLinks: {
        type: string;
        items: {
            type: string;
        };
    }[];
    ReferenceSignal: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    RepetitionTime: {
        type: string;
        exclusiveMinimum: number;
    }[];
    RepetitionTimeExcitation: {
        type: string;
        minimum: number;
    }[];
    RepetitionTimePreparation: {
        anyOf: ({
            items?: undefined;
            type: string;
            minimum: number;
        } | {
            minimum?: undefined;
            type: string;
            items: {
                type: string;
                minimum: number;
            };
        })[];
    }[];
    Resolution: {
        anyOf: ({
            additionalProperties?: undefined;
            type: string;
        } | {
            type: string;
            additionalProperties: {
                type: string;
            };
        })[];
    }[];
    ResonantNucleus: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
                minItems: number;
                maxItems: number;
            };
        })[];
    }[];
    RotationOrder: {
        type: string;
        enum: string[];
    }[];
    RotationRule: {
        type: string;
        enum: string[];
    }[];
    SEEGChannelCount: {
        type: string;
        minimum: number;
    }[];
    SampleCoordinateSystem: {
        type: string;
        enum: string[];
    }[];
    SampleEmbedding: {
        type: string;
    }[];
    SampleEnvironment: {
        type: string;
        enum: string[];
    }[];
    SampleExtractionInstitution: {
        type: string;
    }[];
    SampleExtractionProtocol: {
        type: string;
    }[];
    SampleFixation: {
        type: string;
    }[];
    SampleOrigin: {
        type: string;
        enum: string[];
    }[];
    SamplePrimaryAntibody: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    SampleSecondaryAntibody: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    SampleStaining: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    SamplingFrequency: ({
        anyOf?: undefined;
        type: string;
    } | {
        type?: undefined;
        anyOf: ({
            enum?: undefined;
            type: string;
        } | {
            type: string;
            enum: string[];
        })[];
    })[];
    SamplingFrequencyEffective: {
        type: string;
    }[];
    ScaleFactor: {
        type: string;
        items: {
            type: string;
        };
    }[];
    ScanDate: {
        type: string;
    }[];
    ScanOptions: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    ScanStart: {
        type: string;
    }[];
    ScanningSequence: ({
        enum?: undefined;
        type?: undefined;
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    } | {
        anyOf?: undefined;
        type: string;
        enum: string[];
    })[];
    ScatterFraction: {
        type: string;
        items: {
            type: string;
            minimum: number;
            maximum: number;
        };
    }[];
    ScreenDistance: {
        anyOf: ({
            items?: undefined;
            enum?: undefined;
            minItems?: undefined;
            maxItems?: undefined;
            type: string;
        } | {
            enum?: undefined;
            type: string;
            minItems: number;
            maxItems: number;
            items: {
                type: string;
            };
        } | {
            items?: undefined;
            minItems?: undefined;
            maxItems?: undefined;
            type: string;
            enum: string[];
        })[];
    }[];
    ScreenOrigin: {
        type: string;
        minItems: number;
        maxItems: number;
        items: {
            type: string;
            enum: string[];
        };
    }[];
    ScreenRefreshRate: {
        type: string;
    }[];
    ScreenResolution: {
        anyOf: ({
            enum?: undefined;
            type: string;
            minItems: number;
            maxItems: number;
            items: {
                type: string;
            };
        } | {
            items?: undefined;
            minItems?: undefined;
            maxItems?: undefined;
            type: string;
            enum: string[];
        })[];
    }[];
    ScreenSize: {
        anyOf: ({
            enum?: undefined;
            type: string;
            minItems: number;
            maxItems: number;
            items: {
                type: string;
            };
        } | {
            items?: undefined;
            minItems?: undefined;
            maxItems?: undefined;
            type: string;
            enum: string[];
        })[];
    }[];
    SequenceName: {
        type: string;
    }[];
    SequenceVariant: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    ShortChannelCount: {
        type: string;
        minimum: number;
    }[];
    SinglesRate: {
        type: string;
        items: {
            type: string;
        };
    }[];
    SkinPreparation: {
        type: string;
    }[];
    SkullStripped: {
        type: string;
    }[];
    SliceEncodingDirection: {
        type: string;
        enum: string[];
    }[];
    SliceThickness: {
        type: string;
        exclusiveMinimum: number;
    }[];
    SliceTiming: {
        type: string;
        items: {
            type: string;
            minimum: number;
        };
    }[];
    SmallDelta: {
        anyOf: ({
            items?: undefined;
            type: string;
            exclusiveMinimum: number;
        } | {
            exclusiveMinimum?: undefined;
            type: string;
            items: {
                type: string;
                exclusiveMinimum: number;
            };
        })[];
    }[];
    SoftwareFilters: {
        anyOf: ({
            enum?: undefined;
            type: string;
            additionalProperties: {
                type: string;
            };
        } | {
            additionalProperties?: undefined;
            type: string;
            enum: string[];
        })[];
    }[];
    SoftwareName: {
        type: string;
    }[];
    SoftwareRRID: {
        type: string;
    }[];
    SoftwareVersion: {
        type: string;
    }[];
    SoftwareVersions: {
        type: string;
    }[];
    SourceDatasets: {
        type: string;
        items: {
            type: string;
            properties: {
                URL: {
                    type: string;
                };
                DOI: {
                    type: string;
                };
                Version: {
                    type: string;
                };
            };
        };
    }[];
    Sources: {
        type: string;
        items: {
            type: string;
        };
    }[];
    SourceType: {
        type: string;
    }[];
    SpatialAxes: {
        type: string;
    }[];
    SpatialReference: {
        anyOf: ({
            additionalProperties?: undefined;
            type: string;
            enum: string[];
        } | {
            additionalProperties?: undefined;
            enum?: undefined;
            type: string;
        } | {
            enum?: undefined;
            type: string;
            additionalProperties: {
                anyOf: ({
                    type: string;
                    enum: string[];
                } | {
                    enum?: undefined;
                    type: string;
                })[];
            };
        })[];
    }[];
    Species: {
        type: string;
    }[];
    SpecificRadioactivity: {
        anyOf: ({
            enum?: undefined;
            type: string;
        } | {
            type: string;
            enum: string[];
        })[];
    }[];
    SpecificRadioactivityMeasTime: {
        type: string;
    }[];
    SpecificRadioactivityUnits: {
        anyOf: ({
            enum?: undefined;
            type: string;
        } | {
            type: string;
            enum: string[];
        })[];
    }[];
    SpectralWidth: {
        type: string;
    }[];
    SpectrometerFrequency: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
                minItems: number;
                maxItems: number;
            };
        })[];
    }[];
    SpoilingGradientDuration: {
        type: string;
    }[];
    SpoilingGradientMoment: {
        type: string;
    }[];
    SpoilingRFPhaseIncrement: {
        type: string;
    }[];
    SpoilingState: {
        type: string;
    }[];
    SpoilingType: {
        type: string;
        enum: string[];
    }[];
    StartTime: {
        type: string;
    }[];
    StationName: {
        type: string;
    }[];
    StimulusPresentation: {
        type: string;
        properties: {
            OperatingSystem: {
                type: string;
            };
            ScreenDistance: {
                anyOf: ({
                    items?: undefined;
                    enum?: undefined;
                    minItems?: undefined;
                    maxItems?: undefined;
                    type: string;
                } | {
                    enum?: undefined;
                    type: string;
                    minItems: number;
                    maxItems: number;
                    items: {
                        type: string;
                    };
                } | {
                    items?: undefined;
                    minItems?: undefined;
                    maxItems?: undefined;
                    type: string;
                    enum: string[];
                })[];
            };
            ScreenOrigin: {
                type: string;
                minItems: number;
                maxItems: number;
                items: {
                    type: string;
                    enum: string[];
                };
            };
            ScreenRefreshRate: {
                type: string;
            };
            ScreenResolution: {
                anyOf: ({
                    enum?: undefined;
                    type: string;
                    minItems: number;
                    maxItems: number;
                    items: {
                        type: string;
                    };
                } | {
                    items?: undefined;
                    minItems?: undefined;
                    maxItems?: undefined;
                    type: string;
                    enum: string[];
                })[];
            };
            ScreenSize: {
                anyOf: ({
                    enum?: undefined;
                    type: string;
                    minItems: number;
                    maxItems: number;
                    items: {
                        type: string;
                    };
                } | {
                    items?: undefined;
                    minItems?: undefined;
                    maxItems?: undefined;
                    type: string;
                    enum: string[];
                })[];
            };
            SoftwareName: {
                type: string;
            };
            SoftwareRRID: {
                type: string;
            };
            SoftwareVersion: {
                type: string;
            };
            Code: {
                type: string;
            };
        };
    }[];
    SubjectArtefactDescription: {
        type: string;
    }[];
    TablePosition: {
        type: string;
        minItems: number;
        maxItems: number;
        items: {
            type: string;
        };
    }[];
    TaskDescription: {
        type: string;
    }[];
    TaskName: {
        type: string;
    }[];
    TermURL: {
        type: string;
    }[];
    TimeZero: {
        type: string;
    }[];
    TissueDeformationScaling: {
        type: string;
        exclusiveMinimum: number;
    }[];
    TissueOrigin: {
        type: string;
        enum: string[];
    }[];
    TotalAcquiredPairs: {
        type: string;
        exclusiveMinimum: number;
    }[];
    TotalReadoutTime: {
        type: string;
    }[];
    TracerMolecularWeight: {
        type: string;
    }[];
    TracerMolecularWeightUnits: {
        type: string;
    }[];
    TracerName: {
        type: string;
    }[];
    TracerRadLex: {
        type: string;
    }[];
    TracerRadionuclide: {
        type: string;
    }[];
    TracerSNOMED: {
        type: string;
    }[];
    TubingLength: {
        type: string;
    }[];
    TriggerChannelCount: {
        type: string;
        minimum: number;
    }[];
    TrackedPointsCount: {
        type: string;
    }[];
    TrackingSystemName: {
        type: string;
    }[];
    TubingType: {
        type: string;
    }[];
    Type: {
        type: string;
        enum: string[];
    }[];
    Units: {
        type: string;
    }[];
    URL: {
        type: string;
    }[];
    VascularCrushing: {
        type: string;
    }[];
    VascularCrushingVENC: {
        anyOf: ({
            items?: undefined;
            type: string;
        } | {
            type: string;
            items: {
                type: string;
            };
        })[];
    }[];
    Version: {
        type: string;
    }[];
    VolumeAffineMatrix: {
        type: string;
        minItems: number;
        maxItems: number;
        items: {
            type: string;
            minItems: number;
            maxItems: number;
            items: {
                type: string;
            };
        };
    }[];
    VELChannelCount: {
        type: string;
        minimum: number;
    }[];
    VisionCorrection: {
        type: string;
    }[];
    VolumeTiming: {
        type: string;
        minItems: number;
        items: {
            type: string;
        };
    }[];
    WaterSuppression: {
        type: string;
    }[];
    WaterSuppressionTechnique: {
        type: string;
    }[];
    WholeBloodAvail: {
        type: string;
    }[];
    WithdrawalRate: {
        type: string;
    }[];
    iEEGCoordinateProcessingDescription: {
        type: string;
    }[];
    iEEGCoordinateProcessingReference: {
        type: string;
    }[];
    iEEGCoordinateSystem: {
        type: string;
        enum: string[];
    }[];
    iEEGCoordinateSystemDescription: {
        type: string;
    }[];
    iEEGCoordinateUnits: {
        type: string;
        enum: string[];
    }[];
    iEEGElectrodeGroups: {
        type: string;
    }[];
    iEEGGround: {
        type: string;
    }[];
    iEEGPlacementScheme: {
        type: string;
    }[];
    iEEGReference: {
        type: string;
    }[];
};
export declare const bidsEntityNames: string[];
export declare const bidsIndexNames: string[];
export declare const bidsFileExtensions: string[];
