import { type IntellivueAttribute, type IntellivueDataExportFrame, type IntellivueObject, type IntellivueDecodeOptions } from "./types.js";
import type { IntellivueNegotiatedAssociation } from "./association-types.js";
export interface IntellivueMdsCreate {
    readonly object: Readonly<IntellivueObject>;
    readonly attributes: readonly IntellivueAttribute[];
    readonly frame: Extract<IntellivueDataExportFrame, {
        kind: "invoke";
    }>;
}
/** Decode the confirmed MDS Create body from the canonical packet,retaining the complete native attributes and packet allocation. Not an acknowledgment or patient binding. */
export declare function decodeIntellivueMdsCreate(frame: IntellivueDataExportFrame, options?: {
    readonly maxItems?: number;
}): Readonly<IntellivueMdsCreate>;
/** Acknowledge exactly one validated Create event. Invoke/object/event identifiers are mirrored;the host must explicitly supply its result time in native125us ticks. No write is performed. */
export declare function encodeIntellivueMdsCreateResult(mds: IntellivueMdsCreate, currentTimeTicks125us: number): Uint8Array;
export type IntellivuePollObject = "numerics" | "waves" | "alerts" | "patient-demographics" | "mds";
interface PollRequestBase {
    readonly profile: IntellivueDecodeOptions["profile"];
    readonly mds: IntellivueMdsCreate;
    readonly invokeId: number;
    readonly pollNumber: number;
    /** Explicit documented group code. No native attribute group is guessed from a common getter name. */
    readonly attributeGroup: number;
}
/** Kind/object-specific requirements appear in editor hints;the runtime also verifies accepted capabilities and canonical negotiation provenance. */
export type IntellivuePollRequestOptions = PollRequestBase & ({
    readonly kind: "single";
    readonly objectType: Exclude<IntellivuePollObject, "waves">;
    readonly negotiated?: IntellivueNegotiatedAssociation;
    readonly activePeriodTicks125us?: never;
    readonly maximumObjects?: never;
} | {
    readonly kind: "single";
    readonly objectType: "waves";
    readonly negotiated: IntellivueNegotiatedAssociation;
    readonly activePeriodTicks125us?: never;
    readonly maximumObjects?: never;
} | {
    readonly kind: "extended";
    readonly objectType: "numerics" | "waves" | "alerts";
    /** Must be a result of negotiateIntellivueAssociation in this module runtime. */
    readonly negotiated: IntellivueNegotiatedAssociation;
    /** Native active period. Omission requests one extended result;no scheduler is created. */
    readonly activePeriodTicks125us?: number;
    /** Count limiting via0xf228;not a priority-list Set command. */
    readonly maximumObjects?: number;
});
export declare function registerIntellivueNegotiation(value: object): void;
/** Prepare only documented observation polling. No Set,priority-list modification,device configuration,automatic refresh,discovery or send. */
export declare function encodeIntellivuePollRequest(input: IntellivuePollRequestOptions): Uint8Array;
export {};
