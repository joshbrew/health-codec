import { boundedInteger, FhirError } from "../fhir/http.js";
/** All 34 current DICOM JSON VRs; expected value models follow PS3.18 2026d F.2.3. */
export const dicomValueRepresentations = [
  "AE",
  "AS",
  "AT",
  "CS",
  "DA",
  "DS",
  "DT",
  "FL",
  "FD",
  "IS",
  "LO",
  "LT",
  "OB",
  "OD",
  "OF",
  "OL",
  "OV",
  "OW",
  "PN",
  "SH",
  "SL",
  "SQ",
  "SS",
  "ST",
  "SV",
  "TM",
  "UC",
  "UI",
  "UL",
  "UN",
  "UR",
  "US",
  "UT",
  "UV",
] as const;
export type DicomVr = (typeof dicomValueRepresentations)[number];
export interface DicomPersonName {
  readonly Alphabetic?: string;
  readonly Ideographic?: string;
  readonly Phonetic?: string;
  readonly [native: string]: unknown;
}
export interface DicomVrValue {
  AE: string;
  AS: string;
  AT: string;
  CS: string;
  DA: string;
  DS: number | string;
  DT: string;
  FL: number;
  FD: number;
  IS: number | string;
  LO: string;
  LT: string;
  OB: never;
  OD: never;
  OF: never;
  OL: never;
  OV: never;
  OW: never;
  PN: DicomPersonName;
  SH: string;
  SL: number;
  SQ: DicomDataset;
  SS: number;
  ST: string;
  SV: number | string;
  TM: string;
  UC: string;
  UI: string;
  UL: number;
  UN: never;
  UR: string;
  US: number;
  UT: string;
  UV: number | string;
}
export type DicomBinaryVr = "OB" | "OD" | "OF" | "OL" | "OV" | "OW" | "UN";
export type DicomBulkVr =
  | "DS"
  | "FL"
  | "FD"
  | "IS"
  | "LT"
  | DicomBinaryVr
  | "SL"
  | "SS"
  | "ST"
  | "SV"
  | "UC"
  | "UL"
  | "US"
  | "UT"
  | "UV";
type Empty = {
  readonly Value?: never;
  readonly BulkDataURI?: never;
  readonly InlineBinary?: never;
};
type Value<V extends DicomVr> = {
  readonly Value: readonly (
    DicomVrValue[V] | (V extends "SQ" ? never : null)
  )[];
  readonly BulkDataURI?: never;
  readonly InlineBinary?: never;
};
type Bulk = {
  readonly BulkDataURI: string;
  readonly Value?: never;
  readonly InlineBinary?: never;
};
type Binary = {
  readonly InlineBinary: string;
  readonly Value?: never;
  readonly BulkDataURI?: never;
};
/** Discriminated native attribute. Empty attributes have no storage member; null array items are distinct from a missing attribute. */
export type DicomAttribute<V extends DicomVr = DicomVr> = {
  [R in V]: { readonly vr: R; readonly [native: string]: unknown } & (
    | Empty
    | (R extends DicomBinaryVr ? Binary : Value<R>)
    | (R extends DicomBulkVr ? Bulk : never)
  );
}[V];
/** Native uppercase tag map. Private tags and unknown native members survive; no vendor dictionary or unit/date coercion. */
export interface DicomDataset {
  readonly [tag: string]: DicomAttribute | undefined;
}
/** Frequent tags for autocomplete; not a complete DICOM dictionary or vendor profile. */
export const dicomTags = {
  SpecificCharacterSet: "00080005",
  SOPClassUID: "00080016",
  SOPInstanceUID: "00080018",
  StudyDate: "00080020",
  StudyTime: "00080030",
  AccessionNumber: "00080050",
  Modality: "00080060",
  ModalitiesInStudy: "00080061",
  StudyDescription: "00081030",
  SeriesDescription: "0008103E",
  PatientName: "00100010",
  PatientID: "00100020",
  StudyInstanceUID: "0020000D",
  SeriesInstanceUID: "0020000E",
  StudyID: "00200010",
  SeriesNumber: "00200011",
  InstanceNumber: "00200013",
  ImagePositionPatient: "00200032",
  ImageOrientationPatient: "00200037",
  SamplesPerPixel: "00280002",
  PhotometricInterpretation: "00280004",
  NumberOfFrames: "00280008",
  Rows: "00280010",
  Columns: "00280011",
  PixelSpacing: "00280030",
  BitsAllocated: "00280100",
  BitsStored: "00280101",
  HighBit: "00280102",
  PixelRepresentation: "00280103",
  WaveformSequence: "54000100",
  WaveformData: "54001010",
  PixelData: "7FE00010",
} as const;
export interface DicomJsonOptions {
  /** Default 10000 datasets, maximum 100000; byte limits are enforced separately by HTTP. */
  readonly maxDatasets?: number;
  /** Default 100000 nodes, maximum 1000000, including native extension members. */
  readonly maxNodes?: number;
  /** Default 32 levels, maximum 64. Sequences remain nested. */
  readonly maxDepth?: number;
}
const vrNames = new Set<string>(dicomValueRepresentations),
  binary = new Set<string>(["OB", "OD", "OF", "OL", "OV", "OW", "UN"]),
  bulk = new Set<string>([
    "DS",
    "FL",
    "FD",
    "IS",
    "LT",
    ...binary,
    "SL",
    "SS",
    "ST",
    "SV",
    "UC",
    "UL",
    "US",
    "UT",
    "UV",
  ]),
  numeric = new Set<string>(["FL", "FD", "SL", "SS", "UL", "US"]),
  numericText = new Set<string>(["DS", "IS", "SV", "UV"]);
function object(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
/** Native DICOM JSON envelope/VR validation. Does not assert IOD/VM/character-length/terminology/private-dictionary conformance or repair native values. */
export function parseDicomJson(
  text: string,
  options: DicomJsonOptions = {},
): readonly DicomDataset[] {
  const datasets = boundedInteger(options.maxDatasets ?? 10000, 1, 100000),
    nodes = boundedInteger(options.maxNodes ?? 100000, 1, 1000000),
    depthMax = boundedInteger(options.maxDepth ?? 32, 1, 64);
  if (
    typeof text !== "string" ||
    text.length > 67108864 ||
    text.charCodeAt(0) === 0xfeff
  )
    throw new FhirError("input");
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new FhirError("protocol");
  }
  if (!Array.isArray(parsed)) throw new FhirError("protocol");
  if (parsed.length > datasets) throw new FhirError("capacity");
  let n = 0;
  const visit = (v: unknown, depth: number) => {
    if (++n > nodes || depth > depthMax) throw new FhirError("capacity");
    if (Array.isArray(v)) {
      for (const item of v) visit(item, depth + 1);
    } else if (object(v))
      for (const key of Object.keys(v)) visit(v[key], depth + 1);
  };
  visit(parsed, 0);
  const dataset = (data: unknown) => {
    if (!object(data)) throw new FhirError("protocol");
    for (const [tag, a] of Object.entries(data)) {
      if (
        !/^[0-9A-F]{8}$/.test(tag) ||
        !object(a) ||
        typeof a.vr !== "string" ||
        !vrNames.has(a.vr)
      )
        throw new FhirError("protocol");
      const vr = a.vr;
      if (
        ["Value", "BulkDataURI", "InlineBinary"].filter((k) =>
          Object.hasOwn(a, k),
        ).length > 1
      )
        throw new FhirError("protocol");
      if (
        Object.hasOwn(a, "BulkDataURI") &&
        (!bulk.has(vr) ||
          typeof a.BulkDataURI !== "string" ||
          !a.BulkDataURI.length)
      )
        throw new FhirError("protocol");
      if (
        Object.hasOwn(a, "InlineBinary") &&
        (!binary.has(vr) ||
          typeof a.InlineBinary !== "string" ||
          !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
            a.InlineBinary,
          ))
      )
        throw new FhirError("protocol");
      if (Object.hasOwn(a, "Value")) {
        if (binary.has(vr) || !Array.isArray(a.Value))
          throw new FhirError("protocol");
        for (const value of a.Value) {
          if (value === null && vr !== "SQ") continue;
          if (vr === "SQ") dataset(value);
          else if (vr === "PN") {
            if (
              !object(value) ||
              ["Alphabetic", "Ideographic", "Phonetic"].some(
                (k) => Object.hasOwn(value, k) && typeof value[k] !== "string",
              )
            )
              throw new FhirError("protocol");
          } else if (numeric.has(vr)) {
            if (typeof value !== "number" || !Number.isFinite(value))
              throw new FhirError("protocol");
          } else if (numericText.has(vr)) {
            if (
              typeof value !== "string" &&
              (typeof value !== "number" || !Number.isFinite(value))
            )
              throw new FhirError("protocol");
          } else if (
            typeof value !== "string" ||
            (vr === "AT" && !/^[0-9A-F]{8}$/.test(value))
          )
            throw new FhirError("protocol");
        }
      }
    }
  };
  for (const d of parsed) dataset(d);
  return parsed as DicomDataset[];
}
/** Request UID syntax only: numeric dot components with no leading zeros, up to 64 characters. No UID generation or registry lookup. */
export function dicomUid(value: string): string {
  if (
    typeof value !== "string" ||
    value.length > 64 ||
    !/^(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*))+$/.test(value)
  )
    throw new FhirError("input");
  return value;
}
/** VR-aware access without casting the entire native dataset. A mismatched VR fails explicitly instead of coercing a value. */
export function dicomAttribute<V extends DicomVr>(
  data: DicomDataset,
  tag: string,
  vr: V,
): DicomAttribute<V> | undefined {
  if (!/^[0-9A-F]{8}$/.test(tag) || !vrNames.has(vr))
    throw new FhirError("input");
  const a = data[tag];
  if (a && a.vr !== vr) throw new FhirError("protocol");
  return a as DicomAttribute<V> | undefined;
}
