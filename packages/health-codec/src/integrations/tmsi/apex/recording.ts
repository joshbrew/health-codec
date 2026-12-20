import type {
  TMSiFileMetadataHeader,
  TMSiDevCardFileDetails,
  TMSiChannelMetadata,
  TMSiCyclingStateMetadata,
  TMSiDevImpReportMetadata,
  TMSiDevImpReport,
} from "./abi-types.js";
import { snapshotTmsiApexStructure as snapshot } from "./snapshot.js";
import { sdkObject, sdkArray } from "../sdk/snapshot.js";
import { TmsiSdkError } from "../sdk/types.js";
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
export function validateTmsiApexRecordingDescriptor(
  input: unknown,
): TmsiApexRecordingDescriptor {
  const d = sdkObject(input, [
    "header",
    "details",
    "channels",
    "cyclingStates",
    "impedanceMetadata",
    "impedanceReports",
  ]);
  const header = snapshot(d.header, "TMSiFileMetadataHeader"),
    details = snapshot(d.details, "TMSiDevCardFileDetails"),
    impedanceMetadata = snapshot(
      d.impedanceMetadata,
      "TMSiDevImpReportMetadata",
    );
  const channels = sdkArray(d.channels, 1, 256).map((v) =>
      snapshot(v, "TMSiChannelMetadata"),
    ),
    cyclingStates = sdkArray(d.cyclingStates, 0, 256).map((v) =>
      snapshot(v, "TMSiCyclingStateMetadata"),
    ),
    impedanceReports = sdkArray(d.impedanceReports, 0, 256).map((v) =>
      snapshot(v, "TMSiDevImpReport"),
    );
  if (
    !header.BaseFS ||
    header.NrOfChannels !== channels.length ||
    header.NrOfCyclingStates !== cyclingStates.length ||
    header.NrOfImpReportChannels !== impedanceReports.length ||
    impedanceMetadata.NrOfImpReportChannels !== impedanceReports.length ||
    new Set(channels.map((c) => c.ChanIdx)).size !== channels.length ||
    new Set(cyclingStates.map((c) => c.CyclingIdx)).size !==
      cyclingStates.length
  )
    throw new TmsiSdkError("metadata");
  for (const c of channels)
    for (const k of ["ChanDivider", "ImpDivider"] as const)
      if (c[k] < -1 || c[k] > 31) throw new TmsiSdkError("metadata");
  return {
    header,
    details,
    channels,
    cyclingStates,
    impedanceMetadata,
    impedanceReports,
  };
}
