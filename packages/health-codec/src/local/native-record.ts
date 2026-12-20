import { utf8Length } from '../files/binary.js';
/** Shared internal owned-data boundary. Each integration validates its own limits/schema and supplies its diagnostic error factory. */
export interface NativeRecordLimits { readonly maxBytes:number;readonly maxValues:number;readonly maxDepth:number;readonly maxArray:number; }
const typed = Object.getPrototypeOf(Uint8Array.prototype),
  get = (key: string) => Object.getOwnPropertyDescriptor(typed, key)!.get!;
const lengthOf = get("length"),
  bufferOf = get("buffer"),
  bytesOf = get("byteLength");
const constructors = [
  Int8Array,
  Uint8Array,
  Uint8ClampedArray,
  Int16Array,
  Uint16Array,
  Int32Array,
  Uint32Array,
  Float32Array,
  Float64Array,
  BigInt64Array,
  BigUint64Array,
] as const;
const arrays = new Map<object, (typeof constructors)[number]>(
  constructors.map((Type) => [Type.prototype, Type]),
);
export function snapshotNativeRecord(input:unknown,limits:NativeRecordLimits,fail:(code:'format'|'capacity')=>never){
  const {maxBytes,maxValues,maxDepth,maxArray}=limits;
  let bytes = 0,
    values = 0;
  const active = new Set<object>();
  const charge = (n: number) => {
    bytes += n;
    if (bytes > maxBytes) fail("capacity");
  };
  const textBytes = (s: string) => {
    try {
      return utf8Length(s);
    } catch {
      return fail("format");
    }
  };
  function copy(v: unknown, depth: number): unknown {
    if (++values > maxValues || depth > maxDepth) return fail("capacity");
    if (
      v === null ||
      v === undefined ||
      typeof v === "boolean" ||
      typeof v === "number"
    ) {
      charge(8);
      return v;
    }
    if (typeof v === "string") {
      charge(16 + textBytes(v));
      return v;
    }
    if (typeof v === "bigint") {
      const s = String(v);
      charge(16 + s.length);
      return v;
    }
    if (typeof v !== "object" || active.has(v)) return fail("format");
    const proto = Object.getPrototypeOf(v),
      Type = arrays.get(proto);
    if (Type && ArrayBuffer.isView(v)) {
      const buffer = bufferOf.call(v),
        length = lengthOf.call(v);
      if (!(buffer instanceof ArrayBuffer)) return fail("format");
      if (length > maxArray || values + length > maxValues)
        return fail("capacity");
      values += length;
      charge(32 + bytesOf.call(v));
      // Typed-array intrinsics copy only this view;no overridden iterator/constructor is executed.
      const out = new Type(length) as Uint8Array;
      new Uint8Array(out.buffer).set(
        new Uint8Array(
          buffer,
          Object.getOwnPropertyDescriptor(typed, "byteOffset")!.get!.call(v),
          bytesOf.call(v),
        ),
      );
      if (
        Reflect.ownKeys(v).some(
          (k) => typeof k !== "string" || !/^(0|[1-9][0-9]*)$/.test(k),
        )
      )
        return fail("format");
      return out;
    }
    const array = Array.isArray(v);
    if (!array && proto !== Object.prototype && proto !== null)
      return fail("format");
    const keys = Reflect.ownKeys(v);
    if (array && v.length > maxArray) return fail("capacity");
    if (array && keys.length !== v.length + 1) return fail("format");
    if (keys.length > maxValues - values) return fail("capacity");
    charge(32);
    active.add(v);
    const out: Record<string, unknown> | unknown[] = array
      ? []
      : Object.create(null);
    for (const k of keys) {
      if (array && k === "length") continue;
      if (
        typeof k !== "string" ||
        ["__proto__", "prototype", "constructor"].includes(k)
      )
        return fail("format");
      if (array && !/^(0|[1-9][0-9]*)$/.test(k)) return fail("format");
      const d = Object.getOwnPropertyDescriptor(v, k)!;
      if (!d.enumerable || !("value" in d)) return fail("format");
      charge(16 + textBytes(k));
      (out as Record<string, unknown>)[k] = copy(d.value, depth + 1);
    }
    active.delete(v);
    return Object.freeze(out);
  }
  return { value: copy(input, 0), bytes, values };
}