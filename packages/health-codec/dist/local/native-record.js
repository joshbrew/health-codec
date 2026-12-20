// src/files/binary.ts
var HealthImportError = class extends Error {
  constructor(code, offset = 0) {
    super(`Health file import failed: ${code} at ${offset}`);
    this.code = code;
    this.offset = offset;
    this.name = "HealthImportError";
  }
  code;
  offset;
};
function utf8Length(text) {
  let length = 0;
  for (const c of text) {
    const n = c.codePointAt(0);
    if (n >= 55296 && n <= 57343) throw new HealthImportError("format");
    length += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
  }
  return length;
}

// src/local/native-record.ts
var typed = Object.getPrototypeOf(Uint8Array.prototype);
var get = (key) => Object.getOwnPropertyDescriptor(typed, key).get;
var lengthOf = get("length");
var bufferOf = get("buffer");
var bytesOf = get("byteLength");
var constructors = [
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
  BigUint64Array
];
var arrays = new Map(
  constructors.map((Type) => [Type.prototype, Type])
);
function snapshotNativeRecord(input, limits, fail) {
  const { maxBytes, maxValues, maxDepth, maxArray } = limits;
  let bytes = 0, values = 0;
  const active = /* @__PURE__ */ new Set();
  const charge = (n) => {
    bytes += n;
    if (bytes > maxBytes) fail("capacity");
  };
  const textBytes = (s) => {
    try {
      return utf8Length(s);
    } catch {
      return fail("format");
    }
  };
  function copy(v, depth) {
    if (++values > maxValues || depth > maxDepth) return fail("capacity");
    if (v === null || v === void 0 || typeof v === "boolean" || typeof v === "number") {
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
    const proto = Object.getPrototypeOf(v), Type = arrays.get(proto);
    if (Type && ArrayBuffer.isView(v)) {
      const buffer = bufferOf.call(v), length = lengthOf.call(v);
      if (!(buffer instanceof ArrayBuffer)) return fail("format");
      if (length > maxArray || values + length > maxValues)
        return fail("capacity");
      values += length;
      charge(32 + bytesOf.call(v));
      const out2 = new Type(length);
      new Uint8Array(out2.buffer).set(
        new Uint8Array(
          buffer,
          Object.getOwnPropertyDescriptor(typed, "byteOffset").get.call(v),
          bytesOf.call(v)
        )
      );
      if (Reflect.ownKeys(v).some(
        (k) => typeof k !== "string" || !/^(0|[1-9][0-9]*)$/.test(k)
      ))
        return fail("format");
      return out2;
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
    const out = array ? [] : /* @__PURE__ */ Object.create(null);
    for (const k of keys) {
      if (array && k === "length") continue;
      if (typeof k !== "string" || ["__proto__", "prototype", "constructor"].includes(k))
        return fail("format");
      if (array && !/^(0|[1-9][0-9]*)$/.test(k)) return fail("format");
      const d = Object.getOwnPropertyDescriptor(v, k);
      if (!d.enumerable || !("value" in d)) return fail("format");
      charge(16 + textBytes(k));
      out[k] = copy(d.value, depth + 1);
    }
    active.delete(v);
    return Object.freeze(out);
  }
  return { value: copy(input, 0), bytes, values };
}
export {
  snapshotNativeRecord
};
