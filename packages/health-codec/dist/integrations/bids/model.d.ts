/** Generated from BIDS 1.11.2; CC BY 4.0 BIDS Contributors. See docs/files/BIDS.md and LICENSE. Do not edit. */
/** Optional object keys may be absent; the parser never produces an explicit undefined JSON value. */
export type BidsJsonValue = null | boolean | number | string | readonly BidsJsonValue[] | {
    readonly [key: string]: BidsJsonValue | undefined;
};
/** Known fields are shape-checked. Modality requirements, formats and cross-field rules require a full BIDS validator. */
export interface BidsMetadata {
    /** Number of acceleration channels. */
    readonly "ACCELChannelCount"?: number;
    /** Coordinates of the `AnchorElectrode` in the parent (anatomical) coordinate system.
     * This should be an array of numbers of length 3, in the units given in
     * `EMGCoordinateSystemUnits` within the JSON object named in `ParentCoordinateSystem`. */
    readonly "AnchorCoordinates"?: readonly (number)[];
    /** Name of the electrode in the child (device) coordinate system whose coordinates in
     * the parent (anatomical) coordinate system are given in `AnchorCoordinates`. */
    readonly "AnchorElectrode"?: string;
    /** Text acknowledging contributions of individuals or institutions beyond
     * those listed in Authors or Funding. */
    readonly "Acknowledgements"?: string;
    /** Duration (in seconds) of scan acquisition, including all volumes for multi-volume scans.
     * Corresponds to [DICOM Tag (0018,9073)](https://www.dicomlookup.com/dicomtags/(0018,9073))
     * `Acquisition Duration`.
     * Unit: s */
    readonly "AcquisitionDuration"?: number;
    /** Type of acquisition of the PET data (for example, `"list mode"`). */
    readonly "AcquisitionMode"?: string;
    /** An array of numbers with a length of 3, in millimeters.
     * This field denotes the original acquisition voxel size,
     * excluding any inter-slice gaps and before any interpolation or resampling
     * within reconstruction or image processing.
     * Any point spread function effects, for example due to T2-blurring,
     * that would decrease the effective resolution are not considered here. */
    readonly "AcquisitionVoxelSize"?: readonly (number)[];
    /** Details of anaesthesia used, if any. */
    readonly "Anaesthesia"?: string;
    /** Methodology or methodologies used to analyze the `"GeneticLevel"`.
     * Values MUST be taken from the
     * [database of Genotypes and Phenotypes
     * (dbGaP)](https://www.ncbi.nlm.nih.gov/gap/advanced_search/)
     * under /Study/Molecular Data Type (for example, SNP Genotypes (Array) or
     * Methylation (CpG). */
    readonly "AnalyticalApproach"?: string | readonly (string)[];
    /** The path(s) to the anatomical MR image file(s), if present,
     * to which the associated MRS data file corresponds.
     * Contains one or more [BIDS URIs](SPEC_ROOT/common-principles.md#bids-uri). */
    readonly "AnatomicalImage"?: string | readonly (string)[];
    /** Defines the coordinate system for the anatomical landmarks.
     * See the [Coordinate Systems Appendix](SPEC_ROOT/appendices/coordinate-systems.md)
     * for a list of restricted keywords for coordinate systems.
     * If `"Other"`, provide definition of the coordinate system in
     * `"AnatomicalLandmarkCoordinateSystemDescription"`. */
    readonly "AnatomicalLandmarkCoordinateSystem"?: "CTF" | "ElektaNeuromag" | "NeuromagElektaMEGIN" | "4DBti" | "KitYokogawa" | "ChietiItab" | "Other" | "CapTrak" | "EEGLAB" | "EEGLAB-HJ" | "ICBM452AirSpace" | "ICBM452Warp5Space" | "IXI549Space" | "fsaverage" | "fsaverageSym" | "fsLR" | "MNIColin27" | "MNI152Lin" | "MNI152NLin2009aSym" | "MNI152NLin2009bSym" | "MNI152NLin2009cSym" | "MNI152NLin2009aAsym" | "MNI152NLin2009bAsym" | "MNI152NLin2009cAsym" | "MNI152NLin6Sym" | "MNI152NLin6Asym" | "MNI305" | "NIHPD" | "OASIS30AntsOASISAnts" | "OASIS30Atropos" | "Talairach" | "UNCInfant" | "fsaverage3" | "fsaverage4" | "fsaverage5" | "fsaverage6" | "fsaveragesym" | "UNCInfant0V21" | "UNCInfant1V21" | "UNCInfant2V21" | "UNCInfant0V22" | "UNCInfant1V22" | "UNCInfant2V22" | "UNCInfant0V23" | "UNCInfant1V23" | "UNCInfant2V23";
    /** Free-form text description of the coordinate system.
     * May also include a link to a documentation page or paper describing the
     * system in greater detail. */
    readonly "AnatomicalLandmarkCoordinateSystemDescription"?: string;
    /** Units of the coordinates of `"AnatomicalLandmarkCoordinateSystem"`. */
    readonly "AnatomicalLandmarkCoordinateUnits"?: "m" | "mm" | "cm" | "n/a";
    /** Key-value pairs of the labels and 3-D digitized locations of anatomical landmarks,
     * interpreted following the `"AnatomicalLandmarkCoordinateSystem"`
     * (for example, `{"NAS": [12.7,21.3,13.9], "LPA": [5.2,11.3,9.6],
     * "RPA": [20.2,11.3,9.1]}`.
     * Each array MUST contain three numeric values corresponding to x, y, and z
     * axis of the coordinate system in that exact order. */
    /** Key-value pairs of any number of additional anatomical landmarks and their
     * coordinates in voxel units (where first voxel has index 0,0,0)
     * relative to the associated anatomical MRI
     * (for example, `{"AC": [127,119,149], "PC": [128,93,141],
     * "IH": [131,114,206]}`, or `{"NAS": [127,213,139], "LPA": [52,113,96],
     * "RPA": [202,113,91]}`).
     * Each array MUST contain three numeric values corresponding to x, y, and z
     * axis of the coordinate system in that exact order. */
    readonly "AnatomicalLandmarkCoordinates"?: Readonly<Record<string, readonly (number)[]>>;
    /** Number of angular acceleration channels. */
    readonly "ANGACCELChannelCount"?: number;
    /** The arterial spin labeling type. */
    readonly "ArterialSpinLabelingType"?: "CASL" | "PCASL" | "PASL";
    /** One or more [BIDS URIs](SPEC_ROOT/common-principles.md#bids-uri)
     * pointing to empty-room file(s) associated with the subject's MEG recording.
     * Using forward-slash separated paths relative to the dataset root is
     * [DEPRECATED](SPEC_ROOT/common-principles.md#definitions). */
    readonly "AssociatedEmptyRoom"?: readonly (string)[] | string;
    /** Name of the atlas. */
    /** Name of the dataset. */
    /** Name of the pipeline or process that generated the outputs. Use `"Manual"` to
     * indicate the derivatives were generated by hand, or adjusted manually after an
     * initial run of an automated pipeline. */
    readonly "Name"?: string;
    /** Number of items (typically, independent participants;
     * although it could also refer to, for example, sessions)
     * that were employed to create the corresponding atlas. */
    readonly "SampleSize"?: number;
    /** Short description of the attenuation correction method used.
     * Corresponds to [DICOM Tag (0054,1101)](https://www.dicomlookup.com/dicomtags/(0054,1101))
     * `Attenuation Correction Method`. */
    readonly "AttenuationCorrection"?: string;
    /** Reference paper for the attenuation correction method used. */
    readonly "AttenuationCorrectionMethodReference"?: string;
    /** List of contributors to the creation and/or curation of the dataset. */
    readonly "Authors"?: readonly (string)[];
    /** Average calibration error in degrees of visual angle.
     * Unit: degree */
    readonly "AverageCalibrationError"?: number;
    /** The presence of this key states that this particular 3D or 4D image MAY be
     * used for fieldmap estimation purposes.
     * Each `"B0FieldIdentifier"` MUST be a unique string within one participant's tree,
     * shared only by the images meant to be used as inputs for the estimation of a
     * particular instance of the *B<sub>0</sub> field* estimation.
     * It is RECOMMENDED to derive this identifier from DICOM Tags, for example,
     * DICOM Tag (0018,1030) `Protocol Name`, or DICOM Tag (0018,0024) `Sequence Name`
     * when the former is not defined (for example, on GE devices). */
    readonly "B0FieldIdentifier"?: string | readonly (string)[];
    /** At least one existing `"B0FieldIdentifier"` defined by images in the
     * participant's tree.
     * This field states the *B<sub>0</sub> field* estimation designated by the
     * `"B0FieldIdentifier"` that may be used to correct the dataset for distortions
     * caused by B<sub>0</sub> inhomogeneities.
     * `"B0FieldSource"` and `"B0FieldIdentifier"` MAY both be present for images that
     * are used to estimate their own B<sub>0</sub> field, for example, in "pepolar"
     * acquisitions. */
    readonly "B0FieldSource"?: string | readonly (string)[];
    /** The technique used to shim the *B*<sub>0</sub> field (for example, `"Dynamic shim updating"`
     * or `"FASTMAP"`). */
    readonly "B0ShimmingTechnique"?: string;
    /** The technique used to shim the *B*<sub>1</sub> field (for example, `"Simple phase align"`
     * or `"Pre-saturated TurboFLASH"`). */
    readonly "B1ShimmingTechnique"?: string;
    /** The version of the BIDS standard that was used. */
    readonly "BIDSVersion"?: string;
    /** Boolean indicating if background suppression is used. */
    readonly "BackgroundSuppression"?: boolean;
    /** The number of background suppression pulses used.
     * Note that this excludes any effect of background suppression pulses applied
     * before the labeling. */
    readonly "BackgroundSuppressionNumberPulses"?: number;
    /** Array of numbers containing timing, in seconds,
     * of the background suppression pulses with respect to the start of the
     * labeling.
     * In case of multi-PLD with different background suppression pulse times,
     * only the pulse time of the first PLD should be defined. */
    readonly "BackgroundSuppressionPulseTime"?: readonly (number)[];
    /** List of files in a file collection to generate the map.
     * Fieldmaps are also listed, if involved in the processing.
     * This field is DEPRECATED, and this metadata SHOULD be recorded in the
     * `Sources` field using [BIDS URIs](SPEC_ROOT/common-principles.md#bids-uri)
     * to distinguish sources from different datasets. */
    readonly "BasedOn"?: string | readonly (string)[];
    /** In the context of a diffusion-weighted pulsed gradient spin echo sequence,
     * corresponds to the time between the leading edges of two successive
     * diffusion-encoding gradient pulses (Δ), specified in seconds.
     * The value may be an array, if Δ varies by volume, in which case the number
     * of values MUST correspond to the number of volumes in the data file. */
    readonly "BigDelta"?: number | readonly (number)[];
    /** Measured blood density. Unit of blood density should be in `"g/mL"`.
     * Unit: g/mL */
    readonly "BloodDensity"?: number;
    /** Body part of the organ / body region scanned.
     * Corresponds to [DICOM Tag (0018,0015)](https://www.dicomlookup.com/dicomtags/(0018,0015)) `Body Part Examined`. */
    readonly "BodyPart"?: string;
    /** Additional details about body part or location (for example: `"corpus callosum"`). */
    readonly "BodyPartDetails"?: string;
    /** [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator) of ontology used for
     * BodyPartDetails (for example: `"https://www.ebi.ac.uk/ols/ontologies/uberon"`). */
    readonly "BodyPartDetailsOntology"?: string;
    /** Duration between the end of the labeling and the start of the bolus cut-off
     * saturation pulse(s), in seconds.
     * This can be a number or array of numbers, of which the values must be
     * non-negative and monotonically increasing, depending on the number of bolus
     * cut-off saturation pulses.
     * For Q2TIPS, only the values for the first and last bolus cut-off saturation
     * pulses are provided.
     * Based on [DICOM Tag (0018,925F)](https://www.dicomlookup.com/dicomtags/(0018,925F))
     * `ASL Bolus Cut-off Delay Time`. */
    readonly "BolusCutOffDelayTime"?: number | readonly (number)[];
    /** Boolean indicating if a bolus cut-off technique is used.
     * Corresponds to [DICOM Tag (0018,925C)](https://www.dicomlookup.com/dicomtags/(0018,925C))
     * `ASL Bolus Cut-off Flag`. */
    readonly "BolusCutOffFlag"?: boolean;
    /** Name of the technique used, for example `"Q2TIPS"`, `"QUIPSS"`, `"QUIPSSII"`.
     * Corresponds to [DICOM Tag (0018,925E)](https://www.dicomlookup.com/dicomtags/(0018,925E))
     * `ASL Bolus Cut-off Technique`. */
    readonly "BolusCutOffTechnique"?: string;
    /** Refers to the location in space of the `"TissueOrigin"`.
     * Values may be an MNI coordinate,
     * a label taken from the
     * [Allen Brain Atlas](https://atlas.brain-map.org/atlas?atlas=265297125&plate=\
     * 112360888&structure=4392&x=40348.15104166667&y=46928.75&zoom=-7&resolution=\
     * 206.60&z=3),
     * or layer to refer to layer-specific gene expression,
     * which can also tie up with laminar fMRI. */
    readonly "BrainLocation"?: string;
    /** The number of calibrations corresponding to this run. */
    readonly "CalibrationCount"?: number;
    /** A list of `[x, y]` coordinates in the `CalibrationUnit`.
     * For example, using 5 positions calibration presented on an HD screen,
     * it could be `[[960,50],[960,540],[960,1030],[50,540],[1870,540]]`. */
    readonly "CalibrationPosition"?: readonly (readonly (number)[])[];
    /** The type of the calibration procedure executed last.
     * For example the `"H3"` for horizontal calibration with 3 positions
     * or `"HV9"` for horizontal and vertical calibration with 9 positions,
     * or one point calibration. */
    readonly "CalibrationType"?: string;
    /** Unit of `"CalibrationPosition"`. */
    readonly "CalibrationUnit"?: "pixel" | "mm" | "cm";
    /** Describes if a separate coil is used for labeling. */
    readonly "CASLType"?: "single-coil" | "double-coil";
    /** Name of the cap manufacturer (for example, `"EasyCap"`). */
    readonly "CapManufacturer"?: string;
    /** Manufacturer's designation of the cap model
     * (for example, `"actiCAP 64 Ch Standard-2"`). */
    readonly "CapManufacturersModelName"?: string;
    /** Describes the type of cell analyzed.
     * Values SHOULD come from the
     * [cell ontology](https://obofoundry.org/ontology/cl.html). */
    readonly "CellType"?: string;
    /** The chemical shift at the center of `SpectralWidth` corresponding to 0 Hz,
     * specified in ppm (for example, `4.65`).
     * Unit: ppm */
    readonly "ChemicalShiftOffset"?: number;
    /** The chemical shift at the transmitter frequency, specified in ppm (for example, `2.68`).
     * Corresponds to [DICOM Tag (0018,9053)](https://www.dicomlookup.com/dicomtags/(0018,9053))
     * `Chemical Shift Reference`.
     * Unit: ppm */
    readonly "ChemicalShiftReference"?: number;
    /** 3x3 or 4x4 affine transformation matrix describing spatial chunk transformation,
     * for 2D and 3D respectively (for examples: `[[2, 0, 0], [0, 3, 0], [0, 0, 1]]`
     * in 2D for 2x and 3x scaling along the first and second axis respectively; or
     * `[[1, 0, 0, 0], [0, 2, 0, 0], [0, 0, 3, 0], [0, 0, 0, 1]]` in 3D for 2x and 3x
     * scaling along the second and third axis respectively).
     * Note that non-spatial dimensions like time and channel are not included in the
     * transformation matrix. */
    readonly "ChunkTransformationMatrix"?: readonly (readonly (number)[])[];
    /** Describe the axis of the ChunkTransformationMatrix
     * (for examples: `["X", "Y"]` or `["Z", "Y", "X"]`). */
    readonly "ChunkTransformationMatrixAxis"?: readonly (string)[];
    /** [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)
     * of the code used to present the stimuli.
     * Persistent identifiers such as DOIs are preferred.
     * If multiple versions of code may be hosted at the same location,
     * revision-specific URIs are recommended. */
    readonly "Code"?: string;
    /** An identifier that is unambiguous within the Coding Scheme
     * denoted by Coding Scheme Designator and Coding Scheme Version.
     * Corresponds to [DICOM Tag (0008,0100)](https://www.dicomlookup.com/dicomtags/(0008,0100))
     * `Code Value`. */
    readonly "CodeValue"?: string;
    /** Text that has meaning to a human and conveys the meaning of the term
     * Corresponds to [DICOM Tag (0008,0104)](https://www.dicomlookup.com/dicomtags/(0008,0104))
     * `Code Meaning`. */
    readonly "CodeMeaning"?: string;
    /** The identifier of the coding scheme in which the coded entry is defined.
     * Corresponds to [DICOM Tag (0008,0102)](https://www.dicomlookup.com/dicomtags/(0008,0102))
     * `Coding Scheme Designator`. */
    readonly "CodingSchemeDesignator"?: string;
    /** An identifier of the version of the coding scheme if necessary to resolve ambiguity.
     * Corresponds to [DICOM Tag (0008,0103)](https://www.dicomlookup.com/dicomtags/(0008,0103))
     * `Coding Scheme Version`. */
    readonly "CodingSchemeVersion"?: string;
    /** URL where the code used to generate the dataset may be found. */
    readonly "CodeURL"?: string;
    /** [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)
     * of the corresponding [Cognitive Atlas](https://www.cognitiveatlas.org/)
     * Task term. */
    readonly "CogAtlasID"?: string;
    /** [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)
     * of the corresponding [CogPO](http://www.cogpo.org/) term. */
    readonly "CogPOID"?: string;
    /** Almost all fMRI studies using phased-array coils use root-sum-of-squares
     * (rSOS) combination, but other methods exist.
     * The image reconstruction is changed by the coil combination method
     * (as for the matrix coil mode above),
     * so anything non-standard should be reported. */
    readonly "CoilCombinationMethod"?: string;
    /** Names of columns in file. */
    readonly "Columns"?: readonly (string)[];
    /** Used to specify the location and relevant attributes of software container image
     * used to produce the dataset. Valid keys in this object include `Type`, `Tag` and
     * [`URI`][uri] with [string][] values. */
    readonly "Container"?: {
        /** Type of software container image used to produce the dataset */
        readonly "Type"?: string;
        /** Tag of software container image used to produce the dataset */
        readonly "Tag"?: string;
        /** URI for software container image used to produce the dataset */
        readonly "URI"?: string;
        readonly [key: string]: BidsJsonValue | undefined;
    };
    /** Tag of software container image used to produce the dataset */
    readonly "ContainerTag"?: string;
    /** Type of software container image used to produce the dataset */
    readonly "ContainerType"?: string;
    /** URI for software container image used to produce the dataset */
    readonly "ContainerURI"?: string;
    /** `true` or `false` value indicating whether continuous head localization
     * was performed. */
    readonly "ContinuousHeadLocalization"?: boolean;
    /** Active ingredient of agent.
     * Corresponds to [DICOM Tag (0018,1048)](https://www.dicomlookup.com/dicomtags/(0018,1048))
     * `Contrast/Bolus Ingredient`. */
    readonly "ContrastBolusIngredient"?: "IODINE" | "GADOLINIUM" | "CARBON DIOXIDE" | "BARIUM" | "XENON" | "UNKNOWN" | "NONE";
    /** Indicate the method of coordinate reporting in statistically significant clusters.
     * Could be the "peak" statistical coordinate in the cluster or the
     * "center_of_mass" of the cluster. */
    readonly "CoordinateReportStrategy"?: "peak" | "center_of_mass" | "other";
    /** List of curators who helped make the atlas accessible in a database or dataset. */
    readonly "Curators"?: readonly (string)[];
    /** A description of the method (if any) used to correct for a DC offset.
     * If the method used was subtracting the mean value for each channel,
     * use "mean". */
    readonly "DCOffsetCorrection"?: string;
    /** [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)
     * of database where the dataset is hosted. */
    readonly "Database"?: string;
    /** [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)
     * where data can be retrieved. */
    readonly "Dataset"?: string;
    /** The Digital Object Identifier of the dataset (not the corresponding paper).
     * DOIs SHOULD be expressed as a valid
     * [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator);
     * bare DOIs such as `10.0.2.3/dfjj.10` are
     * [DEPRECATED](SPEC_ROOT/common-principles.md#definitions). */
    readonly "DatasetDOI"?: string;
    /** Used to map a given `<dataset-name>` from a [BIDS URI](SPEC_ROOT/common-principles.md#bids-uri)
     * of the form `bids:<dataset-name>:path/within/dataset` to a local or remote location.
     * The `<dataset-name>`: `""` (an empty string) is a reserved keyword that MUST NOT be a key in
     * `DatasetLinks` (example: `bids::path/within/dataset`). */
    readonly "DatasetLinks"?: Readonly<Record<string, string>>;
    /** The interpretation of the dataset.
     * For backwards compatibility, the default value is `"raw"`. */
    readonly "DatasetType"?: "raw" | "derivative" | "study";
    /** Decay correction factor for each frame.
     * Corresponds to [DICOM Tag (0054,1321)](https://www.dicomlookup.com/dicomtags/(0054,1321)) `Decay Factor`. */
    readonly "DecayCorrectionFactor"?: readonly (number)[];
    /** A description of the mechanism or method used to remove the Patient's identity.
     * Corresponds to [DICOM Tag (0012,0063)](https://www.dicomlookup.com/dicomtags/(0012,0063))
     * `De-identification Method`. */
    readonly "DeidentificationMethod"?: readonly (string)[];
    /** A sequence of code objects describing the mechanism or method use to remove the Patient's identity.
     * Corresponds to [DICOM Tag (0012,0064)](https://www.dicomlookup.com/dicomtags/(0012,0064))
     * `De-identification Method Code Sequence`. */
    readonly "DeidentificationMethodCodeSequence"?: readonly ({
        /** An identifier that is unambiguous within the Coding Scheme
         * denoted by Coding Scheme Designator and Coding Scheme Version.
         * Corresponds to [DICOM Tag (0008,0100)](https://www.dicomlookup.com/dicomtags/(0008,0100))
         * `Code Value`. */
        readonly "CodeValue"?: string;
        /** Text that has meaning to a human and conveys the meaning of the term
         * Corresponds to [DICOM Tag (0008,0104)](https://www.dicomlookup.com/dicomtags/(0008,0104))
         * `Code Meaning`. */
        readonly "CodeMeaning"?: string;
        /** The identifier of the coding scheme in which the coded entry is defined.
         * Corresponds to [DICOM Tag (0008,0102)](https://www.dicomlookup.com/dicomtags/(0008,0102))
         * `Coding Scheme Designator`. */
        readonly "CodingSchemeDesignator"?: string;
        /** An identifier of the version of the coding scheme if necessary to resolve ambiguity.
         * Corresponds to [DICOM Tag (0008,0103)](https://www.dicomlookup.com/dicomtags/(0008,0103))
         * `Coding Scheme Version`. */
        readonly "CodingSchemeVersion"?: string;
        readonly [key: string]: BidsJsonValue | undefined;
    })[];
    /** Duration (in seconds) from trigger delivery to scan onset.
     * This delay is commonly caused by adjustments and loading times.
     * This specification is entirely independent of
     * `"NumberOfVolumesDiscardedByScanner"` or `"NumberOfVolumesDiscardedByUser"`,
     * as the delay precedes the acquisition.
     * Unit: s */
    readonly "DelayAfterTrigger"?: number;
    /** User specified time (in seconds) to delay the acquisition of data for the
     * following volume.
     * If the field is not present it is assumed to be set to zero.
     * Corresponds to Siemens CSA header field `lDelayTimeInTR`.
     * This field is REQUIRED for sparse sequences using the `"RepetitionTime"` field
     * that do not have the `"SliceTiming"` field set to allowed for accurate
     * calculation of "acquisition time".
     * This field is mutually exclusive with `"VolumeTiming"`.
     * Unit: s */
    readonly "DelayTime"?: number;
    /** If rows in a column may be interpreted as a lists of values, the character that
     * separates one value from the next. */
    readonly "Delimiter"?: string;
    /** Specifies the interpretation of the density keyword.
     * If an object is used, then the keys should be values for the `den` entity
     * and values should be descriptions of those `den` values. */
    readonly "Density"?: string | Readonly<Record<string, string>>;
    /** Indicates that values in the corresponding column are transformations of values
     * from other columns (for example a summary score based on a subset of items in a
     * questionnaire). */
    readonly "Derivative"?: boolean;
    /** Indicate what data modality the atlas was derived from; for example, "cytoarchitecture", "resting-state", or "task". */
    readonly "DerivedFrom"?: string;
    /** Free-form natural language description. */
    /** Plain-text description of the pipeline or process that generated the outputs.
     * RECOMMENDED if `Name` is `"Manual"`. */
    readonly "Description"?: string;
    /** Type of detector. This is a free form description with the following suggested terms:
     * `"SiPD"`, `"APD"`. Preferably a specific model/part number is supplied.
     * If individual channels have different `DetectorType`,
     * then the field here should be specified as `"mixed"`
     * and this column should be included in `optodes.tsv`. */
    readonly "DetectorType"?: string | "mixed";
    /** List of relevant descriptors (for example, journal articles) for dataset
     * using a valid
     * [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)
     * when possible. */
    readonly "Descriptors"?: string | readonly (string)[];
    /** The serial number of the equipment that produced the measurements.
     * A pseudonym can also be used to prevent the equipment from being
     * identifiable, so long as each pseudonym is unique within the dataset. */
    readonly "DeviceSerialNumber"?: string;
    /** Position of the dewar during the MEG scan:
     * `"upright"`, `"supine"` or `"degrees"` of angle from vertical:
     * for example on CTF systems, `"upright=15°, supine=90°"`. */
    readonly "DewarPosition"?: string;
    /** `true` or `false` value indicating whether head points outlining the
     * scalp/face surface are contained within this recording. */
    /** Relative path to the file containing the locations of digitized head points
     * collected during the session (for example, `"sub-01_headshape.pos"`).
     * RECOMMENDED for all MEG systems, especially for CTF and BTi/4D.
     * For Neuromag/Elekta/MEGIN, the head points will be stored in the `.fif` file. */
    readonly "DigitizedHeadPoints"?: boolean | string;
    /** Defines the coordinate system for the digitized head points.
     * See the
     * [Coordinate Systems Appendix](SPEC_ROOT/appendices/coordinate-systems.md)
     * for a list of restricted keywords for coordinate systems.
     * If `"Other"`, provide definition of the coordinate system in
     * `"DigitizedHeadPointsCoordinateSystemDescription"`. */
    readonly "DigitizedHeadPointsCoordinateSystem"?: "CTF" | "ElektaNeuromag" | "NeuromagElektaMEGIN" | "4DBti" | "KitYokogawa" | "ChietiItab" | "Other" | "CapTrak" | "EEGLAB" | "EEGLAB-HJ" | "ICBM452AirSpace" | "ICBM452Warp5Space" | "IXI549Space" | "fsaverage" | "fsaverageSym" | "fsLR" | "MNIColin27" | "MNI152Lin" | "MNI152NLin2009aSym" | "MNI152NLin2009bSym" | "MNI152NLin2009cSym" | "MNI152NLin2009aAsym" | "MNI152NLin2009bAsym" | "MNI152NLin2009cAsym" | "MNI152NLin6Sym" | "MNI152NLin6Asym" | "MNI305" | "NIHPD" | "OASIS30AntsOASISAnts" | "OASIS30Atropos" | "Talairach" | "UNCInfant" | "fsaverage3" | "fsaverage4" | "fsaverage5" | "fsaverage6" | "fsaveragesym" | "UNCInfant0V21" | "UNCInfant1V21" | "UNCInfant2V21" | "UNCInfant0V22" | "UNCInfant1V22" | "UNCInfant2V22" | "UNCInfant0V23" | "UNCInfant1V23" | "UNCInfant2V23";
    /** Free-form text description of the coordinate system.
     * May also include a link to a documentation page or paper describing the
     * system in greater detail. */
    readonly "DigitizedHeadPointsCoordinateSystemDescription"?: string;
    /** Units of the coordinates of `"DigitizedHeadPointsCoordinateSystem"`. */
    readonly "DigitizedHeadPointsCoordinateUnits"?: "m" | "mm" | "cm" | "n/a";
    /** `true` or `false` value indicating whether anatomical landmark points
     * (fiducials) are contained within this recording. */
    readonly "DigitizedLandmarks"?: boolean;
    /** External dispersion time constant resulting from tubing in default unit
     * seconds.
     * Unit: s */
    readonly "DispersionConstant"?: number;
    /** Boolean flag specifying whether the blood data have been dispersion-corrected.
     * NOTE: not customary for manual samples, and hence should be set to `false`. */
    readonly "DispersionCorrected"?: boolean;
    /** A Digital Object Identifier (DOI) is a persistent, resolvable name for a digital resource.
     * (see [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)) */
    readonly "DOI"?: string;
    /** Multiplication factor used to transform raw data (in counts/sec) to meaningful unit (Bq/ml).
     * Corresponds to [DICOM Tag (0054,1322)](https://www.dicomlookup.com/dicomtags/(0054,1322))
     * `Dose Calibration Factor`. */
    readonly "DoseCalibrationFactor"?: number;
    /** Actual dwell time (in seconds) of the receiver per point in the readout
     * direction, including any oversampling.
     * For Siemens, this corresponds to DICOM field 0019, 1018 (in ns).
     * This value is necessary for the optional readout distortion correction of
     * anatomicals in the HCP Pipelines.
     * It also usefully provides a handle on the readout bandwidth,
     * which isn't captured in the other metadata tags.
     * Not to be confused with `"EffectiveEchoSpacing"`, and the frequent mislabeling
     * of echo spacing (which is spacing in the phase encoding direction) as
     * "dwell time" (which is spacing in the readout direction).
     * Unit: s */
    readonly "DwellTime"?: number;
    /** Number of ECG channels. */
    readonly "ECGChannelCount"?: number;
    /** Number of ECoG channels. */
    readonly "ECOGChannelCount"?: number;
    /** Number of EEG channels recorded simultaneously (for example, `21`). */
    readonly "EEGChannelCount"?: number;
    /** Defines the coordinate system for the EEG sensors.
     *
     * See the
     * [Coordinate Systems Appendix](SPEC_ROOT/appendices/coordinate-systems.md)
     * for a list of restricted keywords for coordinate systems.
     * If `"Other"`, provide definition of the coordinate system in
     * `EEGCoordinateSystemDescription`. */
    readonly "EEGCoordinateSystem"?: "CTF" | "ElektaNeuromag" | "NeuromagElektaMEGIN" | "4DBti" | "KitYokogawa" | "ChietiItab" | "Other" | "CapTrak" | "EEGLAB" | "EEGLAB-HJ" | "ICBM452AirSpace" | "ICBM452Warp5Space" | "IXI549Space" | "fsaverage" | "fsaverageSym" | "fsLR" | "MNIColin27" | "MNI152Lin" | "MNI152NLin2009aSym" | "MNI152NLin2009bSym" | "MNI152NLin2009cSym" | "MNI152NLin2009aAsym" | "MNI152NLin2009bAsym" | "MNI152NLin2009cAsym" | "MNI152NLin6Sym" | "MNI152NLin6Asym" | "MNI305" | "NIHPD" | "OASIS30AntsOASISAnts" | "OASIS30Atropos" | "Talairach" | "UNCInfant" | "fsaverage3" | "fsaverage4" | "fsaverage5" | "fsaverage6" | "fsaveragesym" | "UNCInfant0V21" | "UNCInfant1V21" | "UNCInfant2V21" | "UNCInfant0V22" | "UNCInfant1V22" | "UNCInfant2V22" | "UNCInfant0V23" | "UNCInfant1V23" | "UNCInfant2V23";
    /** Free-form text description of the coordinate system.
     * May also include a link to a documentation page or paper describing the
     * system in greater detail. */
    readonly "EEGCoordinateSystemDescription"?: string;
    /** Units of the coordinates of `EEGCoordinateSystem`. */
    readonly "EEGCoordinateUnits"?: "m" | "mm" | "cm" | "n/a";
    /** Description of the location of the ground electrode
     * (for example, `"placed on right mastoid (M2)"`). */
    readonly "EEGGround"?: string;
    /** Placement scheme of EEG electrodes.
     * Either the name of a standardized placement system (for example, `"10-20"`)
     * or a list of standardized electrode names (for example, `["Cz", "Pz"]`). */
    readonly "EEGPlacementScheme"?: string;
    /** General description of the reference scheme used and (when applicable) of
     * location of the reference electrode in the raw recordings
     * (for example, `"left mastoid"`, `"Cz"`, `"CMS"`).
     * If different channels have a different reference,
     * this field should have a general description and the channel specific
     * reference should be defined in the `channels.tsv` file. */
    readonly "EEGReference"?: string;
    /** Material of the electrode (for example, `Tin`, `Ag/AgCl`, `Gold`).
     * If multiple sensor devices with heterogeneous electrode materials are recorded into
     * the same data file,
     * electrode material SHOULD be recorded in the `material` column of `*_electrodes.tsv` instead.
     * If instead those devices were recorded into separate data files (distinguished for example
     * by the `recording` entity),
     * separate `*_emg.json` files (similarly distinguished) MAY be included,
     * each with their own `ElectrodeMaterial` values. */
    readonly "ElectrodeMaterial"?: string;
    /** Type of the electrode (for example, cup, ring, clip-on, wire, needle). */
    readonly "ElectrodeType"?: string;
    /** Number of EMG channels. */
    readonly "EMGChannelCount"?: number;
    /** Defines the coordinate system for the EMG sensors.
     *
     * See the
     * [Coordinate Systems Appendix](SPEC_ROOT/appendices/coordinate-systems.md)
     * for a list of restricted keywords for coordinate systems.
     * If `"Other"`, provide definition of the coordinate system in
     * `EMGCoordinateSystemDescription`. */
    readonly "EMGCoordinateSystem"?: "Other";
    /** Free-form text description of the coordinate system, typically defining the origin
     * and positive x,y,z axis directions, relative to anatomical landmarks.
     * May also include a link to a documentation page or paper describing the
     * system in greater detail. */
    readonly "EMGCoordinateSystemDescription"?: string;
    /** Units of the coordinates of `EMGCoordinateSystem`. */
    readonly "EMGCoordinateUnits"?: "m" | "mm" | "cm" | "percent" | "n/a";
    /** Description of the location of the ground electrode
     * (for example, `"right radial styloid process"`). */
    readonly "EMGGround"?: string;
    /** The way in which electrode placement locations were determined.
     * If electrode locations are provided as coordinates in `*_electrodes.tsv` in reference
     * to a coordinate system defined in `*_coordsystem.json`, then specify `"Measured"`.
     * If approach to placement varied across sensor devices, specify `"ChannelSpecific"`
     * and include placement details in the `placement_scheme` column of `*_channels.tsv`.
     * If a standardized electrode placement procedure (for example, SENIAM 8) was followed,
     * or if an ad-hoc procedure was followed, specify `"Other"` and provide details in
     * `EMGPlacementSchemeDescription`. */
    readonly "EMGPlacementScheme"?: "ChannelSpecific" | "Measured" | "Other";
    /** Additional details of the approach to EMG sensor placement.
     * Descriptions SHOULD NOT simply give the name of the targeted muscle (use the
     * `target_muscle` column in `*_channels.tsv` for that), but rather SHOULD reflect the
     * process used by the researcher(s) when placing electrodes.
     * For example, EMG electrode sites may be chosen by *measured distance* from anatomical
     * landmarks, by *visual reference* to (parts of) target muscles, by *palpation* of the
     * skin to locate target muscles, or by *functional localization* (temporary electrode
     * placement at several sites during prescribed behavior, until a site yielding strong
     * EMG signal is found). */
    readonly "EMGPlacementSchemeDescription"?: string;
    /** Description of the approach to signal referencing.
     * If the same signal source is used as reference for all channels (often called a
     * "monopolar" recording), specify the signal source (typically an electrode name).
     * If different channels have different reference electrodes, this field SHOULD contain
     * the string `"ChannelSpecific"` and each channel's reference SHOULD be given in the
     * `reference` column of `*_channels.tsv`.
     * For bipolar recording devices (where a single sensor unit contains two rigidly
     * separated contacts, and the paired contacts are not listed independently in
     * `*_electrodes.tsv`), this field SHOULD be `"Bipolar"`. */
    readonly "EMGReference"?: string;
    /** Number of EOG channels. */
    readonly "EOGChannelCount"?: number;
    /** How the detected echo was acquired when the analog-to-digital converter was turned on.
     * For example, `"Half echo"`, `"Full echo"`. */
    readonly "EchoAcquisition"?: string;
    /** The echo time (TE) for the acquisition, specified in seconds.
     * Corresponds to [DICOM Tag (0018,0081)](https://www.dicomlookup.com/dicomtags/(0018,0081))
     * `Echo Time`
     * (please note that the DICOM term is in milliseconds not seconds).
     * The data type number may apply to files from any MRI modality concerned with
     * a single value for this field, or to the files in a
     * [file collection](SPEC_ROOT/appendices/file-collections.md)
     * where the value of this field is iterated using the
     * [`echo` entity](SPEC_ROOT/appendices/entities.md#echo). */
    /** The time (in seconds) when the echo corresponding to this map was acquired.
     * Unit: s */
    readonly "EchoTime"?: number | readonly (number)[] | number;
    /** The time (in seconds) when the first (shorter) echo occurs.
     * Unit: s */
    readonly "EchoTime1"?: number;
    /** The time (in seconds) when the second (longer) echo occurs.
     * Unit: s */
    readonly "EchoTime2"?: number;
    /** If spectral editing was applied, this lists the application order of `"EditPulse"`.
     * For example, `["ON", "OFF"]` for a MEGA-edited experiment or
     * `["A", "B", "C", "D"]` for a HERMES-edited experiment. */
    readonly "EditCondition"?: string | readonly (string)[];
    /** If spectral editing was applied, this details the editing parameters.
     * For example:
     * `{"ON": {"FrequencyOffset": 1.9, "PulseDuration": 16},
     * "OFF": {"FrequencyOffset": 7.5, "PulseDuration": 16}}`. */
    readonly "EditPulse"?: Readonly<Record<string, {
        /** List or value for frequency offset for spectral editing in ppm. See EditPulse */
        readonly "FrequencyOffset"?: number | readonly (number)[];
        /** Pulse duration if spectral editing was applied, in milliseconds
         * Unit: ms */
        readonly "PulseDuration"?: number;
        readonly [key: string]: BidsJsonValue | undefined;
    }>>;
    /** If spectral editing was applied, this describes the metabolites that were selectively targeted
     * (for example, `"GABA"` or `"Lac"`).
     * If multiple metabolites were targeted (for example, in a HERMES acquisition),
     * an array can be used: `["GABA", "GSH"]`. */
    readonly "EditTarget"?: string | readonly (string)[];
    /** The "effective" sampling interval, specified in seconds,
     * between lines in the phase-encoding direction,
     * defined based on the size of the reconstructed image in the phase direction.
     * It is frequently, but incorrectly, referred to as "dwell time"
     * (see the `"DwellTime"` parameter for actual dwell time).
     * It is required for unwarping distortions using field maps.
     * Note that beyond just in-plane acceleration,
     * a variety of other manipulations to the phase encoding need to be accounted
     * for properly, including partial fourier, phase oversampling,
     * phase resolution, phase field-of-view and interpolation.
     * Unit: s */
    readonly "EffectiveEchoSpacing"?: number;
    /** Boolean field to specify if electrical stimulation was done during the
     * recording (options are `true` or `false`). Parameters for event-like
     * stimulation should be specified in the `events.tsv` file. */
    readonly "ElectricalStimulation"?: boolean;
    /** Free form description of stimulation parameters, such as frequency or shape.
     * Specific onsets can be specified in the `events.tsv` file.
     * Specific shapes can be described here in freeform text. */
    readonly "ElectricalStimulationParameters"?: string;
    /** Can be used if all electrodes are of the same manufacturer
     * (for example, `"AD-TECH"`, `"DIXI"`).
     * If electrodes of different manufacturers are used,
     * please use the corresponding table in the `_electrodes.tsv` file. */
    readonly "ElectrodeManufacturer"?: string;
    /** If different electrode types are used,
     * please use the corresponding table in the `_electrodes.tsv` file. */
    readonly "ElectrodeManufacturersModelName"?: string;
    /** The encoding technique used during readout.
     * For example, `"Cartesian"`, `"EPSI"`, `"Spiral"`,
     * or `"Density-weighted concentric ring trajectory"`. */
    readonly "EncodingTechnique"?: string;
    /** Duration of individual epochs in seconds (for example, `1`)
     * in case of epoched data.
     * If recording was continuous or discontinuous, leave out the field. */
    readonly "EpochLength"?: number;
    /** Type of algorithm used to perform fitting
     * (for example, `"linear"`, `"non-linear"`, `"LM"` and such). */
    readonly "EstimationAlgorithm"?: string;
    /** Reference to the study/studies on which the implementation is based. */
    readonly "EstimationReference"?: string;
    /** List of ethics committee approvals of the research protocols and/or
     * protocol identifiers. */
    readonly "EthicsApprovals"?: readonly (string)[];
    /** Distance (in meters) between the eye-tracker and the participant eye(s).
     * Distance can either be expressed as a single numeric value indicating the shortest distance
     * between the participant's eye and the eye-tracker's camera, or a three-coordinates array
     * indicating the X, Y, Z distances between the participant's eye and the eye-tracker's
     * camera. */
    readonly "EyeTrackerDistance"?: number | readonly (number)[];
    /** Method used to track gaze or pupil position:
     * "P–CR" for video based eye-tracking using pupil and corneal reflection;
     * "DPI" for Dual-Purkinje Imaging system, "SSC" for scleral search coils;
     * "EOG" for electro-oculogram; "Limbus" for trackers estimating limbus borders
     * between the iris and sclera; or other. */
    readonly "EyeTrackingMethod"?: string;
    /** Defines the coordinate system for the fiducials.
     * Preferably the same as the `"EEGCoordinateSystem"`.
     * See the
     * [Coordinate Systems Appendix](SPEC_ROOT/appendices/coordinate-systems.md)
     * for a list of restricted keywords for coordinate systems.
     * If `"Other"`, provide definition of the coordinate system in
     * `"FiducialsCoordinateSystemDescription"`. */
    readonly "FiducialsCoordinateSystem"?: "CTF" | "ElektaNeuromag" | "NeuromagElektaMEGIN" | "4DBti" | "KitYokogawa" | "ChietiItab" | "Other" | "CapTrak" | "EEGLAB" | "EEGLAB-HJ" | "ICBM452AirSpace" | "ICBM452Warp5Space" | "IXI549Space" | "fsaverage" | "fsaverageSym" | "fsLR" | "MNIColin27" | "MNI152Lin" | "MNI152NLin2009aSym" | "MNI152NLin2009bSym" | "MNI152NLin2009cSym" | "MNI152NLin2009aAsym" | "MNI152NLin2009bAsym" | "MNI152NLin2009cAsym" | "MNI152NLin6Sym" | "MNI152NLin6Asym" | "MNI305" | "NIHPD" | "OASIS30AntsOASISAnts" | "OASIS30Atropos" | "Talairach" | "UNCInfant" | "fsaverage3" | "fsaverage4" | "fsaverage5" | "fsaverage6" | "fsaveragesym" | "UNCInfant0V21" | "UNCInfant1V21" | "UNCInfant2V21" | "UNCInfant0V22" | "UNCInfant1V22" | "UNCInfant2V22" | "UNCInfant0V23" | "UNCInfant1V23" | "UNCInfant2V23";
    /** Free-form text description of the coordinate system.
     * May also include a link to a documentation page or paper describing the
     * system in greater detail. */
    readonly "FiducialsCoordinateSystemDescription"?: string;
    /** Units in which the coordinates that are  listed in the field
     * `"FiducialsCoordinateSystem"` are represented. */
    readonly "FiducialsCoordinateUnits"?: "m" | "mm" | "cm" | "n/a";
    /** Key-value pairs of the labels and 3-D digitized position of anatomical
     * landmarks, interpreted following the `"FiducialsCoordinateSystem"`
     * (for example, `{"NAS": [12.7,21.3,13.9], "LPA": [5.2,11.3,9.6],
     * "RPA": [20.2,11.3,9.1]}`).
     * Each array MUST contain three numeric values corresponding to x, y, and z
     * axis of the coordinate system in that exact order. */
    readonly "FiducialsCoordinates"?: Readonly<Record<string, readonly (number)[]>>;
    /** Free-form text description of how the fiducials such as vitamin-E capsules
     * were placed relative to anatomical landmarks,
     * and how the position of the fiducials were measured
     * (for example, `"both with Polhemus and with T1w MRI"`). */
    readonly "FiducialsDescription"?: string;
    /** Flip angle (FA) for the acquisition, specified in degrees.
     * Corresponds to: [DICOM Tag (0018,1314)](https://www.dicomlookup.com/dicomtags/(0018,1314))
     * `Flip Angle`.
     * The data type number may apply to files from any MRI modality concerned with
     * a single value for this field, or to the files in a
     * [file collection](SPEC_ROOT/appendices/file-collections.md)
     * where the value of this field is iterated using the
     * [`flip` entity](SPEC_ROOT/appendices/entities.md#flip). */
    readonly "FlipAngle"?: number | readonly (number)[];
    /** An existing column name in an corresponding recoding data TSV file that
     * indexes or is correspondent to the `"onset"` column of the present TSV file.
     * For example, `"timestamp"` column. */
    readonly "OnsetSource"?: string;
    /** Permitted formats for values in the described column. */
    readonly "Format"?: "string" | "number" | "integer" | "boolean" | "index" | "label" | "date" | "datetime" | "time" | "unit" | "uri" | "rrid" | "bids_uri" | "dataset_relative" | "file_relative" | "participant_relative" | "stimuli_relative" | "hed_version";
    /** Duration (in seconds) of volume acquisition.
     * Corresponds to DICOM Tag (0018,9220) `Frame Acquisition Duration`.
     * Unit: s */
    readonly "FrameAcquisitionDuration"?: number;
    /** Time duration of each frame in default unit seconds.
     * This corresponds to [DICOM Tag (0018,1242)](https://www.dicomlookup.com/dicomtags/(0018,1242))
     * `Actual Frame Duration` converted to seconds.
     * Unit: s */
    readonly "FrameDuration"?: readonly (number)[];
    /** Start times for all frames relative to `"TimeZero"` in default unit seconds.
     * Unit: s */
    readonly "FrameTimesStart"?: readonly (number)[];
    /** List or value for frequency offset for spectral editing in ppm. See EditPulse */
    readonly "FrequencyOffset"?: number | readonly (number)[];
    /** List of sources of funding (grant numbers). */
    readonly "Funding"?: readonly (string)[];
    /** Signal gain from an in-line amplifier, applied between the EMG sensor/device and the data acquisition computer.
     * See also Preamplification.
     * Unit: arbitrary */
    readonly "Gain"?: number;
    /** Used to specify provenance of the dataset. */
    readonly "GeneratedBy"?: readonly ({
        /** Name of the pipeline or process that generated the outputs. Use `"Manual"` to
         * indicate the derivatives were generated by hand, or adjusted manually after an
         * initial run of an automated pipeline. */
        readonly "Name": string;
        /** Version of the pipeline */
        readonly "Version"?: string;
        /** Plain-text description of the pipeline or process that generated the outputs.
         * RECOMMENDED if `Name` is `"Manual"`. */
        readonly "Description"?: string;
        /** URL where the code used to generate the dataset may be found. */
        readonly "CodeURL"?: string;
        /** Used to specify the location and relevant attributes of software container image
         * used to produce the dataset. Valid keys in this object include `Type`, `Tag` and
         * [`URI`][uri] with [string][] values. */
        readonly "Container"?: {
            /** Type of software container image used to produce the dataset */
            readonly "Type"?: string;
            /** Tag of software container image used to produce the dataset */
            readonly "Tag"?: string;
            /** URI for software container image used to produce the dataset */
            readonly "URI"?: string;
            readonly [key: string]: BidsJsonValue | undefined;
        };
        readonly [key: string]: BidsJsonValue | undefined;
    })[];
    /** Describes the level of analysis.
     * Values MUST be one of `"Genetic"`, `"Genomic"`, `"Epigenomic"`,
     * `"Transcriptomic"`, `"Metabolomic"`, or `"Proteomic"`.
     *
     * For more information on these levels, see
     * [Multi-omics approaches to disease](https://genomebiology.biomedcentral.com/articles/10.1186/s13059-017-1215-1)
     * by Hasin et al. 2017. */
    readonly "GeneticLevel"?: "Genetic" | "Genomic" | "Epigenomic" | "Transcriptomic" | "Metabolomic" | "Proteomic" | readonly ("Genetic" | "Genomic" | "Epigenomic" | "Transcriptomic" | "Metabolomic" | "Proteomic")[];
    /** An object containing information about the genetics descriptor. */
    readonly "Genetics"?: {
        /** [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)
         * where data can be retrieved. */
        readonly "Dataset": string;
        /** [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)
         * of database where the dataset is hosted. */
        readonly "Database"?: string;
        /** List of relevant descriptors (for example, journal articles) for dataset
         * using a valid
         * [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)
         * when possible. */
        readonly "Descriptors"?: string | readonly (string)[];
        readonly [key: string]: BidsJsonValue | undefined;
    };
    /** It should be possible to infer the gradient coil from the scanner model.
     * If not, for example because of a custom upgrade or use of a gradient
     * insert set, then the specifications of the actual gradient coil should be
     * reported independently. */
    readonly "GradientSetType"?: string;
    /** Number of gyrometer channels. */
    readonly "GYROChannelCount"?: number;
    /** Hierarchical Event Descriptor (HED) information,
     * see the [HED Appendix](SPEC_ROOT/appendices/hed.md) for details. */
    readonly "HED"?: string | Readonly<Record<string, string>>;
    /** If HED tags are used:
     * The version of the HED schema used to validate HED tags for study.
     * May include a single schema or a base schema and one or more library schema. */
    readonly "HEDVersion"?: string | readonly (string)[];
    /** Measured haematocrit, meaning the volume of erythrocytes divided by the
     * volume of whole blood. */
    readonly "Haematocrit"?: number;
    /** Manufacturer's designation of the software of the device that created this
     * Hardcopy Image (the printer).
     * Corresponds to [DICOM Tag (0018,101A)](https://www.dicomlookup.com/dicomtags/(0018,101A))
     * `Hardcopy Device Software Version`. */
    readonly "HardcopyDeviceSoftwareVersion"?: string;
    /** Object of temporal hardware filters applied, or `"n/a"` if the data is not
     * available. Each key-value pair in the JSON object is a name of the filter and
     * an object in which its parameters are defined as key-value pairs.
     * For example, `{"Highpass RC filter": {"Half amplitude cutoff (Hz)":
     * 0.0159, "Roll-off": "6dB/Octave"}}`. */
    readonly "HardwareFilters"?: Readonly<Record<string, Readonly<Record<string, BidsJsonValue>>>> | "n/a";
    /** Circumference of the participant's head, expressed in cm (for example, `58`).
     * Unit: cm */
    readonly "HeadCircumference"?: number;
    /** Defines the coordinate system for the head coils.
     * See the
     * [Coordinate Systems Appendix](SPEC_ROOT/appendices/coordinate-systems.md)
     * for a list of restricted keywords for coordinate systems.
     * If `"Other"`, provide definition of the coordinate system in
     * `HeadCoilCoordinateSystemDescription`. */
    readonly "HeadCoilCoordinateSystem"?: "CTF" | "ElektaNeuromag" | "NeuromagElektaMEGIN" | "4DBti" | "KitYokogawa" | "ChietiItab" | "Other" | "CapTrak" | "EEGLAB" | "EEGLAB-HJ" | "ICBM452AirSpace" | "ICBM452Warp5Space" | "IXI549Space" | "fsaverage" | "fsaverageSym" | "fsLR" | "MNIColin27" | "MNI152Lin" | "MNI152NLin2009aSym" | "MNI152NLin2009bSym" | "MNI152NLin2009cSym" | "MNI152NLin2009aAsym" | "MNI152NLin2009bAsym" | "MNI152NLin2009cAsym" | "MNI152NLin6Sym" | "MNI152NLin6Asym" | "MNI305" | "NIHPD" | "OASIS30AntsOASISAnts" | "OASIS30Atropos" | "Talairach" | "UNCInfant" | "fsaverage3" | "fsaverage4" | "fsaverage5" | "fsaverage6" | "fsaveragesym" | "UNCInfant0V21" | "UNCInfant1V21" | "UNCInfant2V21" | "UNCInfant0V22" | "UNCInfant1V22" | "UNCInfant2V22" | "UNCInfant0V23" | "UNCInfant1V23" | "UNCInfant2V23";
    /** Free-form text description of the coordinate system.
     * May also include a link to a documentation page or paper describing the system in greater detail. */
    readonly "HeadCoilCoordinateSystemDescription"?: string;
    /** Units of the coordinates of `HeadCoilCoordinateSystem`. */
    readonly "HeadCoilCoordinateUnits"?: "m" | "mm" | "cm" | "n/a";
    /** Key-value pairs describing head localization coil labels and their
     * coordinates, interpreted following the `HeadCoilCoordinateSystem`
     * (for example, `{"NAS": [12.7,21.3,13.9], "LPA": [5.2,11.3,9.6],
     * "RPA": [20.2,11.3,9.1]}`).
     * Note that coils are not always placed at locations that have a known
     * anatomical name (for example, for Neuromag/Elekta/MEGIN, Yokogawa systems);
     * in that case generic labels can be used
     * (for example, `{"coil1": [12.2,21.3,12.3], "coil2": [6.7,12.3,8.6],
     * "coil3": [21.9,11.0,8.1]}`).
     * Each array MUST contain three numeric values corresponding to x, y, and z
     * axis of the coordinate system in that exact order. */
    readonly "HeadCoilCoordinates"?: Readonly<Record<string, readonly (number)[]>>;
    /** List of frequencies (in Hz) used by the head localization coils
     * ('HLC' in CTF systems, 'HPI' in Neuromag/Elekta/MEGIN, 'COH' in BTi/4D)
     * that track the subject's head position in the MEG helmet
     * (for example, `[293, 307, 314, 321]`). */
    readonly "HeadCoilFrequency"?: number | readonly (number)[];
    /** Head restraint method used during the experiment
     * to prevent rotation and/or translation of the head.
     * Example: "chin-rest", "head-rest", "bite-bar", "chin-rest and head-rest", "none" */
    readonly "HeadStabilization"?: string;
    /** Text containing instructions on how researchers using this dataset should
     * acknowledge the original authors.
     * This field can also be used to define a publication that should be cited in
     * publications that use the dataset. */
    readonly "HowToAcknowledge"?: string;
    /** Description of the image acquisition protocol or
     * [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)
     * (for example from [protocols.io](https://www.protocols.io/)). */
    readonly "ImageAcquisitionProtocol"?: string;
    /** Boolean flag specifying whether the image data have been decay-corrected. */
    readonly "ImageDecayCorrected"?: boolean;
    /** Point in time from which the decay correction was applied with respect to
     * `"TimeZero"` in the default unit seconds.
     * Unit: s */
    readonly "ImageDecayCorrectionTime"?: number;
    /** Lens immersion medium. If the file format is OME-TIFF, the value MUST be consistent
     * with the `Immersion` OME metadata field. */
    readonly "Immersion"?: string;
    /** Amount of radioactivity infused into the patient.
     * This value must be less than or equal to the total injected radioactivity
     * (`"InjectedRadioactivity"`).
     * Units should be the same as `"InjectedRadioactivityUnits"`. */
    readonly "InfusionRadioactivity"?: number;
    /** If given, infusion speed. */
    readonly "InfusionSpeed"?: number;
    /** Unit of infusion speed (for example, `"mL/s"`). */
    readonly "InfusionSpeedUnits"?: string;
    /** Time of start of infusion with respect to `"TimeZero"` in the default unit
     * seconds.
     * Unit: s */
    readonly "InfusionStart"?: number;
    /** Total mass of radiolabeled compound injected into subject (for example, `10`).
     * This can be derived as the ratio of the `"InjectedRadioactivity"` and
     * `"MolarRadioactivity"`.
     * **For those tracers in which injected mass is not available (for example FDG)
     * can be set to `"n/a"`)**. */
    readonly "InjectedMass"?: number | "n/a";
    /** Injected mass per kilogram bodyweight. */
    readonly "InjectedMassPerWeight"?: number;
    /** Unit format of the injected mass per kilogram bodyweight
     * (for example, `"ug/kg"`). */
    readonly "InjectedMassPerWeightUnits"?: string;
    /** Unit format of the mass of compound injected (for example, `"ug"` or
     * `"umol"`).
     * **Note this is not required for an FDG acquisition, since it is not available,
     * and SHOULD be set to `"n/a"`**. */
    readonly "InjectedMassUnits"?: string | "n/a";
    /** Total amount of radioactivity injected into the patient (for example, `400`).
     * For bolus-infusion experiments, this value should be the sum of all injected
     * radioactivity originating from both bolus and infusion.
     * Corresponds to [DICOM Tag (0018,1074)](https://www.dicomlookup.com/dicomtags/(0018,1074))
     * `Radionuclide Total Dose`. */
    readonly "InjectedRadioactivity"?: number;
    /** Unit format of the specified injected radioactivity (for example, `"MBq"`). */
    readonly "InjectedRadioactivityUnits"?: string;
    /** Injected volume of the radiotracer in the unit `"mL"`.
     * Unit: mL */
    readonly "InjectedVolume"?: number;
    /** Time of end of injection with respect to `"TimeZero"`, in seconds.
     * Corresponds to [DICOM Tag (0018,1073)](https://www.dicomlookup.com/dicomtags/(0018,1073))
     * `Radiopharmaceutical Stop Time` converted to seconds relative to TimeZero.
     * Unit: s */
    readonly "InjectionEnd"?: number;
    /** Time of start of injection with respect to `"TimeZero"`, in seconds.
     * This corresponds to [DICOM Tag (0018,1072)](https://www.dicomlookup.com/dicomtags/(0018,1072))
     * `Contrast/Bolus Start Time` converted to seconds relative to `"TimeZero"`.
     * Unit: s */
    readonly "InjectionStart"?: number;
    /** The address of the institution in charge of the equipment that produced the
     * measurements. */
    readonly "InstitutionAddress"?: string;
    /** The name of the institution in charge of the equipment that produced the
     * measurements. */
    readonly "InstitutionName"?: string;
    /** The department in the institution in charge of the equipment that produced
     * the measurements. */
    readonly "InstitutionalDepartmentName"?: string;
    /** Text of the instructions given to participants before the recording. */
    readonly "Instructions"?: string;
    /** The paths to files for which the associated file is intended to be used.
     * Contains one or more [BIDS URIs](SPEC_ROOT/common-principles.md#bids-uri).
     * Using forward-slash separated paths relative to the participant subdirectory is
     * [DEPRECATED](SPEC_ROOT/common-principles.md#definitions). */
    /** The paths to files for which the associated file is intended to be used.
     * Contains one or more [BIDS URIs](SPEC_ROOT/common-principles.md#bids-uri).
     * Using forward-slash separated paths relative to the dataset root is
     * [DEPRECATED](SPEC_ROOT/common-principles.md#definitions). */
    readonly "IntendedFor"?: string | readonly (string)[];
    /** Distance between pairs or grids of electrodes rigidly attached to the same sensor device.
     * If multiple sensor devices with heterogeneous inter-electrode distances are recorded into
     * the same data file,
     * inter-electrode distance SHOULD be recorded in the `interelectrode_distance` column of
     * `*_electrodes.tsv` instead.
     * If instead those devices were recorded into separate data files (distinguished for example
     * by the `recording` entity),
     * separate `*_emg.json` files (similarly distinguished) MAY be included,
     * each with their own `InterelectrodeDistance` values.
     * Unit: mm */
    readonly "InterelectrodeDistance"?: number;
    /** The inversion time (TI) for the acquisition, specified in seconds.
     * Inversion time is the time after the middle of inverting RF pulse to middle
     * of excitation pulse to detect the amount of longitudinal magnetization.
     * Corresponds to [DICOM Tag (0018,0082)](https://www.dicomlookup.com/dicomtags/(0018,0082))
     * `Inversion Time`
     * (please note that the DICOM term is in milliseconds not seconds).
     * Unit: s */
    readonly "InversionTime"?: number;
    /** Number of joint angle channels. */
    readonly "JNTANGChannelCount"?: number;
    /** A list of keywords that describe the content or subject matter of the dataset.
     * These may be used to enhance the findability of the dataset on public archives. */
    readonly "Keywords"?: readonly (string)[];
    /** Distance from the center of the imaging slab to the center of the labeling
     * plane (`(P)CASL`) or the leading edge of the labeling slab (`PASL`),
     * in millimeters.
     * If the labeling is performed inferior to the isocenter,
     * this number should be negative.
     * Based on DICOM macro C.8.13.5.14.
     * Unit: mm */
    readonly "LabelingDistance"?: number;
    /** Total duration of the labeling pulse train, in seconds,
     * corresponding to the temporal width of the labeling bolus for
     * `"PCASL"` or `"CASL"`.
     * In case all control-label volumes (or deltam or CBF) have the same
     * `LabelingDuration`, a scalar must be specified.
     * In case the control-label volumes (or deltam or cbf) have a different
     * `"LabelingDuration"`, an array of numbers must be specified,
     * for which any `m0scan` in the timeseries has a `"LabelingDuration"` of zero.
     * In case an array of numbers is provided,
     * its length should be equal to the number of volumes specified in
     * `*_aslcontext.tsv`.
     * Corresponds to [DICOM Tag (0018,9258)](https://www.dicomlookup.com/dicomtags/(0018,9258))
     * `ASL Pulse Train Duration`. */
    readonly "LabelingDuration"?: number | readonly (number)[];
    /** Labeling efficiency, specified as a number between zero and one,
     * only if obtained externally (for example phase-contrast based). */
    readonly "LabelingEfficiency"?: number;
    /** Description of the location of the labeling plane (`"CASL"` or `"PCASL"`) or
     * the labeling slab (`"PASL"`) that cannot be captured by fields
     * `LabelingOrientation` or `LabelingDistance`.
     * May include a link to a deidentified screenshot of the planning of the
     * labeling slab/plane with respect to the imaging slab or slices
     * `*_asllabeling.*`.
     * Based on DICOM macro C.8.13.5.14. */
    readonly "LabelingLocationDescription"?: string;
    /** Orientation of the labeling plane (`(P)CASL`) or slab (`PASL`).
     * The direction cosines of a normal vector perpendicular to the ASL labeling
     * slab or plane with respect to the patient.
     * Corresponds to [DICOM Tag (0018,9255)](https://www.dicomlookup.com/dicomtags/(0018,9255))
     * `ASL Slab Orientation`. */
    readonly "LabelingOrientation"?: readonly (number)[];
    /** The average B1-field strength of the RF labeling pulses, in microteslas.
     * As an alternative, `"LabelingPulseFlipAngle"` can be provided.
     * Unit: uT */
    readonly "LabelingPulseAverageB1"?: number;
    /** The average labeling gradient, in milliteslas per meter.
     * Unit: mT/m */
    readonly "LabelingPulseAverageGradient"?: number;
    /** Duration of the individual labeling pulses, in milliseconds.
     * Unit: ms */
    readonly "LabelingPulseDuration"?: number;
    /** The flip angle of a single labeling pulse, in degrees,
     * which can be given as an alternative to `"LabelingPulseAverageB1"`.
     * Unit: degree */
    readonly "LabelingPulseFlipAngle"?: number;
    /** Delay between the peaks of the individual labeling pulses, in milliseconds.
     * Unit: ms */
    readonly "LabelingPulseInterval"?: number;
    /** The maximum amplitude of the gradient switched on during the application of
     * the labeling RF pulse(s), in milliteslas per meter.
     * Unit: mT/m */
    readonly "LabelingPulseMaximumGradient"?: number;
    /** Thickness of the labeling slab in millimeters.
     * For non-selective FAIR a zero is entered.
     * Corresponds to [DICOM Tag (0018,9254)](https://www.dicomlookup.com/dicomtags/(0018,9254))
     * `ASL Slab Thickness`.
     * Unit: mm */
    readonly "LabelingSlabThickness"?: number;
    /** Number of Latency channels. */
    readonly "LATENCYChannelCount"?: number;
    /** For categorical variables: An object of possible values (keys) and their
     * descriptions (values). */
    readonly "Levels"?: Readonly<Record<string, string | {
        /** URL pointing to a formal definition of this type of data in an ontology available on the web.
         * For example: https://www.ncbi.nlm.nih.gov/mesh/68008297 for "male". */
        readonly "TermURL"?: string;
        /** Free-form natural language description. */
        readonly "Description"?: string;
        readonly [key: string]: BidsJsonValue | undefined;
    }>>;
    /** Indicate what analysis level the atlas was derived from; for example, "group" or "individual". */
    readonly "LevelType"?: string;
    /** The license for the dataset.
     * The use of license name abbreviations is RECOMMENDED for specifying a license
     * (see [Licenses](SPEC_ROOT/appendices/licenses.md)).
     * The corresponding full license text MAY be specified in an additional
     * `LICENSE` file. */
    readonly "License"?: string;
    /** Long (unabbreviated) name of the column. */
    readonly "LongName"?: string;
    /** Boolean indicating if a Look-Locker readout is used. */
    readonly "LookLocker"?: boolean;
    /** A single numerical whole-brain M0 value (referring to the M0 of blood),
     * only if obtained externally
     * (for example retrieved from CSF in a separate measurement). */
    readonly "M0Estimate"?: number;
    /** Describes the presence of M0 information.
     * `"Separate"` means that a separate `*_m0scan.nii[.gz]` is present.
     * `"Included"` means that an m0scan volume is contained within the current
     * `*_asl.nii[.gz]`.
     * `"Estimate"` means that a single whole-brain M0 value is provided.
     * `"Absent"` means that no specific M0 information is present. */
    readonly "M0Type"?: "Separate" | "Included" | "Estimate" | "Absent";
    /** Number of magnetometer channels. */
    readonly "MAGNChannelCount"?: number;
    /** Number of MEG channels (for example, `275`). */
    readonly "MEGChannelCount"?: number;
    /** Defines the coordinate system for the MEG sensors.
     * See the
     * [Coordinate Systems Appendix](SPEC_ROOT/appendices/coordinate-systems.md)
     * for a list of restricted keywords for coordinate systems.
     * If `"Other"`, provide definition of the coordinate system in
     * `"MEGCoordinateSystemDescription"`. */
    readonly "MEGCoordinateSystem"?: "CTF" | "ElektaNeuromag" | "NeuromagElektaMEGIN" | "4DBti" | "KitYokogawa" | "ChietiItab" | "Other" | "CapTrak" | "EEGLAB" | "EEGLAB-HJ" | "ICBM452AirSpace" | "ICBM452Warp5Space" | "IXI549Space" | "fsaverage" | "fsaverageSym" | "fsLR" | "MNIColin27" | "MNI152Lin" | "MNI152NLin2009aSym" | "MNI152NLin2009bSym" | "MNI152NLin2009cSym" | "MNI152NLin2009aAsym" | "MNI152NLin2009bAsym" | "MNI152NLin2009cAsym" | "MNI152NLin6Sym" | "MNI152NLin6Asym" | "MNI305" | "NIHPD" | "OASIS30AntsOASISAnts" | "OASIS30Atropos" | "Talairach" | "UNCInfant" | "fsaverage3" | "fsaverage4" | "fsaverage5" | "fsaverage6" | "fsaveragesym" | "UNCInfant0V21" | "UNCInfant1V21" | "UNCInfant2V21" | "UNCInfant0V22" | "UNCInfant1V22" | "UNCInfant2V22" | "UNCInfant0V23" | "UNCInfant1V23" | "UNCInfant2V23";
    /** Free-form text description of the coordinate system.
     * May also include a link to a documentation page or paper describing the
     * system in greater detail. */
    readonly "MEGCoordinateSystemDescription"?: string;
    /** Units of the coordinates of `"MEGCoordinateSystem"`. */
    readonly "MEGCoordinateUnits"?: "m" | "mm" | "cm" | "n/a";
    /** Number of MEG reference channels (for example, `23`).
     * For systems without such channels (for example, Neuromag Vectorview),
     * `MEGREFChannelCount` should be set to `0`. */
    readonly "MEGREFChannelCount"?: number;
    /** Number of miscellaneous channels not covered otherwise.
     *
     * Deprecated alias of `MiscChannelCount`. New datasets SHOULD use
     * `MiscChannelCount`. */
    readonly "MISCChannelCount"?: number;
    /** Number of motion channels (for example, `275`). */
    readonly "MotionChannelCount"?: number;
    /** Type of sequence readout.
     * Corresponds to [DICOM Tag (0018,0023)](https://www.dicomlookup.com/dicomtags/(0018,0023))
     * `MR Acquisition Type`. */
    readonly "MRAcquisitionType"?: "1D" | "2D" | "3D";
    /** This is a relevant field if a non-standard transmit coil is used.
     * Corresponds to [DICOM Tag (0018,9049)](https://www.dicomlookup.com/dicomtags/(0018,9049))
     * `MR Transmit Coil Sequence`. */
    readonly "MRTransmitCoilSequence"?: string;
    /** The number of magnetization transfer RF pulses applied before the readout. */
    readonly "MTNumberOfPulses"?: number;
    /** The frequency offset of the magnetization transfer pulse with respect to the
     * central H1 Larmor frequency in Hertz (Hz).
     * Unit: Hz */
    readonly "MTOffsetFrequency"?: number;
    /** The excitation bandwidth of the magnetization transfer pulse in Hertz (Hz).
     * Unit: Hz */
    readonly "MTPulseBandwidth"?: number;
    /** Duration of the magnetization transfer RF pulse in seconds.
     * Unit: s */
    readonly "MTPulseDuration"?: number;
    /** Shape of the magnetization transfer RF pulse waveform.
     * The value `"GAUSSHANN"` refers to a Gaussian pulse with a Hanning window.
     * The value `"SINCHANN"` refers to a sinc pulse with a Hanning window.
     * The value `"SINCGAUSS"` refers to a sinc pulse with a Gaussian window. */
    readonly "MTPulseShape"?: "HARD" | "GAUSSIAN" | "GAUSSHANN" | "SINC" | "SINCHANN" | "SINCGAUSS" | "FERMI";
    /** Boolean stating whether the magnetization transfer pulse is applied.
     * Corresponds to [DICOM Tag (0018,9020)](https://www.dicomlookup.com/dicomtags/(0018,9020))
     * `Magnetization Transfer`. */
    readonly "MTState"?: boolean;
    /** Nominal field strength of MR magnet in Tesla.
     * Corresponds to [DICOM Tag (0018,0087)](https://www.dicomlookup.com/dicomtags/(0018,0087))
     * `Magnetic Field Strength`. */
    readonly "MagneticFieldStrength"?: number;
    /** Lens magnification (for example: `40`). If the file format is OME-TIFF,
     * the value MUST be consistent with the `"NominalMagnification"` OME metadata field. */
    readonly "Magnification"?: number;
    /** Indicates if the segmentation was performed manually or via an automated
     * process. */
    readonly "Manual"?: boolean;
    /** Manufacturer of the equipment that produced the measurements. */
    readonly "Manufacturer"?: string;
    /** Manufacturer's model name of the equipment that produced the measurements. */
    readonly "ManufacturersModelName"?: string;
    /** (If used)
     * A method for reducing the number of independent channels by combining in
     * analog the signals from multiple coil elements.
     * There are typically different default modes when using un-accelerated or
     * accelerated (for example, `"GRAPPA"`, `"SENSE"`) imaging. */
    readonly "MatrixCoilMode"?: string;
    /** An array of integers with a length of 3 denoting the matrix size of the acquisition slab.
     * This should be specified as, for example, `[32, 32, 1]` for a 2D acquisition
     * or `[32, 1, 1]` for a 1D acquisition. */
    readonly "MatrixSize"?: readonly (number)[];
    /** Maximum head movement (in mm) detected during the recording,
     * as measured by the head localization coils (for example, `4.8`).
     * Unit: mm */
    readonly "MaxMovement"?: number;
    /** Maximal calibration error in degrees of visual angle.
     * Unit: degree */
    readonly "MaximalCalibrationError"?: number;
    /** Maximum value a column entry is permitted to have. */
    readonly "Maximum"?: number;
    /** A description of the measurement tool as a whole.
     * Contains two fields: `"Description"` and `"TermURL"`.
     * `"Description"` is a free text description of the measurement tool.
     * `"TermURL"` is a URL to an entity in an ontology corresponding to this tool. */
    readonly "MeasurementToolMetadata"?: {
        /** URL pointing to a formal definition of this type of data in an ontology available on the web.
         * For example: https://www.ncbi.nlm.nih.gov/mesh/68008297 for "male". */
        readonly "TermURL"?: string;
        /** Free-form natural language description. */
        readonly "Description"?: string;
        readonly [key: string]: BidsJsonValue | undefined;
    };
    /** Boolean that specifies if metabolite measurements are available.
     * If `true`, the `metabolite_parent_fraction` column MUST be present in the
     * corresponding `*_blood.tsv` file. */
    readonly "MetaboliteAvail"?: boolean;
    /** Method used to measure metabolites. */
    readonly "MetaboliteMethod"?: string;
    /** Metabolite recovery correction from the HPLC, for tracers where it changes
     * with time postinjection.
     * If `true`, the `hplc_recovery_fractions` column MUST be present in the
     * corresponding `*_blood.tsv` file. */
    readonly "MetaboliteRecoveryCorrectionApplied"?: boolean;
    /** Minimum value a column entry is permitted to have. */
    readonly "Minimum"?: number;
    /** Number of miscellaneous analog channels for auxiliary signals. */
    readonly "MiscChannelCount"?: number;
    /** Describes how missing values are represented in the given recording system
     * (for example a tracking system in motion), can take values such as, "NaN", "0". */
    readonly "MissingValues"?: string;
    /** In the context of a stimulated- and spin-echo 3D EPI sequence for B1+ mapping
     * or a stimulated-echo MRS sequence,
     * corresponds to the interval between spin- and stimulated-echo pulses.
     * In the context of a diffusion-weighted double spin-echo sequence,
     * corresponds to the interval between two successive diffusion sensitizing
     * gradients, specified in seconds.
     * Unit: s */
    readonly "MixingTime"?: number;
    /** Mode of administration of the injection
     * (for example, `"bolus"`, `"infusion"`, or `"bolus-infusion"`). */
    readonly "ModeOfAdministration"?: string;
    /** Molar activity of compound injected.
     * Corresponds to [DICOM Tag (0018,1077)](https://www.dicomlookup.com/dicomtags/(0018,1077))
     * `Radiopharmaceutical Specific Activity`. */
    readonly "MolarActivity"?: number;
    /** Time to which molar radioactivity measurement above applies in the default
     * unit `"hh:mm:ss"`. */
    readonly "MolarActivityMeasTime"?: string;
    /** Unit of the specified molar radioactivity (for example, `"GBq/umol"`). */
    readonly "MolarActivityUnits"?: string;
    /** The multiband factor, for multiband acquisitions. */
    readonly "MultibandAccelerationFactor"?: number;
    /** A unique (per participant) label tagging DWI runs that are part of a
     * multipart scan. */
    readonly "MultipartID"?: string;
    /** `true` or `false` value specifying whether increasing voxel intensity
     * (within sample voxels) denotes a decreased value with respect to the
     * contrast suffix.
     * This is commonly the case when Cerebral Blood Volume is estimated via
     * usage of a contrast agent in conjunction with a T2\* weighted acquisition
     * protocol. */
    readonly "NegativeContrast"?: boolean;
    /** Total number of NIRS channels, including short channels.
     * Corresponds to the number of rows in `channels.tsv` with any NIRS type. */
    readonly "NIRSChannelCount"?: number;
    /** Number of NIRS sources.
     * Corresponds to the number of rows in `optodes.tsv` with type `"source"`. */
    readonly "NIRSSourceOptodeCount"?: number;
    /** Number of NIRS detectors.
     * Corresponds to the number of rows in `optodes.tsv` with type `"detector"`. */
    readonly "NIRSDetectorOptodeCount"?: number;
    /** Placement scheme of NIRS optodes.
     * Either the name of a standardized placement system (for example, `"10-20"`)
     * or an array of standardized position names (for example, `["Cz", "Pz"]`).
     * This field should only be used if a cap was not used.
     * If a standard cap was used, then it should be specified in `CapManufacturer`
     * and `CapManufacturersModelName` and this field should be set to `"n/a"` */
    readonly "NIRSPlacementScheme"?: string | readonly (string)[];
    /** Defines the coordinate system in which the optode positions are expressed.
     *
     * See
     * [Appendix VIII](SPEC_ROOT/appendices/coordinate-systems.md)
     * for a list of restricted keywords for coordinate systems.
     * If `"Other"`, a definition of the coordinate system MUST be
     * provided in `NIRSCoordinateSystemDescription`. */
    readonly "NIRSCoordinateSystem"?: "CTF" | "ElektaNeuromag" | "NeuromagElektaMEGIN" | "4DBti" | "KitYokogawa" | "ChietiItab" | "Other" | "CapTrak" | "EEGLAB" | "EEGLAB-HJ" | "ICBM452AirSpace" | "ICBM452Warp5Space" | "IXI549Space" | "fsaverage" | "fsaverageSym" | "fsLR" | "MNIColin27" | "MNI152Lin" | "MNI152NLin2009aSym" | "MNI152NLin2009bSym" | "MNI152NLin2009cSym" | "MNI152NLin2009aAsym" | "MNI152NLin2009bAsym" | "MNI152NLin2009cAsym" | "MNI152NLin6Sym" | "MNI152NLin6Asym" | "MNI305" | "NIHPD" | "OASIS30AntsOASISAnts" | "OASIS30Atropos" | "Talairach" | "UNCInfant" | "fsaverage3" | "fsaverage4" | "fsaverage5" | "fsaverage6" | "fsaveragesym" | "UNCInfant0V21" | "UNCInfant1V21" | "UNCInfant2V21" | "UNCInfant0V22" | "UNCInfant1V22" | "UNCInfant2V22" | "UNCInfant0V23" | "UNCInfant1V23" | "UNCInfant2V23";
    /** Free-form text description of the coordinate system.
     * May also include a link to a documentation page or paper describing the
     * system in greater detail. */
    readonly "NIRSCoordinateSystemDescription"?: string;
    /** Units of the coordinates of `NIRSCoordinateSystem`. */
    readonly "NIRSCoordinateUnits"?: "m" | "mm" | "cm" | "n/a";
    /** Has any post-processing (such as projection) been done on the optode
     * positions (for example, `"surface_projection"`, `"n/a"`). */
    readonly "NIRSCoordinateProcessingDescription"?: string;
    /** Boolean stating if the image saved has been corrected for gradient
     * nonlinearities by the scanner sequence. */
    readonly "NonlinearGradientCorrection"?: boolean;
    /** The number of complex data points in each recorded transient of the detected time-domain MR
     * signal, equivalent to the number of points in a single spectrum. */
    readonly "NumberOfSpectralPoints"?: number;
    /** The number of single applications of the pulse sequence recorded during an MRS acquisition. */
    readonly "NumberOfTransients"?: number;
    /** Number of volumes ("dummy scans") discarded by the scanner
     * (as opposed to those discarded by the user post hoc)
     * before saving the imaging file.
     * For example, a sequence that automatically discards the first 4 volumes
     * before saving would have this field as 4.
     * A sequence that does not discard dummy scans would have this set to 0.
     * Please note that the onsets recorded in the `events.tsv` file should always
     * refer to the beginning of the acquisition of the first volume in the
     * corresponding imaging file - independent of the value of
     * `"NumberOfVolumesDiscardedByScanner"` field. */
    readonly "NumberOfVolumesDiscardedByScanner"?: number;
    /** Number of volumes ("dummy scans") discarded by the user before including the
     * file in the dataset.
     * If possible, including all of the volumes is strongly recommended.
     * Please note that the onsets recorded in the `events.tsv` file should always
     * refer to the beginning of the acquisition of the first volume in the
     * corresponding imaging file - independent of the value of
     * `"NumberOfVolumesDiscardedByUser"` field. */
    readonly "NumberOfVolumesDiscardedByUser"?: number;
    /** The number of active RF elements used by the receive coil. */
    readonly "NumberReceiveCoilActiveElements"?: number;
    /** The number of RF excitations needed to reconstruct a slice or volume
     * (may be referred to as partition).
     * Please mind that this is not the same as Echo Train Length which denotes the
     * number of k-space lines collected after excitation in a multi-echo readout.
     * The data type array is applicable for specifying this parameter before and
     * after the k-space center is sampled.
     * Please see
     * [`"NumberShots"` metadata field]\
     * (SPEC_ROOT/appendices/qmri.md#numbershots-metadata-field)
     * in the qMRI appendix for corresponding calculations. */
    readonly "NumberShots"?: number | readonly (number)[];
    /** The number of active RF elements used by the transmit coil. */
    readonly "NumberTransmitCoilActiveElements"?: number;
    /** Lens numerical aperture (for example: `1.4`). If the file format is OME-TIFF,
     * the value MUST be consistent with the `LensNA` OME metadata field. */
    readonly "NumericalAperture"?: number;
    /** Operating system used to run the stimuli presentation software
     * (for formatting recommendations, see examples below this table). */
    readonly "OperatingSystem"?: string;
    /** Number of orientation channels. */
    readonly "ORNTChannelCount"?: number;
    /** Description of other relevant image acquisition parameters. */
    readonly "OtherAcquisitionParameters"?: string;
    /** Boolean indicating whether outer-volume suppression was used prior to acquisition. */
    readonly "OuterVolumeSuppression"?: boolean;
    /** Type of the labeling pulse of the `PASL` labeling,
     * for example `"FAIR"`, `"EPISTAR"`, or `"PICORE"`. */
    readonly "PASLType"?: string;
    /** The type of gradient pulses used in the `control` condition. */
    readonly "PCASLType"?: "balanced" | "unbalanced";
    /** The type of parallel imaging used (for example `"GRAPPA"`, `"SENSE"`).
     * Corresponds to [DICOM Tag (0018,9078)](https://www.dicomlookup.com/dicomtags/(0018,9078))
     * `Parallel Acquisition Technique`. */
    readonly "ParallelAcquisitionTechnique"?: string;
    /** The parallel imaging (for instance, GRAPPA) factor in plane.
     * Use the denominator of the fraction of k-space encoded for each slice.
     * For example, 2 means half of k-space is encoded.
     * Corresponds to [DICOM Tag (0018,9069)](https://www.dicomlookup.com/dicomtags/(0018,9069))
     * `Parallel Reduction Factor In-plane`. */
    readonly "ParallelReductionFactorInPlane"?: number;
    /** The parallel imaging (for instance, GRAPPA) factor in the second phase encoding dimension of 3D sequences.
     * Use the denominator of the fraction of k-space encoded in the second phase encoding dimension.
     * For example, 2 means half of k-space is encoded.
     * Will typically be 1 for 2D sequences, as each slice in a 2D acquisition is usually fully encoded.
     * `ParallelReductionFactorOutOfPlane` should not be confused with `MultibandAccelerationFactor`,
     * as they imply different methods of accelerating the acquisition.
     * Corresponds to [DICOM Tag (0018,9155)](https://www.dicomlookup.com/dicomtags/(0018,9155))
     * `Parallel Reduction Factor out-of-plane`. */
    readonly "ParallelReductionFactorOutOfPlane"?: number;
    /** The name of a JSON mapping key that defines the parent (anatomical) coordinate system
     * in which this child (device) coordinate system is anchored. */
    readonly "ParentCoordinateSystem"?: string;
    /** The fraction of partial Fourier information collected. */
    readonly "PartialFourier"?: number;
    /** The direction where only partial Fourier information was collected.
     * Corresponds to [DICOM Tag (0018,9036)](https://www.dicomlookup.com/dicomtags/(0018,9036))
     * `Partial Fourier Direction`. */
    readonly "PartialFourierDirection"?: string;
    /** Dose amount of administered pharmaceutical.
     * Corresponds to [DICOM Tag (0018,0028)](https://www.dicomlookup.com/dicomtags/(0018,0028)) `Intervention Drug Dose`. */
    readonly "PharmaceuticalDoseAmount"?: number | readonly (number)[];
    /** Details of the pharmaceutical dose regimen.
     * Either adequate description or short-code relating to regimen documented
     * elsewhere (for example, `"single oral bolus"`). */
    readonly "PharmaceuticalDoseRegimen"?: string;
    /** Time of administration of pharmaceutical dose, relative to time zero.
     * For an infusion, this should be a vector with two elements specifying the
     * start and end of the infusion period. For more complex dose regimens,
     * the regimen description should be complete enough to enable unambiguous
     * interpretation of `"PharmaceuticalDoseTime"`.
     * Unit format of the specified pharmaceutical dose time MUST be seconds.
     * Corresponds to a combination of
     * [DICOM Tag (0018,0027)](https://www.dicomlookup.com/dicomtags/(0018,0027)) `Intervention Drug Stop Time` and
     * [DICOM Tag (0018,0035)](https://www.dicomlookup.com/dicomtags/(0018,0035)) `Intervention Drug Start Time`. */
    readonly "PharmaceuticalDoseTime"?: number | readonly (number)[];
    /** Unit format relating to pharmaceutical dose
     * (for example, `"mg"` or `"mg/kg"`). */
    readonly "PharmaceuticalDoseUnits"?: string;
    /** Name of administered pharmaceutical.
     * Note that this is distinct from any radiotracer or contrast agent used in the scan protocol.
     * This partly matches [DICOM Tag (0018,0034)](https://www.dicomlookup.com/dicomtags/(0018,0034))
     * `Intervention Drug Name`. */
    readonly "PharmaceuticalName"?: string;
    /** The letters `i`, `j`, `k` correspond to the first, second and third axis of
     * the data in the NIFTI file.
     * The polarity of the phase encoding is assumed to go from zero index to
     * maximum index unless `-` sign is present
     * (then the order is reversed - starting from the highest index instead of
     * zero).
     * `PhaseEncodingDirection` is defined as the direction along which phase is was
     * modulated which may result in visible distortions.
     * Note that this is not the same as the DICOM term
     * `InPlanePhaseEncodingDirection` which can have `ROW` or `COL` values. */
    readonly "PhaseEncodingDirection"?: "i" | "i-" | "j" | "j-" | "k" | "k-";
    /** Description of the photo. */
    readonly "PhotoDescription"?: string;
    /** Defines the specific type of physiological recording.
     * For backwards compatibility, the default value is `"generic"`. */
    readonly "PhysioType"?: "generic" | "eyetrack";
    /** A 2- or 3-number array of the physical size of a pixel, either `[PixelSizeX, PixelSizeY]`
     * or `[PixelSizeX, PixelSizeY, PixelSizeZ]`, where X is the width, Y the height and Z the
     * depth.
     * If the file format is OME-TIFF, these values need to be consistent with `PhysicalSizeX`,
     * `PhysicalSizeY` and `PhysicalSizeZ` OME metadata fields, after converting in
     * `PixelSizeUnits` according to `PhysicalSizeXunit`, `PhysicalSizeYunit` and
     * `PhysicalSizeZunit` OME fields. */
    readonly "PixelSize"?: readonly (number)[];
    /** Unit format of the specified `"PixelSize"`. MUST be one of: `"mm"` (millimeter), `"um"`
     * (micrometer) or `"nm"` (nanometer). */
    readonly "PixelSizeUnits"?: "mm" | "um" | "nm";
    /** Boolean that specifies if plasma measurements are available. */
    readonly "PlasmaAvail"?: boolean;
    /** Measured free fraction in plasma, meaning the concentration of free compound
     * in plasma divided by total concentration of compound in plasma
     * (Units: 0-100%). */
    readonly "PlasmaFreeFraction"?: number;
    /** Method used to estimate free fraction. */
    readonly "PlasmaFreeFractionMethod"?: string;
    /** Number of position channels. */
    readonly "POSChannelCount"?: number;
    /** This is the postlabeling delay (PLD) time, in seconds, after the end of the
     * labeling (for `"CASL"` or `"PCASL"`) or middle of the labeling pulse
     * (for `"PASL"`) until the middle of the excitation pulse applied to the
     * imaging slab (for 3D acquisition) or first slice (for 2D acquisition).
     * Can be a number (for a single-PLD time series) or an array of numbers
     * (for multi-PLD and Look-Locker).
     * In the latter case, the array of numbers contains the PLD of each volume,
     * namely each `control` and `label`, in the acquisition order.
     * Any image within the time-series without a PLD, for example an `m0scan`,
     * is indicated by a zero.
     * Based on DICOM Tags (0018,9079) `Inversion Times` and (0018,0082)
     * `Inversion Time`. */
    readonly "PostLabelingDelay"?: number | readonly (number)[];
    /** Frequency (in Hz) of the power grid at the geographical location of the
     * instrument (for example, `50` or `60`). */
    readonly "PowerLineFrequency"?: number | "n/a";
    /** Amplification built into an EMG bipolar sensor, electrode grid, or other device.
     * See also Gain.
     * Unit: arbitrary */
    readonly "Preamplification"?: number;
    /** Prompt rate for each frame (same units as `Units`, for example, `"Bq/mL"`). */
    readonly "PromptRate"?: readonly (number)[];
    /** Pulse duration if spectral editing was applied, in milliseconds
     * Unit: ms */
    readonly "PulseDuration"?: number;
    /** Information beyond pulse sequence type that identifies the specific pulse
     * sequence used (for example,
     * `"Standard Siemens Sequence distributed with the VB17 software"`,
     * `"Siemens WIP ### version #.##,"` or
     * `"Sequence written by X using a version compiled on MM/DD/YYYY"`). */
    readonly "PulseSequenceDetails"?: string;
    /** The list of pulses used in the pulse sequence.
     * If this field is specified, the array size MUST equal the array size of `"PulseSequenceTiming"`.
     * The strings MAY be of the format `<pulse_name>_R<time-bandwidth_product>`.
     * For example, a sLASER sequence may be described as such:
     * `["P10_R6", "HS4_R25", "HS4_R25", "HS4_R25", "HS4_R25"]`. */
    readonly "PulseSequencePulses"?: readonly (string)[];
    /** The time when each RF pulse of the pulse sequence was played out relative to
     * the beginning of the pulse sequence (that is, the top of the excitation RF pulse),
     * specified in seconds. */
    readonly "PulseSequenceTiming"?: readonly (number)[];
    /** A general description of the pulse sequence used for the scan. */
    readonly "PulseSequenceType"?: string;
    /** The method employed for fitting the pupil, for example
     * `"centre-of-mass"` or `"ellipse"`.
     * If `"centre-of-mass"` or `"ellipse"` method is used, it is RECOMMENDED to
     * use these exact labels. */
    readonly "PupilFitMethod"?: string;
    /** Purity of the radiolabeled compound (between 0 and 100%). */
    readonly "Purity"?: number;
    /** [Research Resource Identifier](https://rrid.site) of the file,
     * dataset or atlas being described. */
    readonly "RRID"?: string;
    /** Random rate for each frame (same units as `"Units"`, for example, `"Bq/mL"`). */
    readonly "RandomRate"?: readonly (number)[];
    /** Filter settings applied to eye-movement raw data. */
    readonly "RawDataFilters"?: string;
    /** A list of paths relative to dataset root pointing to the BIDS-Raw file(s)
     * that were used in the creation of this derivative.
     * This field is DEPRECATED, and this metadata SHOULD be recorded in the
     * `Sources` field using [BIDS URIs](SPEC_ROOT/common-principles.md#bids-uri)
     * to distinguish sources from different datasets. */
    readonly "RawSources"?: readonly (string)[];
    /** Information describing the active/selected elements of the receiver coil.
     * This does not correspond to a tag in the DICOM ontology.
     * The vendor-defined terminology for active coil elements can go in this field. */
    readonly "ReceiveCoilActiveElements"?: string;
    /** Information describing the receiver coil.
     * Corresponds to [DICOM Tag (0018,1250)](https://www.dicomlookup.com/dicomtags/(0018,1250))
     * `Receive Coil Name`,
     * although not all vendors populate that DICOM Tag,
     * in which case this field can be derived from an appropriate
     * private DICOM field. */
    readonly "ReceiveCoilName"?: string;
    /** The gain of the receive coil. */
    readonly "ReceiveGain"?: number | readonly (number)[];
    /** Kernel size of post-recon filter (FWHM) in default units `"mm"`.
     * This partly matches the [DICOM Tag (0018,1210)](https://www.dicomlookup.com/dicomtags/(0018,1210))
     * `Convolution Kernel`. */
    readonly "ReconFilterSize"?: number | readonly (number)[];
    /** Type of post-recon smoothing (for example, `["Shepp"]`).
     * This partly matches the [DICOM Tag (0018,1210)](https://www.dicomlookup.com/dicomtags/(0018,1210))
     * `Convolution Kernel`. */
    readonly "ReconFilterType"?: string | readonly (string)[];
    /** Identification for the software used, such as name and version. */
    readonly "ReconMethodImplementationVersion"?: string;
    /** Reconstruction method or algorithm (for example, `"3d-op-osem"`).
     * This partly matches the [DICOM Tag (0054,1103)](https://www.dicomlookup.com/dicomtags/(0054,1103))
     * `Reconstruction Method`. */
    readonly "ReconMethodName"?: string;
    /** Names of reconstruction parameters (for example, `["subsets", "iterations"]`).
     * This partly matches the [DICOM Tag (0054,1103)](https://www.dicomlookup.com/dicomtags/(0054,1103))
     * `Reconstruction Method`. */
    readonly "ReconMethodParameterLabels"?: readonly (string)[];
    /** Unit of reconstruction parameters (for example, `["none", "none"]`).
     * This partly matches the [DICOM Tag (0054,1103)](https://www.dicomlookup.com/dicomtags/(0054,1103))
     * `Reconstruction Method`. */
    readonly "ReconMethodParameterUnits"?: readonly (string)[];
    /** Values of reconstruction parameters (for example, `[21, 3]`).
     * This partly matches the [DICOM Tag (0054,1103)](https://www.dicomlookup.com/dicomtags/(0054,1103))
     * `Reconstruction Method`. */
    readonly "ReconMethodParameterValues"?: readonly (number)[];
    /** Indicates the eye being tracked, for example, `"left"` or `"right"`.
     * It SHOULD be set to `"cyclopean"` for recordings combining both eyes
     * as potentially generated by binocular eye-trackers. */
    readonly "RecordedEye"?: "left" | "right" | "cyclopean";
    /** Length of the recording in seconds (for example, `3600`).
     * Unit: s */
    readonly "RecordingDuration"?: number;
    /** Defines whether the recording is `"continuous"`, `"discontinuous"`, or
     * `"epoched"`, where `"epoched"` is limited to time windows about events of
     * interest (for example, stimulus presentations or subject responses). */
    readonly "RecordingType"?: "continuous" | "epoched" | "discontinuous";
    /** List of references to publications that contain information on the dataset.
     * A reference may be textual or a
     * [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator). */
    readonly "ReferencesAndLinks"?: readonly (string)[];
    /** The path(s) to the MRS reference file(s), if present, to which the associated
     * MRS data file corresponds.
     * Contains one or more [BIDS URIs](SPEC_ROOT/common-principles.md#bids-uri). */
    readonly "ReferenceSignal"?: string | readonly (string)[];
    /** The time in seconds between the beginning of an acquisition of one volume
     * and the beginning of acquisition of the volume following it (TR).
     * When used in the context of functional acquisitions this parameter best
     * corresponds to
     * [DICOM Tag (0020,0110)](https://www.dicomlookup.com/dicomtags/(0020,0110)):
     * the "time delta between images in a
     * dynamic of functional set of images" but may also be found in
     * [DICOM Tag (0018,0080)](https://www.dicomlookup.com/dicomtags/(0018,0080)):
     * "the period of time in msec between the beginning
     * of a pulse sequence and the beginning of the succeeding
     * (essentially identical) pulse sequence".
     * This definition includes time between scans (when no data has been acquired)
     * in case of sparse acquisition schemes.
     * This value MUST be consistent with the 'pixdim[4]' field (after accounting
     * for units stored in 'xyzt_units' field) in the NIfTI header.
     * This field is mutually exclusive with VolumeTiming.
     * Unit: s */
    readonly "RepetitionTime"?: number;
    /** The interval, in seconds, between two successive excitations.
     * [DICOM Tag (0018,0080)](https://www.dicomlookup.com/dicomtags/(0018,0080))
     * best refers to this parameter.
     * This field may be used together with the `"RepetitionTimePreparation"` for
     * certain use cases, such as
     * [MP2RAGE](https://doi.org/10.1016/j.neuroimage.2009.10.002).
     * Use `RepetitionTimeExcitation` (in combination with
     * `"RepetitionTimePreparation"` if needed) for anatomy imaging data rather than
     * `"RepetitionTime"` as it is already defined as the amount of time that it takes
     * to acquire a single volume in the
     * [task imaging data](SPEC_ROOT/modality-specific-files/magnetic-resonance-\
     * imaging-data.md#task-including-resting-state-imaging-data)
     * section.
     * Unit: s */
    readonly "RepetitionTimeExcitation"?: number;
    /** The interval, in seconds, that it takes a preparation pulse block to
     * re-appear at the beginning of the succeeding (essentially identical) pulse
     * sequence block.
     * The data type number may apply to files from any MRI modality concerned with
     * a single value for this field.
     * The data type array provides a value for each volume in a 4D dataset and
     * should only be used when the volume timing is critical for interpretation of
     * the data, such as in
     * [ASL](SPEC_ROOT/modality-specific-files/magnetic-resonance-imaging-data.md\
     * #arterial-spin-labeling-perfusion-data). */
    readonly "RepetitionTimePreparation"?: number | readonly (number)[];
    /** Specifies the interpretation of the resolution keyword.
     * If an object is used, then the keys should be values for the `res` entity
     * and values should be descriptions of those `res` values. */
    readonly "Resolution"?: string | Readonly<Record<string, string>>;
    /** The isotope of interest of an MR experiment (for example, `"1H"`, `"13C"`, `"31P"`).
     * For multi-nuclei experiments such as <sup>1</sup>H-[<sup>13</sup>C] MR,
     * an array can be used: `["1H", "13C"]`.
     * Corresponds to [DICOM Tag (0018,9100)](https://www.dicomlookup.com/dicomtags/(0018,9100))
     * `Resonant Nucleus`. */
    readonly "ResonantNucleus"?: string | readonly (string)[];
    /** Specify the sequence in which the elemental 3D extrinsic rotations are applied around the three distinct axes. */
    readonly "RotationOrder"?: "XYZ" | "XZY" | "YXZ" | "YZX" | "ZXY" | "ZYX" | "n/a";
    /** In case orientation channels are present, indicate whether rotations are applied
     * clockwise around an axis when seen from the positive direction (left-hand rule) or
     * counter-clockwise (right-hand rule). Must be one of: "left-hand", "right-hand". */
    readonly "RotationRule"?: "left-hand" | "right-hand" | "n/a";
    /** Number of SEEG channels. */
    readonly "SEEGChannelCount"?: number;
    /** Coordinate system of the gaze position recordings.
     * Generally eye-trackers are set to use `"gaze-on-screen"` coordinate system, but you may use
     * `"eye-in-head"` or `"gaze-in-world"`.
     * If none of the three default options properly describe the coordinate system, the
     * `"custom"` keyword MUST be employed and the coordinate system MUST be described
     * using additional metadata entries. */
    readonly "SampleCoordinateSystem"?: "gaze-on-screen" | "eye-in-head" | "gaze-in-world" | "custom";
    /** Description of the tissue sample embedding (for example: `"Epoxy resin"`). */
    readonly "SampleEmbedding"?: string;
    /** Environment in which the sample was imaged. MUST be one of: `"in vivo"`, `"ex vivo"`
     * or `"in vitro"`. */
    readonly "SampleEnvironment"?: "in vivo" | "ex vivo" | "in vitro";
    /** The name of the institution in charge of the extraction of the sample,
     * if different from the institution in charge of the equipment that produced the image. */
    readonly "SampleExtractionInstitution"?: string;
    /** Description of the sample extraction protocol or
     * [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)
     * (for example from [protocols.io](https://www.protocols.io/)). */
    readonly "SampleExtractionProtocol"?: string;
    /** Description of the tissue sample fixation
     * (for example: `"4% paraformaldehyde, 2% glutaraldehyde"`). */
    readonly "SampleFixation"?: string;
    /** Describes from which tissue the genetic information was extracted. */
    readonly "SampleOrigin"?: "blood" | "saliva" | "brain" | "csf" | "breast milk" | "bile" | "amniotic fluid" | "other biospecimen";
    /** Description(s) of the primary antibody used for immunostaining.
     * Either an [RRID](https://rrid.site) or the name, supplier and catalog
     * number of a commercial antibody.
     * For non-commercial antibodies either an [RRID](https://rrid.site) or the
     * host-animal and immunogen used (for examples: `"RRID:AB_2122563"` or
     * `"Rabbit anti-Human HTR5A Polyclonal Antibody, Invitrogen, Catalog # PA1-2453"`).
     * MAY be an array of strings if different antibodies are used in each channel of the file. */
    readonly "SamplePrimaryAntibody"?: string | readonly (string)[];
    /** Description(s) of the secondary antibody used for immunostaining.
     * Either an [RRID](https://rrid.site) or the name, supplier and catalog
     * number of a commercial antibody.
     * For non-commercial antibodies either an [RRID](https://rrid.site) or the
     * host-animal and immunogen used (for examples: `"RRID:AB_228322"` or
     * `"Goat anti-Mouse IgM Secondary Antibody, Invitrogen, Catalog # 31172"`).
     * MAY be an array of strings if different antibodies are used in each channel of the file. */
    readonly "SampleSecondaryAntibody"?: string | readonly (string)[];
    /** Description(s) of the tissue sample staining (for example: `"Osmium"`).
     * MAY be an array of strings if different stains are used in each channel of the file
     * (for example: `["LFB", "PLP"]`). */
    readonly "SampleStaining"?: string | readonly (string)[];
    /** Sampling frequency (in Hz) of all the data in the recording,
     * regardless of their type (for example, `2400`).
     * Unit: Hz */
    /** Sampling frequency (in Hz) of all the data in the recording,
     * regardless of their type (for example, `2400`). */
    readonly "SamplingFrequency"?: number | number | "n/a";
    /** Effective sampling frequency (in Hz) of all the data in the recording,
     * regardless of their type (for example, `2400`) which can be determined if timestamps
     * per sample are provided.
     * Unit: Hz */
    readonly "SamplingFrequencyEffective"?: number;
    /** Scale factor for each frame. This field MUST be defined if the imaging data (`.nii[.gz]`) are scaled.
     * If this field is not defined, then it is assumed that the scaling factor is 1. Defining this field
     * when the scaling factor is 1 is RECOMMENDED, for the sake of clarity. */
    readonly "ScaleFactor"?: readonly (number)[];
    /** Date of scan in the format `"YYYY-MM-DD[Z]"`.
     * Corresponds to [DICOM Tag (0008,0022)](https://www.dicomlookup.com/dicomtags/(0008,0022)) `Acquisition Date`.
     * This field is DEPRECATED, and this metadata SHOULD be recorded in the `acq_time` column of the
     * corresponding [Scans file](SPEC_ROOT/modality-agnostic-files/data-summary-files.md#scans-file). */
    readonly "ScanDate"?: string;
    /** Parameters of ScanningSequence.
     * Corresponds to [DICOM Tag (0018,0022)](https://www.dicomlookup.com/dicomtags/(0018,0022))
     * `Scan Options`. */
    readonly "ScanOptions"?: string | readonly (string)[];
    /** Time of start of scan with respect to `TimeZero` in the default unit seconds.
     * Unit: s */
    readonly "ScanStart"?: number;
    /** Description of the type of data acquired.
     * Corresponds to [DICOM Tag (0018,0020)](https://www.dicomlookup.com/dicomtags/(0018,0020))
     * `Scanning Sequence`. */
    /** Description of the type of data acquired. */
    readonly "ScanningSequence"?: string | readonly (string)[] | "SVS" | "MRSI" | "Unlocalized MRS";
    /** Scatter fraction for each frame (Units: 0-100%).
     * Corresponds to [DICOM Tag (0054,1323)](https://www.dicomlookup.com/dicomtags/(0054,1323))
     * `Scatter Fraction Factor`. */
    readonly "ScatterFraction"?: readonly (number)[];
    /** Distance between the participant's eye and the screen. If no screen was used, use `n/a`.
     * Distance can either be expressed as a single numeric value indicating the shortest distance between
     * the participant's eye and the screen, or a three-coordinates array indicating the X, Y, Z distances
     * between the participant's eye and the center of the screen. */
    readonly "ScreenDistance"?: number | readonly (number)[] | "n/a";
    /** Location of the spatial coordinates' origin for the visual stimuli presentation,
     * described by a list of two keywords such as ("top", "left") if the coordinates
     * refer to the top-left corner of the screen, or ("center", "center") if the position
     * (0, 0) is at the center or the screen's extent. */
    readonly "ScreenOrigin"?: readonly ("top" | "bottom" | "left" | "right" | "center")[];
    /** Refresh rate of the screen (when used), in Hertz (equivalent to frames per second, "FPS").
     * Unit: Hz */
    readonly "ScreenRefreshRate"?: number;
    /** Screen resolution in pixel
     * (for example `[1920, 1200]` for a screen of 1920-width by 1080-height pixels),
     * if no screen use `n/a`.
     * `ScreenResolution` is REQUIRED when the experiment included simultaneous eye-tracking
     * recordings with `SampleCoordinateSystem` matching `"gaze-on-screen"`. */
    readonly "ScreenResolution"?: readonly (number)[] | "n/a";
    /** Screen size in m, excluding potential screen borders
     * (for example `[0.472, 0.295]` for a screen of 47.2-width by 29.5-height cm),
     * if no screen use `n/a`.
     * `ScreenSize` is REQUIRED when the experiment included simultaneous eye-tracking
     * recordings with `SampleCoordinateSystem` matching `"gaze-on-screen"`. */
    readonly "ScreenSize"?: readonly (number)[] | "n/a";
    /** Manufacturer's designation of the sequence name.
     * Corresponds to [DICOM Tag (0018,0024)](https://www.dicomlookup.com/dicomtags/(0018,0024))
     * `Sequence Name`. */
    readonly "SequenceName"?: string;
    /** Variant of the ScanningSequence.
     * Corresponds to [DICOM Tag (0018,0021)](https://www.dicomlookup.com/dicomtags/(0018,0021))
     * `Sequence Variant`. */
    readonly "SequenceVariant"?: string | readonly (string)[];
    /** The number of short channels. 0 indicates no short channels. */
    readonly "ShortChannelCount"?: number;
    /** Singles rate for each frame (same units as `Units`, for example, `"Bq/mL"`). */
    readonly "SinglesRate"?: readonly (number)[];
    /** How skin was prepared prior to sensor device placement, for example, `"alcohol wipe"`
     * or `"abrasive gel"`. */
    readonly "SkinPreparation"?: string;
    /** Whether the volume was skull stripped (non-brain voxels set to zero) or not. */
    readonly "SkullStripped"?: boolean;
    /** The axis of the NIfTI data along which slices were acquired,
     * and the direction in which `"SliceTiming"` is defined with respect to.
     * `i`, `j`, `k` identifiers correspond to the first, second and third axis of
     * the data in the NIfTI file.
     * A `-` sign indicates that the contents of `"SliceTiming"` are defined in
     * reverse order - that is, the first entry corresponds to the slice with the
     * largest index, and the final entry corresponds to slice index zero.
     * When present, the axis defined by `"SliceEncodingDirection"` needs to be
     * consistent with the `slice_dim` field in the NIfTI header.
     * When absent, the entries in `"SliceTiming"` must be in the order of increasing
     * slice index as defined by the NIfTI header. */
    readonly "SliceEncodingDirection"?: "i" | "i-" | "j" | "j-" | "k" | "k-";
    /** Slice thickness of the tissue sample in the unit micrometers (`"um"`) (for example: `5`).
     * Unit: um */
    readonly "SliceThickness"?: number;
    /** The time at which each slice was acquired within each volume (frame) of the
     * acquisition.
     * Slice timing is not slice order -- rather, it is a list of times containing
     * the time (in seconds) of each slice acquisition in relation to the beginning
     * of volume acquisition.
     * The list goes through the slices along the slice axis in the slice encoding
     * dimension (see below).
     * Note that to ensure the proper interpretation of the `"SliceTiming"` field,
     * it is important to check if the OPTIONAL `SliceEncodingDirection` exists.
     * In particular, if `"SliceEncodingDirection"` is negative,
     * the entries in `"SliceTiming"` are defined in reverse order with respect to the
     * slice axis, such that the final entry in the `"SliceTiming"` list is the time
     * of acquisition of slice 0. Without this parameter slice time correction will
     * not be possible. */
    readonly "SliceTiming"?: readonly (number)[];
    /** In the context of a diffusion-weighted pulsed gradient spin echo sequence,
     * corresponds to the duration of a diffusion-encoding gradient pulse (δ),
     * specified in seconds.
     * The value may be an array, if δ varies by volume, in which case the number
     * of values MUST correspond to the number of volumes in the data file. */
    readonly "SmallDelta"?: number | readonly (number)[];
    /** [Object](https://www.json.org/json-en.html)
     * of temporal software filters applied, or `"n/a"` if the data is
     * not available.
     * Each key-value pair in the JSON object is a name of the filter and an object
     * in which its parameters are defined as key-value pairs
     * (for example, `{"Anti-aliasing filter":
     * {"half-amplitude cutoff (Hz)": 500, "Roll-off": "6dB/Octave"}}`). */
    readonly "SoftwareFilters"?: Readonly<Record<string, Readonly<Record<string, BidsJsonValue>>>> | "n/a";
    /** Name of the software that was used to present the stimuli. */
    readonly "SoftwareName"?: string;
    /** [Research Resource Identifier](https://rrid.site) of the
     * software that was used to present the stimuli.
     * Examples: The RRID for Psychtoolbox is 'SCR_002881',
     * and that of PsychoPy is 'SCR_006571'. */
    readonly "SoftwareRRID"?: string;
    /** Version of the software that was used to present the stimuli. */
    readonly "SoftwareVersion"?: string;
    /** Manufacturer's designation of software version of the equipment that produced
     * the measurements. */
    readonly "SoftwareVersions"?: string;
    /** Used to specify the locations and relevant attributes of all source datasets (BIDS or not).
     * Valid keys in each object include `"URL"`, `"DOI"` (see
     * [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)), and
     * `"Version"` with
     * [string](https://www.w3schools.com/js/js_json_datatypes.asp)
     * values. */
    readonly "SourceDatasets"?: readonly ({
        /** A Uniform Resource Locator (URL) is a structured reference to an object that
         * includes a resource transfer scheme and a location.
         * (see [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)) */
        readonly "URL"?: string;
        /** A Digital Object Identifier (DOI) is a persistent, resolvable name for a digital resource.
         * (see [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)) */
        readonly "DOI"?: string;
        /** Version of the dataset. */
        readonly "Version"?: string;
        readonly [key: string]: BidsJsonValue | undefined;
    })[];
    /** A list of files with the paths specified using
     * [BIDS URIs](SPEC_ROOT/common-principles.md#bids-uri);
     * these files were directly used in the creation of this derivative data file.
     * For example, if a derivative A is used in the creation of another
     * derivative B, which is in turn used to generate C in a chain of A->B->C,
     * C should only list B in `"Sources"`, and B should only list A in `"Sources"`.
     * However, in case both X and Y are directly used in the creation of Z,
     * then Z should list X and Y in `"Sources"`,
     * regardless of whether X was used to generate Y.
     * Using paths specified relative to the dataset root is
     * [DEPRECATED](SPEC_ROOT/common-principles.md#definitions). */
    readonly "Sources"?: readonly (string)[];
    /** Type of source. Preferably a specific model/part number is supplied.
     * This is a freeform description, but the following keywords are suggested:
     * `"LED"`, `"LASER"`, `"VCSEL"`. If individual channels have different SourceType,
     * then the field here should be specified as "mixed"
     * and this column should be included in optodes.tsv. */
    readonly "SourceType"?: string;
    /** Refers to the coordinate system in which the motion data are to be interpreted,
     * if the recorded data can be mapped to a fixed reference frame. A sequence of
     * characters F/B (forward-backward), L/R (left-right), and U/D (up-down). The
     * position of a character in the sequence determines which of the X,Y,Z axes it
     * maps to. For example, "FRD" for X-forward, Y-right, Z-down. For 1D or 2D cases,
     * only specify the used axes and use the character "_" for unused axes
     * ("F_R" when the Y axis is not used, for instance). */
    readonly "SpatialAxes"?: string;
    /** String or object describing the reference image to which the current image is aligned.
     * For images with a single reference, the value MUST be a single string.
     * For images with multiple references, such as surface and volume references,
     * a JSON object MUST be used. */
    readonly "SpatialReference"?: "orig" | string | Readonly<Record<string, "orig" | string>>;
    /** The `species` column SHOULD be a binomial species name from the
     * [NCBI Taxonomy](https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi)
     * (for example, `homo sapiens`, `mus musculus`, `rattus norvegicus`).
     * For backwards compatibility, if `species` is absent, the participant is assumed to be
     * `homo sapiens`. */
    readonly "Species"?: string;
    /** Specific activity of compound injected.
     * **Note this is not required for an FDG acquisition, since it is not available,
     * and SHOULD be set to `"n/a"`**. */
    readonly "SpecificRadioactivity"?: number | "n/a";
    /** Time to which specific radioactivity measurement above applies in the default
     * unit `"hh:mm:ss"`. */
    readonly "SpecificRadioactivityMeasTime"?: string;
    /** Unit format of specified specific radioactivity (for example, `"Bq/g"`).
     * **Note this is not required for an FDG acquisition, since it is not available,
     * and SHOULD be set to `"n/a"`**. */
    readonly "SpecificRadioactivityUnits"?: string | "n/a";
    /** The spectral bandwidth of the MR signal that is sampled, specified in Hz.
     * Corresponds to [DICOM Tag (0018,9052)](https://www.dicomlookup.com/dicomtags/(0018,9052))
     * `Spectral Width`.
     * Unit: Hz */
    readonly "SpectralWidth"?: number;
    /** The frequency of the spectrometer, specified in MHz.
     * For example, this could be `127.764` for a 3T scanner tuned
     * to the resonant frequency of <sup>1</sup>H.
     * For multi-nuclei experiments such as <sup>1</sup>H-[<sup>13</sup>C] MR at 3T,
     * an array can be used: `[127.731, 32.125]`. */
    readonly "SpectrometerFrequency"?: number | readonly (number)[];
    /** The duration of the spoiler gradient lobe in seconds.
     * The duration of a trapezoidal lobe is defined as the summation of ramp-up
     * and plateau times.
     * Unit: s */
    readonly "SpoilingGradientDuration"?: number;
    /** Zeroth moment of the spoiler gradient lobe in
     * millitesla times second per meter (mT.s/m).
     * Unit: mT.s/m */
    readonly "SpoilingGradientMoment"?: number;
    /** The amount of incrementation described in degrees,
     * which is applied to the phase of the excitation pulse at each TR period for
     * achieving RF spoiling.
     * Unit: degree */
    readonly "SpoilingRFPhaseIncrement"?: number;
    /** Boolean stating whether the pulse sequence uses any type of spoiling
     * strategy to suppress residual transverse magnetization. */
    readonly "SpoilingState"?: boolean;
    /** Specifies which spoiling method(s) are used by a spoiled sequence. */
    readonly "SpoilingType"?: "RF" | "GRADIENT" | "COMBINED";
    /** Start time in seconds in relation to the start of acquisition of the first
     * data sample in the corresponding (neural) dataset (negative values are allowed).
     * This data MAY be specified with sub-second precision using the syntax `s[.000000]`,
     * where `s` reflects whole seconds, and `.000000` reflects OPTIONAL fractional seconds.
     * Unit: s */
    readonly "StartTime"?: number;
    /** Institution defined name of the machine that produced the measurements. */
    readonly "StationName"?: string;
    /** Object containing key-value pairs related to the software used to present
     * the stimuli during the experiment. */
    readonly "StimulusPresentation"?: {
        /** Operating system used to run the stimuli presentation software
         * (for formatting recommendations, see examples below this table). */
        readonly "OperatingSystem"?: string;
        /** Distance between the participant's eye and the screen. If no screen was used, use `n/a`.
         * Distance can either be expressed as a single numeric value indicating the shortest distance between
         * the participant's eye and the screen, or a three-coordinates array indicating the X, Y, Z distances
         * between the participant's eye and the center of the screen. */
        readonly "ScreenDistance"?: number | readonly (number)[] | "n/a";
        /** Location of the spatial coordinates' origin for the visual stimuli presentation,
         * described by a list of two keywords such as ("top", "left") if the coordinates
         * refer to the top-left corner of the screen, or ("center", "center") if the position
         * (0, 0) is at the center or the screen's extent. */
        readonly "ScreenOrigin"?: readonly ("top" | "bottom" | "left" | "right" | "center")[];
        /** Refresh rate of the screen (when used), in Hertz (equivalent to frames per second, "FPS").
         * Unit: Hz */
        readonly "ScreenRefreshRate"?: number;
        /** Screen resolution in pixel
         * (for example `[1920, 1200]` for a screen of 1920-width by 1080-height pixels),
         * if no screen use `n/a`.
         * `ScreenResolution` is REQUIRED when the experiment included simultaneous eye-tracking
         * recordings with `SampleCoordinateSystem` matching `"gaze-on-screen"`. */
        readonly "ScreenResolution"?: readonly (number)[] | "n/a";
        /** Screen size in m, excluding potential screen borders
         * (for example `[0.472, 0.295]` for a screen of 47.2-width by 29.5-height cm),
         * if no screen use `n/a`.
         * `ScreenSize` is REQUIRED when the experiment included simultaneous eye-tracking
         * recordings with `SampleCoordinateSystem` matching `"gaze-on-screen"`. */
        readonly "ScreenSize"?: readonly (number)[] | "n/a";
        /** Name of the software that was used to present the stimuli. */
        readonly "SoftwareName"?: string;
        /** [Research Resource Identifier](https://rrid.site) of the
         * software that was used to present the stimuli.
         * Examples: The RRID for Psychtoolbox is 'SCR_002881',
         * and that of PsychoPy is 'SCR_006571'. */
        readonly "SoftwareRRID"?: string;
        /** Version of the software that was used to present the stimuli. */
        readonly "SoftwareVersion"?: string;
        /** [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)
         * of the code used to present the stimuli.
         * Persistent identifiers such as DOIs are preferred.
         * If multiple versions of code may be hosted at the same location,
         * revision-specific URIs are recommended. */
        readonly "Code"?: string;
        readonly [key: string]: BidsJsonValue | undefined;
    };
    /** Freeform description of the observed subject artifact and its possible cause
     * (for example, `"Vagus Nerve Stimulator"`, `"non-removable implant"`).
     * If this field is set to `"n/a"`, it will be interpreted as absence of major
     * source of artifacts except cardiac and blinks. */
    readonly "SubjectArtefactDescription"?: string;
    /** The table position, relative to an implementation-specific reference point,
     * often the isocenter. Values must be an array (1x3) of three distances in
     * millimeters in absolute coordinates (world coordinates). If an observer
     * stands in front of the scanner looking at it, a table moving to the left,
     * up or into the scanner (from the observer's point of view) will increase
     * the 1st, 2nd and 3rd value in the array respectively. The origin is defined
     * by the image affine. */
    readonly "TablePosition"?: readonly (number)[];
    /** Longer description of the task. */
    readonly "TaskDescription"?: string;
    /** Name of the task.
     * No two tasks should have the same name.
     * The task label included in the filename MAY be derived from this `"TaskName"` field
     * by removing all non-alphanumeric or `+` characters (that is, all except those matching `[0-9a-zA-Z+]`),
     * and potentially replacing spaces with `+` to ease readability.
     * For example `"TaskName"` `"faces n-back"` or `"head nodding"` could correspond to task labels
     * `faces+n+back` or `facesnback` and `head+nodding` or `headnodding`, respectively. */
    readonly "TaskName"?: string;
    /** URL pointing to a formal definition of this type of data in an ontology available on the web.
     * For example: https://www.ncbi.nlm.nih.gov/mesh/68008297 for "male". */
    readonly "TermURL"?: string;
    /** Time zero to which all scan and/or blood measurements have been adjusted to,
     * in the unit "hh:mm:ss".
     * This should be equal to `"InjectionStart"` or `"ScanStart"`. */
    readonly "TimeZero"?: string;
    /** Estimated deformation of the tissue, given as a percentage of the original
     * tissue size (for examples: for a shrinkage of 3%, the value is `97`;
     * and for an expansion of 100%, the value is `200`). */
    readonly "TissueDeformationScaling"?: number;
    /** Describes the type of tissue analyzed for `"SampleOrigin"` `brain`. */
    readonly "TissueOrigin"?: "gray matter" | "white matter" | "csf" | "meninges" | "macrovascular" | "microvascular";
    /** The total number of acquired `control`-`label` pairs.
     * A single pair consists of a single `control` and a single `label` image. */
    readonly "TotalAcquiredPairs"?: number;
    /** This is actually the "effective" total readout time,
     * defined as the readout duration, specified in seconds,
     * that would have generated data with the given level of distortion.
     * It is NOT the actual, physical duration of the readout train.
     * If `"EffectiveEchoSpacing"` has been properly computed,
     * it is just `EffectiveEchoSpacing * (ReconMatrixPE - 1)`.
     * Unit: s */
    readonly "TotalReadoutTime"?: number;
    /** Accurate molecular weight of the tracer used. */
    readonly "TracerMolecularWeight"?: number;
    /** Unit of the molecular weights measurement (for example, `"g/mol"`). */
    readonly "TracerMolecularWeightUnits"?: string;
    /** Name of the tracer compound used (for example, `"CIMBI-36"`)
     * Corresponds to [DICOM Tag (0054,0300)](https://www.dicomlookup.com/dicomtags/(0054,0300))
     * `Radionuclide Code Sequence`,
     * extracted from the fields [(0008,0122)](https://www.dicomlookup.com/dicomtags/(0008,0122))
     * `Mapping Resource Name`
     * and/or [(0008,0105)](https://www.dicomlookup.com/dicomtags/(0008,0105)) `Mapping Resource`. */
    readonly "TracerName"?: string;
    /** ID of the tracer compound from the RadLex Ontology. */
    readonly "TracerRadLex"?: string;
    /** Radioisotope labeling tracer (for example, `"C11"`).
     * Corresponds to [DICOM Tag (0054,0300)](https://www.dicomlookup.com/dicomtags/(0054,0300))
     * `Radionuclide Code Sequence`,
     * extracted from the fields
     * [(0008,0100)](https://www.dicomlookup.com/dicomtags/(0008,0100)) `Code Value`
     * and/or [(0008,0104)](https://www.dicomlookup.com/dicomtags/(0008,0104)) `Code Meaning`. */
    readonly "TracerRadionuclide"?: string;
    /** ID of the tracer compound from the SNOMED Ontology
     * (subclass of Radioactive isotope). */
    readonly "TracerSNOMED"?: string;
    /** The length of the blood tubing, from the subject to the detector in meters.
     * Unit: m */
    readonly "TubingLength"?: number;
    /** Number of channels for digital (binary TTL) triggers or analog equivalents (TTL in volt).
     * Corresponds to the `TRIG` channel type. */
    readonly "TriggerChannelCount"?: number;
    /** Number of different tracked points tracked in a motion tracking system.
     * Unit: m */
    readonly "TrackedPointsCount"?: number;
    /** A human-readable name of the tracking system to complement `"tracksys"` label
     * of the corresponding *_motion.tsv filename. */
    readonly "TrackingSystemName"?: string;
    /** Description of the type of tubing used, ideally including the material and
     * (internal) diameter. */
    readonly "TubingType"?: string;
    /** Short identifier of the mask.
     * The value `"Brain"` refers to a brain mask.
     * The value `"Lesion"` refers to a lesion mask.
     * The value `"Face"` refers to a face mask.
     * The value `"ROI"` refers to a region of interest mask. */
    readonly "Type"?: "Brain" | "Lesion" | "Face" | "ROI";
    /** Measurement units for the associated variable.
     * SI units in CMIXF formatting are RECOMMENDED
     * (see [Units](SPEC_ROOT/common-principles.md#units)). */
    readonly "Units"?: string;
    /** A Uniform Resource Locator (URL) is a structured reference to an object that
     * includes a resource transfer scheme and a location.
     * (see [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)) */
    readonly "URL"?: string;
    /** Boolean indicating if Vascular Crushing is used.
     * Corresponds to [DICOM Tag (0018,9259)](https://www.dicomlookup.com/dicomtags/(0018,9259))
     * `ASL Crusher Flag`. */
    readonly "VascularCrushing"?: boolean;
    /** The crusher gradient strength, in centimeters per second.
     * Specify either one number for the total time-series, or provide an array of
     * numbers, for example when using QUASAR, using the value zero to identify
     * volumes for which `VascularCrushing` was turned off.
     * Corresponds to [DICOM Tag (0018,925A)](https://www.dicomlookup.com/dicomtags/(0018,925A))
     * `ASL Crusher Flow Limit`. */
    readonly "VascularCrushingVENC"?: number | readonly (number)[];
    /** Version of the dataset. */
    /** Version of the pipeline */
    readonly "Version"?: string;
    /** A 4-by-4 matrix using identical conventions and coordinate system to
     * the *{qs}form* NIfTI affine matrix to define the orientation,
     * position, and size of an additional VOI.
     * This VOI defines a spatial region in addition to the primary method of localization
     * (encoded in the NIfTI header *{qs}form*).
     * Typically not defined for data stored with a single spatial voxel or FID-MRSI.
     * For example: `[[30, 0, 0, -30], [0, 30, -2.27, -72.67], [0, 2.27, 29.91, 5.47],
     * [0, 0, 0, 1]]`. */
    readonly "VolumeAffineMatrix"?: readonly (readonly (number)[])[];
    /** Number of linear velocity channels. */
    readonly "VELChannelCount"?: number;
    /** Equipment used to correct participant vision during an experiment.
     * Example: "spectacles", "lenses", "none". */
    readonly "VisionCorrection"?: string;
    /** The time at which each volume was acquired during the acquisition.
     * It is described using a list of times referring to the onset of each volume
     * in the series.
     * The list must have the same length as the series,
     * and the values must be non-negative and monotonically increasing.
     * This field is mutually exclusive with `"RepetitionTime"`. */
    readonly "VolumeTiming"?: readonly (number)[];
    /** Boolean indicating whether water suppression was used prior to acquisition. */
    readonly "WaterSuppression"?: boolean;
    /** The name of the pulse sequence used for water suppression (for example, `"CHESS"`, `"VAPOR"`). */
    readonly "WaterSuppressionTechnique"?: string;
    /** Boolean that specifies if whole blood measurements are available.
     * If `true`, the `whole_blood_radioactivity` column MUST be present in the
     * corresponding `*_blood.tsv` file. */
    readonly "WholeBloodAvail"?: boolean;
    /** The rate at which the blood was withdrawn from the subject.
     * The unit of the specified withdrawal rate should be in `"mL/s"`.
     * Unit: mL/s */
    readonly "WithdrawalRate"?: number;
    /** Has any post-processing (such as projection) been done on the electrode
     * positions (for example, `"surface_projection"`, `"none"`). */
    readonly "iEEGCoordinateProcessingDescription"?: string;
    /** A reference to a paper that defines in more detail the method used to
     * localize the electrodes and to post-process the electrode positions. */
    readonly "iEEGCoordinateProcessingReference"?: string;
    /** Defines the coordinate system for the iEEG sensors.
     * See the
     * [Coordinate Systems Appendix](SPEC_ROOT/appendices/coordinate-systems.md)
     * for a list of restricted keywords for coordinate systems.
     * If `"Other"`, provide definition of the coordinate system in
     * `iEEGCoordinateSystemDescription`.
     * If positions correspond to pixel indices in a 2D image
     * (of either a volume-rendering, surface-rendering, operative photo, or
     * operative drawing), this MUST be `"Pixels"`.
     * For more information, see the section on
     * [2D coordinate systems](SPEC_ROOT/modality-specific-files/intracranial\
     * -electroencephalography.md#allowed-2d-coordinate-systems). */
    readonly "iEEGCoordinateSystem"?: "Pixels" | "ACPC" | "ScanRAS" | "Other" | "ICBM452AirSpace" | "ICBM452Warp5Space" | "IXI549Space" | "fsaverage" | "fsaverageSym" | "fsLR" | "MNIColin27" | "MNI152Lin" | "MNI152NLin2009aSym" | "MNI152NLin2009bSym" | "MNI152NLin2009cSym" | "MNI152NLin2009aAsym" | "MNI152NLin2009bAsym" | "MNI152NLin2009cAsym" | "MNI152NLin6Sym" | "MNI152NLin6Asym" | "MNI305" | "NIHPD" | "OASIS30AntsOASISAnts" | "OASIS30Atropos" | "Talairach" | "UNCInfant" | "fsaverage3" | "fsaverage4" | "fsaverage5" | "fsaverage6" | "fsaveragesym" | "UNCInfant0V21" | "UNCInfant1V21" | "UNCInfant2V21" | "UNCInfant0V22" | "UNCInfant1V22" | "UNCInfant2V22" | "UNCInfant0V23" | "UNCInfant1V23" | "UNCInfant2V23";
    /** Free-form text description of the coordinate system.
     * May also include a link to a documentation page or paper describing the
     * system in greater detail. */
    readonly "iEEGCoordinateSystemDescription"?: string;
    /** Units of the `*_electrodes.tsv`.
     * MUST be `"pixels"` if `iEEGCoordinateSystem` is `Pixels`. */
    readonly "iEEGCoordinateUnits"?: "pixels" | "m" | "mm" | "cm" | "n/a";
    /** Field to describe the way electrodes are grouped into strips, grids or depth
     * probes.
     * For example, `"grid1: 10x8 grid on left temporal pole, strip2: 1x8 electrode
     * strip on xxx"`. */
    readonly "iEEGElectrodeGroups"?: string;
    /** Description of the location of the ground electrode
     * (`"placed on right mastoid (M2)"`). */
    readonly "iEEGGround"?: string;
    /** Freeform description of the placement of the iEEG electrodes.
     * Left/right/bilateral/depth/surface
     * (for example, `"left frontal grid and bilateral hippocampal depth"` or
     * `"surface strip and STN depth"` or
     * `"clinical indication bitemporal, bilateral temporal strips and left grid"`). */
    readonly "iEEGPlacementScheme"?: string;
    /** General description of the reference scheme used and (when applicable) of
     * location of the reference electrode in the raw recordings
     * (for example, `"left mastoid"`, `"bipolar"`,
     * `"T01"` for electrode with name T01,
     * `"intracranial electrode on top of a grid, not included with data"`,
     * `"upside down electrode"`).
     * If different channels have a different reference,
     * this field should have a general description and the channel specific
     * reference should be defined in the `channels.tsv` file. */
    readonly "iEEGReference"?: string;
    readonly [key: string]: BidsJsonValue | undefined;
}
export interface BidsDatasetDescription {
    /** Name of the dataset. */
    readonly "Name": string;
    /** The version of the BIDS standard that was used. */
    readonly "BIDSVersion": string;
    /** If HED tags are used:
     * The version of the HED schema used to validate HED tags for study.
     * May include a single schema or a base schema and one or more library schema. */
    readonly "HEDVersion"?: string | readonly (string)[];
    /** Used to map a given `<dataset-name>` from a [BIDS URI](SPEC_ROOT/common-principles.md#bids-uri)
     * of the form `bids:<dataset-name>:path/within/dataset` to a local or remote location.
     * The `<dataset-name>`: `""` (an empty string) is a reserved keyword that MUST NOT be a key in
     * `DatasetLinks` (example: `bids::path/within/dataset`). */
    readonly "DatasetLinks"?: Readonly<Record<string, string>>;
    /** The interpretation of the dataset.
     * For backwards compatibility, the default value is `"raw"`. */
    readonly "DatasetType"?: "raw" | "derivative" | "study";
    /** The license for the dataset.
     * The use of license name abbreviations is RECOMMENDED for specifying a license
     * (see [Licenses](SPEC_ROOT/appendices/licenses.md)).
     * The corresponding full license text MAY be specified in an additional
     * `LICENSE` file. */
    readonly "License"?: string;
    /** List of contributors to the creation and/or curation of the dataset. */
    readonly "Authors"?: readonly (string)[];
    /** A list of keywords that describe the content or subject matter of the dataset.
     * These may be used to enhance the findability of the dataset on public archives. */
    readonly "Keywords"?: readonly (string)[];
    /** Text acknowledging contributions of individuals or institutions beyond
     * those listed in Authors or Funding. */
    readonly "Acknowledgements"?: string;
    /** Text containing instructions on how researchers using this dataset should
     * acknowledge the original authors.
     * This field can also be used to define a publication that should be cited in
     * publications that use the dataset. */
    readonly "HowToAcknowledge"?: string;
    /** List of sources of funding (grant numbers). */
    readonly "Funding"?: readonly (string)[];
    /** List of ethics committee approvals of the research protocols and/or
     * protocol identifiers. */
    readonly "EthicsApprovals"?: readonly (string)[];
    /** List of references to publications that contain information on the dataset.
     * A reference may be textual or a
     * [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator). */
    readonly "ReferencesAndLinks"?: readonly (string)[];
    /** The Digital Object Identifier of the dataset (not the corresponding paper).
     * DOIs SHOULD be expressed as a valid
     * [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator);
     * bare DOIs such as `10.0.2.3/dfjj.10` are
     * [DEPRECATED](SPEC_ROOT/common-principles.md#definitions). */
    readonly "DatasetDOI"?: string;
    /** Used to specify provenance of the dataset. */
    readonly "GeneratedBy"?: readonly ({
        /** Name of the pipeline or process that generated the outputs. Use `"Manual"` to
         * indicate the derivatives were generated by hand, or adjusted manually after an
         * initial run of an automated pipeline. */
        readonly "Name": string;
        /** Version of the pipeline */
        readonly "Version"?: string;
        /** Plain-text description of the pipeline or process that generated the outputs.
         * RECOMMENDED if `Name` is `"Manual"`. */
        readonly "Description"?: string;
        /** URL where the code used to generate the dataset may be found. */
        readonly "CodeURL"?: string;
        /** Used to specify the location and relevant attributes of software container image
         * used to produce the dataset. Valid keys in this object include `Type`, `Tag` and
         * [`URI`][uri] with [string][] values. */
        readonly "Container"?: {
            /** Type of software container image used to produce the dataset */
            readonly "Type"?: string;
            /** Tag of software container image used to produce the dataset */
            readonly "Tag"?: string;
            /** URI for software container image used to produce the dataset */
            readonly "URI"?: string;
            readonly [key: string]: BidsJsonValue | undefined;
        };
        readonly [key: string]: BidsJsonValue | undefined;
    })[];
    /** Used to specify the locations and relevant attributes of all source datasets (BIDS or not).
     * Valid keys in each object include `"URL"`, `"DOI"` (see
     * [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)), and
     * `"Version"` with
     * [string](https://www.w3schools.com/js/js_json_datatypes.asp)
     * values. */
    readonly "SourceDatasets"?: readonly ({
        /** A Uniform Resource Locator (URL) is a structured reference to an object that
         * includes a resource transfer scheme and a location.
         * (see [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)) */
        readonly "URL"?: string;
        /** A Digital Object Identifier (DOI) is a persistent, resolvable name for a digital resource.
         * (see [URI](SPEC_ROOT/common-principles.md#uniform-resource-indicator)) */
        readonly "DOI"?: string;
        /** Version of the dataset. */
        readonly "Version"?: string;
        readonly [key: string]: BidsJsonValue | undefined;
    })[];
    readonly [key: string]: BidsJsonValue | undefined;
}
/** Original lexical labels/indices: leading zeroes and plus signs are not normalized. */
export interface BidsEntities {
    /** The `acq-<label>` entity corresponds to a custom label the user MAY use to distinguish
     * a different set of parameters used for acquiring the same modality.
     *
     * For example, this should be used when a study includes two T1w images -
     * one full brain low resolution and one restricted field of view but high resolution.
     * In such case two files could have the following names:
     * `sub-01_acq-highres_T1w.nii.gz` and `sub-01_acq-lowres_T1w.nii.gz`;
     * however, the user is free to choose any other label than `highres` and `lowres` as long
     * as they are consistent across subjects and sessions.
     *
     * In case different sequences are used to record the same modality
     * (for example, `RARE` and `FLASH` for T1w)
     * this field can also be used to make that distinction.
     * The level of detail at which the distinction is made
     * (for example, just between `RARE` and `FLASH`, or between `RARE`, `FLASH`, and `FLASHsubsampled`)
     * remains at the discretion of the researcher. */
    readonly "acq"?: string;
    /** The `atlas-<label>` entity identifies files that are part of, or derived from, an atlas. */
    readonly "atlas"?: string;
    /** The `ce-<label>` entity can be used to distinguish sequences using different contrast enhanced images.
     * The label is the name of the contrast agent.
     *
     * This entity represents the `"ContrastBolusIngredient"` metadata field.
     * Therefore, if the `ce-<label>` entity is present in a filename,
     * `"ContrastBolusIngredient"` MAY also be added in the JSON file, with the same label. */
    readonly "ce"?: string;
    /** A set of subjects sharing one or more common characteristics.
     *
     * In the context of a template, the `cohort-<label>` entity identifies a subset of
     * subjects or sessions that were used to construct template variations.
     * For example, a developmental template may use scans from participants of different ages,
     * longitudinal sessions of the same participants, or a combination of the two. */
    readonly "cohort"?: string;
    /** The `chunk-<index>` key/value pair is used to distinguish between images of
     * the same physical sample with different fields of view acquired in the same
     * imaging experiment.
     * This entity applies to collections of 2D images, 3D volumes or 4D volume series
     * (for example, diffusion weighted images), and may be used to indicate different
     * anatomical structures or regions of the same structure. */
    readonly "chunk"?: string;
    /** Density of non-parametric surfaces.
     *
     * This entity represents the `"Density"` metadata field.
     * Therefore, if the `den-<label>` entity is present in a filename,
     * `"Density"` MUST also be added in the JSON file, to provide interpretation.
     *
     * This entity is only applicable to derivative data. */
    readonly "den"?: string;
    /** When necessary to distinguish two files that do not otherwise have a
     * distinguishing entity, the `desc-<label>` entity SHOULD be used.
     *
     * This entity is only applicable to derivative data. */
    readonly "desc"?: string;
    /** The `dir-<label>` entity can be set to an arbitrary legitimate label
     * (for example, `dir-LR` or `dir-AP`)
     * to distinguish different phase-encoding directions.
     *
     * This entity represents the `"PhaseEncodingDirection"` metadata field.
     * Therefore, if the `dir-<label>` entity is present in a filename,
     * `"PhaseEncodingDirection"` MUST be defined in the associated metadata.
     *
     * Labels need not follow any particular convention and in case of conflict,
     * JSON metadata MUST take precedence in interpreting an image.
     *
     * For example, `dir-j0` and `dir-j1` can indicate `"PhaseEncodingDirection": "j"` and `"j-"` (or vice versa),
     * identifying the phase-encoding axis while avoiding indicating polarity.
     * However, in case of a dataset indicating `dir-j0` with `"PhaseEncodingDirection": "i"`, the
     * JSON metadata overrides the entity `dir-` setting.
     *
     * The use of generic labels, such as `dir-reference` and `dir-reversed`, is RECOMMENDED
     * to avoid any possible inconsistency.
     *
     * To avoid inconsistency, if the `<label>` is `AP`, `PA`, `LR`, `RL`, `SI`, or `IS`,
     * then the `"PhaseEncodingDirection"` SHOULD correspond to the data
     * axis that most closely aligns with the cardinal direction and orientation.
     * For example, `dir-PA` and `dir-AP` for an image in RAS+ orientation SHOULD have
     * `"PhaseEncodingDirection": "j"` and `"j-"`, respectively. */
    readonly "dir"?: string;
    /** If files belonging to an entity-linked file collection are acquired at different
     * echo times, the `echo-<index>` entity MUST be used to distinguish individual files.
     *
     * This entity represents the `"EchoTime"` metadata field.
     * Therefore, if the `echo-<index>` entity is present in a filename,
     * `"EchoTime"` MUST be defined in the associated metadata.
     * Please note that the `<index>` denotes the number/index (in the form of a nonnegative integer),
     * not the `"EchoTime"` value of the separate JSON file. */
    readonly "echo"?: string;
    /** If files belonging to an entity-linked file collection are acquired at different
     * flip angles, the `_flip-<index>` entity pair MUST be used to distinguish
     * individual files.
     *
     * This entity represents the `"FlipAngle"` metadata field.
     * Therefore, if the `flip-<index>` entity is present in a filename,
     * `"FlipAngle"` MUST be defined in the associated metadata.
     * Please note that the `<index>` denotes the number/index (in the form of a nonnegative integer),
     * not the `"FlipAngle"` value of the separate JSON file. */
    readonly "flip"?: string;
    /** The `hemi-<label>` entity indicates which hemibrain is described by the file.
     * Allowed label values for this entity are `L` and `R`, for the left and right
     * hemibrains, respectively. */
    readonly "hemi"?: string;
    /** If files belonging to an entity-linked file collection are acquired at different inversion times,
     * the `inv-<index>` entity MUST be used to distinguish individual files.
     *
     * This entity represents the `"InversionTime"` metadata field.
     * Therefore, if the `inv-<index>` entity is present in a filename,
     * `"InversionTime"` MUST be defined in the associated metadata.
     * Please note that the `<index>` denotes the number/index (in the form of a nonnegative integer),
     * not the `"InversionTime"` value of the separate JSON file. */
    readonly "inv"?: string;
    /** Tissue-type label, following a prescribed vocabulary.
     * Applies to binary masks and probabilistic/partial volume segmentations
     * that describe a single tissue type.
     *
     * This entity is only applicable to derivative data. */
    readonly "label"?: string;
    /** The `mod-<label>` entity corresponds to modality label for defacing
     * masks, for example, T1w, inplaneT1, referenced by a defacemask image.
     * For example, `sub-01_mod-T1w_defacemask.nii.gz`. */
    readonly "mod"?: string;
    /** If files belonging to an entity-linked file collection are acquired at different
     * magnetization transfer (MT) states, the `_mt-<label>` entity MUST be used to
     * distinguish individual files.
     *
     * This entity represents the `"MTState"` metadata field.
     * Therefore, if the `mt-<label>` entity is present in a filename,
     * `"MTState"` MUST be defined in the associated metadata.
     * Allowed label values for this entity are `on` and `off`,
     * for images acquired in presence and absence of an MT pulse, respectively. */
    readonly "mt"?: string;
    /** The `nuc-<label>` entity can be used to distinguish acquisitions tuned
     * to detect different nuclei.
     * The label is the name of the nucleus or nuclei, which corresponds to DICOM Tag (0018,9100).
     * If present in the filename, `"ResonantNucleus"` MUST also be included in
     * the associated metadata. */
    readonly "nuc"?: string;
    /** This entity is used to indicate which component of the complex
     * representation of the MRI signal is represented in voxel data.
     * The `part-<label>` entity is associated with the DICOM Tag
     * (0008,9208).
     * Allowed label values for this entity are `phase`, `mag`, `real` and `imag`,
     * which are typically used in `part-mag`/`part-phase` or
     * `part-real`/`part-imag` pairs of files.
     *
     * Phase images MAY be in radians or in arbitrary units.
     * The sidecar JSON file MUST include the `"Units"` of the `phase` image.
     * The possible options are `"rad"` or `"arbitrary"`.
     *
     * When there is only a magnitude image of a given type, the `part` entity MAY be
     * omitted. */
    readonly "part"?: string;
    /** The proc label is analogous to rec for MR and denotes a variant of
     * a file that was a result of particular processing performed on the device.
     *
     * This is useful for files produced in particular by Neuromag/Elekta/MEGIN's
     * MaxFilter (for example, `sss`, `tsss`, `trans`, `quat` or `mc`),
     * which some installations impose to be run on raw data because of active
     * shielding software corrections before the MEG data can actually be
     * exploited. */
    readonly "proc"?: string;
    /** The `rec-<label>` entity can be used to distinguish different reconstruction algorithms
     * (for example, `MoCo` for the ones using motion correction). */
    readonly "rec"?: string;
    /** The `recording-<label>` entity can be used to distinguish continuous recording files.
     *
     * This entity is commonly applied when continuous recordings are from different acquisition instruments,
     * or have different sampling frequencies or start times.
     * For example, physiological recordings with different sampling frequencies may be distinguished using
     * labels like `recording-100Hz` and `recording-500Hz`. */
    readonly "recording"?: string;
    /** Resolution of regularly sampled N-dimensional data.
     *
     * This entity represents the `"Resolution"` metadata field.
     * Therefore, if the `res-<label>` entity is present in a filename,
     * `"Resolution"` MUST also be added in the JSON file, to provide interpretation.
     *
     * This entity is only applicable to derivative data. */
    readonly "res"?: string;
    /** The `run-<index>` entity is used to distinguish separate data acquisitions with the same acquisition parameters
     * and (other) entities.
     *
     * If several data acquisitions (for example, MRI scans or EEG recordings)
     * with the same acquisition parameters are acquired in the same session,
     * they MUST be indexed with the [`run-<index>`](SPEC_ROOT/appendices/entities.md#run) entity:
     * `_run-1`, `_run-2`, `_run-3`, and so on
     * (only nonnegative integers are allowed as run indices).
     *
     * If different entities apply,
     * such as a different session indicated by [`ses-<label>`](SPEC_ROOT/appendices/entities.md#ses),
     * or different acquisition parameters indicated by
     * [`acq-<label>`](SPEC_ROOT/appendices/entities.md#acq),
     * then `run` is not needed to distinguish the scans and MAY be omitted. */
    readonly "run"?: string;
    /** A sample pertaining to a subject such as tissue, primary cell or cell-free sample.
     * The `sample-<label>` entity is used to distinguish between different samples from the same subject.
     * The label MUST be unique per subject and is RECOMMENDED to be unique throughout the dataset. */
    readonly "sample"?: string;
    /** The `seg-<label>` key/value pair corresponds to a custom label the user
     * MAY use to distinguish specific partitions of the data space
     * (segmentations or parcellations).
     *
     * Segmentations and parcellations MAY or MAY NOT be associated with
     * [atlases](SPEC_ROOT/common-principles.md#definitions).
     * Therefore, `seg-<label>` SHOULD NOT be used to designate
     * [atlases](SPEC_ROOT/common-principles.md#definitions).
     * Please refer to the [template and atlas section](SPEC_ROOT/derivatives/atlas.md)
     * for detailed specifications on their combined use.
     * When a segmentation is a *realization* of an atlas' segmentation or parcellation,
     * `seg-<label>` SHOULD be employed to distinguish them.
     * For example, the [Yeo 2011 atlas](https://doi.org/10.1152/jn.00338.2011)
     * is distributed within *FreeSurfer* with two different parcellations:
     * the *7 networks* MAY be described with `seg-7n`, for instance, and
     * the *17 networks* MAY correspondingly be described with `seg-17n`.
     *
     * This entity is only applicable to derivative data. */
    readonly "seg"?: string;
    /** The `scale-<label>` key/value pair corresponds to a custom label the user
     * MAY use to distinguish segmentations that entail different levels of
     * *regional resolution* (scales), often indicated by the number of ROIs.
     * See ([Bijsterbosch et al., 2020](https://doi.org/10.1038/s41593-020-00726-z))
     * for further details on *regional resolution* or, as defined by the authors of
     * the manuscript, the *brain units*.
     *
     * For example, the [Schaefer 2018 atlas](https://doi.org/10.1093/cercor/bhx179)
     * is distributed within *FreeSurfer* with ten different scales
     * (100, 200, 300, 400, 500, 600, 700, 800, 900, and 1000 regions) for each of
     * its three different parcellations (*7 networks*, *17 networks*, and
     * *Kong's variation of 17 networks*).
     *
     * This entity is only applicable to derivative data. */
    readonly "scale"?: string;
    /** A logical grouping of neuroimaging and behavioral data consistent across subjects.
     * Session can (but doesn't have to) be synonymous to a visit in a longitudinal study.
     * In general, subjects will stay in the scanner during one session.
     * However, for example, if a subject has to leave the scanner room and then
     * be re-positioned on the scanner bed, the set of MRI acquisitions will still
     * be considered as a session and match sessions acquired in other subjects.
     * Similarly, in situations where different data types are obtained over
     * several visits (for example fMRI on one day followed by DWI the day after)
     * those can be grouped in one session.
     *
     * Defining multiple sessions is appropriate when several identical or similar
     * data acquisitions are planned and performed on all -or most- subjects,
     * often in the case of some intervention between sessions
     * (for example, training). */
    readonly "ses"?: string;
    /** The `space-<label>` entity indicates the coordinate system for interpreting
     * spatial coordinates.
     * For sensor-based modalities, such as EEG/MEG/iEEG,
     * the space indicates how sensor positions are reported;
     * for imaging modalities,
     * the space indicates a reference image to which a file has been aligned.
     * A list of common spaces is defined in the
     * [Coordinate Systems Appendix](SPEC_ROOT/appendices/coordinate-systems.md),
     * and these SHOULD be used as `<label>` values for data reported in those
     * spaces.
     *
     * Note that the space entity is broadly applicable to derivative data,
     * but is only defined for a subset of raw data types.
     * For particular use cases, `<label>` may be restricted to a set of enumerated values. */
    readonly "space"?: string;
    /** In the case of long data recordings that exceed a file size of 2Gb,
     * `.fif` files are conventionally split into multiple parts.
     * Each of these files has an internal pointer to the next file.
     * This is important when renaming these split recordings to the BIDS convention.
     *
     * Instead of a simple renaming, files should be read in and saved under their
     * new names with dedicated tools like [MNE-Python](https://mne.tools/),
     * which will ensure that not only the filenames, but also the internal file pointers, will be updated.
     *
     * It is RECOMMENDED that `.fif` files with multiple parts use the `split-<index>` entity to indicate each part.
     * If there are multiple parts of a recording and the optional `scans.tsv` is provided,
     * all files MUST be listed separately in `scans.tsv` and
     * the entries for the `acq_time` column in `scans.tsv` MUST all be identical,
     * as described in [Scans file](SPEC_ROOT/modality-agnostic-files/data-summary-files.md#scans-file). */
    readonly "split"?: string;
    /** The `stain-<label>` key/pair values can be used to distinguish image files
     * from the same sample using different stains or antibodies for contrast enhancement.
     *
     * This entity represents the `"SampleStaining"` metadata field.
     * Therefore, if the `stain-<label>` entity is present in a filename,
     * `"SampleStaining"` SHOULD be defined in the associated metadata,
     * although the label may be different.
     *
     * Descriptions of antibodies SHOULD also be indicated in the `"SamplePrimaryAntibodies"`
     * and/or `"SampleSecondaryAntibodies"` metadata fields, as appropriate. */
    readonly "stain"?: string;
    /** A person or animal participating in the study. */
    readonly "sub"?: string;
    /** A set of structured activities performed by the participant.
     * Tasks are usually accompanied by stimuli and responses, and can greatly vary in complexity.
     *
     * In the context of brain scanning, a task is always tied to one data acquisition.
     * Therefore, even if during one acquisition the subject performed multiple conceptually different behaviors
     * (with different sets of instructions) they will be considered one (combined) task.
     *
     * While tasks may be repeated across multiple acquisitions,
     * a given task may have different sets of stimuli (for example, randomized order) and participant responses
     * across subjects, sessions, and runs.
     *
     * The `task-<label>` MUST be consistent across subjects and sessions.
     *
     * Files with the `task-<label>` entity SHOULD have an associated
     * [events file](SPEC_ROOT/modality-agnostic-files/events.md#events),
     * as well as certain metadata fields in the associated JSON file.
     *
     * For the purpose of this specification we consider the so-called "resting state" a task,
     * although events files are not expected for resting state data.
     * Additionally, a common convention in the specification is to include the word "rest" in
     * the `task` label for resting state files (for example, `task-rest`). */
    readonly "task"?: string;
    /** A standardized space of analysis specified or generated by one or more averages of features
     * with respect to which group-level and atlas-derived results are provided.
     * The `<label>` SHOULD follow the modality-specific conventions listed in the
     * [Coordinate Systems Appendix](SPEC_ROOT/appendices/coordinate-systems.md). */
    readonly "tpl"?: string;
    /** The `trc-<label>` entity can be used to distinguish sequences using different tracers.
     *
     * This entity represents the `"TracerName"` metadata field.
     * Therefore, if the `trc-<label>` entity is present in a filename,
     * `"TracerName"` MUST be defined in the associated metadata.
     * Please note that the `<label>` does not need to match the actual value of the field. */
    readonly "trc"?: string;
    /** The `voi-<label>` entity can be used to distinguish acquisitions localized to different regions.
     * The label SHOULD be the name of the body region or part scanned.
     * If used, the fields `"BodyPart"` and `"BodyPartDetails"` MUST be defined in the JSON file.
     * `BodyPartDetailsOntology` is OPTIONAL to also include. */
    readonly "voi"?: string;
    /** The `tracksys-<label>` entity can be used as a key-value pair
     * to label *_motion.tsv and *_motion.json files.
     * It can also be used to label *_channel.tsv or *_events.tsv files
     * when they belong to a specific tracking system.
     *
     * This entity corresponds to the `"TrackingSystemName"` metadata field in a *_motion.json file.
     * `tracksys-<label>` entity is a concise string whereas `"TrackingSystemName"`
     * may be longer and more human readable. */
    readonly "tracksys"?: string;
    readonly [key: string]: string | undefined;
}
