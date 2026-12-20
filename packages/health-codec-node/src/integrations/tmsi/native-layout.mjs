import { readFileSync } from "node:fs";
import { nativeObject, nativeList, nativeInteger } from "./native-requests.mjs";
const schemas = new Map(),
  primitive = {
    u8: [1, 1, "getUint8"],
    i8: [1, 1, "getInt8"],
    char: [1, 1, "getUint8"],
    u16: [2, 2, "getUint16"],
    i16: [2, 2, "getInt16"],
    u32: [4, 4, "getUint32"],
    i32: [4, 4, "getInt32"],
    f32: [4, 4, "getFloat32"],
    f64: [8, 8, "getFloat64"],
  };
/** Lazy package-local declaration facts, never vendor code or a user-selected schema. */
export function nativeDeclarations(url) {
  let value = schemas.get(url.href);
  if (value) return value;
  const schema = JSON.parse(readFileSync(url, "utf8")),
    layouts = new Map(),
    active = new Set();
  const layout = (kind) => {
    if (Array.isArray(kind)) {
      const item = layout(kind[0]);
      return {
        size: item.size * kind[1],
        alignment: item.alignment,
        item,
        count: kind[1],
      };
    }
    if (Object.hasOwn(primitive, kind)) {
      const [size, alignment, getter] = primitive[kind];
      return { size, alignment, getter };
    }
    if (layouts.has(kind)) return layouts.get(kind);
    if (active.has(kind) || !Object.hasOwn(schema.structures, kind))
      throw Error("Invalid native declaration");
    active.add(kind);
    const spec = schema.structures[kind];
    let size = 0,
      alignment = 1;
    const fields = [];
    for (const [name, type] of spec.fields) {
      const item = layout(type),
        a = Math.min(spec.pack, item.alignment);
      size = Math.ceil(size / a) * a;
      fields.push({ name, offset: size, kind: type, item });
      size += item.size;
      alignment = Math.max(alignment, a);
    }
    size = Math.ceil(size / alignment) * alignment;
    const result = { size, alignment, fields };
    active.delete(kind);
    layouts.set(kind, result);
    return result;
  };
  for (const name of Object.keys(schema.structures)) layout(name);
  value = { schema, layouts };
  schemas.set(url.href, value);
  return value;
}
/** Exact declaration names/sizes and selected export set; not proof of an installed binary's ABI. */
export function assertNativeRuntimeTables(value, url, count, E) {
  try {
    const { schema, layouts } = nativeDeclarations(url),
      base = Object.keys(schema.functions),
      extra = Object.keys(schema.controlFunctions ?? {});
    let expected = base;
    if (count === base.length + extra.length) expected = [...base, ...extra];
    else if (
      count === base.length + 1 &&
      Object.hasOwn(schema.controlFunctions ?? {}, "TMSiPairDevice")
    )
      expected = [...base, "TMSiPairDevice"];
    else if (count !== base.length) throw new E("backend-version");
    const names = nativeList(
      value.symbols,
      expected.length,
      expected.length,
      E,
    );
    if (
      new Set(names).size !== names.length ||
      names.some((n) => !expected.includes(n))
    )
      throw new E("backend-version");
    const sizes = nativeObject(value.structSizes, [...layouts.keys()], E);
    if (Object.keys(sizes).length !== layouts.size)
      throw new E("backend-version");
    for (const [name, item] of layouts)
      if (sizes[name] !== item.size) throw new E("backend-version");
  } catch {
    throw new E("backend-version");
  }
}
/** Decode bounded original C directory rows inside the existing canonical typed-byte wire. */
export function unpackNativeRecordings(value, url, kind, capacity, E) {
  const { layouts } = nativeDeclarations(url),
    item = layouts.get(kind),
    v = nativeObject(
      value,
      ["packedRecordings", "recordingCount", "capacity", "atCapacity"],
      E,
    );
  nativeInteger(v.recordingCount, 0, capacity, E);
  if (
    v.capacity !== capacity ||
    v.atCapacity !== (v.recordingCount === capacity)
  )
    throw new E("format");
  const raw = v.packedRecordings;
  if (
    !item ||
    !ArrayBuffer.isView(raw) ||
    Object.getPrototypeOf(raw) !== Uint8Array.prototype ||
    !(raw.buffer instanceof ArrayBuffer) ||
    raw.length !== v.recordingCount * item.size ||
    raw.buffer.byteLength > 2000 * item.size
  )
    throw new E("format");
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const decode = (spec, at) => {
    if (spec.fields) {
      const out = {};
      for (const field of spec.fields)
        out[field.name] = decode(field.item, at + field.offset);
      return out;
    }
    if (spec.count !== undefined) {
      if (spec.item.size !== 1) throw new E("format");
      return new Uint8Array(raw.subarray(at, at + spec.size));
    }
    return view[spec.getter](at, true);
  };
  return {
    recordings: Array.from({ length: v.recordingCount }, (_, i) =>
      decode(item, i * item.size),
    ),
    capacity,
    atCapacity: v.atCapacity,
  };
}
