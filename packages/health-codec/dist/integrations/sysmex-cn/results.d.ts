import type { SysmexCnMessage, SysmexCnModel, SysmexCnResultFields, SysmexCnCalibrationCommentFields, SysmexCnReagentLotCommentFields, SysmexCnQcCommentFields } from "./models.js";
/** One native R record,without numeric/unit/time normalization or cross-report merge. */
export interface SysmexCnResult<M extends SysmexCnModel = SysmexCnModel> {
    readonly model: M;
    readonly recordIndex: number;
    readonly orderRecordIndex: number;
    readonly patientRecordIndex: number;
    /** Exact O12 only;sample ID text is never used to infer QC. */ readonly sampleKind: "sample" | "quality-control" | "uninterpreted";
    /** Same native object as message.records[recordIndex].native. */ readonly native: SysmexCnResultFields;
    readonly test: {
        /** R3 component4,site-configured assay code;not a global registry. */ readonly code: string | undefined;
        /** R3 component5;24-character ordinary display name,or MDA/platelet/sample/image label. */ readonly parameter: string | undefined;
        /** R3 component6,lexical percent;MDA final may omit it. */ readonly dilutionRatio: string | undefined;
        /** R3 component7:1/2 normal/average auto,3/4 re-analysis/average auto,5/6 normal/average manual,7/8 re-analysis/average manual,9/A final auto/manual. Unknown native values remain. */ readonly analysisResultType: "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "A" | (string & {}) | undefined;
        /** R3 component8,D redilution/R re-analysis request;observed only. */ readonly extendedRequest: string | undefined;
        /** R3 component9,D redilution/R re-analysis/F reflex result. */ readonly extendedResult: string | undefined;
        /** R3 component10,F reflex request;never executed. */ readonly reflexRequest: string | undefined;
        /** R3 component11,optional replication count. */ readonly replication: string | undefined;
        readonly extraComponents: readonly string[];
    };
}
/** Select all R records,including raw immuno count/concentration,MDA/platelet,HIL,
 * QC,unknown tests and image/CSV paths. Repeated R3 IDs reject selection instead of
 * silently choosing one;the typed/native report remains available. No file access,
 * deduplication,clinical finality selection or native source clock conversion. */
export declare function sysmexCnResults<M extends SysmexCnModel>(message: SysmexCnMessage<M>): readonly SysmexCnResult<M>[];
type CommentBase = {
    readonly recordIndex: number;
    readonly repetitionIndex: number;
    /** Structural parent:result for CAL,order for LOT/QC;not an inferred match to every assay. */ readonly parentRecordIndex: number;
    readonly components: readonly string[];
    readonly code: string | undefined;
    readonly extraComponents: readonly string[];
};
export type SysmexCnComment = CommentBase & ({
    readonly kind: "calibration";
    readonly native: SysmexCnCalibrationCommentFields;
    /** Native YYYYMMDD;may be omitted. */ readonly analyzedDate: string | undefined;
    readonly calibrationId: string | undefined;
    readonly calibratorLot: string | undefined;
} | {
    readonly kind: "reagent-lots";
    readonly native: SysmexCnReagentLotCommentFields;
    /** Up to five plain LOT values,in aspiration/transmission order,not name/lot pairs. */ readonly lots: readonly string[];
} | {
    readonly kind: "quality-control";
    readonly native: SysmexCnQcCommentFields;
    /** Latest native QC measurement time,not UTC or the current result time. */ readonly analyzedTime: string | undefined;
    /** Source marks unused;unexpected actual contents remain. */ readonly controlName: string | undefined;
    readonly controlLot: string | undefined;
});
/** Flat CAL/LOT/QC repetitions,including repeated controls and empty slots. No
 * assay-group join,deduplication or inherited comments from previous reports. Unknown
 * or mixed comment types remain in message.records without guessed metadata. */
export declare function sysmexCnComments(message: SysmexCnMessage): readonly SysmexCnComment[];
export {};
