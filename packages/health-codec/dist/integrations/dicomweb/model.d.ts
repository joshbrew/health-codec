/** All 34 current DICOM JSON VRs; expected value models follow PS3.18 2026d F.2.3. */
export declare const dicomValueRepresentations: readonly ["AE", "AS", "AT", "CS", "DA", "DS", "DT", "FL", "FD", "IS", "LO", "LT", "OB", "OD", "OF", "OL", "OV", "OW", "PN", "SH", "SL", "SQ", "SS", "ST", "SV", "TM", "UC", "UI", "UL", "UN", "UR", "US", "UT", "UV"];
export type DicomVr = (typeof dicomValueRepresentations)[number];
export interface DicomPersonName {
    readonly Alphabetic?: string;
    readonly Ideographic?: string;
    readonly Phonetic?: string;
    readonly [native: string]: unknown;
}
export interface DicomVrValue {
    AE: string;
    AS: string;
    AT: string;
    CS: string;
    DA: string;
    DS: number | string;
    DT: string;
    FL: number;
    FD: number;
    IS: number | string;
    LO: string;
    LT: string;
    OB: never;
    OD: never;
    OF: never;
    OL: never;
    OV: never;
    OW: never;
    PN: DicomPersonName;
    SH: string;
    SL: number;
    SQ: DicomDataset;
    SS: number;
    ST: string;
    SV: number | string;
    TM: string;
    UC: string;
    UI: string;
    UL: number;
    UN: never;
    UR: string;
    US: number;
    UT: string;
    UV: number | string;
}
export type DicomBinaryVr = "OB" | "OD" | "OF" | "OL" | "OV" | "OW" | "UN";
export type DicomBulkVr = "DS" | "FL" | "FD" | "IS" | "LT" | DicomBinaryVr | "SL" | "SS" | "ST" | "SV" | "UC" | "UL" | "US" | "UT" | "UV";
type Empty = {
    readonly Value?: never;
    readonly BulkDataURI?: never;
    readonly InlineBinary?: never;
};
type Value<V extends DicomVr> = {
    readonly Value: readonly (DicomVrValue[V] | (V extends "SQ" ? never : null))[];
    readonly BulkDataURI?: never;
    readonly InlineBinary?: never;
};
type Bulk = {
    readonly BulkDataURI: string;
    readonly Value?: never;
    readonly InlineBinary?: never;
};
type Binary = {
    readonly InlineBinary: string;
    readonly Value?: never;
    readonly BulkDataURI?: never;
};
/** Discriminated native attribute. Empty attributes have no storage member; null array items are distinct from a missing attribute. */
export type DicomAttribute<V extends DicomVr = DicomVr> = {
    [R in V]: {
        readonly vr: R;
        readonly [native: string]: unknown;
    } & (Empty | (R extends DicomBinaryVr ? Binary : Value<R>) | (R extends DicomBulkVr ? Bulk : never));
}[V];
/** Native uppercase tag map. Private tags and unknown native members survive; no vendor dictionary or unit/date coercion. */
export interface DicomDataset {
    readonly [tag: string]: DicomAttribute | undefined;
}
/** Frequent tags for autocomplete; not a complete DICOM dictionary or vendor profile. */
export declare const dicomTags: {
    readonly SpecificCharacterSet: "00080005";
    readonly SOPClassUID: "00080016";
    readonly SOPInstanceUID: "00080018";
    readonly StudyDate: "00080020";
    readonly StudyTime: "00080030";
    readonly AccessionNumber: "00080050";
    readonly Modality: "00080060";
    readonly ModalitiesInStudy: "00080061";
    readonly StudyDescription: "00081030";
    readonly SeriesDescription: "0008103E";
    readonly PatientName: "00100010";
    readonly PatientID: "00100020";
    readonly StudyInstanceUID: "0020000D";
    readonly SeriesInstanceUID: "0020000E";
    readonly StudyID: "00200010";
    readonly SeriesNumber: "00200011";
    readonly InstanceNumber: "00200013";
    readonly ImagePositionPatient: "00200032";
    readonly ImageOrientationPatient: "00200037";
    readonly SamplesPerPixel: "00280002";
    readonly PhotometricInterpretation: "00280004";
    readonly NumberOfFrames: "00280008";
    readonly Rows: "00280010";
    readonly Columns: "00280011";
    readonly PixelSpacing: "00280030";
    readonly BitsAllocated: "00280100";
    readonly BitsStored: "00280101";
    readonly HighBit: "00280102";
    readonly PixelRepresentation: "00280103";
    readonly WaveformSequence: "54000100";
    readonly WaveformData: "54001010";
    readonly PixelData: "7FE00010";
};
export interface DicomJsonOptions {
    /** Default 10000 datasets, maximum 100000; byte limits are enforced separately by HTTP. */
    readonly maxDatasets?: number;
    /** Default 100000 nodes, maximum 1000000, including native extension members. */
    readonly maxNodes?: number;
    /** Default 32 levels, maximum 64. Sequences remain nested. */
    readonly maxDepth?: number;
}
/** Native DICOM JSON envelope/VR validation. Does not assert IOD/VM/character-length/terminology/private-dictionary conformance or repair native values. */
export declare function parseDicomJson(text: string, options?: DicomJsonOptions): readonly DicomDataset[];
/** Request UID syntax only: numeric dot components with no leading zeros, up to 64 characters. No UID generation or registry lookup. */
export declare function dicomUid(value: string): string;
/** VR-aware access without casting the entire native dataset. A mismatched VR fails explicitly instead of coercing a value. */
export declare function dicomAttribute<V extends DicomVr>(data: DicomDataset, tag: string, vr: V): DicomAttribute<V> | undefined;
export {};
