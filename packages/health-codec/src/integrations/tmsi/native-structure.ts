import { TmsiSdkError as E } from "./sdk/types.js";
import { sdkInteger, sdkObject } from "./sdk/snapshot.js";
type Scalar =
  "u16" | "u32" | "i16" | "i32" | "i8" | "u8" | "f32" | "f64" | "char";
type Fields = readonly (readonly [
  string,
  string | readonly [Scalar, number],
])[];
type Structures = Readonly<Record<string, { readonly fields: Fields }>>;
const numeric = {
  u16: [0, 65535],
  u32: [0, 4294967295],
  i16: [-32768, 32767],
  i32: [-2147483648, 2147483647],
  i8: [-128, 127],
  u8: [0, 255],
} as const;
const typedProto = Object.getPrototypeOf(Uint8Array.prototype),
  bufferGetter = Object.getOwnPropertyDescriptor(typedProto, "buffer")!.get!,
  lengthGetter = Object.getOwnPropertyDescriptor(typedProto, "length")!.get!,
  bufferBytes = Object.getOwnPropertyDescriptor(
    ArrayBuffer.prototype,
    "byteLength",
  )!.get!;
export function nativeArray(
  value: unknown,
  prototype: object,
  length: number,
  maximum: number,
) {
  if (!ArrayBuffer.isView(value) || Object.getPrototypeOf(value) !== prototype)
    throw new E("format");
  const buffer = bufferGetter.call(value);
  if (!(buffer instanceof ArrayBuffer) || lengthGetter.call(value) !== length)
    throw new E("format");
  if (bufferBytes.call(buffer) > maximum) throw new E("capacity");
  return value;
}
/** Reviewed declaration tables own field widths;models retain their separate packed layouts. */
export function nativeStructure(
  value: unknown,
  fields: Fields,
  structures: Structures = {},
  depth = 0,
): Record<string, unknown> {
  if (depth > 8) throw new E("capacity");
  const o = sdkObject(
      value,
      fields.map((f) => f[0]),
    ),
    out: Record<string, unknown> = {};
  for (const [key, kind] of fields) {
    if (Array.isArray(kind)) {
      nativeArray(o[key], Uint8Array.prototype, kind[1], 1048576);
      const b = new Uint8Array(kind[1]);
      Uint8Array.prototype.set.call(b, o[key] as Uint8Array);
      out[key] = b;
    } else if (kind === "f32" || kind === "f64") {
      const n = o[key];
      if (
        typeof n !== "number" ||
        (kind === "f32" && !Number.isNaN(n) && !Object.is(Math.fround(n), n))
      )
        throw new E("format");
      out[key] = n;
    } else if (typeof kind === "string" && Object.hasOwn(structures, kind)) {
      out[key] = nativeStructure(
        o[key],
        structures[kind].fields,
        structures,
        depth + 1,
      );
    } else {
      const bounds = numeric[kind as keyof typeof numeric];
      if (!bounds) throw new E("format");
      out[key] = sdkInteger(o[key], bounds[0], bounds[1]);
    }
  }
  return out;
}
const decoder = new TextDecoder("windows-1252", { fatal: true });
export function nativeText(bytes: Uint8Array) {
  const end = bytes.indexOf(0);
  try {
    return decoder.decode(end < 0 ? bytes : bytes.subarray(0, end));
  } catch {
    return null;
  }
}
