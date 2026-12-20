import type { AstmField, AstmRecord, AstmMessage } from "../astm/types.js";
export interface CobasC311HeaderFields {
    /** header field2. Declared repeat/component/escape delimiters; field delimiter is declared by H itself. */
    readonly delimiterCharacters: AstmField;
    /** header field5. Configured sender name and program version components; not authenticated identity. */
    readonly senderId: AstmField;
    /** header field10. Configured host receiver name; not source ownership. */
    readonly receiverId: AstmField;
    /** header field11. Native meaning and mode components. Analyzer uploads: TSREQ/RSUPL/PCUPL/ICUPL/ABUPL; not an executable request. */
    readonly messageType: AstmField;
    /** header field12. Native processing indicator, documented P. */
    readonly processingId: AstmField;
    /** header field13. Native application version, documented 1; not the internal wire version. */
    readonly version: AstmField;
}
export interface CobasC311TerminationFields {
    /** termination field2. Native record sequence text, scoped to the current message/layer; never a global identifier. */
    readonly sequence: AstmField;
    /** termination field3. Native termination indicator; retained without asserting clinical validity. */
    readonly code: AstmField;
}
export interface CobasC311QueryFields {
    /** query field2. Native record sequence text, scoped to the current message/layer; never a global identifier. */
    readonly sequence: AstmField;
    /** query field3. Composite sample ID, sequence, rack, position, sample/container type and optional first/rerun kind; not patient identity. */
    readonly startingRangeId: AstmField;
    /** query field5. Native requested test selector, documented ALL. */
    readonly testId: AstmField;
    /** query field13. Native query status O/A/F; no automatic worklist, cancellation or response. */
    readonly requestStatus: AstmField;
}
export interface CobasC311PatientFields {
    /** patient field2. Native record sequence text, scoped to the current message/layer; never a global identifier. */
    readonly sequence: AstmField;
    /** patient field8. Native YYYYMMDD string; no Date conversion or timezone inference. */
    readonly birthDate: AstmField;
    /** patient field9. Native M/F/U indicator; preserve other values. */
    readonly sex: AstmField;
    /** patient field15. Native age and Y/M/D unit components; no inferred birth date. */
    readonly age: AstmField;
}
export interface CobasC311OrderFields {
    /** order field2. Native record sequence text, scoped to the current message/layer; never a global identifier. */
    readonly sequence: AstmField;
    /** order field3. Sample text, QC name/lot or comment depending on analyzer mode; retain padding, never use as a globally unique patient ID. */
    readonly specimenId: AstmField;
    /** order field4. Sequence/rack/position/reserved/sample type/container components; do not infer identity from a rack number. */
    readonly instrumentSpecimenId: AstmField;
    /** order field5. Repeated requested tests: leading empty components then application code and dilution. Result identifiers use a different slash syntax. */
    readonly testId: AstmField;
    /** order field6. Native routine/stat priority; not applied automatically. */
    readonly priority: AstmField;
    /** order field8. Native request reception time per manual; potentially deletable; no UTC inference. */
    readonly collectedAt: AstmField;
    /** order field12. Analyzer upload N=patient, Q=control. Host download A/C is outside this receive-only profile. */
    readonly actionCode: AstmField;
    /** order field16. Native specimen descriptor code; retained even when it disagrees with instrument specimen components. */
    readonly specimenDescriptor: AstmField;
    /** order field23. Native measuring-schedule timestamp per manual; not host receipt or verified acquisition time. */
    readonly reportedAt: AstmField;
    /** order field26. Native upload report indicator F; download O belongs to the host direction. */
    readonly reportType: AstmField;
}
export interface CobasC311OrderCommentFields {
    /** order-comment field2. Native record sequence text, scoped to the current message/layer; never a global identifier. */
    readonly sequence: AstmField;
    /** order-comment field3. Native comment source I=instrument or L=host; not authenticated origin. */
    readonly source: AstmField;
    /** order-comment field4. Exact comment payload including repetitions/components and spaces. */
    readonly text: AstmField;
    /** order-comment field5. Native comment category G=sample text, I=result alarm; never a clinical verdict. */
    readonly type: AstmField;
}
export interface CobasC311ResultCommentFields {
    /** result-comment field2. Native record sequence text, scoped to the current message/layer; never a global identifier. */
    readonly sequence: AstmField;
    /** result-comment field3. Native comment source I=instrument or L=host; not authenticated origin. */
    readonly source: AstmField;
    /** result-comment field4. Exact comment payload including repetitions/components and spaces. */
    readonly text: AstmField;
    /** result-comment field5. Native comment category G=sample text, I=result alarm; never a clinical verdict. */
    readonly type: AstmField;
}
export interface CobasC311CommentUnknownFields {
    /** comment-unknown field2. Native record sequence text, scoped to the current message/layer; never a global identifier. */
    readonly sequence: AstmField;
    /** comment-unknown field3. Native comment source I=instrument or L=host; not authenticated origin. */
    readonly source: AstmField;
    /** comment-unknown field4. Exact comment payload including repetitions/components and spaces. */
    readonly text: AstmField;
    /** comment-unknown field5. Native comment category G=sample text, I=result alarm; never a clinical verdict. */
    readonly type: AstmField;
}
export interface CobasC311ResultFields {
    /** result field2. Native record sequence text, scoped to the current message/layer; never a global identifier. */
    readonly sequence: AstmField;
    /** result field3. Leading empty components then application/dilution/pre-dilution slash tokens; no numeric coercion. */
    readonly testId: AstmField;
    /** result field4. Quantitative or qualitative/measurement components; six spaces can mean no result or overflow. Do not coerce blanks or qualitative codes. */
    readonly value: AstmField;
    /** result field5. Native unit text without conversion. */
    readonly units: AstmField;
    /** result field7. Native L/H/LL/HH/N/A flags; no clinical evaluation. */
    readonly abnormalFlags: AstmField;
    /** result field9. Vendor F=initial, C=rerun, not a generic corrected/final interpretation. */
    readonly status: AstmField;
    /** result field11. Native analyzer operator text, not authenticated host owner. */
    readonly operatorId: AstmField;
    /** result field12. Optional pipetting YYYYMMDDHHMMSS without timezone. */
    readonly startedAt: AstmField;
    /** result field14. Native analytic module identifier P1/ISE11/Non, not verified hardware identity. */
    readonly instrumentId: AstmField;
}
export interface CobasC311PhotometricCalibrationFields {
    /** photometric-calibration field2. Native record sequence text, scoped to the current message/layer; never a global identifier. */
    readonly sequence: AstmField;
    /** photometric-calibration field3. Manufacturer record discriminator PCR. */
    readonly subtype: AstmField;
    /** photometric-calibration field4. Native operator text; not authenticated identity. */
    readonly operatorId: AstmField;
    /** photometric-calibration field5. Native composite application code. */
    readonly testId: AstmField;
    /** photometric-calibration field6. Native analytic module identifier. */
    readonly moduleId: AstmField;
    /** photometric-calibration field7. Native calibration alarm code; retained without automatic acceptance. */
    readonly calibrationAlarm: AstmField;
    /** photometric-calibration field8. Native SD text; no numeric/unit inference. */
    readonly sd: AstmField;
    /** photometric-calibration field9. Repeated STD1..STD6: two absorbance pairs, data alarm and prozone components; retain blanks. */
    readonly standards: AstmField;
    /** photometric-calibration field10. Optional detailed reagent lot field; retain every component despite single-NM table annotation. */
    readonly reagentLot: AstmField;
    /** photometric-calibration field11. Optional detailed bottle field; native text/components unchanged. */
    readonly reagentBottle: AstmField;
    /** photometric-calibration field12. Native 0/1 calibration bottle flag; absent when detail disabled. */
    readonly expiredFlag: AstmField;
    /** photometric-calibration field13. Optional detailed calibrator lot field, including all components. */
    readonly calibratorLot: AstmField;
    /** photometric-calibration field14. Optional native calibrator scheduling timestamp; no timezone inference. */
    readonly pipettedAt: AstmField;
}
export interface CobasC311IseCalibrationFields {
    /** ise-calibration field2. Native record sequence text, scoped to the current message/layer; never a global identifier. */
    readonly sequence: AstmField;
    /** ise-calibration field3. Manufacturer record discriminator ICR. */
    readonly subtype: AstmField;
    /** ise-calibration field4. Native operator text; not authenticated identity. */
    readonly operatorId: AstmField;
    /** ise-calibration field5. Native ISE module and calibration type identifier. */
    readonly moduleId: AstmField;
    /** ise-calibration field6. Native sodium calibration alarm code. */
    readonly sodiumCalibrationAlarm: AstmField;
    /** ise-calibration field7. Native potassium calibration alarm code. */
    readonly potassiumCalibrationAlarm: AstmField;
    /** ise-calibration field8. Native chloride calibration alarm code. */
    readonly chlorideCalibrationAlarm: AstmField;
    /** ise-calibration field9. Eight native electromotive-force/slope/concentration/compensation alarm components. */
    readonly sodiumAlarms: AstmField;
    /** ise-calibration field10. Eight native potassium alarm components, same layout as sodium. */
    readonly potassiumAlarms: AstmField;
    /** ise-calibration field11. Eight native chloride alarm components, same layout as sodium. */
    readonly chlorideAlarms: AstmField;
    /** ise-calibration field12. Eight native standard/low/high/calibrator EMF,slope,standard/calibrator concentration and compensation components; no inferred units. */
    readonly sodium: AstmField;
    /** ise-calibration field13. Eight native potassium data components; signed decimal strings unchanged. */
    readonly potassium: AstmField;
    /** ise-calibration field14. Eight native chloride data components; signed decimal strings unchanged. */
    readonly chloride: AstmField;
}
export interface CobasC311AbsorbanceFields {
    /** absorbance field2. Native record sequence text, scoped to the current message/layer; never a global identifier. */
    readonly sequence: AstmField;
    /** absorbance field3. Manufacturer record discriminator ABS. */
    readonly subtype: AstmField;
    /** absorbance field4. Native analytic module identifier. */
    readonly moduleId: AstmField;
    /** absorbance field5. Native reaction cell text, documented 1..66. */
    readonly cellNumber: AstmField;
    /** absorbance field7. Native reaction duration in minutes; not a sample rate or timestamp. */
    readonly reactionMinutes: AstmField;
    /** absorbance field8. Declared number of reaction points, documented 1..57; not silently enforced or repaired. */
    readonly pointCount: AstmField;
    /** absorbance field9. Repeated native differential cell-blank absorbance points, documented up to four; no physical scale inferred. */
    readonly cellBlank: AstmField;
    /** absorbance field10. Repeated native main-minus-sub-wavelength absorbance points; no timing or absolute optical density inferred. */
    readonly deltaAbsorbance: AstmField;
}
export interface CobasC311ManufacturerUnknownFields {
    /** manufacturer-unknown field2. Native record sequence text, scoped to the current message/layer; never a global identifier. */
    readonly sequence: AstmField;
    /** manufacturer-unknown field3. Unrecognized manufacturer discriminator; original record and extra fields remain available. */
    readonly subtype: AstmField;
}
export interface CobasC311UnknownFields {
}
export interface CobasC311NativeFieldMap {
    readonly header: CobasC311HeaderFields;
    readonly termination: CobasC311TerminationFields;
    readonly query: CobasC311QueryFields;
    readonly patient: CobasC311PatientFields;
    readonly order: CobasC311OrderFields;
    readonly "order-comment": CobasC311OrderCommentFields;
    readonly "result-comment": CobasC311ResultCommentFields;
    readonly "comment-unknown": CobasC311CommentUnknownFields;
    readonly result: CobasC311ResultFields;
    readonly "photometric-calibration": CobasC311PhotometricCalibrationFields;
    readonly "ise-calibration": CobasC311IseCalibrationFields;
    readonly absorbance: CobasC311AbsorbanceFields;
    readonly "manufacturer-unknown": CobasC311ManufacturerUnknownFields;
    readonly unknown: CobasC311UnknownFields;
}
export type CobasC311RecordKind = keyof CobasC311NativeFieldMap;
export type CobasC311Record = {
    readonly [K in CobasC311RecordKind]: {
        readonly kind: K;
        readonly native: CobasC311NativeFieldMap[K];
        readonly record: AstmRecord;
        /** Index of the structural parent record in this message,not patient identity. */ readonly parentRecordIndex: number | null;
    };
}[CobasC311RecordKind];
export interface CobasC311Message {
    readonly profile: "cobas-c311-new-mode-v1.3";
    readonly records: readonly CobasC311Record[];
    readonly original: AstmMessage;
}
