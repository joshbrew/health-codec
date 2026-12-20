export function nativeSample(name, schemas, enums, depth = 0) {
  const data = {};
  for (const [key, s] of Object.entries(schemas[name].fields)) {
    const t = s.type;
    let value;
    if (t === "string") value = "α fixture";
    else if (t === "bytes") value = Uint8Array.of(0, 255, 128);
    else if (t === "bool") value = true;
    else if (t === "float") value = 1.25;
    else if (t === "uint64") value = 18446744073709551615n;
    else if (t === "int32" || t === "sint32") value = -123;
    else if (t === "uint32" || t === "fixed32") value = 2309737967;
    else if (enums[t]) value = 12345;
    else if (depth < 8) value = nativeSample(t, schemas, enums, depth + 1);
    else continue;
    data[key] = s.repeated ? [value, value] : value;
  }
  return data;
}
export function nativePlain(value) {
  if (value instanceof Uint8Array) return { bytes: Array.from(value) };
  if (typeof value === "bigint") return { bigint: String(value) };
  if (Array.isArray(value)) return value.map(nativePlain);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([k, v]) => [k, nativePlain(v)]),
    );
  return value;
}
export const nativeEqual = (a, b) =>
  JSON.stringify(nativePlain(a)) === JSON.stringify(nativePlain(b));
