import { HealthImportError as E } from "../../files/binary.js";
import { channelOptions, fields } from "./channel-codec.js";
import { telemedLittleEndian as le } from "./file-input.js";
import type {
  TelemedRfFormat,
  TelemedRfOptions,
  TelemedRfNativeHeader,
  TelemedRfFrameHeader,
  TelemedRfFrame,
  TelemedRfTimestampUnit,
} from "./rf-types.js";
export const rfOptionKeys = [
  "format",
  "rowTimestampUnit",
  "maxFileBytes",
  "maxFrameBytes",
  "maxHeaderBytes",
  "maxFrames",
  "timeoutMs",
  "closeTimeoutMs",
  "signal",
];
export function rfOptions(input: TelemedRfOptions = {}) {
  const o = fields(input, rfOptionKeys),
    { format = "auto", rowTimestampUnit = "unresolved", ...rest } = o;
  if (
    !["auto", "RF0001", "RF0002", "RF0003", "RF0004", "untagged-rf"].includes(
      format as string,
    ) ||
    !["unresolved", "samples", "microseconds", "native-ticks"].includes(
      rowTimestampUnit as string,
    )
  )
    throw new E("input");
  return Object.freeze({
    ...channelOptions(rest),
    format: format as "auto" | TelemedRfFormat,
    rowTimestampUnit: rowTimestampUnit as TelemedRfTimestampUnit,
  });
}
export function rfFormat(
  bytes: Uint8Array,
  selection: "auto" | TelemedRfFormat,
): TelemedRfFormat {
  if (selection === "untagged-rf") return selection;
  const tag = String.fromCharCode(...bytes);
  if (
    !["RF0001", "RF0002", "RF0003", "RF0004"].includes(tag) ||
    (selection !== "auto" && selection !== tag)
  )
    throw new E("unsupported");
  return tag as TelemedRfFormat;
}
export function rfLayout(
  bytes: Uint8Array,
  format: TelemedRfFormat,
  o: ReturnType<typeof rfOptions>,
) {
  const tagged = format !== "untagged-rf",
    fixed = tagged ? 44 : 28;
  if (bytes.length !== fixed || !(bytes.buffer instanceof ArrayBuffer))
    throw new E("truncated");
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    word = (i: number) => d.getInt32(i * 4, true);
  const shift = tagged ? 4 : 0,
    native: TelemedRfNativeHeader = Object.freeze({
      ...(tagged
        ? {
            number_of_frames: word(0),
            header_size: word(1),
            frame_size: word(2),
            source_ID: word(3),
          }
        : {}),
      tx_frequency: word(shift),
      frame_rate_x100: word(shift + 1),
      Length_of_RF_row: word(shift + 2),
      Number_of_RF_rows: word(shift + 3),
      Sampling_period_ns: word(shift + 4),
      sample_size: word(shift + 5) as 16 | 32,
      start_depth: word(shift + 6),
    });
  if (native.Length_of_RF_row < 0 || native.Number_of_RF_rows < 0)
    throw new E("format");
  if (native.sample_size !== 16 && native.sample_size !== 32)
    throw new E("unsupported");
  const timed = format === "RF0003" || format === "RF0004",
    planes = format !== "RF0001" && tagged && native.source_ID === 4 ? 2 : 1;
  const header =
      BigInt(fixed) + BigInt(native.Number_of_RF_rows) * (timed ? 16n : 12n),
    payload =
      BigInt(native.Length_of_RF_row) *
      BigInt(native.Number_of_RF_rows) *
      BigInt(planes) *
      2n;
  if (header > BigInt(o.maxHeaderBytes) || payload > BigInt(o.maxFrameBytes))
    throw new E("capacity");
  if (
    tagged &&
    (header !== BigInt(native.header_size!) ||
      payload !== BigInt(native.frame_size!))
  )
    throw new E("format");
  return {
    format,
    native,
    fixed,
    timed,
    planes: planes as 1 | 2,
    headerBytes: Number(header),
    payloadBytes: Number(payload),
    recordBytes: Number(header + payload),
  };
}
function i32(raw: Uint8Array, offset: number, count: number) {
  if (le) return new Int32Array(raw.buffer, raw.byteOffset + offset, count);
  const out = new Int32Array(count),
    d = new DataView(raw.buffer, raw.byteOffset);
  for (let i = 0; i < count; i++) out[i] = d.getInt32(offset + i * 4, true);
  return out;
}
function u32(raw: Uint8Array, offset: number, count: number) {
  if (le) return new Uint32Array(raw.buffer, raw.byteOffset + offset, count);
  const out = new Uint32Array(count),
    d = new DataView(raw.buffer, raw.byteOffset);
  for (let i = 0; i < count; i++) out[i] = d.getUint32(offset + i * 4, true);
  return out;
}
export function rfHeader(
  raw: Uint8Array,
  l: ReturnType<typeof rfLayout>,
  unit: TelemedRfTimestampUnit,
): TelemedRfFrameHeader {
  const rows = l.native.Number_of_RF_rows;
  return Object.freeze({
    format: l.format,
    native: l.native,
    headerBytes: l.headerBytes,
    payloadBytes: l.payloadBytes,
    planes: l.planes,
    beamGeometryWords: i32(raw, l.fixed, rows * 3),
    rowTimestamps: l.timed ? u32(raw, l.fixed + rows * 12, rows) : undefined,
    rowTimestampUnit: l.timed ? unit : undefined,
    rowTimestampUnitSource: l.timed
      ? unit === "unresolved"
        ? "unresolved"
        : "caller"
      : undefined,
    raw: raw.subarray(0, l.headerBytes),
  });
}
/** Decode exactly one complete per-record native header,excluding file signature. Native words remain unchanged. */
export function decodeTelemedRfHeader(
  input: Uint8Array,
  format: TelemedRfFormat,
  options: Omit<TelemedRfOptions, "format"> = {},
): TelemedRfFrameHeader {
  if (!["RF0001", "RF0002", "RF0003", "RF0004", "untagged-rf"].includes(format))
    throw new E("input");
  const o = rfOptions({
    ...fields(
      options,
      rfOptionKeys.filter((k) => k !== "format"),
    ),
    format,
  });
  if (
    !(input instanceof Uint8Array) ||
    !(input.buffer instanceof ArrayBuffer) ||
    input.length < (format === "untagged-rf" ? 28 : 44)
  )
    throw new E("truncated");
  const l = rfLayout(
    input.subarray(0, format === "untagged-rf" ? 28 : 44),
    format,
    o,
  );
  if (input.length !== l.headerBytes)
    throw new E(input.length < l.headerBytes ? "truncated" : "format");
  return rfHeader(new Uint8Array(input), l, o.rowTimestampUnit);
}
export function rfFrame(
  raw: Uint8Array,
  l: ReturnType<typeof rfLayout>,
  index: number,
  offset: number,
  unit: TelemedRfTimestampUnit,
): TelemedRfFrame {
  const header = rfHeader(raw, l, unit),
    payload = raw.subarray(l.headerBytes);
  let samples: Int16Array;
  if (le)
    samples = new Int16Array(
      raw.buffer,
      raw.byteOffset + l.headerBytes,
      l.payloadBytes / 2,
    );
  else {
    samples = new Int16Array(l.payloadBytes / 2);
    const d = new DataView(payload.buffer, payload.byteOffset);
    for (let i = 0; i < samples.length; i++)
      samples[i] = d.getInt16(i * 2, true);
  }
  const shape = Object.freeze([
      l.planes,
      l.native.Number_of_RF_rows,
      l.native.Length_of_RF_row,
    ] as const),
    base = {
      index,
      offset,
      header,
      unit: "native-digital-counts" as const,
      order: "plane-row-sample" as const,
      samples,
      raw,
      payload,
    };
  return l.planes === 2
    ? Object.freeze({
        ...base,
        kind: "iq",
        shape: shape as readonly [2, number, number],
        i: samples.subarray(0, samples.length / 2),
        q: samples.subarray(samples.length / 2),
      })
    : Object.freeze({
        ...base,
        kind: "rf",
        shape: shape as readonly [1, number, number],
      });
}
