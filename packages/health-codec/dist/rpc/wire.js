// src/rpc/wire.ts
var HealthWireError = class extends Error {
  constructor(code) {
    super(`Health wire: ${code}`);
    this.code = code;
    this.name = "HealthWireError";
  }
  code;
};
var constructors = {
  i8: Int8Array,
  u8: Uint8Array,
  u8c: Uint8ClampedArray,
  i16: Int16Array,
  u16: Uint16Array,
  i32: Int32Array,
  u32: Uint32Array,
  f32: Float32Array,
  f64: Float64Array,
  i64: BigInt64Array,
  u64: BigUint64Array
};
var littleEndian = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
var settings = (limits) => {
  const check = (n, min, max) => {
    if (!Number.isSafeInteger(n) || n < min || n > max) throw new HealthWireError("input");
    return n;
  };
  return {
    maxBytes: check(limits.maxBytes ?? 8 * 1024 ** 2, 1, 64 * 1024 ** 2),
    maxNodes: check(limits.maxNodes ?? 1e5, 1, 1e6),
    maxDepth: check(limits.maxDepth ?? 64, 1, 128)
  };
};
var candidateHostBuffer = globalThis.Buffer;
var hostBuffer = typeof candidateHostBuffer?.from === "function" ? candidateHostBuffer : void 0;
var nativeFromBase64 = Uint8Array.fromBase64;
var nativeToBase64 = Uint8Array.prototype.toBase64;
function base64(bytes) {
  if (nativeToBase64) return nativeToBase64.call(bytes);
  if (hostBuffer) return hostBuffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString("base64");
  const chunks = [];
  for (let i = 0; i < bytes.length; i += 32768)
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 32768)));
  return btoa(chunks.join(""));
}
function binary(text, max) {
  if (typeof text !== "string" || text.length > Math.ceil(max / 3) * 4 || text.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(text))
    throw new HealthWireError("format");
  if (nativeFromBase64 || hostBuffer) {
    const decoded2 = nativeFromBase64 ? nativeFromBase64.call(Uint8Array, text) : hostBuffer.from(text, "base64");
    if (decoded2.length > max) throw new HealthWireError("capacity");
    if (decoded2.byteOffset === 0 && decoded2.byteLength === decoded2.buffer.byteLength && decoded2.buffer instanceof ArrayBuffer)
      return new Uint8Array(decoded2.buffer);
    return new Uint8Array(decoded2);
  }
  const decoded = atob(text);
  if (decoded.length > max) throw new HealthWireError("capacity");
  const bytes = new Uint8Array(decoded.length);
  for (let i = 0; i < decoded.length; i++) bytes[i] = decoded.charCodeAt(i);
  return bytes;
}
function endian(bytes, width) {
  if (!littleEndian && width > 1)
    for (let i = 0; i < bytes.length; i += width)
      for (let j = 0; j < width / 2; j++) {
        const n = bytes[i + j];
        bytes[i + j] = bytes[i + width - 1 - j];
        bytes[i + width - 1 - j] = n;
      }
}
function encodeHealthWire(value, limits = {}) {
  const o = settings(limits), nodes = [], seen = /* @__PURE__ */ new WeakMap(), active = /* @__PURE__ */ new WeakSet();
  let budget = 0, atoms = 0;
  const spend = (n) => {
    budget += n;
    if (budget > o.maxBytes) throw new HealthWireError("capacity");
  };
  function encode(value2, depth) {
    if (depth > o.maxDepth || ++atoms > o.maxNodes * 8) throw new HealthWireError("capacity");
    if (value2 === null || typeof value2 === "boolean") return value2;
    if (typeof value2 === "string") {
      spend(value2.length);
      return value2;
    }
    if (typeof value2 === "number")
      return Object.is(value2, -0) ? { s: "number", v: "-0" } : Number.isFinite(value2) ? value2 : { s: "number", v: String(value2) };
    if (value2 === void 0) return { s: "undefined" };
    if (typeof value2 === "bigint") {
      const text = String(value2);
      if (text.length > 256) throw new HealthWireError("capacity");
      return { s: "bigint", v: text };
    }
    if (typeof value2 !== "object" || typeof SharedArrayBuffer !== "undefined" && value2 instanceof SharedArrayBuffer)
      throw new HealthWireError("unsupported");
    if (active.has(value2)) throw new HealthWireError("unsupported");
    const existing = seen.get(value2);
    if (existing !== void 0) return { r: existing };
    if (nodes.length >= o.maxNodes) throw new HealthWireError("capacity");
    const id = nodes.length;
    seen.set(value2, id);
    nodes.push(void 0);
    active.add(value2);
    let node;
    if (ArrayBuffer.isView(value2)) {
      if (typeof SharedArrayBuffer !== "undefined" && value2.buffer instanceof SharedArrayBuffer)
        throw new HealthWireError("unsupported");
      spend(value2.byteLength);
      const bytes2 = new Uint8Array(new Uint8Array(value2.buffer, value2.byteOffset, value2.byteLength));
      if (value2 instanceof DataView) node = { t: "view", v: base64(bytes2) };
      else {
        const format = Object.entries(constructors).find(([, Type]) => value2 instanceof Type)?.[0];
        if (!format) throw new HealthWireError("unsupported");
        endian(bytes2, value2.BYTES_PER_ELEMENT);
        node = { t: "typed", f: format, v: base64(bytes2) };
      }
    } else if (value2 instanceof ArrayBuffer) {
      spend(value2.byteLength);
      node = { t: "buffer", v: base64(new Uint8Array(value2)) };
    } else if (value2 instanceof Date)
      node = { t: "date", v: Number.isNaN(value2.getTime()) ? null : value2.getTime() };
    else if (Array.isArray(value2)) {
      if (value2.length > o.maxNodes * 8) throw new HealthWireError("capacity");
      node = {
        t: "array",
        v: Array.from({ length: value2.length }, (_, i) => {
          const d = Object.getOwnPropertyDescriptor(value2, String(i));
          if (d && !Object.hasOwn(d, "value")) throw new HealthWireError("unsupported");
          return encode(d?.value, depth + 1);
        })
      };
    } else if (value2 instanceof Map) {
      if (Object.getPrototypeOf(value2) !== Map.prototype || Reflect.ownKeys(value2).length)
        throw new HealthWireError("unsupported");
      if (value2.size > o.maxNodes) throw new HealthWireError("capacity");
      node = {
        t: "map",
        v: Array.from(Map.prototype.entries.call(value2), ([key, entry]) => [encode(key, depth + 1), encode(entry, depth + 1)])
      };
    } else {
      const prototype = Object.getPrototypeOf(value2);
      if (prototype !== null && prototype !== Object.prototype) throw new HealthWireError("unsupported");
      const keys = Object.keys(value2);
      if (keys.length > o.maxNodes) throw new HealthWireError("capacity");
      node = {
        t: "object",
        p: prototype === null ? 0 : 1,
        v: keys.map((key) => {
          spend(key.length);
          const d = Object.getOwnPropertyDescriptor(value2, key);
          if (!d || !Object.hasOwn(d, "value")) throw new HealthWireError("unsupported");
          return [key, encode(d.value, depth + 1)];
        })
      };
    }
    nodes[id] = node;
    active.delete(value2);
    return { r: id };
  }
  const root = encode(value, 0), bytes = new TextEncoder().encode(JSON.stringify({ version: 1, root, nodes }));
  if (bytes.length > o.maxBytes) throw new HealthWireError("capacity");
  return bytes;
}
function decodeHealthWire(input, limits = {}) {
  const o = settings(limits);
  let document;
  try {
    if (typeof input === "string") {
      if (input.length > o.maxBytes || new TextEncoder().encode(input).length > o.maxBytes)
        throw new HealthWireError("capacity");
      document = JSON.parse(input);
    } else {
      if (!(input instanceof Uint8Array) || input.length > o.maxBytes) throw new HealthWireError("capacity");
      document = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(input));
    }
  } catch (error) {
    throw error instanceof HealthWireError ? error : new HealthWireError("format");
  }
  const envelope = document;
  if (!envelope || envelope.version !== 1 || !Object.hasOwn(envelope, "root") || !Array.isArray(envelope.nodes) || envelope.nodes.length > o.maxNodes)
    throw new HealthWireError("format");
  const nodes = envelope.nodes, decoded = /* @__PURE__ */ new Map(), active = /* @__PURE__ */ new Set();
  let budget = 0, atoms = 0;
  const spend = (n) => {
    budget += n;
    if (budget > o.maxBytes) throw new HealthWireError("capacity");
  };
  function decode(atom, depth) {
    if (depth > o.maxDepth || ++atoms > o.maxNodes * 8) throw new HealthWireError("capacity");
    if (atom === null || typeof atom === "boolean") return atom;
    if (typeof atom === "string") {
      spend(atom.length);
      return atom;
    }
    if (typeof atom === "number") {
      if (!Number.isFinite(atom)) throw new HealthWireError("format");
      return atom;
    }
    if (!atom || typeof atom !== "object" || Array.isArray(atom)) throw new HealthWireError("format");
    const value = atom;
    if (Object.hasOwn(value, "s")) {
      if (value.s === "undefined" && Object.keys(value).length === 1) return void 0;
      if (value.s === "bigint" && typeof value.v === "string" && value.v.length <= 256 && /^-?(?:0|[1-9]\d*)$/.test(value.v) && Object.keys(value).length === 2)
        return BigInt(value.v);
      if (value.s === "number" && Object.keys(value).length === 2 && ["-0", "NaN", "Infinity", "-Infinity"].includes(value.v))
        return value.v === "-0" ? -0 : Number(value.v);
      throw new HealthWireError("format");
    }
    const id = value.r;
    if (Object.keys(value).length !== 1 || !Number.isSafeInteger(id) || typeof id !== "number" || id < 0 || id >= nodes.length)
      throw new HealthWireError("format");
    if (active.has(id)) throw new HealthWireError("format");
    if (decoded.has(id)) return decoded.get(id);
    active.add(id);
    const node = nodes[id];
    if (!node || typeof node !== "object") throw new HealthWireError("format");
    let result;
    if (node.t === "object") {
      if (![0, 1].includes(node.p) || !Array.isArray(node.v) || node.v.length > o.maxNodes)
        throw new HealthWireError("format");
      const object = Object.create(node.p === 0 ? null : Object.prototype), keys = /* @__PURE__ */ new Set();
      for (const entry of node.v) {
        if (!Array.isArray(entry) || entry.length !== 2 || typeof entry[0] !== "string" || keys.has(entry[0]))
          throw new HealthWireError("format");
        spend(entry[0].length);
        keys.add(entry[0]);
        Object.defineProperty(object, entry[0], {
          value: decode(entry[1], depth + 1),
          writable: true,
          enumerable: true,
          configurable: true
        });
      }
      result = object;
    } else if (node.t === "array") {
      if (!Array.isArray(node.v) || node.v.length > o.maxNodes * 8) throw new HealthWireError("format");
      result = node.v.map((v) => decode(v, depth + 1));
    } else if (node.t === "map") {
      if (!Array.isArray(node.v) || node.v.length > o.maxNodes) throw new HealthWireError("format");
      const map = /* @__PURE__ */ new Map();
      for (const entry of node.v) {
        if (!Array.isArray(entry) || entry.length !== 2) throw new HealthWireError("format");
        const key = decode(entry[0], depth + 1);
        if (map.has(key)) throw new HealthWireError("format");
        map.set(key, decode(entry[1], depth + 1));
      }
      result = map;
    } else if (node.t === "date") {
      if (node.v !== null && (typeof node.v !== "number" || !Number.isFinite(node.v) || Math.abs(node.v) > 864e13))
        throw new HealthWireError("format");
      result = new Date(node.v ?? NaN);
    } else if (node.t === "buffer" || node.t === "view" || node.t === "typed") {
      const bytes = binary(node.v, o.maxBytes - budget);
      spend(bytes.length);
      if (node.t === "buffer") result = bytes.buffer;
      else if (node.t === "view") result = new DataView(bytes.buffer);
      else {
        if (!Object.hasOwn(constructors, node.f)) throw new HealthWireError("unsupported");
        const Type = constructors[node.f];
        if (bytes.length % Type.BYTES_PER_ELEMENT) throw new HealthWireError("format");
        endian(bytes, Type.BYTES_PER_ELEMENT);
        result = new Type(bytes.buffer);
      }
    } else throw new HealthWireError("format");
    active.delete(id);
    decoded.set(id, result);
    return result;
  }
  return decode(envelope.root, 0);
}
export {
  HealthWireError,
  decodeHealthWire,
  encodeHealthWire
};
