import { movisensCharacteristics } from "./schema.js";
import {
  MovisensError,
  type MovisensProtocol,
  type MovisensKey,
  type MovisensDecoded,
  type MovisensValues,
  type MovisensWritableKey,
} from "./types.js";
export const movisensInteger = (n: number, min = 0, max = 0xffffffff) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new MovisensError("input");
  return n;
};
export function movisensSpec(key: MovisensKey, protocol: MovisensProtocol) {
  if (
    !["docs-1.15", "gattlib-5"].includes(protocol) ||
    !Object.hasOwn(movisensCharacteristics, key)
  )
    throw new MovisensError("input");
  const spec = movisensCharacteristics[key];
  if (
    ("sdk5Only" in spec && protocol !== "gattlib-5") ||
    ("docsOnly" in spec && protocol !== "docs-1.15")
  )
    throw new MovisensError("unsupported");
  return spec;
}
const widths: Record<string, number> = {
  u8: 1,
  i8: 1,
  bool: 1,
  u16: 2,
  i16: 2,
  u32: 4,
  i32: 4,
  f32: 4,
  i64: 8,
};
export function movisensBytes(input: Uint8Array | DataView, max = 65536) {
  if (
    !(input instanceof Uint8Array || input instanceof DataView) ||
    !(input.buffer instanceof ArrayBuffer) ||
    input.byteLength > max
  )
    throw new MovisensError("capacity");
  return new Uint8Array(
    input.buffer,
    input.byteOffset,
    input.byteLength,
  ).slice();
}
/** Exact selected wire profile;SDK5 light packets carry a counter absent from older documentation. No length-based version inference. */
export function decodeMovisens<K extends MovisensKey>(
  key: K,
  input: Uint8Array | DataView,
  protocol: MovisensProtocol,
): MovisensDecoded<K> {
  const spec = movisensSpec(key, protocol),
    raw = movisensBytes(input),
    view = new DataView(raw.buffer),
    buffered = "periodSeconds" in spec,
    opaque = spec.fields[0].wire === "bytes",
    counter =
      protocol === "gattlib-5" && (key === "light" || key === "lightRgb");
  let offset = buffered ? 5 : counter ? 2 : 0;
  if (raw.length < offset) throw new MovisensError("format");
  const count = buffered ? view.getUint8(4) : 1,
    width = spec.fields.reduce((n, f) => n + (widths[f.wire] ?? 0), 0);
  if (!opaque && raw.length !== offset + count * width)
    throw new MovisensError("format");
  const timestamp0Seconds = buffered ? view.getUint32(0, true) : undefined,
    periodSeconds = buffered ? spec.periodSeconds : undefined,
    samples: {
      timeMs: number | null;
      native: Record<string, number | bigint | Uint8Array>;
      data: Record<string, number | boolean | bigint | Uint8Array>;
    }[] = [];
  for (let i = 0; i < count; i++) {
    const native: Record<string, number | bigint | Uint8Array> = {},
      data: Record<string, number | boolean | bigint | Uint8Array> = {};
    for (const f of spec.fields) {
      let value: number | bigint | Uint8Array;
      switch (f.wire) {
        case "u8":
        case "bool":
          value = view.getUint8(offset);
          break;
        case "i8":
          value = view.getInt8(offset);
          break;
        case "u16":
          value = view.getUint16(offset, true);
          break;
        case "i16":
          value = view.getInt16(offset, true);
          break;
        case "u32":
          value = view.getUint32(offset, true);
          break;
        case "i32":
          value = view.getInt32(offset, true);
          break;
        case "f32":
          value = view.getFloat32(offset, true);
          break;
        case "i64":
          value = view.getBigInt64(offset, true);
          break;
        case "bytes":
          value = raw.slice();
          break;
        default:
          throw new MovisensError("unsupported");
      }
      offset += widths[f.wire] ?? raw.length;
      native[f.name] = value;
      data[f.name] =
        f.wire === "bool"
          ? value !== 0
          : typeof value === "number"
            ? value * f.scale
            : value;
    }
    samples.push({
      timeMs:
        timestamp0Seconds === undefined
          ? null
          : (timestamp0Seconds + i * periodSeconds!) * 1000,
      native,
      data,
    });
  }
  return {
    key,
    protocol,
    raw,
    ...(counter ? { packetCounter: view.getUint16(0, true) } : {}),
    ...(buffered ? { timestamp0Seconds, periodSeconds } : {}),
    samples,
  } as unknown as MovisensDecoded<K>;
}
/** Native write fields. No timezone abbreviation guessing,PAKE/sealing or hidden command-result correlation. */
export function encodeMovisens<K extends MovisensWritableKey>(
  key: K,
  values: MovisensValues<K>,
  protocol: MovisensProtocol,
): Uint8Array {
  const spec = movisensSpec(key, protocol);
  if (!(spec.permissions as readonly string[]).includes("write"))
    throw new MovisensError("unsupported");
  if (
    !values ||
    typeof values !== "object" ||
    Array.isArray(values) ||
    Object.keys(values).some((k) => !spec.fields.some((f) => f.name === k))
  )
    throw new MovisensError("input");
  if (spec.fields[0].wire === "bytes") {
    const bytes = (values as { bytes: Uint8Array }).bytes;
    return movisensBytes(bytes, 512);
  }
  const out = new Uint8Array(
      spec.fields.reduce((n, f) => n + widths[f.wire], 0),
    ),
    v = new DataView(out.buffer);
  let p = 0;
  for (const f of spec.fields) {
    const value = (values as Record<string, unknown>)[f.name];
    if (f.wire === "bool") {
      if (typeof value !== "boolean") throw new MovisensError("input");
      v.setUint8(p, value ? 1 : 0);
    } else if (f.wire === "i64") {
      if (
        typeof value !== "bigint" ||
        value < -(1n << 63n) ||
        value >= 1n << 63n
      )
        throw new MovisensError("input");
      v.setBigInt64(p, value, true);
    } else if (f.wire === "f32") {
      if (
        typeof value !== "number" ||
        !Number.isFinite(value) ||
        Math.abs(value) > 3.4028234663852886e38
      )
        throw new MovisensError("input");
      v.setFloat32(p, value, true);
    } else {
      const n = value as number;
      switch (f.wire) {
        case "u8":
          movisensInteger(n, 0, 255);
          if (key === "stopMeasurement" && n !== 0)
            throw new MovisensError("input");
          v.setUint8(p, n);
          break;
        case "u16":
          movisensInteger(n, 0, 65535);
          v.setUint16(p, n, true);
          break;
        case "u32":
          movisensInteger(n);
          v.setUint32(p, n, true);
          break;
        case "i32":
          movisensInteger(n, -2147483648, 2147483647);
          v.setInt32(p, n, true);
          break;
        default:
          throw new MovisensError("unsupported");
      }
    }
    p += widths[f.wire];
  }
  return out;
}
