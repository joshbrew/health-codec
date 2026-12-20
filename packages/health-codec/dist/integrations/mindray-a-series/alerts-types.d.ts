import type { Hl7Message } from "../../clinical/hl7-v2.js";
import type { PcdField, PcdValue, PcdCoded, PcdComposite, PcdEntityIdentifier } from "../ihe-pcd/types.js";
import type { MindrayAseriesProfile } from "./types.js";
import type { MindrayAseriesObservationFields } from "./observations-types.js";
/** Native vocabulary is separate from raw values. Unrecognized values never acquire a known meaning. */
export type MindrayAseriesNativeEnum<T extends string> = {
    readonly kind: "known";
    readonly value: T;
} | {
    readonly kind: "unknown";
    readonly value: string;
};
export type MindrayAseriesAlertPhase = "tpoint" | "start" | "continue" | "end" | "update" | "escalate" | "de-escalate" | "reset" | "inactivation" | "acknowledged";
export type MindrayAseriesAlertState = "inactive" | "active" | "latched";
export type MindrayAseriesAlertInactivation = "audio-paused" | "audio-off" | "alarm-paused" | "alarm-off" | "alert-acknowledged";
export type MindrayAseriesAlertPriority = "PN" | "PL" | "PM" | "PH";
export type MindrayAseriesAlertType = "SP" | "ST" | "SA";
/** R40 retains repetitions per OBX-5. Every repetition has its own missing/empty/null/value state.
 * Facet5 permits up to3ST repetitions;other known facets require one. Raw whole-field text is retained in value.raw. */
export interface MindrayAseriesAlertObservation extends MindrayAseriesObservationFields {
    readonly value: PcdField<readonly PcdField<PcdValue>[]>;
}
/** OBX-7 display syntax only. No inclusivity,alarm-trigger or unit-conversion inference. */
export type MindrayAseriesAlertLimits = {
    readonly kind: "range";
    readonly low: string;
    readonly high: string;
} | {
    readonly kind: "upper";
    readonly high: string;
} | {
    readonly kind: "lower";
    readonly low: string;
} | {
    readonly kind: "opaque";
    readonly text: string;
};
export interface MindrayAseriesAlertOrder {
    readonly index: number;
    readonly segmentIndex: number;
    readonly service: PcdField<PcdCoded>;
    readonly fillerOrder: PcdField<PcdEntityIdentifier>;
    readonly preparedTime: PcdField<string>;
    /** Entire OBR-29 PRL composite,including unknown components. */
    readonly parent: PcdField<PcdComposite>;
    /** OBR-29.2 EI uses subcomponents (&),not a repaired/invented message ID. Empty on an initial report can mean no correlation ID. */
    readonly parentAlert: PcdField<PcdEntityIdentifier>;
    readonly observationIndices: readonly number[];
}
export interface MindrayAseriesAlert {
    readonly orderIndex: number;
    /** Canonical numeric M.V.C.I,scoped to this OBR. No cross-message alert registry is maintained. */
    readonly path: string;
    readonly event: PcdField<PcdCoded>;
    readonly threshold: "high" | "low" | null;
    /** Facet2 untouched source observation,including invalid/demo flags,status,equipment,units and native timestamp. */
    readonly source: MindrayAseriesAlertObservation | null;
    readonly limits: PcdField<MindrayAseriesAlertLimits>;
    readonly phase: PcdField<MindrayAseriesNativeEnum<MindrayAseriesAlertPhase>>;
    readonly state: PcdField<MindrayAseriesNativeEnum<MindrayAseriesAlertState>>;
    /** Omission/blank does not synthesize enabled signals or an unacknowledged state. */
    readonly inactivation: PcdField<readonly PcdField<MindrayAseriesNativeEnum<MindrayAseriesAlertInactivation>>[]>;
    readonly priority: PcdField<MindrayAseriesNativeEnum<MindrayAseriesAlertPriority>>;
    readonly type: PcdField<MindrayAseriesNativeEnum<MindrayAseriesAlertType>>;
    readonly facetIndices: readonly number[];
}
/** Passive R40 native report. This is not an alarm delivery/acknowledgement service or a clinical safety system. */
export interface MindrayAseriesAlertReport {
    readonly kind: "alerts";
    readonly profile: MindrayAseriesProfile;
    readonly transport: "ethernet";
    readonly message: Hl7Message;
    /** Patient/location groups are optional;no association is manufactured. */
    readonly patientSegmentIndex: number | null;
    readonly visitSegmentIndex: number | null;
    readonly orders: readonly MindrayAseriesAlertOrder[];
    readonly observations: readonly MindrayAseriesAlertObservation[];
    readonly alerts: readonly MindrayAseriesAlert[];
    readonly unmodeledSegmentIndices: readonly number[];
}
