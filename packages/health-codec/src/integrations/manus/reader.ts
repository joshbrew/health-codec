import { parseBoundedJson } from "../../files/json.js";
import { utf8Length } from "../../files/binary.js";
import { hapticsFields } from "../../local/haptics-request.js";
import { manusEnums } from "./constants.js";
import { manusStructSchema } from "./schema.js";
import type { ManusField } from "./schema.js";
import type {
  ManusSdkTypes,
  ManusStructName,
  ManusFingerPowers,
} from "./types.js";

export class ManusDataError extends Error {
  constructor(readonly code: "input" | "format" | "capacity") {
    super(`MANUS data: ${code}`);
    this.name = "ManusDataError";
  }
}
/** Bounds for one named-field DTO. This is not an SDK socket/ABI decoder or a background acquisition job. */
export interface ManusDecodeOptions {
  /** Default4MiB,max16MiB. Input bytes/text and logical retained payload are bounded independently. */ readonly maxBytes?: number;
  /** Default100000,max1000000;includes unknown metadata and inactive native padding. */ readonly maxValues?: number;
  /** Default32,max64. */ readonly maxDepth?: number;
}
export interface ManusStructRecord<K extends ManusStructName> {
  readonly type: K;
  /** Native names and units. Counted arrays are active prefixes;uint64 fields are bigint. */ readonly data: ManusSdkTypes[K];
  /** Owned copy of the input tree,including unknown fields and unused native array slots.
   * Byte input also retains owned bytes and exact UTF-8 text. Mutable typed arrays are copied,not frozen.
   */
  readonly raw: {
    readonly value: unknown;
    readonly text?: string;
    readonly bytes?: Uint8Array;
  };
}
const error = (code: "input" | "format" | "capacity"): never => {
  throw new ManusDataError(code);
};
const u64max = 18446744073709551615n;
const intBounds: Readonly<Record<string, readonly [number, number]>> = {
  uint8_t: [0, 255],
  uint16_t: [0, 65535],
  uint32_t: [0, 4294967295],
  int32_t: [-2147483648, 2147483647],
  int: [-2147483648, 2147483647],
};
const arrays = [
  Uint8Array,
  Uint8ClampedArray,
  Int8Array,
  Uint16Array,
  Int16Array,
  Uint32Array,
  Int32Array,
  Float32Array,
  Float64Array,
  BigUint64Array,
  BigInt64Array,
] as const;
type NumericArray = InstanceType<(typeof arrays)[number]>;
const arrayTypes = new Map<object, (typeof arrays)[number]>(
  arrays.map((c) => [c.prototype, c]),
);
const numericArray = (value: unknown): value is NumericArray =>
  ArrayBuffer.isView(value) && arrayTypes.has(Object.getPrototypeOf(value));
const typedPrototype = Object.getPrototypeOf(Uint8Array.prototype);
const typedLength = Object.getOwnPropertyDescriptor(
  typedPrototype,
  "length",
)!.get!;
const typedBuffer = Object.getOwnPropertyDescriptor(
  typedPrototype,
  "buffer",
)!.get!;
const typedOffset = Object.getOwnPropertyDescriptor(
  typedPrototype,
  "byteOffset",
)!.get!;
const typedBytes = Object.getOwnPropertyDescriptor(
  typedPrototype,
  "byteLength",
)!.get!;
function bytes(text: string) {
  try {
    return utf8Length(text);
  } catch {
    return error("format");
  }
}
function bounds(input: ManusDecodeOptions) {
  const o = hapticsFields(
    input,
    ["maxBytes", "maxValues", "maxDepth"],
    () => new ManusDataError("input"),
  );
  const integer = (k: string, fallback: number, max: number) => {
    const n = o[k] === undefined ? fallback : o[k];
    if (!Number.isSafeInteger(n) || (n as number) < 1 || (n as number) > max)
      return error("input");
    return n as number;
  };
  return {
    maxBytes: integer("maxBytes", 4194304, 16777216),
    maxValues: integer("maxValues", 100000, 1000000),
    maxDepth: integer("maxDepth", 32, 64),
  };
}

/** Decode a caller-provided SDK named-field snapshot or its lossless JSON representation.
 * No discovery,SDK initialization,network,license acquisition or haptic write occurs.
 * Do not reinterpret binary SDK memory as JSON or fabricate Unix timestamps from native time.
 */
export function decodeManusStruct<K extends ManusStructName>(
  type: K,
  input: unknown,
  options: ManusDecodeOptions = {},
): ManusStructRecord<K> {
  if (typeof type !== "string" || !Object.hasOwn(manusStructSchema, type))
    return error("input");
  const snapshot = snapshotManusInput(input, options);
  return Object.freeze({
    type,
    data: projectManusStruct(type, snapshot.value),
    raw: Object.freeze({
      value: snapshot.value,
      ...(snapshot.text === undefined ? {} : { text: snapshot.text }),
      ...(snapshot.bytes ? { bytes: snapshot.bytes } : {}),
    }),
  });
}

/** Internal bounded own-data snapshot shared by the SDK and native-envelope readers. */
export function snapshotManusInput(
  input: unknown,
  options: ManusDecodeOptions = {},
) {
  const limit = bounds(options);
  let text: string | undefined,
    rawBytes: Uint8Array | undefined,
    value = input;
  if (input instanceof Uint8Array) {
    const length = typedBytes.call(input),
      buffer = typedBuffer.call(input);
    if (length > limit.maxBytes) return error("capacity");
    if (
      typeof SharedArrayBuffer !== "undefined" &&
      buffer instanceof SharedArrayBuffer
    )
      return error("input");
    rawBytes = new Uint8Array(
      new Uint8Array(buffer, typedOffset.call(input), length),
    );
    try {
      text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        rawBytes,
      );
    } catch {
      return error("format");
    }
  } else if (typeof input === "string") text = input;
  if (text !== undefined) {
    if (bytes(text) > limit.maxBytes) return error("capacity");
    value = parseBoundedJson(
      text,
      limit.maxValues,
      limit.maxDepth,
      (code) => new ManusDataError(code),
      { unsafeIntegers: "bigint" },
    );
  }
  let values = 0,
    retainedBytes = 0;
  const active = new Set<object>();
  function charge(count = 1, size = 8) {
    values += count;
    retainedBytes += size;
    if (values > limit.maxValues || retainedBytes > limit.maxBytes)
      error("capacity");
  }
  function copy(v: unknown, depth: number): unknown {
    if (depth > limit.maxDepth) return error("capacity");
    charge();
    if (v === null || typeof v === "boolean" || typeof v === "number") return v;
    if (typeof v === "bigint") {
      if (v < -9223372036854775808n || v > u64max) return error("format");
      return v;
    }
    if (typeof v === "string") {
      charge(0, bytes(v));
      return v;
    }
    if (!v || typeof v !== "object" || active.has(v)) return error("format");
    if (numericArray(v)) {
      const length = typedLength.call(v),
        buffer = typedBuffer.call(v);
      if (
        typeof SharedArrayBuffer !== "undefined" &&
        buffer instanceof SharedArrayBuffer
      )
        return error("input");
      charge(length, typedBytes.call(v));
      if (Reflect.ownKeys(v).length !== length) return error("format");
      const C = arrayTypes.get(Object.getPrototypeOf(v))!;
      // Standard constructors only;never execute an input object's constructor or iterator.
      return new (
        C as new (input: ArrayLike<number> | ArrayLike<bigint>) => NumericArray
      )(v);
    }
    const array = Array.isArray(v);
    if (!array && ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
      return error("format");
    const keys = Reflect.ownKeys(v);
    if (keys.length > limit.maxValues - values + (array ? 1 : 0))
      return error("capacity");
    active.add(v);
    let result: unknown;
    if (array) {
      if (keys.length !== v.length + 1) return error("format");
      const a: unknown[] = [];
      for (let i = 0; i < v.length; i++) {
        const d = Object.getOwnPropertyDescriptor(v, String(i));
        if (!d?.enumerable || !("value" in d)) return error("format");
        a.push(copy(d.value, depth + 1));
      }
      result = Object.freeze(a);
    } else {
      const o: Record<string, unknown> = Object.create(null);
      for (const k of keys) {
        const d = Object.getOwnPropertyDescriptor(v, k)!;
        if (typeof k !== "string" || !d.enumerable || !("value" in d))
          return error("format");
        charge(0, bytes(k));
        o[k] = copy(d.value, depth + 1);
      }
      result = Object.freeze(o);
    }
    active.delete(v);
    return result;
  }
  const raw = copy(value, 0);
  return Object.freeze({
    value: raw,
    logicalBytes: retainedBytes,
    ...(text === undefined ? {} : { text }),
    ...(rawBytes ? { bytes: rawBytes } : {}),
  });
}

/** Internal projection of a bounded,owned snapshot;does not copy the input a second time. */
export function projectManusStruct<K extends ManusStructName>(
  type: K,
  raw: unknown,
): ManusSdkTypes[K] {
  if (typeof type !== "string" || !Object.hasOwn(manusStructSchema, type))
    return error("input");
  function number(v: unknown, lo: number, hi: number) {
    if (typeof v !== "number" || !Number.isInteger(v) || v < lo || v > hi)
      return error("format");
    return v;
  }
  function field(
    f: ManusField,
    v: unknown,
    record: Record<string, unknown>,
  ): unknown {
    if (f.capacity !== undefined) {
      if (f.type === "char") {
        if (typeof v !== "string" || v.includes("\0") || bytes(v) >= f.capacity)
          return error("format");
        return v;
      }
      if (!Array.isArray(v) && !numericArray(v)) return error("format");
      const count = f.count
        ? number(record[f.count], 0, f.capacity)
        : f.capacity;
      if (v.length !== count && v.length !== f.capacity) return error("format");
      const element = { name: f.name, type: f.type },
        result: unknown[] = [];
      for (let i = 0; i < count; i++) result.push(field(element, v[i], record));
      return Object.freeze(result);
    }
    if (f.type === "uint64_t") {
      if (typeof v === "number") {
        if (!Number.isSafeInteger(v) || v < 0) return error("format");
        v = BigInt(v);
      }
      if (typeof v !== "bigint" || v < 0n || v > u64max) return error("format");
      return v;
    }
    if (f.type === "bool") {
      if (typeof v !== "boolean") return error("format");
      return v;
    }
    if (f.type === "float" || f.type === "double") {
      // Lossless JSON integer lexemes retain bigint in raw;SDK float fields use IEEE754 numbers.
      if (typeof v === "bigint") return Number(v);
      if (typeof v !== "number") return error("format");
      return v;
    }
    if (Object.hasOwn(intBounds, f.type))
      return number(v, ...intBounds[f.type]);
    if (Object.hasOwn(manusEnums, f.type))
      return number(v, -2147483648, 2147483647);
    return struct(f.type, v);
  }
  function struct(name: string, v: unknown): unknown {
    if (!v || typeof v !== "object" || Array.isArray(v) || numericArray(v))
      return error("format");
    const r = v as Record<string, unknown>,
      out: Record<string, unknown> = Object.assign(Object.create(null), r);
    for (const f of manusStructSchema[name]) {
      if (!Object.hasOwn(r, f.name)) return error("format");
      out[f.name] = field(f, r[f.name], r);
    }
    return Object.freeze(out);
  }
  return struct(type, raw) as ManusSdkTypes[K];
}

/** Pure five-finger power validation in SDK order:thumb,index,middle,ring,pinky.
 * Range0..1,zero stops that finger. Does not send commands,hold a lease or set a native duration.
 */
export function manusFingerPowers(input: unknown): ManusFingerPowers {
  if (
    !Array.isArray(input) &&
    !(input instanceof Float32Array) &&
    !(input instanceof Float64Array)
  )
    return error("input");
  const array = Array.isArray(input),
    length = array ? input.length : typedLength.call(input);
  if (length !== 5 || Reflect.ownKeys(input).length !== (array ? 6 : 5))
    return error("input");
  if (
    !array &&
    typeof SharedArrayBuffer !== "undefined" &&
    typedBuffer.call(input) instanceof SharedArrayBuffer
  )
    return error("input");
  const result: number[] = [];
  for (let i = 0; i < 5; i++) {
    const d = Object.getOwnPropertyDescriptor(input, String(i));
    if (!d?.enumerable || !("value" in d)) return error("input");
    const n = d.value;
    if (typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > 1)
      return error("input");
    result.push(n);
  }
  return Object.freeze(result) as unknown as ManusFingerPowers;
}
