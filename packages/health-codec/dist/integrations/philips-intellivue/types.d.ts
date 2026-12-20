import type { DatagramErrorCode } from "../../local/datagrams.js";
import type { IntellivueMetadataAttributeValue } from "./metadata-types.js";
export type * from "./metadata-types.js";
/** Codec/lifecycle errors;no packet contents or patient identifiers in messages. */
export type IntellivueErrorCode = DatagramErrorCode | "association-refused" | "association-aborted" | "capability" | "remote-error";
export declare class IntellivueError extends Error {
    readonly code: IntellivueErrorCode;
    constructor(code: IntellivueErrorCode);
}
export interface IntellivueDecodeOptions {
    /** Manufacturer guide453564588011,August2015. Does not attest later firmware/model support. */
    readonly profile: "philips-data-export-2015-08";
    /** Negotiated presentation context;not assumed2 without host declaration. */
    readonly contextId: number;
    /** Default1380bytes (documented UDP message maximum);explicit capture limit8..65507. */
    readonly maxPacketBytes?: number;
    /** Global list-element budget across all contexts/observations/attributes/compound values;default1024,max16384. */
    readonly maxItems?: number;
}
/** Native decimal FLOAT,not IEEE754 binary32. Mantissa/exponent always retained. */
export interface IntellivueDecimal {
    readonly rawWord: number;
    readonly exponent: number;
    readonly mantissa: number;
    readonly kind: "finite" | "nan" | "nres" | "positive-infinity" | "negative-infinity" | "reserved";
    /** Approximate JS number;raw word/mantissa/exponent are exact. NRes/reserved
     * are null,NaN remains NaN;no invented small finite sentinel. */
    readonly value: number | null;
}
export interface IntellivueMeasurementState {
    readonly raw: number;
    /** Protocol validity rule only:first octet zero. No clinical judgement. */
    readonly protocolValid: boolean;
    readonly invalid: boolean;
    readonly questionable: boolean;
    readonly unavailable: boolean;
    readonly calibrationOngoing: boolean;
    readonly testData: boolean;
    readonly demoData: boolean;
    readonly validatedData: boolean;
    readonly earlyIndication: boolean;
    readonly measurementOngoing: boolean;
    readonly inAlarm: boolean;
    readonly alarmInhibited: boolean;
    readonly unknownBits: number;
}
export interface IntellivueNumeric {
    readonly physioId: number;
    readonly state: IntellivueMeasurementState;
    /** Original dimension-partition code;no conversion/unit guessing. */ readonly unitCode: number;
    readonly value: IntellivueDecimal;
    readonly raw: Uint8Array;
}
export interface IntellivueWave {
    readonly physioId: number;
    readonly state: IntellivueMeasurementState;
    /** Original encoded sample bytes. Width/scale/masks require matching object metadata;not inferred here. */
    readonly samples: Uint8Array;
    readonly raw: Uint8Array;
}
export interface IntellivueAbsoluteTime {
    /** All eight BCD bytes,including unused fractions byte. Not a UTC timestamp. */
    readonly rawBcd: Uint8Array;
    readonly invalid: boolean;
}
export interface IntellivueObject {
    readonly objectClass: number;
    readonly contextId: number;
    readonly handle: number;
}
export type IntellivueAttributeValue = IntellivueMetadataAttributeValue | {
    readonly kind: "numeric";
    readonly value: IntellivueNumeric;
} | {
    readonly kind: "numeric-compound";
    readonly values: readonly IntellivueNumeric[];
} | {
    readonly kind: "wave";
    readonly value: IntellivueWave;
} | {
    readonly kind: "wave-compound";
    readonly values: readonly IntellivueWave[];
} | {
    readonly kind: "sample-array-spec";
    readonly arraySize: number;
    readonly sampleSizeBits: number;
    readonly significantBits: number;
    readonly flags: number;
} | {
    readonly kind: "scale-range";
    readonly lowerAbsolute: IntellivueDecimal;
    readonly upperAbsolute: IntellivueDecimal;
    readonly lowerScaled: number;
    readonly upperScaled: number;
} | {
    readonly kind: "relative-time";
    readonly ticks125us: number;
} | {
    readonly kind: "absolute-time";
    readonly value: IntellivueAbsoluteTime;
} | {
    readonly kind: "unit-code";
    readonly code: number;
} | {
    readonly kind: "type";
    readonly partition: number;
    readonly code: number;
} | {
    readonly kind: "opaque";
};
export type IntellivueAttribute = IntellivueAttributeValue & {
    readonly id: number;
    readonly length: number;
    /** Exact AVA header+value and value-only subviews of the one owned packet. */
    readonly raw: Uint8Array;
    readonly valueBytes: Uint8Array;
};
export interface IntellivueObservation {
    readonly handle: number;
    readonly attributes: readonly IntellivueAttribute[];
}
export interface IntellivueContext {
    readonly contextId: number;
    readonly observations: readonly IntellivueObservation[];
}
export interface IntellivuePoll {
    readonly kind: "single" | "extended";
    readonly pollNumber: number;
    /** Native extended-poll sequence only;null for single poll. No loss/wrap inference. */
    readonly sequenceNumber: number | null;
    readonly relativeTicks125us: number;
    readonly absoluteTime: IntellivueAbsoluteTime;
    readonly polledObjectType: Readonly<{
        partition: number;
        code: number;
    }>;
    readonly polledAttributeGroup: number;
    readonly contexts: readonly IntellivueContext[];
    readonly raw: Uint8Array;
}
export type IntellivueCommand = {
    readonly kind: "action";
    readonly object: IntellivueObject;
    readonly scope: number | null;
    readonly actionType: number;
    readonly payload: Uint8Array;
    readonly poll: IntellivuePoll | null;
} | {
    readonly kind: "event";
    readonly object: IntellivueObject;
    readonly relativeTicks125us: number;
    readonly eventType: number;
    readonly payload: Uint8Array;
} | {
    readonly kind: "get-result" | "set-result";
    readonly object: IntellivueObject;
    readonly attributes: readonly IntellivueAttribute[];
} | {
    readonly kind: "opaque";
    readonly payload: Uint8Array;
};
interface IntellivueFrameBase {
    readonly profile: "philips-data-export-2015-08";
    readonly sessionId: 0xe100;
    readonly contextId: number;
    readonly roType: number;
    readonly roLength: number;
    /** Owned packet. All child byte fields share this allocation;caller may retain/mutate its own bytes. */
    readonly raw: Uint8Array;
    readonly body: Uint8Array;
}
interface IntellivueCommandFrame {
    readonly invokeId: number;
    readonly commandType: number;
    readonly commandLength: number;
    readonly command: IntellivueCommand;
}
export type IntellivueDataExportFrame = IntellivueFrameBase & ((IntellivueCommandFrame & {
    readonly kind: "invoke";
}) | (IntellivueCommandFrame & {
    readonly kind: "result";
}) | (IntellivueCommandFrame & {
    readonly kind: "linked-result";
    readonly linked: Readonly<{
        state: number;
        count: number;
    }>;
}) | {
    readonly kind: "error";
    readonly invokeId: number;
    readonly errorCode: number;
    readonly errorLength: number;
    readonly errorBytes: Uint8Array;
} | {
    readonly kind: "unknown-operation";
});
