import type { AstmField, AstmRecord, AstmMessage } from "../astm/types.js";
/** Host-selected model label;not an authenticated physical identity. */
export type SysmexCnModel = "CN-3000" | "CN-6000" | "CN-3500" | "CN-6500";
export interface SysmexCnHeaderFields {
    /** CN9.03 header field1. Fixed uppercase H. */ readonly recordType: AstmField;
    /** CN9.03 header field2. Fixed field |,repeat ASCII0x5C,component ^,escape &. Backslash is a byte,not a yen character. */ readonly delimiters: AstmField;
    /** CN9.03 header field3. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly messageControlId: AstmField;
    /** CN9.03 header field4. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly accessPassword: AstmField;
    /** CN9.03 header field5. CN-6000/CN-3000/CN-6500/CN-3500 ^ software version ^ analyzer serial ^ unused interface ^ unused logical ID ^ nickname ^ destination-specific PS code. Model must match the host selection;not identity authentication or firmware/revision detection. */ readonly sender: AstmField;
    /** CN9.03 header field6. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly senderAddress: AstmField;
    /** CN9.03 header field7. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly reserved: AstmField;
    /** CN9.03 header field8. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly senderTelephone: AstmField;
    /** CN9.03 header field9. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly senderCharacteristics: AstmField;
    /** CN9.03 header field10. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly receiverId: AstmField;
    /** CN9.03 header field11. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly comment: AstmField;
    /** CN9.03 header field12. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly processingId: AstmField;
    /** CN9.03 header field13. Fixed E1394-97. The ASTM header does not identify protocol revision9.03 or region. */ readonly version: AstmField;
    /** CN9.03 header field14. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly messageTime: AstmField;
}
export interface SysmexCnPatientFields {
    /** CN9.03 patient field1. Native record type,retained verbatim. */ readonly recordType: AstmField;
    /** CN9.03 patient field2. Native lexical record sequence,reset under a higher-level record;not a global sequence or unique ID. */ readonly sequence: AstmField;
    /** CN9.03 patient field3. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly practicePatientId: AstmField;
    /** CN9.03 patient field4. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly laboratoryPatientId: AstmField;
    /** CN9.03 patient field5. Outgoing P5 patient ID is used:up to16alphanumeric characters/hyphens. Never used as account ownership. Fields beyond P2 are unused for QC output;unexpected contents remain native. */ readonly patientId: AstmField;
    /** CN9.03 patient field6. Unused first component ^ first name ^ last name,up to20characters each. Preserve native bytes,padding and missing components;QC fields are normally unused. */ readonly patientName: AstmField;
    /** CN9.03 patient field7. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly motherMaidenName: AstmField;
    /** CN9.03 patient field8. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly birthDate: AstmField;
    /** CN9.03 patient field9. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly sex: AstmField;
    /** CN9.03 patient field10. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly race: AstmField;
    /** CN9.03 patient field11. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly address: AstmField;
    /** CN9.03 patient field12. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly reserved: AstmField;
    /** CN9.03 patient field13. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly telephone: AstmField;
    /** CN9.03 patient field14. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly physician: AstmField;
    /** CN9.03 patient field15. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly special1: AstmField;
    /** CN9.03 patient field16. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly special2: AstmField;
    /** CN9.03 patient field17. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly height: AstmField;
    /** CN9.03 patient field18. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly weight: AstmField;
    /** CN9.03 patient field19. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly diagnosis: AstmField;
    /** CN9.03 patient field20. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly medications: AstmField;
    /** CN9.03 patient field21. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly diet: AstmField;
    /** CN9.03 patient field22. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly practice1: AstmField;
    /** CN9.03 patient field23. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly practice2: AstmField;
    /** CN9.03 patient field24. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly admissionDischarge: AstmField;
    /** CN9.03 patient field25. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly admissionStatus: AstmField;
    /** CN9.03 patient field26. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly location: AstmField;
    /** CN9.03 patient field27. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly drg1: AstmField;
    /** CN9.03 patient field28. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly drg2: AstmField;
    /** CN9.03 patient field29. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly religion: AstmField;
    /** CN9.03 patient field30. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly maritalStatus: AstmField;
    /** CN9.03 patient field31. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly isolation: AstmField;
    /** CN9.03 patient field32. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly language: AstmField;
    /** CN9.03 patient field33. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly hospitalService: AstmField;
    /** CN9.03 patient field34. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly hospitalInstitution: AstmField;
    /** CN9.03 patient field35. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly dosageCategory: AstmField;
}
export interface SysmexCnQueryFields {
    /** CN9.03 query field1. Native record type,retained verbatim. */ readonly recordType: AstmField;
    /** CN9.03 query field2. Native lexical record sequence,reset under a higher-level record;not a global sequence or unique ID. */ readonly sequence: AstmField;
    /** CN9.03 query field3. Rack ^ tube position ^ source-padded sample ID ^ M/A/B entry attribute. Rack/sample formats depend on settings and transfer system. No patient binding or trimming. */ readonly startingRange: AstmField;
    /** CN9.03 query field4. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly endingRange: AstmField;
    /** CN9.03 query field5. Repeated ^^^test code^test name. The configured host ID is not a global registry. Immuno inquiry settings/coagulation priority vary for CN-6500/CN-3500. */ readonly testId: AstmField;
    /** CN9.03 query field6. Native0 indicates request date;no inferred date range. */ readonly requestNature: AstmField;
    /** CN9.03 query field7. Native unzoned YYYYMMDDHHMMSS;no host/UTC substitution. */ readonly requestTime: AstmField;
    /** CN9.03 query field8. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly endingRequestTime: AstmField;
    /** CN9.03 query field9. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly requestingPhysician: AstmField;
    /** CN9.03 query field10. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly requestingTelephone: AstmField;
    /** CN9.03 query field11. Optional P platelet aggregation/C immediate cross-mixing inquiry;not a command. */ readonly user1: AstmField;
    /** CN9.03 query field12. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly user2: AstmField;
    /** CN9.03 query field13. Optional N first measurement/C re-analysis,depending on inquiry/output-order-type settings. Observed only;no response is sent. */ readonly inquiryType: AstmField;
}
export interface SysmexCnOrderFields {
    /** CN9.03 order field1. Native record type,retained verbatim. */ readonly recordType: AstmField;
    /** CN9.03 order field2. Native lexical record sequence,reset under a higher-level record;not a global sequence or unique ID. */ readonly sequence: AstmField;
    /** CN9.03 order field3. Unused in outgoing analyzer reports. Nonempty O3 indicates an incoming host order with different meanings;rejected by this receive-only codec. */ readonly specimenId: AstmField;
    /** CN9.03 order field4. Rack ^ tube ^ padded sample ID ^ M/A/B source attribute ^ E extended request ^ optional N/M sampling mode ^ optional four-digit sample sequence. QC/overlay may omit the sequence;do not parse as a global ID. */ readonly instrumentSpecimenId: AstmField;
    /** CN9.03 order field5. Unused in outgoing reports. Nonempty O5 belongs to host order parameters;rejected. */ readonly testId: AstmField;
    /** CN9.03 order field6. Native S STAT/R routine;unknown values retained. */ readonly priority: AstmField;
    /** CN9.03 order field7. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly orderTime: AstmField;
    /** CN9.03 order field8. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly collectionTime: AstmField;
    /** CN9.03 order field9. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly collectionEnd: AstmField;
    /** CN9.03 order field10. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly volume: AstmField;
    /** CN9.03 order field11. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly collector: AstmField;
    /** CN9.03 order field12. N normal sample/Q QC material. No inference from sample ID text or other ASTM vendors. */ readonly actionCode: AstmField;
    /** CN9.03 order field13. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly danger: AstmField;
    /** CN9.03 order field14. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly clinicalInformation: AstmField;
    /** CN9.03 order field15. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly receivedTime: AstmField;
    /** CN9.03 order field16. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly specimenDescriptor: AstmField;
    /** CN9.03 order field17. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly orderingPhysician: AstmField;
    /** CN9.03 order field18. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly physicianTelephone: AstmField;
    /** CN9.03 order field19. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly user1: AstmField;
    /** CN9.03 order field20. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly user2: AstmField;
    /** CN9.03 order field21. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly laboratory1: AstmField;
    /** CN9.03 order field22. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly laboratory2: AstmField;
    /** CN9.03 order field23. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly reportedTime: AstmField;
    /** CN9.03 order field24. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly charge: AstmField;
    /** CN9.03 order field25. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly section: AstmField;
    /** CN9.03 order field26. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly reportType: AstmField;
    /** CN9.03 order field27. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly reserved: AstmField;
    /** CN9.03 order field28. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly location: AstmField;
    /** CN9.03 order field29. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly infection: AstmField;
    /** CN9.03 order field30. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly specimenService: AstmField;
    /** CN9.03 order field31. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly institution: AstmField;
}
export interface SysmexCnResultFields {
    /** CN9.03 result field1. Native record type,retained verbatim. */ readonly recordType: AstmField;
    /** CN9.03 result field2. Native lexical record sequence,reset under a higher-level record;not a global sequence or unique ID. */ readonly sequence: AstmField;
    /** CN9.03 result field3. ^^^test code^parameter^dilution percent^analysis result type^extended request^extended result^reflex request^optional replication. Count/concentration immuno outputs only on CN-6500/CN-3500. Configurable codes/names,MDA,platelet,sample flags and PNG/CSV references share this structure;unknowns remain native. */ readonly testId: AstmField;
    /** CN9.03 result field4. Exact padded/masked value (* / + - X),immuno count/concentration,MDA reference,platelet evaluation,HIL level or raw escaped image/CSV path. Immuno concentration can exceed the table six-character ordinary width;no numeric truncation,conversion or path access. */ readonly value: AstmField;
    /** CN9.03 result field5. Actual configured source units. Ratio/INR and immuno Count may omit units. No inferred unit or conversion. */ readonly units: AstmField;
    /** CN9.03 result field6. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly referenceRange: AstmField;
    /** CN9.03 result field7. Flag ^ bracketed evaluation errors ^ bracketed instrument errors. Priority depends on report-limit settings;HIL/error details remain unedited. No clinical interpretation. */ readonly abnormalFlags: AstmField;
    /** CN9.03 result field8. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly abnormalityNature: AstmField;
    /** CN9.03 result field9. Optional S partial assay-group/F all-sample result. Platelet measurement status is F;platelet evaluations and MDA references mark this unused. Unexpected contents remain native;not a clinical validation assertion. Cross-mixing selected points use I immediate/D delayed independent of item-unit settings;manual points may omit completion time. */ readonly status: AstmField;
    /** CN9.03 result field10. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly normativeChangeTime: AstmField;
    /** CN9.03 result field11. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly operator: AstmField;
    /** CN9.03 result field12. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly startedTime: AstmField;
    /** CN9.03 result field13. Native unzoned YYYYMMDDHHMMSS. Partial S may be blank. ~APAL/~CPAL use calculation time;Superimpose uses image creation;final graph(MDA) output uses validation time. Preserve without UTC/host-clock replacement. */ readonly completedTime: AstmField;
    /** CN9.03 result field14. Marked unused by the outgoing CN table;unexpected native contents are retained. */ readonly instrument: AstmField;
}
export interface SysmexCnTerminationFields {
    /** CN9.03 termination field1. Native record type,retained verbatim. */ readonly recordType: AstmField;
    /** CN9.03 termination field2. Native lexical record sequence,reset under a higher-level record;not a global sequence or unique ID. */ readonly sequence: AstmField;
    /** CN9.03 termination field3. Native N normal message termination,not acquisition stop or clinical acceptance. */ readonly code: AstmField;
}
export interface SysmexCnCalibrationCommentFields {
    /** CN9.03 calibration-comment field1. Native record type,retained verbatim. */ readonly recordType: AstmField;
    /** CN9.03 calibration-comment field2. Native lexical record sequence,reset under a higher-level record;not a global sequence or unique ID. */ readonly sequence: AstmField;
    /** CN9.03 calibration-comment field3. I instrument source/format is required to classify a known CAL/LOT/QC comment. Unknown formats remain native. */ readonly source: AstmField;
    /** CN9.03 calibration-comment field4. CAL ^ calculated parameter code ^ standard curve date YYYYMMDD ^ seven-digit calibration ID ^ calibrator LOT. Missing values and extra components retained. */ readonly text: AstmField;
    /** CN9.03 calibration-comment field5. I instrument source/format is required to classify a known CAL/LOT/QC comment. Unknown formats remain native. */ readonly format: AstmField;
}
export interface SysmexCnReagentLotCommentFields {
    /** CN9.03 reagent-lot-comment field1. Native record type,retained verbatim. */ readonly recordType: AstmField;
    /** CN9.03 reagent-lot-comment field2. Native lexical record sequence,reset under a higher-level record;not a global sequence or unique ID. */ readonly sequence: AstmField;
    /** CN9.03 reagent-lot-comment field3. I instrument source/format is required to classify a known CAL/LOT/QC comment. Unknown formats remain native. */ readonly source: AstmField;
    /** CN9.03 reagent-lot-comment field4. LOT ^ assay-group code ^ reagent LOT1 ^ LOT2 ^ LOT3 ^ LOT4 ^ LOT5. Plain lots,not name/lot pairs. Immuno has R1R2R3/R4R5 reagent lots. Extra components retained. */ readonly text: AstmField;
    /** CN9.03 reagent-lot-comment field5. I instrument source/format is required to classify a known CAL/LOT/QC comment. Unknown formats remain native. */ readonly format: AstmField;
}
export interface SysmexCnQcCommentFields {
    /** CN9.03 qc-comment field1. Native record type,retained verbatim. */ readonly recordType: AstmField;
    /** CN9.03 qc-comment field2. Native lexical record sequence,reset under a higher-level record;not a global sequence or unique ID. */ readonly sequence: AstmField;
    /** CN9.03 qc-comment field3. I instrument source/format is required to classify a known CAL/LOT/QC comment. Unknown formats remain native. */ readonly source: AstmField;
    /** CN9.03 qc-comment field4. Repeated QC ^ assay-group code ^ latest QC measurement date/time ^ control name (unused) ^ control LOT. Multiple controls are separated by the repetition delimiter. Preserve native dates,names and additional components. */ readonly text: AstmField;
    /** CN9.03 qc-comment field5. I instrument source/format is required to classify a known CAL/LOT/QC comment. Unknown formats remain native. */ readonly format: AstmField;
}
export interface SysmexCnCommentUnknownFields {
    /** CN9.03 comment-unknown field1. Native record type,retained verbatim. */ readonly recordType: AstmField;
    /** CN9.03 comment-unknown field2. Native lexical record sequence,reset under a higher-level record;not a global sequence or unique ID. */ readonly sequence: AstmField;
    /** CN9.03 comment-unknown field3. I instrument source/format is required to classify a known CAL/LOT/QC comment. Unknown formats remain native. */ readonly source: AstmField;
    /** CN9.03 comment-unknown field4. Unknown or mixed comment text is retained without classification or inferred scope. */ readonly text: AstmField;
    /** CN9.03 comment-unknown field5. I instrument source/format is required to classify a known CAL/LOT/QC comment. Unknown formats remain native. */ readonly format: AstmField;
}
export interface SysmexCnUnknownFields {
}
export interface SysmexCnNativeFieldMap {
    readonly header: SysmexCnHeaderFields;
    readonly patient: SysmexCnPatientFields;
    readonly query: SysmexCnQueryFields;
    readonly order: SysmexCnOrderFields;
    readonly result: SysmexCnResultFields;
    readonly termination: SysmexCnTerminationFields;
    readonly "calibration-comment": SysmexCnCalibrationCommentFields;
    readonly "reagent-lot-comment": SysmexCnReagentLotCommentFields;
    readonly "qc-comment": SysmexCnQcCommentFields;
    readonly "comment-unknown": SysmexCnCommentUnknownFields;
    readonly unknown: SysmexCnUnknownFields;
}
export type SysmexCnRecordKind = keyof SysmexCnNativeFieldMap;
export type SysmexCnRecord = {
    readonly [K in SysmexCnRecordKind]: {
        readonly kind: K;
        readonly native: SysmexCnNativeFieldMap[K];
        readonly record: AstmRecord;
        /** Structural parent index in this message,never an account or global patient ID. */ readonly parentRecordIndex: number | null;
    };
}[SysmexCnRecordKind];
export interface SysmexCnMessage<M extends SysmexCnModel = SysmexCnModel> {
    readonly profile: "sysmex-cn-9.03-e1394-97";
    readonly model: M;
    readonly records: readonly SysmexCnRecord[];
    readonly original: AstmMessage;
}
