import {
  Budget,
  definitions,
  substitute,
  argumentsFor,
  numeric,
  arrayStorage,
  range,
  fail,
  utf8,
  type Ref,
  type Env,
  type Limits,
  type Definition,
} from "./shared.js";
import type { MrdByteSource, MrdNumericType } from "./types.js";

/** One bounded source packet and one in-progress raw record; no speculative record reads. */
export class Cursor {
  buffer = new Uint8Array(0);
  at = 0;
  received = 0;
  private captureBuffer = new Uint8Array(0);
  used = 0;
  eof = false;
  constructor(
    readonly source: MrdByteSource,
    readonly options: Limits,
    readonly signal: AbortSignal,
  ) {}
  begin() {
    this.captureBuffer = new Uint8Array(0);
    this.used = 0;
  }
  private reserve(n: number) {
    const required = this.used + n;
    if (
      !Number.isSafeInteger(required) ||
      required > this.options.maxRecordBytes
    )
      fail("bounds");
    if (required <= this.captureBuffer.length) return;
    const capacity = Math.min(
      this.options.maxRecordBytes,
      Math.max(4096, required, this.captureBuffer.length * 2),
    );
    const grown = new Uint8Array(capacity);
    grown.set(this.captureBuffer.subarray(0, this.used));
    this.captureBuffer = grown;
  }
  private capture(bytes: Uint8Array) {
    this.reserve(bytes.length);
    this.captureBuffer.set(bytes, this.used);
    this.used += bytes.length;
  }
  private bufferedByte() {
    this.reserve(1);
    const byte = this.buffer[this.at++];
    this.captureBuffer[this.used++] = byte;
    return byte;
  }
  release() {
    this.buffer = new Uint8Array(0);
    this.at = 0;
    this.captureBuffer = new Uint8Array(0);
    this.used = 0;
  }
  async fill() {
    if (this.signal.aborted) fail("aborted");
    if (this.at < this.buffer.length) return true;
    if (this.eof) return false;
    let input: Uint8Array | null;
    try {
      input = await this.source.read(this.options.maxChunkBytes, this.signal);
    } catch {
      return fail(this.signal.aborted ? "aborted" : "io");
    }
    if (this.signal.aborted) fail("aborted");
    if (input === null) {
      this.eof = true;
      this.buffer = new Uint8Array(0);
      this.at = 0;
      return false;
    }
    if (
      !(input instanceof Uint8Array) ||
      !input.length ||
      input.length > this.options.maxChunkBytes ||
      (typeof SharedArrayBuffer !== "undefined" &&
        input.buffer instanceof SharedArrayBuffer)
    )
      fail("input");
    this.received += input.length;
    if (!Number.isSafeInteger(this.received)) fail("bounds");
    this.buffer = new Uint8Array(input);
    this.at = 0;
    return true;
  }
  async take(n: number): Promise<Uint8Array> {
    if (
      !Number.isSafeInteger(n) ||
      n < 0 ||
      this.used + n > this.options.maxRecordBytes
    )
      fail("bounds");
    if (n === 0) return new Uint8Array(0);
    if (!(await this.fill())) return fail("truncated");
    if (n <= this.buffer.length - this.at) {
      const v = this.buffer.subarray(this.at, this.at + n);
      this.at += n;
      this.capture(v);
      return v;
    }
    const out = new Uint8Array(n);
    let at = 0;
    while (at < n) {
      if (!(await this.fill())) fail("truncated");
      const size = Math.min(n - at, this.buffer.length - this.at);
      out.set(this.buffer.subarray(this.at, this.at + size), at);
      this.at += size;
      at += size;
    }
    this.capture(out);
    return out;
  }
  async byte() {
    if (this.at === this.buffer.length && !(await this.fill()))
      return fail("truncated");
    return this.bufferedByte();
  }
  async unsigned() {
    let value = 0n;
    for (let i = 0; i < 10; i++) {
      if (this.at === this.buffer.length && !(await this.fill()))
        return fail("truncated");
      const b = this.bufferedByte();
      if (i === 9 && b > 1) fail("value");
      value |= BigInt(b & 127) << BigInt(i * 7);
      if (!(b & 128)) return value;
    }
    return fail("value");
  }
  async signed() {
    const n = await this.unsigned();
    return (n >> 1n) ^ -(n & 1n);
  }
  async string(max: number) {
    const n = await this.unsigned();
    if (n > BigInt(max)) fail("bounds");
    return utf8(await this.take(Number(n)));
  }
  end() {
    const out = new Uint8Array(this.used);
    out.set(this.captureBuffer.subarray(0, this.used));
    this.captureBuffer = new Uint8Array(0);
    this.used = 0;
    return out;
  }
  async line() {
    while (await this.fill()) {
      const end = this.buffer.indexOf(10, this.at),
        n = end < 0 ? this.buffer.length - this.at : end - this.at + 1;
      await this.take(n);
      if (end >= 0) return true;
    }
    if (this.used) fail("truncated");
    return false;
  }
  buffered() {
    return this.buffer.length - this.at;
  }
}
type Compound = Exclude<Ref, string | null | readonly unknown[]>;
export async function binaryValue(
  c: Cursor,
  t: Ref,
  b: Budget,
  env: Env = {},
  depth = 0,
): Promise<unknown> {
  b.depth(depth);
  t = substitute(t, env);
  if (t === null) return null;
  if (typeof t === "string") {
    if (t.startsWith("Mrd."))
      return definitionValue(c, definitions[t.slice(4)], b, env, depth + 1);
    if (t === "string") {
      const s = await c.string(b.limits.maxStringBytes);
      b.add(1, s.length * 2);
      return s;
    }
    if (t === "bool") {
      const x = await c.byte();
      if (x > 1) fail("value");
      return !!x;
    }
    if (t === "date") return { daysSinceEpoch: await c.signed() };
    if (t === "datetime") return { nanosecondsSinceEpoch: await c.signed() };
    if (t === "time") {
      const n = await c.signed();
      if (n < 0n || n >= 86400000000000n) fail("value");
      return n;
    }
    if (
      t === "float32" ||
      t === "float64" ||
      t === "complexfloat32" ||
      t === "complexfloat64"
    ) {
      const n = t.includes("32") ? 4 : 8,
        complex = t.startsWith("complex"),
        bytes = await c.take(n * (complex ? 2 : 1)),
        v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const get = (at: number) =>
        n === 4 ? v.getFloat32(at, true) : v.getFloat64(at, true);
      return complex ? [get(0), get(n)] : get(0);
    }
    if (!Object.hasOwn(range, t)) return fail("schema");
    let n: bigint;
    if (t === "int8") {
      const byte = await c.byte();
      n = BigInt(byte > 127 ? byte - 256 : byte);
    } else
      n =
        t === "uint8"
          ? BigInt(await c.byte())
          : t.startsWith("int")
            ? await c.signed()
            : await c.unsigned();
    if (n < range[t][0] || n > range[t][1]) fail("value");
    return t === "int64" || t === "uint64" || t === "size" ? n : Number(n);
  }
  if (Array.isArray(t)) {
    const cases = t as readonly (
        Ref | { readonly tag: string; readonly type: Ref }
      )[],
      tag = await c.byte();
    if (tag >= cases.length) fail("value");
    if (cases.length === 2 && cases[0] === null)
      return tag === 0
        ? null
        : binaryValue(c, cases[1] as Ref, b, env, depth + 1);
    const item = cases[tag] as { tag: string; type: Ref };
    if (!item || typeof item.tag !== "string") return fail("schema");
    return {
      kind: item.tag,
      value: await binaryValue(c, item.type, b, env, depth + 1),
    };
  }
  const r = t as Compound;
  if (r.name) {
    const d = definitions[r.name.slice(4)];
    if (!d) return fail("schema");
    return definitionValue(
      c,
      d,
      b,
      argumentsFor(d, r.typeArguments ?? [], env),
      depth + 1,
    );
  }
  if (r.vector) {
    const n =
      r.vector.length === undefined
        ? await c.unsigned()
        : BigInt(r.vector.length);
    if (n > BigInt(b.limits.maxValues)) fail("bounds");
    b.add(Number(n));
    const out: unknown[] = [];
    for (let i = 0; i < Number(n); i++)
      out.push(await binaryValue(c, r.vector.items, b, env, depth + 1));
    return out;
  }
  if (r.map) {
    const n = await c.unsigned();
    if (n > BigInt(b.limits.maxValues)) fail("bounds");
    b.add(Number(n), Number(n) * 48);
    const out = new Map();
    for (let i = 0; i < Number(n); i++) {
      const key = await binaryValue(c, r.map.keys, b, env, depth + 1);
      if (out.has(key)) fail("value");
      out.set(key, await binaryValue(c, r.map.values, b, env, depth + 1));
    }
    return out;
  }
  if (r.array) {
    const a = r.array,
      dims = a.dimensions;
    let shape: bigint[];
    if (Array.isArray(dims) && dims.every((d) => d.length !== undefined))
      shape = dims.map((d) => BigInt(d.length!));
    else {
      const rank =
        dims === undefined
          ? await c.unsigned()
          : BigInt(typeof dims === "number" ? dims : dims.length);
      if (rank > BigInt(b.limits.maxDimensions)) fail("bounds");
      shape = [];
      for (let i = 0; i < Number(rank); i++) shape.push(await c.unsigned());
    }
    const count = b.shape(shape),
      item = substitute(a.items, env);
    if (typeof item === "string" && Object.hasOwn(numeric, item)) {
      const type = item as MrdNumericType,
        d = numeric[type];
      if (
        (type.startsWith("float") || type.startsWith("complex")) &&
        c.used + count * d.bytes * d.components > c.options.maxRecordBytes
      )
        fail("bounds");
      const data = arrayStorage(type, count, b);
      if (type.startsWith("float") || type.startsWith("complex")) {
        const bytes = await c.take(count * d.bytes * d.components);
        new Uint8Array(data.buffer).set(bytes);
        // Typed arrays are host endian; the wire is always LE.
        if (new Uint8Array(new Uint16Array([1]).buffer)[0] !== 1) {
          const bytes = new Uint8Array(data.buffer);
          for (let i = 0; i < bytes.length; i += d.bytes)
            for (let j = 0; j < d.bytes / 2; j++) {
              const v = bytes[i + j];
              bytes[i + j] = bytes[i + d.bytes - 1 - j];
              bytes[i + d.bytes - 1 - j] = v;
            }
        }
      } else {
        for (let i = 0; i < count; i++) {
          const value = await binaryValue(c, type, b, env, depth + 1);
          if (data instanceof BigInt64Array || data instanceof BigUint64Array)
            data[i] = value as bigint;
          else data[i] = value as number;
        }
      }
      return { kind: "numeric", type, shape, data, components: d.components };
    }
    b.add(count);
    const data: unknown[] = [];
    for (let i = 0; i < count; i++)
      data.push(await binaryValue(c, a.items, b, env, depth + 1));
    return { kind: "objects", shape, data };
  }
  return fail("schema");
}
async function definitionValue(
  c: Cursor,
  d: Definition,
  b: Budget,
  env: Env,
  depth: number,
): Promise<unknown> {
  if (!d) return fail("schema");
  b.depth(depth);
  if (d.fields) {
    b.add(d.fields.length, d.fields.length * 32);
    const out: Record<string, unknown> = Object.create(null);
    for (const f of d.fields)
      out[f.name] = await binaryValue(c, f.type, b, env, depth + 1);
    return out;
  }
  if (d.values) return binaryValue(c, d.base ?? "int32", b, env, depth + 1);
  if (d.type !== undefined) return binaryValue(c, d.type, b, env, depth + 1);
  return fail("schema");
}
