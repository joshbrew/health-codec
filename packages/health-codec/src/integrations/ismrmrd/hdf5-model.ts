import {
  parseIsmrmrdAcquisitionHeader,
  parseIsmrmrdImageHeader,
  parseIsmrmrdWaveformHeader,
  scalarValues,
} from "./codec.js";
import { IsmrmrdHdf5Error } from "./hdf5-types.js";
import type {
  IsmrmrdHdf5NativeRecord,
  IsmrmrdHdf5Record,
  IsmrmrdHdf5Acquisition,
  IsmrmrdHdf5Waveform,
  IsmrmrdHdf5Image,
  IsmrmrdHdf5Array,
  IsmrmrdHdf5Text,
  IsmrmrdHdf5Response,
} from "./hdf5-types.js";
const widths = [0, 2, 2, 4, 4, 4, 8, 8, 16];
/** Decode an owned optional-backend response,not an HDF5 file. Input copied for public callers;native bridge may transfer an already owned body. */
export function decodeIsmrmrdHdf5Record(
  native: IsmrmrdHdf5NativeRecord,
  input: Uint8Array,
  options: {
    /** Only pass a uniquely owned buffer that the caller relinquishes. Default false copies. */ takeOwnership?: boolean;
  } = {},
): IsmrmrdHdf5Response {
  try {
    if (!(input instanceof Uint8Array)) throw new IsmrmrdHdf5Error("input");
    return decodeHdf5Owned(
      native,
      options.takeOwnership ? input : new Uint8Array(input),
    );
  } catch (e) {
    if (e instanceof IsmrmrdHdf5Error) throw e;
    throw new IsmrmrdHdf5Error(
      (e as { code?: string })?.code === "version" ? "version" : "schema",
    );
  }
}
export function decodeHdf5Owned(
  native: IsmrmrdHdf5NativeRecord,
  raw: Uint8Array,
): IsmrmrdHdf5Response {
  function fail(): never {
    throw new IsmrmrdHdf5Error("schema");
  }
  if (
    !native ||
    !Array.isArray(native.partLengths) ||
    native.partLengths.some((n) => !Number.isSafeInteger(n) || n < 0) ||
    native.partLengths.reduce((a, b) => a + b, 0) !== raw.length
  )
    fail();
  let offset = 0;
  const parts = native.partLengths.map((n) => {
      const v = raw.subarray(offset, offset + n);
      offset += n;
      return v;
    }),
    base = {
      format: "ismrmrd-hdf5" as const,
      path: native.path,
      index: native.index,
      littleEndian: true as const,
      raw,
      native,
    };
  if (native.kind === "text") {
    if (parts.length !== 1) fail();
    return Object.freeze({
      ...base,
      kind: "text",
      encoding: native.encoding,
      data: parts[0],
    });
  }
  if (native.kind === "acquisition-header") {
    if (parts.length !== 1 || parts[0].length !== 340) fail();
    return Object.freeze({
      ...base,
      kind: "acquisition-header",
      header: parseIsmrmrdAcquisitionHeader(parts[0]),
      headerBytes: parts[0],
    });
  }
  if (native.kind === "waveform-header") {
    if (parts.length !== 1 || parts[0].length !== 40) fail();
    return Object.freeze({
      ...base,
      kind: "waveform-header",
      header: parseIsmrmrdWaveformHeader(parts[0]),
      headerBytes: parts[0],
    });
  }
  if (native.kind === "image-header") {
    if (parts.length !== 1 || parts[0].length !== 198) fail();
    return Object.freeze({
      ...base,
      kind: "image-header",
      header: parseIsmrmrdImageHeader(parts[0]),
      headerBytes: parts[0],
    });
  }
  if (native.kind === "array") {
    if (
      parts.length !== 1 ||
      native.dataType < 1 ||
      native.dataType > 8 ||
      native.shape.some((n) => !Number.isSafeInteger(n) || n < 0) ||
      native.shape.reduce((a, b) => a * BigInt(b), 1n) *
        BigInt(widths[native.dataType]) !==
        BigInt(parts[0].length)
    )
      fail();
    return Object.freeze({
      ...base,
      kind: "array",
      shape: native.shape,
      dataType: native.dataType,
      data: parts[0],
    });
  }
  if (native.kind === "acquisition") {
    if (parts.length !== 3 || parts[0].length !== 340) fail();
    const header = parseIsmrmrdAcquisitionHeader(parts[0]);
    if (
      parts[1].length !==
        header.number_of_samples * header.trajectory_dimensions * 4 ||
      parts[2].length !== header.number_of_samples * header.active_channels * 8
    )
      fail();
    return Object.freeze({
      ...base,
      kind: "acquisition",
      header,
      headerBytes: parts[0],
      trajectory: parts[1],
      data: parts[2],
    });
  }
  if (native.kind === "waveform") {
    if (parts.length !== 2 || parts[0].length !== 40) fail();
    const header = parseIsmrmrdWaveformHeader(parts[0]);
    if (parts[1].length !== header.number_of_samples * header.channels * 4)
      fail();
    return Object.freeze({
      ...base,
      kind: "waveform",
      header,
      headerBytes: parts[0],
      data: parts[1],
    });
  }
  if (native.kind !== "image" || parts.length !== 3 || parts[0].length !== 198)
    fail();
  const header = parseIsmrmrdImageHeader(parts[0]);
  if (
    parts[1].length !== header.attribute_string_len ||
    native.dataType !== header.data_type ||
    native.shape.length !== 4 ||
    native.shape.some(
      (n, i) =>
        n !==
        [
          header.channels,
          header.matrix_size[2],
          header.matrix_size[1],
          header.matrix_size[0],
        ][i],
    )
  )
    fail();
  // Compare products in bigint before narrowing;do not infer registration or reshape the bytes.
  const expected =
    header.matrix_size.reduce(
      (a, b) => a * BigInt(b),
      BigInt(header.channels),
    ) * BigInt(widths[header.data_type]);
  if (BigInt(parts[2].length) !== expected) fail();
  return Object.freeze({
    ...base,
    kind: "image",
    header,
    headerBytes: parts[0],
    attributes: parts[1],
    data: parts[2],
    shape: native.shape,
  });
}
/** Explicit typed logical values;no scaling,reconstruction or calibration. */
export function ismrmrdHdf5Values(
  record:
    | IsmrmrdHdf5Acquisition
    | IsmrmrdHdf5Waveform
    | IsmrmrdHdf5Image
    | IsmrmrdHdf5Array,
) {
  return scalarValues(
    record.data,
    record.kind === "acquisition"
      ? 7
      : record.kind === "waveform"
        ? 3
        : record.kind === "image"
          ? record.header.data_type
          : record.dataType,
    true,
  );
}
export function ismrmrdHdf5Trajectory(
  record: IsmrmrdHdf5Acquisition,
): Float32Array {
  return scalarValues(record.trajectory, 5, true).values as Float32Array;
}
/** Strict opt-in text decode;fixed-string padding remains unless stripFinalNuls is selected. ASCII metadata rejects non-ASCII bytes. */
export function ismrmrdHdf5Text(
  record: IsmrmrdHdf5Text,
  options: { stripFinalNuls?: boolean } = {},
): string {
  let data = record.data;
  if (options.stripFinalNuls) {
    let n = data.length;
    while (n && data[n - 1] === 0) n--;
    data = data.subarray(0, n);
  }
  if (record.encoding === "ascii" && data.some((n) => n > 127))
    throw new IsmrmrdHdf5Error("text");
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      data,
    );
  } catch {
    throw new IsmrmrdHdf5Error("text");
  }
}
