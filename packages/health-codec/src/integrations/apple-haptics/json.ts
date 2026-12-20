import { utf8Length } from "../../files/binary.js";
/** Internal own-data JSON writer shared by AHAP and native requests;not a new wire format. */
export function stringifyAppleJson(
  document: unknown,
  bounds: {
    readonly maxBytes: number;
    readonly maxValues: number;
    readonly maxDepth: number;
  },
  error: (code: "input" | "capacity") => Error,
): string {
  const fail = (code: "input" | "capacity"): never => {
    throw error(code);
  };
  const active = new WeakSet<object>();
  let count = 0,
    bytes = 0;
  const charge = (n = 1) => {
    if ((count += n) > bounds.maxValues) fail("capacity");
  };
  const chunk = (s: string) => {
    let size: number;
    try {
      size = utf8Length(s);
    } catch {
      return fail("input");
    }
    if ((bytes += size) > bounds.maxBytes) fail("capacity");
    return s;
  };
  const encode = (v: unknown, depth: number): string => {
    if (depth > bounds.maxDepth) return fail("capacity");
    charge();
    if (v === null || typeof v === "boolean") return chunk(String(v));
    if (typeof v === "string") {
      if (v.length > bounds.maxBytes) return fail("capacity");
      try {
        utf8Length(v);
      } catch {
        return fail("input");
      }
      return chunk(JSON.stringify(v));
    }
    if (typeof v === "number") {
      if (
        !Number.isFinite(v) ||
        (Number.isInteger(v) && !Number.isSafeInteger(v))
      )
        return fail("input");
      return chunk(Object.is(v, -0) ? "-0" : String(v));
    }
    if (!v || typeof v !== "object" || active.has(v)) return fail("input");
    const array = Array.isArray(v),
      proto = Object.getPrototypeOf(v);
    if (!array && proto !== Object.prototype && proto !== null)
      return fail("input");
    active.add(v);
    const own = Reflect.ownKeys(v),
      parts: string[] = [];
    if (own.length > bounds.maxValues - count + 1) return fail("capacity");
    const length = array
      ? (Object.getOwnPropertyDescriptor(v, "length")!.value as number)
      : 0;
    chunk(array ? "[" : "{");
    if (array) {
      if (own.length !== length + 1) return fail("input");
      for (let i = 0; i < length; i++) {
        const d = Object.getOwnPropertyDescriptor(v, String(i));
        if (!d || !d.enumerable || !("value" in d)) return fail("input");
        if (i) chunk(",");
        parts.push(encode(d.value, depth + 1));
      }
    } else
      for (const key of own) {
        if (typeof key !== "string") return fail("input");
        const d = Object.getOwnPropertyDescriptor(v, key)!;
        if (!d.enumerable || !("value" in d)) return fail("input");
        charge();
        if (parts.length) chunk(",");
        if (key.length > bounds.maxBytes) return fail("capacity");
        parts.push(
          chunk(JSON.stringify(key)) + chunk(":") + encode(d.value, depth + 1),
        );
      }
    chunk(array ? "]" : "}");
    active.delete(v);
    return (array ? "[" : "{") + parts.join(",") + (array ? "]" : "}");
  };
  return encode(document, 0);
}
