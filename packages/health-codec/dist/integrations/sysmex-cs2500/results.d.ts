import type { SysmexCs2500Profile, SysmexCs2500DefaultProfile } from "./profiles.js";
import type { SysmexCs2500Message, SysmexCs2500NativeFieldMap, SysmexCs2500CalibrationCommentFields, SysmexCs2500ReagentLotCommentFields } from "./models.js";
export interface SysmexCs2500Result<Q extends SysmexCs2500Profile = SysmexCs2500DefaultProfile> {
    readonly recordIndex: number;
    /** Structural indices within this message, never authenticated patient/account IDs. */
    readonly patientRecordIndex: number;
    readonly orderRecordIndex: number;
    /** Exact outgoing O12 only. Unknown/empty/repeated values are uninterpreted. */
    readonly sampleKind: "sample" | "quality-control" | "uninterpreted";
    /** Same native field object as the typed record; all masks, padding and source clocks remain. */
    readonly native: SysmexCs2500NativeFieldMap<Q>["result"];
    readonly test: {
        /** R3 component4, configured Host ID. Unknown and reserved codes remain visible. */
        readonly code: string | undefined;
        /** R3 component5: assay abbreviation, sample-information label or image reference type. */
        readonly parameter: string | undefined;
        /** R3 component6, percent text; can be empty for MDA final output. No conversion. */
        readonly dilutionRatio: string | undefined;
        /** R3 component7:1/2 normal/average auto;3/4 re-analysis/average auto;5/6 normal/average manual;
         * 7/8 re-analysis/average manual;9/A final auto/manual. Unknown text is retained. */
        readonly analysisResultType: "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "A" | (string & {}) | undefined;
        /** R3 component8: D redilution / R re-analysis request. Observed only, never executed. */
        readonly extendedRequest: string | undefined;
        /** R3 component9: D redilution / R re-analysis / F reflex result. */
        readonly extendedResult: string | undefined;
        /** R3 component10: F reflex request. Observed only. */
        readonly reflexRequest: string | undefined;
        /** R3 component11, optional source replication count text. */
        readonly replication: string | undefined;
        readonly extraComponents: readonly string[];
    };
    /** Only CAL comments structurally associated with this result; reagent lots have order scope. */
    readonly calibrationCommentRecordIndices: readonly number[];
}
/** Select every R record once, including QC, partial, masked, HIL/sample flags, unknown
 * tests and image/CSV references. Does not fetch paths, merge assay groups, choose a
 * final result or coerce values. Repeated R3 IDs reject selection rather than choosing
 * one silently; the original typed/native message remains available. */
export declare function sysmexCs2500Results<Q extends SysmexCs2500Profile>(message: SysmexCs2500Message<Q>): readonly SysmexCs2500Result<Q>[];
export interface SysmexCs2500Calibration {
    readonly recordIndex: number;
    readonly resultRecordIndex: number;
    readonly native: SysmexCs2500CalibrationCommentFields;
    readonly testCode: string | undefined;
    /** Retained source position, marked unused by this revision. */
    readonly analyzedDate: string | undefined;
    readonly calibrationId: string | undefined;
    /** Retained source position, marked unused by this revision. */
    readonly calibratorLot: string | undefined;
    readonly extraComponents: readonly string[];
    readonly extraRepetitions: readonly (readonly string[])[];
}
/** CAL metadata only. Calibration status/validity is not inferred from a comment. */
export declare function sysmexCs2500Calibrations(message: SysmexCs2500Message<SysmexCs2500Profile>): readonly SysmexCs2500Calibration[];
export interface SysmexCs2500ReagentLots {
    readonly recordIndex: number;
    /** LOT is assay-group metadata under this order; not an automatic link to one assay result. */
    readonly orderRecordIndex: number;
    readonly native: SysmexCs2500ReagentLotCommentFields;
    readonly groupCode: string | undefined;
    /** First repetition is LOT^group^name^lot; subsequent repetitions are name^lot. */
    readonly reagents: readonly {
        readonly name: string | undefined;
        readonly lot: string | undefined;
        readonly extraComponents: readonly string[];
    }[];
}
/** Keep all source reagent pairs, including empty/unknown and additional fields. No lot lookup or file I/O. */
export declare function sysmexCs2500ReagentLots(message: SysmexCs2500Message<SysmexCs2500Profile>): readonly SysmexCs2500ReagentLots[];
