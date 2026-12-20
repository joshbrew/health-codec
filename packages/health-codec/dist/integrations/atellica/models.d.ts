import type { AstmField, AstmRecord, AstmMessage } from "../astm/types.js";
export interface AtellicaHeaderFields {
    /** header field2. Source repeat/component/escape definitions; field separator is declared by H itself. */
    readonly delimiterCharacters: AstmField;
    /** header field5. Configured analyzer sender name; not authenticated device identity. */
    readonly senderId: AstmField;
    /** header field10. Configured LIS receiver name; site-specific and case-sensitive at the analyzer. */
    readonly receiverId: AstmField;
    /** header field12. Native production/debug processing indicator. */
    readonly processingId: AstmField;
    /** header field13. Native application version string; not a health-codec internal format version. */
    readonly version: AstmField;
    /** header field14. Native YYYYMMDDHHMMSS without timezone; no UTC inference. */
    readonly generatedAt: AstmField;
}
export interface AtellicaPatientFields {
    /** patient field2. Native record sequence, retained as text; not a global message or patient identifier. */
    readonly sequence: AstmField;
    /** patient field3. Practice patient identifier; may recur across specimens and is not the host source owner. */
    readonly practiceAssignedId: AstmField;
    /** patient field4. Native laboratory identifier. */
    readonly laboratoryId: AstmField;
    /** patient field6. Family/given/middle components, still escaped and possibly truncated with #. */
    readonly name: AstmField;
    /** patient field8. Native date text, retained even where the source guide describes inconsistent lengths. */
    readonly birthDate: AstmField;
    /** patient field9. Native patient-sex code; no normalization or inference. */
    readonly sex: AstmField;
    /** patient field14. Physician identifier and name components. */
    readonly attendingPhysician: AstmField;
    /** patient field15. Native species label. */
    readonly species: AstmField;
    /** patient field25. Native patient status code. */
    readonly patientStatus: AstmField;
    /** patient field26. Native location text; source truncation markers remain visible. */
    readonly location: AstmField;
}
export interface AtellicaOrderFields {
    /** order field2. Native record sequence, retained as text; not a global message or patient identifier. */
    readonly sequence: AstmField;
    /** order field3. Sample ID, rack ID and rack-position components; none is an authenticated patient binding. */
    readonly specimenId: AstmField;
    /** order field5. Repeated native test identifiers, including dilution and replicate components. */
    readonly tests: AstmField;
    /** order field6. Native STAT/ASAP/routine priority code. */
    readonly priority: AstmField;
    /** order field7. Native order date/time with no timezone. */
    readonly orderedAt: AstmField;
    /** order field8. Native collection date/time with no timezone. */
    readonly collectedAt: AstmField;
    /** order field12. Native repeated action codes; Q indicates QC and C calibration in outgoing results. This reader sends no orders. */
    readonly actionCodes: AstmField;
    /** order field15. Native sample-received date/time. */
    readonly receivedAt: AstmField;
    /** order field16. Specimen type/source/manual-dilution components. */
    readonly specimenDescriptor: AstmField;
    /** order field25. Native system and module serial-number components. */
    readonly instrument: AstmField;
    /** order field26. Native order/final/query/pending/error report code; not a clinical acceptance verdict. */
    readonly reportType: AstmField;
}
export interface AtellicaResultFields {
    /** result field2. Native record sequence, retained as text; not a global message or patient identifier. */
    readonly sequence: AstmField;
    /** result field3. Nine native slots, including LIS code, dilution, replicate, aspect and SetID. Preserve even undocumented aspect strings. */
    readonly testId: AstmField;
    /** result field4. Exact quantitative/qualitative/comparator text, e.g. <0.05; never coerced to a number. */
    readonly value: AstmField;
    /** result field5. Native units, absent for some qualitative results; never converted. */
    readonly units: AstmField;
    /** result field6. Exact native reference-range text; not interpreted as a diagnosis. */
    readonly referenceRange: AstmField;
    /** result field7. Repeated native low/high/panic/measurement-range flags. */
    readonly abnormalFlags: AstmField;
    /** result field9. Repeated preliminary/final/query/correction/retransmission/manual-validation statuses. */
    readonly status: AstmField;
    /** result field11. Performing operator and validator components. */
    readonly operators: AstmField;
    /** result field13. Native YYYYMMDDHHMMSS; timezone is unknown. */
    readonly completedAt: AstmField;
    /** result field14. Source system and module serial numbers; do not merge SetIDs across instruments/messages. */
    readonly instrument: AstmField;
}
export interface AtellicaCommentFields {
    /** comment field2. Native record sequence, retained as text; not a global message or patient identifier. */
    readonly sequence: AstmField;
    /** comment field3. Native comment source; blank and I have distinct meanings. */
    readonly source: AstmField;
    /** comment field4. Native code/text components, including QCINFO,CALINFO and analyzer flags; preserve unknown codes. */
    readonly comment: AstmField;
    /** comment field5. Native generic/instrument/other comment type; context is preserved separately. */
    readonly commentType: AstmField;
}
export interface AtellicaQueryFields {
    /** query field2. Native record sequence, retained as text; not a global message or patient identifier. */
    readonly sequence: AstmField;
    /** query field3. Native starting patient/sample/rack/position criteria. Reader does not execute the query. */
    readonly startingIds: AstmField;
    /** query field4. Native ending patient/sample/rack/position criteria. */
    readonly endingIds: AstmField;
    /** query field5. Native repeated test criteria or ALL. */
    readonly tests: AstmField;
    /** query field6. Native time-limits indicator. */
    readonly timeLimitNature: AstmField;
    /** query field7. Native partial or full date criteria; no default timezone or padding. */
    readonly beginDate: AstmField;
    /** query field8. Native partial or full date criteria; no default timezone or padding. */
    readonly endDate: AstmField;
    /** query field13. Native results/worklist/cancellation status. No automatic query response. */
    readonly requestStatus: AstmField;
}
export interface AtellicaManufacturerOrderFields {
    /** manufacturer-order field2. Native record sequence, retained as text; not a global message or patient identifier. */
    readonly sequence: AstmField;
    /** manufacturer-order field3. Exact SHD/CEN:NG/V1/O identifier. */
    readonly identifier: AstmField;
    /** manufacturer-order field4. QC control name, only under an order explicitly carrying Q. */
    readonly controlName: AstmField;
    /** manufacturer-order field5. QC control lot, retained as text including leading zeros. */
    readonly controlLot: AstmField;
}
export interface AtellicaManufacturerCalibrationFields {
    /** manufacturer-calibration field2. Native record sequence, retained as text; not a global message or patient identifier. */
    readonly sequence: AstmField;
    /** manufacturer-calibration field3. Exact SHD/CEN:NG/V1/O identifier; distinguished from QC using the parent order C code. */
    readonly identifier: AstmField;
    /** manufacturer-calibration field4. Native calibration lot. */
    readonly calibrationLot: AstmField;
    /** manufacturer-calibration field5. Native calibrator name. */
    readonly calibratorName: AstmField;
    /** manufacturer-calibration field6. Native reagent lot. */
    readonly reagentLot: AstmField;
    /** manufacturer-calibration field7. Native reagent pack identifier. */
    readonly reagentPack: AstmField;
    /** manufacturer-calibration field8. Native calibration-expiry date/time without timezone. */
    readonly expiresAt: AstmField;
}
export interface AtellicaManufacturerAssayFields {
    /** manufacturer-assay field2. Native record sequence, retained as text; not a global message or patient identifier. */
    readonly sequence: AstmField;
    /** manufacturer-assay field3. Exact SHD/CEN:NG/V1/S identifier. */
    readonly identifier: AstmField;
    /** manufacturer-assay field4. Native manufacturer LIS assay code. */
    readonly testCode: AstmField;
    /** manufacturer-assay field5. Native specimen type; empty may apply to all supported specimens at the analyzer. */
    readonly specimenType: AstmField;
    /** manufacturer-assay field6. Observed ENABLE/DISABLE value; this reader never changes assay state. */
    readonly action: AstmField;
    /** manufacturer-assay field7. Native system and module serial components. */
    readonly instrument: AstmField;
}
export interface AtellicaManufacturerDiagnosticFields {
    /** manufacturer-diagnostic field2. Native record sequence, retained as text; not a global message or patient identifier. */
    readonly sequence: AstmField;
    /** manufacturer-diagnostic field3. Exact SHD/CEN:NG/V1/T identifier. */
    readonly identifier: AstmField;
    /** manufacturer-diagnostic field4. Native escaped diagnostics; use opt-in unescaping to inspect restricted character values. */
    readonly diagnosticData: AstmField;
}
export interface AtellicaManufacturerUnknownFields {
    /** manufacturer-unknown field2. Native record sequence, retained as text; not a global message or patient identifier. */
    readonly sequence: AstmField;
    /** manufacturer-unknown field3. Unrecognized or context-ambiguous manufacturer record. Extra fields remain in the original record. */
    readonly identifier: AstmField;
}
export interface AtellicaTerminationFields {
    /** termination field2. Native record sequence, retained as text; not a global message or patient identifier. */
    readonly sequence: AstmField;
    /** termination field3. Native N/F/I/Q/T/R/E or other completion code; syntactic completion does not assert clinical success. */
    readonly code: AstmField;
}
export interface AtellicaUnknownFields {
}
export interface AtellicaNativeFieldMap {
    readonly header: AtellicaHeaderFields;
    readonly patient: AtellicaPatientFields;
    readonly order: AtellicaOrderFields;
    readonly result: AtellicaResultFields;
    readonly comment: AtellicaCommentFields;
    readonly query: AtellicaQueryFields;
    readonly "manufacturer-order": AtellicaManufacturerOrderFields;
    readonly "manufacturer-calibration": AtellicaManufacturerCalibrationFields;
    readonly "manufacturer-assay": AtellicaManufacturerAssayFields;
    readonly "manufacturer-diagnostic": AtellicaManufacturerDiagnosticFields;
    readonly "manufacturer-unknown": AtellicaManufacturerUnknownFields;
    readonly termination: AtellicaTerminationFields;
    readonly unknown: AtellicaUnknownFields;
}
export type AtellicaRecordKind = keyof AtellicaNativeFieldMap;
export type AtellicaRecord = {
    readonly [K in AtellicaRecordKind]: {
        readonly kind: K;
        readonly native: AtellicaNativeFieldMap[K];
        readonly record: AstmRecord;
        /** Index of the structural parent record in this message,not patient identity. */ readonly parentRecordIndex: number | null;
    };
}[AtellicaRecordKind];
export interface AtellicaMessage {
    readonly profile: "atellica-lis-rev12";
    readonly records: readonly AtellicaRecord[];
    readonly original: AstmMessage;
}
export interface AtellicaResult {
    readonly recordIndex: number;
    readonly patientRecordIndex: number;
    readonly orderRecordIndex: number;
    readonly sampleKind: "quality-control" | "calibration" | "patient-or-unspecified" | "ambiguous";
    readonly native: AtellicaResultFields;
    readonly commentRecordIndices: readonly number[];
    /** Native SetID is scoped to this message/instrument,not globally unique. */ readonly test: {
        readonly manufacturerCode: string | undefined;
        readonly dilutionProtocol: string | undefined;
        readonly dilutionCoefficient: string | undefined;
        readonly replicate: string | undefined;
        readonly aspect: string | undefined;
        readonly setId: string | undefined;
    };
}
