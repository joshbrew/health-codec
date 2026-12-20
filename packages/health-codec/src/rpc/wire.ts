/** JSON transport with exact native values and deduplicated object references. No SDK/session objects or executable values. */
export type HealthWireErrorCode = 'input' | 'format' | 'capacity' | 'unsupported';
export class HealthWireError extends Error {
  constructor(readonly code: HealthWireErrorCode) {
    super(`Health wire: ${code}`);
    this.name = 'HealthWireError';
  }
}
export interface HealthWireLimits {
  readonly maxBytes?: number;
  readonly maxNodes?: number;
  readonly maxDepth?: number;
}
type Atom =
  null | boolean | string | number | { r: number } | { s: 'undefined' | 'bigint' | 'number'; v?: string };
type Node =
  | { t: 'object'; p: 0 | 1; v: [string, Atom][] }
  | { t: 'array'; v: Atom[] }
  | { t: 'map'; v: [Atom, Atom][] }
  | { t: 'typed'; f: string; v: string }
  | { t: 'buffer'; v: string }
  | { t: 'view'; v: string }
  | { t: 'date'; v: number | null };
const constructors = {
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
  u64: BigUint64Array,
};
const littleEndian = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
const settings = (limits: HealthWireLimits) => {
  const check = (n: number, min: number, max: number) => {
    if (!Number.isSafeInteger(n) || n < min || n > max) throw new HealthWireError('input');
    return n;
  };
  return {
    maxBytes: check(limits.maxBytes ?? 8 * 1024 ** 2, 1, 64 * 1024 ** 2),
    maxNodes: check(limits.maxNodes ?? 100000, 1, 1000000),
    maxDepth: check(limits.maxDepth ?? 64, 1, 128),
  };
};
// Optional host bulk primitives;no Node import/dependency in the browser entry.
// Capture capabilities once,keeping the portable implementation as the fallback.
type HostBase64Buffer = Uint8Array & { toString(encoding: 'base64'): string };
const candidateHostBuffer = (globalThis as typeof globalThis & {
  Buffer?: {
    from(buffer: ArrayBufferLike, offset: number, length: number): HostBase64Buffer;
    from(text: string, encoding: 'base64'): HostBase64Buffer;
  };
}).Buffer;
const hostBuffer = typeof candidateHostBuffer?.from === 'function' ? candidateHostBuffer : undefined;
const nativeFromBase64 = (Uint8Array as typeof Uint8Array & {
  fromBase64?: (text: string) => Uint8Array<ArrayBuffer>;
}).fromBase64;
const nativeToBase64 = (Uint8Array.prototype as Uint8Array & {
  toBase64?: () => string;
}).toBase64;
function base64(bytes: Uint8Array): string {
  if (nativeToBase64) return nativeToBase64.call(bytes);
  if (hostBuffer) return hostBuffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += 32768)
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 32768)));
  return btoa(chunks.join(''));
}
function binary(text: string, max: number): Uint8Array<ArrayBuffer> {
  if (
    typeof text !== 'string' ||
    text.length > Math.ceil(max / 3) * 4 ||
    text.length % 4 ||
    !/^[A-Za-z0-9+/]*={0,2}$/.test(text)
  )
    throw new HealthWireError('format');
  if (nativeFromBase64 || hostBuffer) {
    const decoded = nativeFromBase64 ? nativeFromBase64.call(Uint8Array, text) : hostBuffer!.from(text, 'base64');
    if (decoded.length > max) throw new HealthWireError('capacity');
    // Fresh exact ArrayBuffers can be rewrapped without another payload copy.
    // Small host Buffers may share a larger pool;copy those exact subranges.
    if (decoded.byteOffset === 0 && decoded.byteLength === decoded.buffer.byteLength && decoded.buffer instanceof ArrayBuffer)
      return new Uint8Array(decoded.buffer);
    return new Uint8Array(decoded);
  }
  const decoded = atob(text);
  if (decoded.length > max) throw new HealthWireError('capacity');
  // Indexed bulk projection avoids the per-character string iterator/callback
  // and transient boxed characters for multi-megabyte images. Same canonical bytes.
  const bytes = new Uint8Array(decoded.length);
  for (let i = 0; i < decoded.length; i++) bytes[i] = decoded.charCodeAt(i);
  return bytes;
}
function endian(bytes: Uint8Array, width: number): void {
  if (!littleEndian && width > 1)
    for (let i = 0; i < bytes.length; i += width)
      for (let j = 0; j < width / 2; j++) {
        const n = bytes[i + j];
        bytes[i + j] = bytes[i + width - 1 - j];
        bytes[i + width - 1 - j] = n;
      }
}
/** Encodes each repeated object/view once. Typed-array bytes are canonical little endian; view ranges never expose unrelated backing-buffer bytes. */
export function encodeHealthWire(value: unknown, limits: HealthWireLimits = {}): Uint8Array<ArrayBuffer> {
  const o = settings(limits),
    nodes: Node[] = [],
    seen = new WeakMap<object, number>(),
    active = new WeakSet<object>();
  let budget = 0,
    atoms = 0;
  const spend = (n: number) => {
    budget += n;
    if (budget > o.maxBytes) throw new HealthWireError('capacity');
  };
  function encode(value: unknown, depth: number): Atom {
    if (depth > o.maxDepth || ++atoms > o.maxNodes * 8) throw new HealthWireError('capacity');
    if (value === null || typeof value === 'boolean') return value;
    if (typeof value === 'string') {
      spend(value.length);
      return value;
    }
    if (typeof value === 'number')
      return Object.is(value, -0)
        ? { s: 'number', v: '-0' }
        : Number.isFinite(value)
          ? value
          : { s: 'number', v: String(value) };
    if (value === undefined) return { s: 'undefined' };
    if (typeof value === 'bigint') {
      const text = String(value);
      if (text.length > 256) throw new HealthWireError('capacity');
      return { s: 'bigint', v: text };
    }
    if (
      typeof value !== 'object' ||
      (typeof SharedArrayBuffer !== 'undefined' && value instanceof SharedArrayBuffer)
    )
      throw new HealthWireError('unsupported');
    if (active.has(value)) throw new HealthWireError('unsupported');
    const existing = seen.get(value);
    if (existing !== undefined) return { r: existing };
    if (nodes.length >= o.maxNodes) throw new HealthWireError('capacity');
    const id = nodes.length;
    seen.set(value, id);
    nodes.push(undefined as unknown as Node);
    active.add(value);
    let node: Node;
    if (ArrayBuffer.isView(value)) {
      if (typeof SharedArrayBuffer !== 'undefined' && value.buffer instanceof SharedArrayBuffer)
        throw new HealthWireError('unsupported');
      spend(value.byteLength);
      const bytes = new Uint8Array(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
      if (value instanceof DataView) node = { t: 'view', v: base64(bytes) };
      else {
        const format = Object.entries(constructors).find(([, Type]) => value instanceof Type)?.[0];
        if (!format) throw new HealthWireError('unsupported');
        endian(bytes, (value as Int16Array).BYTES_PER_ELEMENT);
        node = { t: 'typed', f: format, v: base64(bytes) };
      }
    } else if (value instanceof ArrayBuffer) {
      spend(value.byteLength);
      node = { t: 'buffer', v: base64(new Uint8Array(value)) };
    } else if (value instanceof Date)
      node = { t: 'date', v: Number.isNaN(value.getTime()) ? null : value.getTime() };
    else if (Array.isArray(value)) {
      if (value.length > o.maxNodes * 8) throw new HealthWireError('capacity');
      node = {
        t: 'array',
        v: Array.from({ length: value.length }, (_, i) => {
          const d = Object.getOwnPropertyDescriptor(value, String(i));
          if (d && !Object.hasOwn(d, 'value')) throw new HealthWireError('unsupported');
          return encode(d?.value, depth + 1);
        }),
      };
    } else if (value instanceof Map) {
      if (Object.getPrototypeOf(value) !== Map.prototype || Reflect.ownKeys(value).length)
        throw new HealthWireError('unsupported');
      if (value.size > o.maxNodes) throw new HealthWireError('capacity');
      node = {
        t: 'map',
        v: Array.from(Map.prototype.entries.call(value), ([key, entry]) =>
          [encode(key, depth + 1), encode(entry, depth + 1)] as [Atom, Atom]),
      };
    } else {
      const prototype = Object.getPrototypeOf(value);
      if (prototype !== null && prototype !== Object.prototype) throw new HealthWireError('unsupported');
      const keys = Object.keys(value);
      if (keys.length > o.maxNodes) throw new HealthWireError('capacity');
      node = {
        t: 'object',
        p: prototype === null ? 0 : 1,
        v: keys.map((key) => {
          spend(key.length);
          const d = Object.getOwnPropertyDescriptor(value, key);
          if (!d || !Object.hasOwn(d, 'value')) throw new HealthWireError('unsupported');
          return [key, encode(d.value, depth + 1)];
        }),
      };
    }
    nodes[id] = node;
    active.delete(value);
    return { r: id };
  }
  const root = encode(value, 0),
    bytes = new TextEncoder().encode(JSON.stringify({ version: 1, root, nodes }));
  if (bytes.length > o.maxBytes) throw new HealthWireError('capacity');
  return bytes;
}
/** Strict bounded decoder. Structural tags cannot collide with native object keys; prototype-like keys remain ordinary owned data properties. */
export function decodeHealthWire(input: Uint8Array | string, limits: HealthWireLimits = {}): unknown {
  const o = settings(limits);
  let document: unknown;
  try {
    if (typeof input === 'string') {
      if (input.length > o.maxBytes || new TextEncoder().encode(input).length > o.maxBytes)
        throw new HealthWireError('capacity');
      document = JSON.parse(input);
    } else {
      if (!(input instanceof Uint8Array) || input.length > o.maxBytes) throw new HealthWireError('capacity');
      document = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(input));
    }
  } catch (error) {
    throw error instanceof HealthWireError ? error : new HealthWireError('format');
  }
  const envelope = document as { version?: unknown; root?: unknown; nodes?: unknown };
  if (
    !envelope ||
    envelope.version !== 1 ||
    !Object.hasOwn(envelope, 'root') ||
    !Array.isArray(envelope.nodes) ||
    envelope.nodes.length > o.maxNodes
  )
    throw new HealthWireError('format');
  const nodes = envelope.nodes,
    decoded = new Map<number, unknown>(),
    active = new Set<number>();
  let budget = 0,
    atoms = 0;
  const spend = (n: number) => {
    budget += n;
    if (budget > o.maxBytes) throw new HealthWireError('capacity');
  };
  function decode(atom: unknown, depth: number): unknown {
    if (depth > o.maxDepth || ++atoms > o.maxNodes * 8) throw new HealthWireError('capacity');
    if (atom === null || typeof atom === 'boolean') return atom;
    if (typeof atom === 'string') {
      spend(atom.length);
      return atom;
    }
    if (typeof atom === 'number') {
      if (!Number.isFinite(atom)) throw new HealthWireError('format');
      return atom;
    }
    if (!atom || typeof atom !== 'object' || Array.isArray(atom)) throw new HealthWireError('format');
    const value = atom as Record<string, unknown>;
    if (Object.hasOwn(value, 's')) {
      if (value.s === 'undefined' && Object.keys(value).length === 1) return undefined;
      if (
        value.s === 'bigint' &&
        typeof value.v === 'string' &&
        value.v.length <= 256 &&
        /^-?(?:0|[1-9]\d*)$/.test(value.v) &&
        Object.keys(value).length === 2
      )
        return BigInt(value.v);
      if (
        value.s === 'number' &&
        Object.keys(value).length === 2 &&
        ['-0', 'NaN', 'Infinity', '-Infinity'].includes(value.v as string)
      )
        return value.v === '-0' ? -0 : Number(value.v);
      throw new HealthWireError('format');
    }
    const id = value.r;
    if (
      Object.keys(value).length !== 1 ||
      !Number.isSafeInteger(id) ||
      typeof id !== 'number' ||
      id < 0 ||
      id >= nodes.length
    )
      throw new HealthWireError('format');
    if (active.has(id)) throw new HealthWireError('format');
    if (decoded.has(id)) return decoded.get(id);
    active.add(id);
    const node = nodes[id] as Node;
    if (!node || typeof node !== 'object') throw new HealthWireError('format');
    let result: unknown;
    if (node.t === 'object') {
      if (![0, 1].includes(node.p) || !Array.isArray(node.v) || node.v.length > o.maxNodes)
        throw new HealthWireError('format');
      const object = Object.create(node.p === 0 ? null : Object.prototype),
        keys = new Set<string>();
      for (const entry of node.v) {
        if (!Array.isArray(entry) || entry.length !== 2 || typeof entry[0] !== 'string' || keys.has(entry[0]))
          throw new HealthWireError('format');
        spend(entry[0].length);
        keys.add(entry[0]);
        Object.defineProperty(object, entry[0], {
          value: decode(entry[1], depth + 1),
          writable: true,
          enumerable: true,
          configurable: true,
        });
      }
      result = object;
    } else if (node.t === 'array') {
      if (!Array.isArray(node.v) || node.v.length > o.maxNodes * 8) throw new HealthWireError('format');
      result = node.v.map((v) => decode(v, depth + 1));
    } else if (node.t === 'map') {
      if (!Array.isArray(node.v) || node.v.length > o.maxNodes) throw new HealthWireError('format');
      const map = new Map<unknown, unknown>();
      for (const entry of node.v) {
        if (!Array.isArray(entry) || entry.length !== 2) throw new HealthWireError('format');
        const key = decode(entry[0], depth + 1);
        if (map.has(key)) throw new HealthWireError('format');
        map.set(key, decode(entry[1], depth + 1));
      }
      result = map;
    } else if (node.t === 'date') {
      if (
        node.v !== null &&
        (typeof node.v !== 'number' || !Number.isFinite(node.v) || Math.abs(node.v) > 8.64e15)
      )
        throw new HealthWireError('format');
      result = new Date(node.v ?? NaN);
    } else if (node.t === 'buffer' || node.t === 'view' || node.t === 'typed') {
      const bytes = binary(node.v, o.maxBytes - budget);
      spend(bytes.length);
      if (node.t === 'buffer') result = bytes.buffer;
      else if (node.t === 'view') result = new DataView(bytes.buffer);
      else {
        if (!Object.hasOwn(constructors, node.f)) throw new HealthWireError('unsupported');
        const Type = constructors[node.f as keyof typeof constructors];
        if (bytes.length % Type.BYTES_PER_ELEMENT) throw new HealthWireError('format');
        endian(bytes, Type.BYTES_PER_ELEMENT);
        result = new Type(bytes.buffer);
      }
    } else throw new HealthWireError('format');
    active.delete(id);
    decoded.set(id, result);
    return result;
  }
  return decode(envelope.root, 0);
}
