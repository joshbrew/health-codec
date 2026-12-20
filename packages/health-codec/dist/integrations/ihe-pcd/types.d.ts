import type { Hl7Message, Hl7ParseOptions } from "../../clinical/hl7-v2.js";
export declare class PcdError extends Error {
    readonly code: "input" | "format" | "profile" | "unsupported" | "capacity" | "precision" | "ambiguous" | "closed" | "busy" | "aborted";
    constructor(code: "input" | "format" | "profile" | "unsupported" | "capacity" | "precision" | "ambiguous" | "closed" | "busy" | "aborted");
}
/** Missing,empty and explicit HL7 null are separate. No implied default is inserted into native fields. */
export type PcdField<T> = {
    readonly presence: "absent";
    readonly raw: undefined;
} | {
    readonly presence: "empty" | "null";
    readonly raw: string;
} | {
    readonly presence: "value";
    readonly raw: string;
    readonly value: T;
};
/** Original composite components,including empty/trailing/unknown members. Named fields remain escaped lexical strings. */
export interface PcdComposite {
    readonly raw: string;
    readonly components: readonly string[];
}
/** CWE/CNE/CE;DEV TF10 Appendix C.2 defines nine CWE components. Extra version-specific members survive in components. */
export interface PcdCoded extends PcdComposite {
    readonly identifier: PcdField<string>;
    readonly text: PcdField<string>;
    readonly codingSystem: PcdField<string>;
    readonly alternateIdentifier: PcdField<string>;
    readonly alternateText: PcdField<string>;
    readonly alternateCodingSystem: PcdField<string>;
    readonly codingSystemVersion: PcdField<string>;
    readonly alternateCodingSystemVersion: PcdField<string>;
    readonly originalText: PcdField<string>;
}
/** EI:entity identifier,namespace,universal identifier and its type. No authenticated identity/ownership assertion. */
export interface PcdEntityIdentifier extends PcdComposite {
    readonly entityIdentifier: PcdField<string>;
    readonly namespaceId: PcdField<string>;
    readonly universalId: PcdField<string>;
    readonly universalIdType: PcdField<string>;
}
/** CX patient IDs remain separate by assigning authority/type;the same string from different issuers is not merged. */
export interface PcdPatientIdentifier extends PcdComposite {
    readonly id: PcdField<string>;
    readonly checkDigit: PcdField<string>;
    readonly checkDigitScheme: PcdField<string>;
    readonly assigningAuthority: PcdField<PcdComposite>;
    readonly identifierType: PcdField<string>;
    readonly assigningFacility: PcdField<PcdComposite>;
    readonly effectiveDate: PcdField<string>;
    readonly expirationDate: PcdField<string>;
    readonly assigningJurisdiction: PcdField<PcdComposite>;
    readonly assigningAgency: PcdField<PcdComposite>;
}
export interface PcdPath {
    readonly raw: string;
    /** Canonical numeric tuple;leading zeros compare numerically. */ readonly key: string;
    readonly parts: readonly string[];
    readonly level: "mds" | "vmd" | "channel" | "metric" | "facet" | "subfacet";
    /** Potential ancestor keys,nearest first;no missing device is synthesized. */ readonly ancestorKeys: readonly string[];
}
export type PcdTextType = "ST" | "TX" | "FT" | "DT" | "TM" | "DTM" | "TS" | "ID" | "IS";
export type PcdValue = {
    readonly kind: "NM";
    readonly decimal: string;
} | {
    readonly kind: "NA";
    /** Native count/array lexemes;WCM integer restriction is checked when assembling a waveform. */ readonly samples: readonly string[];
} | {
    readonly kind: "NR";
    readonly low: PcdField<string>;
    readonly high: PcdField<string>;
    readonly components: readonly string[];
} | {
    readonly kind: "SN";
    readonly comparator: PcdField<string>;
    readonly number1: PcdField<string>;
    readonly separator: PcdField<string>;
    readonly number2: PcdField<string>;
    readonly components: readonly string[];
} | {
    readonly kind: "EI";
    readonly entity: PcdEntityIdentifier;
} | {
    readonly kind: "ED";
    readonly sourceApplication: PcdField<PcdComposite>;
    readonly typeOfData: PcdField<string>;
    readonly dataSubtype: PcdField<string>;
    readonly encoding: PcdField<string>;
    /** Native encoded text;no automatic decode/decompression/execution. */ readonly data: PcdField<string>;
    readonly components: readonly string[];
} | {
    [K in "CE" | "CWE" | "CNE"]: {
        readonly kind: K;
        readonly coded: PcdCoded;
    };
}["CE" | "CWE" | "CNE"] | {
    [K in PcdTextType]: {
        readonly kind: K;
        readonly text: string;
    };
}[PcdTextType] | {
    readonly kind: "opaque";
    readonly dataType: string;
    readonly raw: string;
};
export type PcdValueType = PcdValue["kind"];
export interface PcdObservation<V extends PcdValue = PcdValue> {
    readonly index: number;
    readonly segmentIndex: number;
    readonly patientResultIndex: number;
    readonly orderIndex: number;
    readonly setId: PcdField<string>;
    readonly valueType: PcdField<string>;
    readonly identifier: PcdField<PcdCoded>;
    readonly path: PcdPath;
    readonly value: PcdField<V>;
    readonly units: PcdField<PcdCoded>;
    readonly referenceRange: PcdField<string>;
    readonly abnormalFlags: PcdField<readonly string[]>;
    readonly probability: PcdField<string>;
    readonly natureOfAbnormalTest: PcdField<readonly string[]>;
    /** Native OBX-11,including corrections/deletions/preliminary results. Nothing is silently discarded as non-final. */ readonly resultStatus: PcdField<string>;
    readonly effectiveReferenceDate: PcdField<string>;
    readonly accessChecks: PcdField<string>;
    readonly observationTime: PcdField<string>;
    readonly producer: PcdField<PcdCoded>;
    readonly responsibleObserver: PcdField<PcdComposite>;
    readonly methods: PcdField<readonly PcdCoded[]>;
    readonly equipment: PcdField<PcdEntityIdentifier>;
    readonly analysisTime: PcdField<string>;
    readonly sites: PcdField<readonly PcdCoded[]>;
    readonly participationSegmentIndices: readonly number[];
    readonly noteSegmentIndices: readonly number[];
    /** Source observation index,or null when OBR-7 supplies the time. Null value means no source. */ readonly effectiveTime: {
        readonly field: PcdField<string>;
        readonly source: "obx" | "obr" | "none";
        readonly observationIndex: number | null;
    };
    /** Most specific explicit equipment source;does not prove patient/device association or hardware identity. */ readonly effectiveEquipment: {
        readonly field: PcdField<PcdEntityIdentifier>;
        readonly observationIndex: number | null;
    };
}
export interface PcdPatientResult {
    readonly index: number;
    readonly pidSegmentIndex: number | null;
    readonly visitSegmentIndex: number | null;
    readonly identifiers: PcdField<readonly PcdPatientIdentifier[]>;
    readonly orderIndices: readonly number[];
    readonly participationSegmentIndices: readonly number[];
}
export interface PcdOrder {
    readonly index: number;
    readonly segmentIndex: number;
    readonly patientResultIndex: number;
    readonly setId: PcdField<string>;
    readonly placerOrder: PcdField<PcdEntityIdentifier>;
    readonly fillerOrder: PcdField<PcdEntityIdentifier>;
    readonly service: PcdField<PcdCoded>;
    readonly startTime: PcdField<string>;
    /** End-exclusive under WCM. Not the final sample's time. */ readonly endTime: PcdField<string>;
    readonly resultStatus: PcdField<string>;
    readonly waveformKind: "continuous" | "noncontinuous" | null;
    /** WCM global annotation indices,stored once per OBR. Local annotations remain on each waveform. */ readonly annotationIndices: readonly number[];
    readonly observationIndices: readonly number[];
    readonly participationSegmentIndices: readonly number[];
    readonly noteSegmentIndices: readonly number[];
}
export declare const pcdWaveformAttributeNames: readonly ["samplePeriod", "sampleRate", "sampleCount", "measurementResolution", "numericResolution", "encoding", "dataRange", "filters", "sweepSpeed", "grid", "color", "scaleRange", "scaleRangeSize", "physiologicalRange"];
export type PcdWaveformAttributeName = (typeof pcdWaveformAttributeNames)[number];
export interface PcdWaveform {
    readonly observationIndex: number;
    readonly orderIndex: number;
    readonly patientResultIndex: number;
    readonly samples: readonly string[];
    /** Effective attribute indices;local overrides global by attribute kind,not facet numbering. */ readonly attributes: Readonly<Partial<Record<PcdWaveformAttributeName, number>>>;
    readonly globalAttributeIndices: readonly number[];
    readonly localAttributeIndices: readonly number[];
    readonly unrecognizedFacetIndices: readonly number[];
    readonly encoding: {
        readonly code: "0";
        readonly source: "default" | "obx";
        readonly observationIndex: number | null;
    };
    readonly resolution: {
        readonly source: "attribute" | "waveform-units" | "absent";
        readonly observationIndex: number | null;
        readonly value: PcdField<string>;
        readonly units: PcdField<PcdCoded>;
    };
    readonly technicalConditions: readonly {
        readonly observationIndex: number;
        readonly sampleValue: string;
        readonly event: PcdCoded;
    }[];
    /** Local annotation indices. Global annotations are stored once on the containing order;neither is converted to a clinical alarm or paired automatically. */ readonly annotationIndices: readonly number[];
    readonly timing: {
        readonly option: 1 | 2;
        readonly start: PcdField<string>;
        readonly startSource: "obx-14" | "obr-7";
        readonly samplingAttributeIndices: readonly number[];
    } | {
        readonly option: 3;
        readonly start: PcdField<string>;
        readonly end: PcdField<string>;
        readonly startSource: "obr-7";
    } | {
        readonly option: null;
        readonly reason: "missing-timing";
    };
}
export interface PcdReport {
    /** Entire owned,unedited structural HL7 message and exact bytes. No history/cache/ACK is inferred. */ readonly message: Hl7Message;
    readonly profileIds: readonly PcdEntityIdentifier[];
    readonly profileStatus: "declared" | "not-declared" | "other";
    readonly patients: readonly PcdPatientResult[];
    readonly orders: readonly PcdOrder[];
    readonly observations: readonly PcdObservation[];
    readonly waveforms: readonly PcdWaveform[];
    /** Segment indices without a semantic projection,including vendor Z data and additional logs. */ readonly unmodeledSegmentIndices: readonly number[];
}
export interface PcdParseOptions extends Hl7ParseOptions {
    /** Current DEC10 uses2.6;older WCM feeds require explicit opt-in. Default ['2.6']. */ readonly allowedVersions?: readonly ("2.5" | "2.5.1" | "2.6")[];
    /** Require first MSH-21 EI to declare the PCD-01 profile OID with ISO universal-id type. Default true;false permits explicitly selected unprofiled/mismatched feeds without claiming conformance. */ readonly requireProfile?: boolean;
    /** Default256,max1024. */ readonly maxPatients?: number;
    /** Default1024,max4096. */ readonly maxOrders?: number;
    /** Default65536,max262144 per numeric array. */ readonly maxSamples?: number;
    /** Default262144,max1048576 across all NA observations. */ readonly maxTotalSamples?: number;
    /** decode(default):assemble audited WCM0 waveforms;preserve:retain native observations without waveform interpretation. */ readonly waveforms?: "decode" | "preserve";
    readonly signal?: AbortSignal;
}
export interface PcdCode {
    readonly identifier: string;
    readonly codingSystem: string;
}
export interface PcdSelector<T extends PcdValueType = PcdValueType> {
    readonly type: T;
    readonly code: PcdCode;
    /** Explicit native numeric prefix;scope is still separated by patient/order indices. */ readonly pathPrefix?: readonly string[];
    readonly patientResultIndex?: number;
    readonly orderIndex?: number;
    readonly units?: PcdCode;
    /** Omit to retain every native status,including preliminary/correction/deletion. */ readonly statuses?: readonly string[];
}
export type PcdSelections = Readonly<Record<string, PcdSelector>>;
export type PcdSelected<S extends PcdSelections> = {
    readonly [K in keyof S]: readonly PcdObservation<Extract<PcdValue, {
        readonly kind: S[K]["type"];
    }>>[];
};
export interface PcdRational {
    readonly numerator: bigint;
    readonly denominator: bigint;
}
export interface PcdTimestamp {
    readonly raw: string;
    readonly precision: "year" | "month" | "day" | "hour" | "minute" | "second" | "fraction";
    readonly offset: string | null;
    readonly offsetKind: "known" | "unknown-local" | "absent";
    /** Present only for a complete second/fraction and explicit UTC offset. */ readonly utcNanoseconds: bigint | null;
}
export type PcdWaveformClock = {
    readonly status: "resolved";
    readonly startUtcNanoseconds: bigint;
    readonly samplePeriodSeconds: PcdRational;
    readonly endUtcNanoseconds: PcdRational;
    readonly sourceOption: 1 | 2 | 3;
} | {
    readonly status: "unresolved";
    readonly reason: "missing-timing" | "timestamp" | "units";
    readonly sourceOption: 1 | 2 | 3 | null;
};
export interface PcdConnection {
    readonly closed: boolean;
    /** Exactly one message;no implicit prefetch/replay/cache or ACK. */ read(signal?: AbortSignal): Promise<PcdReport | null>;
    close(): Promise<unknown>;
}
