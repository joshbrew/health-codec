import type { TMSiFileMetadataHeader, TMSiDevCardFileDetails, TMSiChannelMetadata, TMSiCyclingStateMetadata, TMSiDevImpReportMetadata, TMSiDevImpReport } from "./abi-types.js";
/** Complete original stored-file metadata,independent from today's live configuration. */
export interface TmsiApexRecordingDescriptor {
    readonly header: TMSiFileMetadataHeader;
    readonly details: TMSiDevCardFileDetails;
    /** Native file row order,including disabled/status/counter rows. */ readonly channels: readonly TMSiChannelMetadata[];
    readonly cyclingStates: readonly TMSiCyclingStateMetadata[];
    readonly impedanceMetadata: TMSiDevImpReportMetadata;
    /** Native returned report count,per-record IDs/Re/Im/names and independent units. Unknown/repeated IDs stay raw. */ readonly impedanceReports: readonly TMSiDevImpReport[];
}
/** Own/check complete native file header/counts/bytes. Does not apply calibration,drop disabled rows or infer UTC/EOF. */
export declare function validateTmsiApexRecordingDescriptor(input: unknown): TmsiApexRecordingDescriptor;
