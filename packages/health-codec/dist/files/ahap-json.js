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

// src/integrations/apple-haptics/json.ts
function stringifyAppleJson(document, bounds, error) {
  const fail = (code) => {
    throw error(code);
  };
  const active = /* @__PURE__ */ new WeakSet();
  let count = 0, bytes = 0;
  const charge = (n = 1) => {
    if ((count += n) > bounds.maxValues) fail("capacity");
  };
  const chunk = (s) => {
    let size;
    try {
      size = utf8Length(s);
    } catch {
      return fail("input");
    }
    if ((bytes += size) > bounds.maxBytes) fail("capacity");
    return s;
  };
  const encode = (v, depth) => {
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
      if (!Number.isFinite(v) || Number.isInteger(v) && !Number.isSafeInteger(v))
        return fail("input");
      return chunk(Object.is(v, -0) ? "-0" : String(v));
    }
    if (!v || typeof v !== "object" || active.has(v)) return fail("input");
    const array = Array.isArray(v), proto = Object.getPrototypeOf(v);
    if (!array && proto !== Object.prototype && proto !== null)
      return fail("input");
    active.add(v);
    const own = Reflect.ownKeys(v), parts = [];
    if (own.length > bounds.maxValues - count + 1) return fail("capacity");
    const length = array ? Object.getOwnPropertyDescriptor(v, "length").value : 0;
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
        const d = Object.getOwnPropertyDescriptor(v, key);
        if (!d.enumerable || !("value" in d)) return fail("input");
        charge();
        if (parts.length) chunk(",");
        if (key.length > bounds.maxBytes) return fail("capacity");
        parts.push(
          chunk(JSON.stringify(key)) + chunk(":") + encode(d.value, depth + 1)
        );
      }
    chunk(array ? "]" : "}");
    active.delete(v);
    return (array ? "[" : "{") + parts.join(",") + (array ? "]" : "}");
  };
  return encode(document, 0);
}
export {
  stringifyAppleJson
};
