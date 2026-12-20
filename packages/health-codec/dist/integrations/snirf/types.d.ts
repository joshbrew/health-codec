/** SNIRF-native values. Numeric matrices remain flat, row-major typed arrays. */
export type SnirfNumeric = Float32Array | Float64Array;
export type SnirfValue = string | number | bigint | boolean | null | ArrayBufferView | readonly SnirfValue[];
export interface SnirfDatasetInfo {
    readonly path: string;
    /** [] is a scalar dataspace; null is an HDF5 null dataspace. */
    readonly shape: readonly number[] | null;
    readonly dtype: string;
    /** Uncompressed scalar storage size; variable-length contents need a post-read bound too. */
    readonly elementBytes: number;
}
export interface SnirfRows {
    readonly start?: number;
    readonly count?: number;
}
/** Trusted HDF5 adapter. Enumerate direct children only; never follow symbolic/external links.
 * Read must honor row selection in HDF5, not load a complete waveform before slicing it. */
export interface SnirfBackend {
    list(path: string): Promise<readonly {
        readonly name: string;
        readonly kind: "group" | "dataset";
    }[]>;
    describe(path: string): Promise<SnirfDatasetInfo>;
    read(path: string, rows?: SnirfRows): Promise<SnirfValue>;
    close(): void | Promise<void>;
}
export interface SnirfOptions {
    readonly signal?: AbortSignal;
    /** Default 16,384 entries, maximum 65,536; all groups/datasets count. */
    readonly maxEntries?: number;
    /** Default 1,048,576 selected points, maximum 8,388,608. */
    readonly maxPoints?: number;
    /** Default 16 MiB per returned native read; maximum 64 MiB. */
    readonly maxBytes?: number;
    /** Default 8 MiB aggregate cached metadata; maximum 32 MiB. */
    readonly maxMetadataBytes?: number;
    /** Future/development versions require an explicit opt-in; no conformance claim. */
    readonly allowUnknownVersion?: boolean;
}
export interface SnirfTimeRequest extends SnirfRows {
    /** Required when a two-row series also has a two-element time dataset: the file is ambiguous.
     * Otherwise auto uses full-length times or the standard [start,spacing] representation. */
    readonly timeEncoding?: "auto" | "explicit" | "start-step";
}
export interface SnirfMeasurement {
    /** One-based file column, not a physical channel identifier. */
    readonly index: number;
    readonly sourceIndex: number;
    readonly detectorIndex: number;
    readonly wavelengthIndex: number;
    readonly wavelengthNm?: number;
    readonly wavelengthActual?: number;
    readonly wavelengthEmissionActual?: number;
    /** Native SNIRF code, including CW/FD/TD/DCS/processed. No modality conflation. */
    readonly dataType: number;
    readonly dataTypeIndex: number | readonly number[];
    readonly dataTypeLabel?: string;
    readonly dataUnit?: string;
    readonly sourcePower?: number;
    readonly detectorGain?: number;
    /** Includes extension datasets such as moduleIndex. Original ranks/types retained. */
    readonly raw: Readonly<Record<string, SnirfValue>>;
}
export interface SnirfProbe {
    readonly wavelengths: SnirfNumeric;
    readonly wavelengthsEmission?: SnirfNumeric;
    readonly sourcePos2D?: SnirfNumeric;
    readonly sourcePos3D?: SnirfNumeric;
    readonly detectorPos2D?: SnirfNumeric;
    readonly detectorPos3D?: SnirfNumeric;
    readonly sourceLabels?: SnirfValue;
    readonly detectorLabels?: SnirfValue;
    readonly landmarkPos2D?: SnirfNumeric;
    readonly landmarkPos3D?: SnirfNumeric;
    readonly landmarkLabels?: SnirfValue;
    readonly coordinateSystem?: string;
    readonly coordinateSystemDescription?: string;
    readonly frequencies?: SnirfNumeric;
    readonly timeDelays?: SnirfNumeric;
    readonly timeDelayWidths?: SnirfNumeric;
    readonly momentOrders?: SnirfValue;
    readonly correlationTimeDelays?: SnirfNumeric;
    readonly correlationTimeDelayWidths?: SnirfNumeric;
    readonly raw: Readonly<Record<string, SnirfValue>>;
}
export interface SnirfSubject {
    readonly path: string;
    readonly metaDataTags: Readonly<Record<string, SnirfValue>> & {
        readonly SubjectID?: string;
        readonly MeasurementDate?: string;
        readonly MeasurementTime?: string;
        readonly LengthUnit?: string;
        readonly TimeUnit?: string;
        readonly FrequencyUnit?: string;
    };
    readonly data: readonly string[];
    readonly aux: readonly string[];
    readonly stim: readonly string[];
}
export interface SnirfManifest {
    readonly formatVersion: string;
    readonly subjects: readonly SnirfSubject[];
    /** All datasets including vendor extensions, without preloading waveforms/events. */
    readonly datasets: Readonly<Record<string, SnirfDatasetInfo>>;
}
export interface SnirfTime {
    readonly values: SnirfNumeric;
    /** Explicit time retains selected native values; start-step retains the original pair here. */
    readonly raw: SnirfNumeric;
    readonly encoding: "explicit" | "start-step";
    readonly unit: string;
    readonly origin: "file-relative";
}
export interface SnirfMatrix {
    readonly values: SnirfNumeric;
    readonly shape: readonly [rows: number, columns: number];
    readonly layout: "row-major";
}
export interface SnirfDataBlock {
    readonly format: "snirf";
    readonly formatVersion: string;
    readonly subject: SnirfSubject;
    readonly path: string;
    readonly start: number;
    readonly totalSamples: number;
    readonly samples: SnirfMatrix;
    readonly time: SnirfTime;
    readonly probe: SnirfProbe;
    readonly measurements: readonly SnirfMeasurement[];
    /** Original optional channel offsets; values are never silently added to samples. */
    readonly dataOffset?: SnirfNumeric;
    readonly name?: string;
}
export interface SnirfAuxBlock {
    readonly format: "snirf";
    readonly subject: SnirfSubject;
    readonly path: string;
    readonly start: number;
    readonly totalSamples: number;
    readonly samples: SnirfMatrix;
    readonly time: SnirfTime;
    readonly name: string;
    readonly dataUnit?: string;
    /** Original timeOffset is retained, not converted to a guessed wall clock. */
    readonly timeOffset?: SnirfValue;
}
export interface SnirfStimBlock {
    readonly format: "snirf";
    readonly subject: SnirfSubject;
    readonly path: string;
    readonly start: number;
    readonly totalRows: number;
    readonly name: string;
    /** First three columns are start time, duration, amplitude. Extra columns are preserved. */
    readonly data: SnirfMatrix;
    readonly dataLabels?: SnirfValue;
    readonly timeUnit: "s";
}
export interface SnirfRecording {
    readonly manifest: SnirfManifest;
    readonly closed: boolean;
    /** Read rows from one exact optical series, e.g. /nirs1 and /nirs1/data2.
     * Returns the native row-major matrix, file-relative time and original per-column/probe metadata; no units or physiology are converted. */
    readData(subject: string, series: string, request?: SnirfTimeRequest): Promise<SnirfDataBlock>;
    /** Read an independent auxiliary sensor; native timeOffset remains separate from sample times. */
    readAux(subject: string, series: string, request?: SnirfTimeRequest): Promise<SnirfAuxBlock>;
    /** Read bounded stimulus trials with all extra columns; start/duration are seconds in this standard. */
    readStim(subject: string, series: string, request?: SnirfRows): Promise<SnirfStimBlock>;
    /** Bounded original dataset access, including uncommon probe fields and vendor extensions. */
    readDataset(path: string, request?: SnirfRows): Promise<SnirfValue>;
    close(): Promise<void>;
}
