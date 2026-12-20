import {
  parseIsmrmrdExperimentXml,
  parseIsmrmrdImageMeta,
  ismrmrdMetaAttribute,
  ismrmrdMetaValues,
  ismrmrdExperimentEncoding,
} from "health-codec/clinical/ismrmrd/xml";
import type {
  IsmrmrdXmlEncodingType,
  IsmrmrdXmlPatientPositionType,
} from "health-codec/clinical/ismrmrd/xml";
import type { IsmrmrdHdf5Recording } from "health-codec/files/ismrmrd-hdf5";
declare const xml: Uint8Array, recording: IsmrmrdHdf5Recording;
const header = await parseIsmrmrdExperimentXml(xml);
const frequency: bigint =
  header.data.experimentalConditions.H1resonanceFrequency_Hz;
const encoding: IsmrmrdXmlEncodingType = ismrmrdExperimentEncoding(header, 0);
const calibration: bigint | undefined =
  encoding.parallelImaging?.multiband?.calibration_encoding;
const position: IsmrmrdXmlPatientPositionType | undefined =
  header.data.measurementInformation?.patientPosition;
const native = await recording.readImage("/dataset/image_0", 0);
const meta = await parseIsmrmrdImageMeta(native.attributes, {
  stripFinalNuls: true,
});
const axis: readonly [number, number, number] | undefined =
  ismrmrdMetaAttribute(meta, "ImageRowDir");
const window: bigint | undefined = ismrmrdMetaAttribute(meta, "WindowCenter");
const roi: readonly number[] | undefined = ismrmrdMetaAttribute(
  meta,
  "ROI_Custom",
);
const vendor: readonly string[] = ismrmrdMetaValues(meta, "any-private-name");
// @ts-expect-error Native long is exact bigint, not a lossy number.
const unsafe: number = frequency;
// @ts-expect-error Pinned field names and enums are concrete.
const invalidPosition: IsmrmrdXmlPatientPositionType = "supine";
// @ts-expect-error Custom native names use ismrmrdMetaValues, never guessed numeric schemas.
ismrmrdMetaAttribute(meta, "vendor-number");
// @ts-expect-error No reconstruction API is inferred by metadata parsing.
header.data.encoding[0].reconstruct();
void [
  frequency,
  calibration,
  position,
  axis,
  window,
  roi,
  vendor,
  unsafe,
  invalidPosition,
];
