import type { XmlNode } from "../../files/xml.js";
import type { IsmrmrdExperimentHeader } from "./xml-header-types.js";
/** Diagnostics omit source values, element names, filenames and participant information. */
export declare class IsmrmrdXmlError extends Error {
    readonly code: "input" | "bounds" | "xml" | "schema" | "value" | "aborted";
    constructor(code: "input" | "bounds" | "xml" | "schema" | "value" | "aborted");
}
export interface IsmrmrdXmlOptions {
    /** Default1MiB, maximum16MiB, including any explicitly stripped trailing NUL bytes. */
    readonly maxBytes?: number;
    /** Default10000, maximum100000. Includes preserved extension nodes. */
    readonly maxNodes?: number;
    /** Default32, maximum64. */
    readonly maxDepth?: number;
    /** Default reject. Preserve retains unknown elements in tree/extensions; required known fields remain required. */
    readonly unknownElements?: "reject" | "preserve";
    /** Default false. Strip trailing U+0000 only for parsing; original raw/rawXml stay exact. */
    readonly stripFinalNuls?: boolean;
    readonly signal?: AbortSignal;
}
export interface IsmrmrdXmlExtension {
    /** Structural path only; names may be vendor-defined. Never included in thrown diagnostics. */
    readonly path: readonly string[];
    readonly node: XmlNode;
}
export interface IsmrmrdXmlDocument<T> {
    readonly data: T;
    /** Owned exact UTF-8 input bytes. String inputs are encoded once, without Unicode normalization. */
    readonly raw: Uint8Array;
    /** Exact decoded input, including BOM, declarations, comments, whitespace and trailing NULs. */
    readonly rawXml: string;
    /** Namespace-aware tree, including qualified attributes and original child order. */
    readonly tree: XmlNode;
    readonly extensions: readonly IsmrmrdXmlExtension[];
}
export interface IsmrmrdExperimentXml extends IsmrmrdXmlDocument<IsmrmrdExperimentHeader> {
    /** Pinned structure/scalar profile, not an arbitrary/full W3C XSD validation service. */
    readonly profile: "ismrmrd-xsd-98dfbbf";
}
export interface IsmrmrdMetaEntry {
    readonly name: string;
    /** Native strings in source order; empty values and duplicate names are retained. */
    readonly values: readonly string[];
}
export interface IsmrmrdImageMeta extends IsmrmrdXmlDocument<readonly IsmrmrdMetaEntry[]> {
    readonly profile: "ismrmrd-meta";
}
/** Explicit typed projections of documented names. No rescaling, geometry changes or file lookup is applied. */
export interface IsmrmrdMetaAttributeTypes {
    readonly DataRole: readonly string[];
    readonly SeriesDescription: readonly string[];
    readonly SeriesDescriptionAdditional: readonly string[];
    readonly ImageComments: readonly string[];
    readonly ImageType: readonly string[];
    /** Image axes may differ from acquisition read/phase/slice_dir after reconstruction. */
    readonly ImageRowDir: readonly [number, number, number];
    readonly ImageColumnDir: readonly [number, number, number];
    readonly ImageSliceDir: readonly [number, number, number];
    readonly RescaleIntercept: number;
    readonly RescaleSlope: number;
    /** Exact signed64 projection. C long width is producer/platform dependent; native text remains authoritative. */
    readonly WindowCenter: bigint;
    readonly WindowWidth: bigint;
    /** Inert producer text; never opened. */
    readonly LUTFileName: string;
    /** Milliseconds, as documented; not inferred from native clock ticks. */
    readonly EchoTime: number;
    readonly InversionTime: number;
    /** Six display fields, then row/column pairs; no spatial registration or polygon closure is inferred. */
    readonly ROI: readonly number[];
}
