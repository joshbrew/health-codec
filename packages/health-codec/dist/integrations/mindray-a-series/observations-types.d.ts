import type { Hl7Message, Hl7ParseOptions } from "../../clinical/hl7-v2.js";
import type { PcdCoded, PcdField, PcdObservation, PcdRational, PcdValue } from "../ihe-pcd/types.js";
import type { MindrayAseriesProfile } from "./types.js";
/** Ethernet ER7 body only,after standard MLLP deframing. Serial CRC payloads have a different,optimized layout. */
export interface MindrayAseriesObservationOptions extends Pick<Hl7ParseOptions, "maxMessageBytes" | "maxSegments" | "maxFieldsPerSegment" | "maxFields"> {
    readonly profile: MindrayAseriesProfile;
    /** Guide supports ASCII/default or explicitly selected UTF-8;never autodetected. */
    readonly encoding?: "ascii" | "utf-8";
    /** Per NA observation,default65536,max262144. Samples remain decimal strings until explicitly converted. */
    readonly maxSamples?: number;
    /** Across the complete message,default262144,max1048576. */
    readonly maxTotalSamples?: number;
    readonly signal?: AbortSignal;
}
/** All20OBX fields are typed using the shared lossless lexical types. Unknown value types remain opaque.
 * No numeric conversion,unit mapping,patient association or clinical confirmation is inferred. */
export interface MindrayAseriesObservationFields extends Pick<PcdObservation, "index" | "segmentIndex" | "orderIndex" | "setId" | "valueType" | "identifier" | "path" | "units" | "referenceRange" | "abnormalFlags" | "probability" | "natureOfAbnormalTest" | "resultStatus" | "effectiveReferenceDate" | "accessChecks" | "observationTime" | "producer" | "responsibleObserver" | "methods" | "equipment" | "analysisTime" | "sites"> {
    /** Only OBX-14 then OBR-7 fallback for absent/empty OBX-14. Explicit null blocks fallback;no ancestry/timezone/host-clock inference. */
    readonly effectiveTime: Readonly<{
        field: PcdField<string>;
        source: "obx" | "obr" | "none";
    }>;
    readonly quality: Readonly<{
        /** INV flag or X status;the source fields are always retained,including inconsistent tuples. */
        invalid: boolean;
        demo: boolean;
        /** Exact documented blank OBX-2/5 plus INV and X. An invalid value never becomes zero. */
        standardInvalidTuple: boolean;
    }>;
}
export interface MindrayAseriesObservation<V extends PcdValue = PcdValue> extends MindrayAseriesObservationFields {
    readonly value: PcdField<V>;
}
export interface MindrayAseriesOrder {
    readonly index: number;
    readonly segmentIndex: number;
    readonly kind: "observations" | "waveform" | "other";
    readonly service: PcdField<PcdCoded>;
    readonly startTime: PcdField<string>;
    readonly endTime: PcdField<string>;
    readonly observationIndices: readonly number[];
}
export interface MindrayAseriesWaveform {
    readonly orderIndex: number;
    readonly observation: MindrayAseriesObservation<Extract<PcdValue, {
        kind: "NA";
    }>>;
    /** Original NA decimal lexemes. No forced integer/Float32 conversion. */
    readonly samples: readonly string[];
    /** Metadata attaches by the exact M.V.C.I base within this OBR. Missing attributes stay absent. */
    readonly sampleRate: PcdField<string>;
    readonly sampleRateUnits: PcdField<PcdCoded>;
    readonly resolution: PcdField<string>;
    /** Physical amplitude units come from the resolution OBX,not the dimensionless sample OBX. */
    readonly units: PcdField<PcdCoded>;
    readonly invalidValue: PcdField<string>;
    readonly startTime: PcdField<string>;
    readonly endTime: PcdField<string>;
    readonly events: readonly MindrayAseriesObservation[];
    /** Includes every facet,also unrecognized/future attributes. See report.observations. */
    readonly facetIndices: readonly number[];
}
export interface MindrayAseriesObservationReport {
    readonly kind: "observations";
    readonly profile: MindrayAseriesProfile;
    readonly transport: "ethernet";
    /** One owned byte copy from parseHl7V2. All unknown segments/fields/escapes and native header identifiers survive.
     * Byte arrays are caller-owned mutable storage;mutating them does not reparse or revalidate the report. */
    readonly message: Hl7Message;
    readonly patientSegmentIndex: number;
    readonly visitSegmentIndex: number | null;
    readonly orders: readonly MindrayAseriesOrder[];
    readonly observations: readonly MindrayAseriesObservation[];
    readonly waveforms: readonly MindrayAseriesWaveform[];
    readonly unmodeledSegmentIndices: readonly number[];
}
export type MindrayAseriesWaveformValue = {
    readonly kind: "sample";
    readonly count: string;
    readonly value: PcdRational;
} | {
    readonly kind: "invalid";
    readonly count: string;
};
