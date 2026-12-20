import type { AstmField, AstmRecord, AstmMessage } from "../astm/types.js";
import type { SysmexCs2500Profile, SysmexCs2500DefaultProfile } from "./profiles.js";
export interface SysmexCs2500HeaderFields {
    /** header field1. Native source field; retained verbatim. */
    readonly recordType: AstmField;
    /** header field2. Fixed | followed by ASCII 0x5C,^,&. The PDF renders 0x5C as yen; do not encode U+00A5. */
    readonly delimiters: AstmField;
    /** header field3. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly messageControlId: AstmField;
    /** header field4. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly accessPassword: AstmField;
    /** header field5. CS-2500 ^ software version ^ analyzer serial ^ unused interface ^ unused logical ID ^ nickname ^ PS code BV981798. Exact lexical components; identity is not authenticated. */
    readonly sender: AstmField;
    /** header field6. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly senderAddress: AstmField;
    /** header field7. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly reserved: AstmField;
    /** header field8. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly senderTelephone: AstmField;
    /** header field9. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly senderCharacteristics: AstmField;
    /** header field10. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly receiverId: AstmField;
    /** header field11. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly comment: AstmField;
    /** header field12. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly processingId: AstmField;
    /** header field13. E1394-97 for the selected profile. Legacy value 1/E1394-95 is outside this implementation. */
    readonly version: AstmField;
    /** header field14. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly messageTime: AstmField;
}
export interface SysmexCs2500PatientFields {
    /** patient field1. Native source field; retained verbatim. */
    readonly recordType: AstmField;
    /** patient field2. Native record sequence, resets under a new higher-level record; not a global identifier. */
    readonly sequence: AstmField;
    /** patient field3. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly practicePatientId: AstmField;
    /** patient field4. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly laboratoryPatientId: AstmField;
    /** patient field5. Table 10 marks outgoing P5 unused; the following narrative describes an ID. Retained without using it to bind a patient. */
    readonly patientId: AstmField;
    /** patient field6. Unused component ^ first name ^ last name. Native ISO-8859-1 byte text in the selected route; no trimming or account ownership inference. */
    readonly patientName: AstmField;
    /** patient field7. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly motherMaidenName: AstmField;
    /** patient field8. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly birthDate: AstmField;
    /** patient field9. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly sex: AstmField;
    /** patient field10. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly race: AstmField;
    /** patient field11. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly address: AstmField;
    /** patient field12. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly reserved: AstmField;
    /** patient field13. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly telephone: AstmField;
    /** patient field14. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly physician: AstmField;
    /** patient field15. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly special1: AstmField;
    /** patient field16. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly special2: AstmField;
    /** patient field17. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly height: AstmField;
    /** patient field18. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly weight: AstmField;
    /** patient field19. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly diagnosis: AstmField;
    /** patient field20. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly medications: AstmField;
    /** patient field21. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly diet: AstmField;
    /** patient field22. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly practice1: AstmField;
    /** patient field23. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly practice2: AstmField;
    /** patient field24. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly admissionDischarge: AstmField;
    /** patient field25. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly admissionStatus: AstmField;
    /** patient field26. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly location: AstmField;
    /** patient field27. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly drg1: AstmField;
    /** patient field28. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly drg2: AstmField;
    /** patient field29. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly religion: AstmField;
    /** patient field30. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly maritalStatus: AstmField;
    /** patient field31. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly isolation: AstmField;
    /** patient field32. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly language: AstmField;
    /** patient field33. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly hospitalService: AstmField;
    /** patient field34. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly hospitalInstitution: AstmField;
    /** patient field35. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly dosageCategory: AstmField;
}
export interface SysmexCs2500QueryFields {
    /** query field1. Native source field; retained verbatim. */
    readonly recordType: AstmField;
    /** query field2. Native record sequence, resets under a new higher-level record; not a global identifier. */
    readonly sequence: AstmField;
    /** query field3. Rack ^ tube ^ space-padded sample ID ^ M/A/B entry attribute. Do not trim leading spaces/zeroes or infer patient identity. */
    readonly startingRange: AstmField;
    /** query field4. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly endingRange: AstmField;
    /** query field5. Repeated ^^^ group test code ^ name. Configured Host ID, not a global assay registry. */
    readonly testId: AstmField;
    /** query field6. Native 0 denotes request date. No date range inference. */
    readonly requestNature: AstmField;
    /** query field7. Native YYYYMMDDHHMMSS civil time; no timezone or UTC inference. */
    readonly requestTime: AstmField;
    /** query field8. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly endingRequestTime: AstmField;
    /** query field9. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly requestingPhysician: AstmField;
    /** query field10. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly requestingTelephone: AstmField;
    /** query field11. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly user1: AstmField;
    /** query field12. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly user2: AstmField;
    /** query field13. Optional N first-analysis / C re-analysis inquiry, enabled by instrument setting. Observed only; no order is sent. */
    readonly inquiryType: AstmField;
}
export interface SysmexCs2500OrderFields {
    /** order field1. Native source field; retained verbatim. */
    readonly recordType: AstmField;
    /** order field2. Native record sequence, resets under a new higher-level record; not a global identifier. */
    readonly sequence: AstmField;
    /** order field3. Outgoing O3 is unused. Incoming host orders use O3 and have different field meanings; rejected by this receive-only profile. */
    readonly specimenId: AstmField;
    /** order field4. Rack ^ tube ^ padded sample ID ^ M/A/B attribute ^ extended-order E ^ optional N/M measurement mode. QC IDs have source-defined padding; not an account ID. */
    readonly instrumentSpecimenId: AstmField;
    /** order field5. Outgoing O5 is unused. Incoming host order parameters are outside this receive-only profile. */
    readonly testId: AstmField;
    /** order field6. S STAT / R routine; unknown values remain lexical. */
    readonly priority: AstmField;
    /** order field7. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly orderTime: AstmField;
    /** order field8. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly collectionTime: AstmField;
    /** order field9. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly collectionEnd: AstmField;
    /** order field10. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly volume: AstmField;
    /** order field11. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly collector: AstmField;
    /** order field12. Outgoing N sample / Q quality-control. No calibration or cancellation meaning is borrowed from other analyzers. */
    readonly actionCode: AstmField;
    /** order field13. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly danger: AstmField;
    /** order field14. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly clinicalInformation: AstmField;
    /** order field15. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly receivedTime: AstmField;
    /** order field16. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly specimenDescriptor: AstmField;
    /** order field17. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly orderingPhysician: AstmField;
    /** order field18. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly physicianTelephone: AstmField;
    /** order field19. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly user1: AstmField;
    /** order field20. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly user2: AstmField;
    /** order field21. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly laboratory1: AstmField;
    /** order field22. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly laboratory2: AstmField;
    /** order field23. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly reportedTime: AstmField;
    /** order field24. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly charge: AstmField;
    /** order field25. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly section: AstmField;
    /** order field26. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly reportType: AstmField;
    /** order field27. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly reserved: AstmField;
    /** order field28. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly location: AstmField;
    /** order field29. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly infection: AstmField;
    /** order field30. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly specimenService: AstmField;
    /** order field31. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly institution: AstmField;
}
export interface SysmexCs2500ResultFields {
    /** result field1. Native source field; retained verbatim. */
    readonly recordType: AstmField;
    /** result field2. Native record sequence, resets under a new higher-level record; not a global identifier. */
    readonly sequence: AstmField;
    /** result field3. ^^^ code ^ parameter ^ dilution percent ^ result type ^ extended request ^ extended result ^ reflex request ^ optional replication. Image/sample-information records reuse this layout; preserve empty/unknown components. */
    readonly testId: AstmField;
    /** result field4. Exact padded value, mask (* / + - X), HIL level, or escaped PNG/CSV reference. No numeric coercion, mask interpretation, file access or automatic download. */
    readonly value: AstmField;
    /** result field5. Exact configured IPU units. Ratio/INR may be empty; no unit inference or conversion. */
    readonly units: AstmField;
    /** result field6. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly referenceRange: AstmField;
    /** result field7. Flag ^ bracketed evaluation information ^ bracketed instrument error information. Preserve commas, unknown codes and native encoding. Optional error details depend on settings. */
    readonly abnormalFlags: AstmField;
    /** result field8. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly abnormalityNature: AstmField;
    /** result field9. Optional S partial assay-group / F all-sample results when enabled. Not a cross-report merge or clinical finality guarantee. */
    readonly status: AstmField;
    /** result field10. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly normativeChangeTime: AstmField;
    /** result field11. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly operator: AstmField;
    /** result field12. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly startedTime: AstmField;
    /** result field13. Native YYYYMMDDHHMMSS for completed sample. Can be blank on S partial reports; no replacement with host time. */
    readonly completedTime: AstmField;
    /** result field14. Marked unused for outgoing analyzer data in the selected source table; retained without interpretation. */
    readonly instrument: AstmField;
}
export interface SysmexCs2500TerminationFields {
    /** termination field1. Native source field; retained verbatim. */
    readonly recordType: AstmField;
    /** termination field2. Native record sequence, resets under a new higher-level record; not a global identifier. */
    readonly sequence: AstmField;
    /** termination field3. Native N normal message termination; not device acquisition stop or clinical acceptance. */
    readonly code: AstmField;
}
export interface SysmexCs2500CalibrationCommentFields {
    /** calibration-comment field1. Native source field; retained verbatim. */
    readonly recordType: AstmField;
    /** calibration-comment field2. Native record sequence, resets under a new higher-level record; not a global identifier. */
    readonly sequence: AstmField;
    /** calibration-comment field3. Native I instrument source, required to classify known CAL/LOT comments. */
    readonly source: AstmField;
    /** calibration-comment field4. CAL ^ assay code ^ unused analyzed date ^ calibration ID ^ unused calibrator lot; or LOT ^ group code ^ reagent name ^ lot, then repeated name ^ lot pairs. Extra repetitions/components retained. */
    readonly text: AstmField;
    /** calibration-comment field5. Native I instrument format, required to classify known CAL/LOT comments. */
    readonly format: AstmField;
}
export interface SysmexCs2500ReagentLotCommentFields {
    /** reagent-lot-comment field1. Native source field; retained verbatim. */
    readonly recordType: AstmField;
    /** reagent-lot-comment field2. Native record sequence, resets under a new higher-level record; not a global identifier. */
    readonly sequence: AstmField;
    /** reagent-lot-comment field3. Native I instrument source, required to classify known CAL/LOT comments. */
    readonly source: AstmField;
    /** reagent-lot-comment field4. CAL ^ assay code ^ unused analyzed date ^ calibration ID ^ unused calibrator lot; or LOT ^ group code ^ reagent name ^ lot, then repeated name ^ lot pairs. Extra repetitions/components retained. */
    readonly text: AstmField;
    /** reagent-lot-comment field5. Native I instrument format, required to classify known CAL/LOT comments. */
    readonly format: AstmField;
}
export interface SysmexCs2500CommentUnknownFields {
    /** comment-unknown field1. Native source field; retained verbatim. */
    readonly recordType: AstmField;
    /** comment-unknown field2. Native record sequence, resets under a new higher-level record; not a global identifier. */
    readonly sequence: AstmField;
    /** comment-unknown field3. Native I instrument source, required to classify known CAL/LOT comments. */
    readonly source: AstmField;
    /** comment-unknown field4. CAL ^ assay code ^ unused analyzed date ^ calibration ID ^ unused calibrator lot; or LOT ^ group code ^ reagent name ^ lot, then repeated name ^ lot pairs. Extra repetitions/components retained. */
    readonly text: AstmField;
    /** comment-unknown field5. Native I instrument format, required to classify known CAL/LOT comments. */
    readonly format: AstmField;
}
export interface SysmexCs2500UnknownFields {
}
export interface SysmexCs2500OusResultFields extends Omit<SysmexCs2500ResultFields, "testId" | "value" | "units" | "abnormalFlags" | "status" | "completedTime"> {
    /** OUS3.02 R3 components:^^^test code^parameter^dilution percent^result type^extended request^extended result^reflex request^optional replication. Platelet evaluation labels start with ~;~APAL/~CPAL and Superimpose can have no code. No automatic grouping or cross-result inference. */ readonly testId: AstmField;
    /** OUS3.02 R4:exact native numeric/qualitative/masked value,platelet evaluation value or raw escaped image/CSV reference. Evaluation display width6 and masks are source facts,not numeric coercion. No image acquisition or derived aggregation calculation. */ readonly value: AstmField;
    /** OUS3.02 R5:actual configured source units. Platelet evaluation references describe mOD,%,sec,%*sec,%/sec,deg or no unit;native contents remain authoritative and unconverted. */ readonly units: AstmField;
    /** OUS3.02 R7:flag^evaluation information^instrument error information. Marked unused for platelet evaluation outputs;unexpected/extra source contents stay native. */ readonly abnormalFlags: AstmField;
    /** OUS3.02 R9:optional S partial/F all-sample status for ordinary results;marked unused for platelet evaluations. No inferred clinical finality. */ readonly status: AstmField;
    /** OUS3.02 R13:native unzoned civil time. Platelet evaluations carry measurement completion;~APAL/~CPAL carry calculation time;Superimpose carries image creation time. No host/UTC substitution. */ readonly completedTime: AstmField;
}
export interface SysmexCs2500NativeFieldMap<Q extends SysmexCs2500Profile = SysmexCs2500DefaultProfile> {
    readonly header: SysmexCs2500HeaderFields;
    readonly patient: SysmexCs2500PatientFields;
    readonly query: SysmexCs2500QueryFields;
    readonly order: SysmexCs2500OrderFields;
    readonly result: Q extends "sysmex-cs2500-ous-3.02-e1394-97" ? SysmexCs2500OusResultFields : SysmexCs2500ResultFields;
    readonly termination: SysmexCs2500TerminationFields;
    readonly "calibration-comment": SysmexCs2500CalibrationCommentFields;
    readonly "reagent-lot-comment": SysmexCs2500ReagentLotCommentFields;
    readonly "comment-unknown": SysmexCs2500CommentUnknownFields;
    readonly unknown: SysmexCs2500UnknownFields;
}
export type SysmexCs2500RecordKind = keyof SysmexCs2500NativeFieldMap;
export type SysmexCs2500Record<Q extends SysmexCs2500Profile = SysmexCs2500DefaultProfile> = {
    readonly [K in SysmexCs2500RecordKind]: {
        readonly kind: K;
        readonly native: SysmexCs2500NativeFieldMap<Q>[K];
        readonly record: AstmRecord;
        /** Index of the structural parent record in this message,not patient identity. */ readonly parentRecordIndex: number | null;
    };
}[SysmexCs2500RecordKind];
export interface SysmexCs2500Message<Q extends SysmexCs2500Profile = SysmexCs2500DefaultProfile> {
    readonly profile: Q;
    readonly records: readonly SysmexCs2500Record<Q>[];
    readonly original: AstmMessage;
}
