import { esphomeNativeSchemas, esphomeNativeEnums } from "./native-schema.js";
import type {
  EsphomeNativeMessageName,
  EsphomeNativeMessage,
} from "./native-messages.js";
import { EsphomeNativeError as E } from "./native-error.js";
export interface EsphomeProtobufLimits {
  /** Default64KiB,max8MiB. */ readonly maxBytes?: number;
  /** Default16,384,max131,072;counts fields and packed elements recursively. */ readonly maxFields?: number;
  /** Default16,max32;includes unknown group nesting. */ readonly maxDepth?: number;
}
export interface EsphomeProtobufField {
  readonly number: number;
  readonly wireType: number;
  /** Exact complete TLV span over the owned top-level raw bytes;includes duplicate/unknown fields. */ readonly bytes: Uint8Array;
  readonly start: number;
  readonly end: number;
  readonly known: boolean;
  readonly name: string | undefined;
}
export interface EsphomeDecodedProtobuf<N extends EsphomeNativeMessageName> {
  readonly name: N;
  readonly data: EsphomeNativeMessage<N>;
  readonly raw: {
    readonly bytes: Uint8Array;
    /** Top-level wire records,including duplicate fields;embedded unknown fields remain in original bytes. */ readonly fields: readonly EsphomeProtobufField[];
  };
  readonly retainedBytes: number;
}
type Spec = {
  readonly id: number;
  readonly type: string;
  readonly repeated: boolean;
};
type Schema = {
  readonly id?: number;
  readonly direction: string;
  readonly fields: Readonly<Record<string, Spec>>;
};
const schemas = esphomeNativeSchemas as Readonly<Record<string, Schema>>,
  enums = esphomeNativeEnums as Readonly<Record<string, unknown>>,
  encoder = new TextEncoder(),
  decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
const own = (v: object, k: PropertyKey) => Object.hasOwn(v, k);
export const nativeInteger = (v: unknown, min: number, max: number) => {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new E("input");
  return v;
};
function object(v: unknown) {
  if (
    !v ||
    typeof v !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    throw new E("input");
  const d = Object.getOwnPropertyDescriptors(v);
  if (
    Reflect.ownKeys(d).some((k) => typeof k !== "string" || !own(d[k], "value"))
  )
    throw new E("input");
  return d;
}
function limits(o: EsphomeProtobufLimits = {}) {
  const d = object(o);
  if (
    Object.keys(d).some(
      (k) => !["maxBytes", "maxFields", "maxDepth"].includes(k),
    )
  )
    throw new E("input");
  return {
    bytes: nativeInteger(d.maxBytes?.value ?? 65536, 1, 8388608),
    fields: nativeInteger(d.maxFields?.value ?? 16384, 1, 131072),
    depth: nativeInteger(d.maxDepth?.value ?? 16, 1, 32),
  };
}
function schema(name: string): Schema {
  if (typeof name !== "string" || !own(schemas, name)) throw new E("input");
  return schemas[name];
}
const indexes = new Map<string, Map<number, [string, Spec]>>();
function index(name: string) {
  let m = indexes.get(name);
  if (!m) {
    m = new Map(
      Object.entries(schema(name).fields).map(([n, s]) => [s.id, [n, s]]),
    );
    indexes.set(name, m);
  }
  return m;
}
const wire = (t: string) =>
  t === "float" || t === "fixed32"
    ? 5
    : t === "string" || t === "bytes" || own(schemas, t)
      ? 2
      : 0;
const packable = (t: string) => wire(t) !== 2;
function readVar(bytes: Uint8Array, c: { p: number }, end: number): bigint {
  let n = 0n;
  for (let i = 0; i < 10; i++) {
    if (c.p >= end) throw new E("protocol");
    const b = bytes[c.p++];
    if (i === 9 && b > 1) throw new E("protocol");
    n |= BigInt(b & 127) << BigInt(i * 7);
    if (b < 128) return n;
  }
  throw new E("protocol");
}
function numberVar(
  bytes: Uint8Array,
  c: { p: number },
  end: number,
  max = 4294967295,
) {
  const n = readVar(bytes, c, end);
  if (n > BigInt(max)) throw new E("protocol");
  return Number(n);
}
function valueVar(t: string, n: bigint): number | bigint | boolean {
  if (t === "uint64") return n;
  if (t === "bool") return n !== 0n;
  if (t === "int32" || own(enums, t)) return Number(BigInt.asIntN(32, n));
  if (t === "sint32") {
    if (n > 4294967295n) throw new E("protocol");
    return Number((n >> 1n) ^ -(n & 1n));
  }
  if (n > 4294967295n) throw new E("protocol");
  return Number(n);
}
/** Independently decode the pinned native protobuf shape. Missing fields stay absent;wire zero/false/empty/NaN and original TLVs remain distinct. No JSON conversion,login or network operation occurs. */
export function decodeEsphomeProtobuf<N extends EsphomeNativeMessageName>(
  name: N,
  input: Uint8Array,
  options?: EsphomeProtobufLimits,
): EsphomeDecodedProtobuf<N> {
  const l = limits(options);
  schema(name);
  if (!(input instanceof Uint8Array)) throw new E("input");
  if (input.byteLength > l.bytes) throw new E("capacity");
  const bytes = new Uint8Array(input),
    view = new DataView(bytes.buffer),
    records: EsphomeProtobufField[] = [];
  let count = 0,
    expanded = bytes.length;
  const charge = () => {
    if (++count > l.fields) throw new E("capacity");
    expanded += 96;
  };
  function skip(
    c: { p: number },
    end: number,
    wt: number,
    num: number,
    depth: number,
  ): void {
    if (depth > l.depth) throw new E("capacity");
    if (wt === 0) readVar(bytes, c, end);
    else if (wt === 1) c.p += 8;
    else if (wt === 2) {
      const n = numberVar(bytes, c, end);
      c.p += n;
    } else if (wt === 5) c.p += 4;
    else if (wt === 3) {
      for (;;) {
        charge();
        const tag = numberVar(bytes, c, end),
          n = Math.floor(tag / 8),
          w = tag % 8;
        if (n === 0 || n > 536870911) throw new E("protocol");
        if (w === 4) {
          if (n !== num) throw new E("protocol");
          break;
        }
        skip(c, end, w, n, depth + 1);
      }
    } else throw new E("protocol");
    if (c.p > end) throw new E("protocol");
  }
  function parse(
    n: string,
    start: number,
    end: number,
    depth: number,
    prior?: Record<string, unknown>,
  ): Readonly<Record<string, unknown>> {
    if (depth > l.depth) throw new E("capacity");
    const out: Record<string, unknown> = prior ?? {},
      c = { p: start },
      fields = index(n);
    while (c.p < end) {
      charge();
      const begin = c.p,
        tag = numberVar(bytes, c, end),
        num = Math.floor(tag / 8),
        wt = tag % 8;
      if (num === 0 || num > 536870911) throw new E("protocol");
      const pair = fields.get(num),
        spec = pair?.[1],
        known =
          !!spec &&
          (wire(spec.type) === wt ||
            (spec.repeated && packable(spec.type) && wt === 2));
      if (!known) skip(c, end, wt, num, depth);
      else {
        const [key, s] = pair!,
          t = s.type;
        let v: unknown;
        if (wt === 2) {
          const length = numberVar(bytes, c, end),
            limit = c.p + length;
          if (limit > end) throw new E("protocol");
          if (s.repeated && packable(t)) {
            const values: unknown[] = [];
            while (c.p < limit) {
              charge();
              if (wire(t) === 5) {
                if (c.p + 4 > limit) throw new E("protocol");
                values.push(
                  t === "float"
                    ? view.getFloat32(c.p, true)
                    : view.getUint32(c.p, true),
                );
                c.p += 4;
              } else values.push(valueVar(t, readVar(bytes, c, limit)));
            }
            v = values;
          } else if (t === "bytes") {
            v = bytes.subarray(c.p, limit);
            c.p = limit;
          } else if (t === "string") {
            try {
              v = decoder.decode(bytes.subarray(c.p, limit));
            } catch {
              throw new E("protocol");
            }
            expanded += (v as string).length * 2;
            c.p = limit;
          } else {
            v = parse(
              t,
              c.p,
              limit,
              depth + 1,
              !s.repeated
                ? (out[key] as Record<string, unknown> | undefined)
                : undefined,
            );
            c.p = limit;
          }
        } else if (wt === 5) {
          if (c.p + 4 > end) throw new E("protocol");
          v =
            t === "float"
              ? view.getFloat32(c.p, true)
              : view.getUint32(c.p, true);
          c.p += 4;
        } else v = valueVar(t, readVar(bytes, c, end));
        if (s.repeated) {
          const previous = (out[key] ?? []) as unknown[];
          for (const item of wt === 2 && packable(t) ? (v as unknown[]) : [v])
            previous.push(item);
          out[key] = previous;
        } else out[key] = v;
      }
      if (depth === 0)
        records.push(
          Object.freeze({
            number: num,
            wireType: wt,
            bytes: bytes.subarray(begin, c.p),
            start: begin,
            end: c.p,
            known,
            name: known ? pair![0] : undefined,
          }),
        );
    }
    return out;
  }
  const data = parse(name, 0, bytes.length, 0);
  const freeze = (v: unknown): void => {
    if (v && typeof v === "object" && !(v instanceof Uint8Array)) {
      for (const x of Object.values(v)) freeze(x);
      Object.freeze(v);
    }
  };
  freeze(data);
  return Object.freeze({
    name,
    data,
    raw: Object.freeze({ bytes, fields: Object.freeze(records) }),
    retainedBytes: expanded + records.length * 128,
  }) as unknown as EsphomeDecodedProtobuf<N>;
}
type Plan = {
  tag: number;
  wt: number;
  value: bigint | number | Uint8Array | Plan[];
  length: number;
};
function varSize(v: bigint) {
  let n = 1;
  while (v > 127n) {
    v >>= 7n;
    n++;
  }
  return n;
}
/** Encode wire-present fields only. Explicit zero/false/empty values are emitted;unknown keys/accessors/range errors reject. Native 64-bit fields require bigint;floats retain IEEE754 NaN/Infinity. */
export function encodeEsphomeProtobuf<N extends EsphomeNativeMessageName>(
  name: N,
  data: EsphomeNativeMessage<N>,
  options?: EsphomeProtobufLimits,
): Uint8Array {
  const l = limits(options);
  let count = 0;
  const charge = () => {
    if (++count > l.fields) throw new E("capacity");
  };
  function plan(
    n: string,
    input: unknown,
    depth: number,
  ): { parts: Plan[]; length: number } {
    if (depth > l.depth) throw new E("capacity");
    const s = schema(n),
      values = object(input),
      parts: Plan[] = [];
    let length = 0;
    for (const key of Object.keys(values)) {
      if (!own(s.fields, key)) throw new E("input");
      const f = s.fields[key],
        initial = values[key].value;
      if (initial === undefined) continue;
      let items: unknown[];
      if (f.repeated) {
        if (!Array.isArray(initial)) throw new E("input");
        if (initial.length > l.fields) throw new E("capacity");
        const d = Object.getOwnPropertyDescriptors(initial);
        if (
          Object.keys(d).some(
            (k) => k !== "length" && (!/^\d+$/.test(k) || !own(d[k], "value")),
          ) ||
          Object.keys(d).length !== initial.length + 1
        )
          throw new E("input");
        items = Object.keys(d)
          .filter((k) => k !== "length")
          .map((k) => d[k].value);
      } else items = [initial];
      for (const v of items) {
        charge();
        const t = f.type,
          wt = wire(t),
          tag = f.id * 8 + wt;
        let value: Plan["value"], size: number;
        if (wt === 2) {
          if (t === "bytes") {
            if (!(v instanceof Uint8Array)) throw new E("input");
            if (v.byteLength > l.bytes) throw new E("capacity");
            value = new Uint8Array(v);
            size = value.length;
          } else if (t === "string") {
            if (typeof v !== "string") throw new E("input");
            if (v.length > l.bytes) throw new E("capacity");
            for (let i = 0; i < v.length; i++) {
              const c = v.charCodeAt(i);
              if (c >= 0xd800 && c <= 0xdbff) {
                const next = v.charCodeAt(++i);
                if (!(next >= 0xdc00 && next <= 0xdfff)) throw new E("input");
              } else if (c >= 0xdc00 && c <= 0xdfff) throw new E("input");
            }
            value = encoder.encode(v);
            size = value.length;
          } else {
            const child = plan(t, v, depth + 1);
            value = child.parts;
            size = child.length;
          }
          if (size > l.bytes) throw new E("capacity");
        } else if (t === "float") {
          if (typeof v !== "number") throw new E("input");
          value = v;
          size = 4;
        } else if (t === "fixed32") {
          value = new Uint8Array(4);
          new DataView(value.buffer).setUint32(
            0,
            nativeInteger(v, 0, 4294967295),
            true,
          );
          size = 4;
        } else {
          if (t === "bool") {
            if (typeof v !== "boolean") throw new E("input");
            value = v ? 1n : 0n;
          } else if (t === "uint64") {
            if (typeof v !== "bigint" || v < 0n || v > 18446744073709551615n)
              throw new E("input");
            value = v;
          } else if (t === "int32" || own(enums, t)) {
            value = BigInt.asUintN(
              64,
              BigInt(nativeInteger(v, -2147483648, 2147483647)),
            );
          } else if (t === "sint32") {
            const x = BigInt(nativeInteger(v, -2147483648, 2147483647));
            value = (x << 1n) ^ (x >> 31n);
          } else value = BigInt(nativeInteger(v, 0, 4294967295));
          size = varSize(value);
        }
        length +=
          varSize(BigInt(tag)) + (wt === 2 ? varSize(BigInt(size)) : 0) + size;
        if (length > l.bytes) throw new E("capacity");
        parts.push({ tag, wt, value, length: size });
      }
    }
    return { parts, length };
  }
  const p = plan(name, data, 0),
    out = new Uint8Array(p.length),
    view = new DataView(out.buffer);
  let pos = 0;
  const put = (value: bigint) => {
    while (value > 127n) {
      out[pos++] = Number(value & 127n) | 128;
      value >>= 7n;
    }
    out[pos++] = Number(value);
  };
  function write(parts: Plan[]) {
    for (const p of parts) {
      put(BigInt(p.tag));
      if (p.wt === 2) {
        put(BigInt(p.length));
        if (p.value instanceof Uint8Array) {
          out.set(p.value, pos);
          pos += p.value.length;
        } else write(p.value as Plan[]);
      } else if (p.wt === 5) {
        if (p.value instanceof Uint8Array) out.set(p.value, pos);
        else view.setFloat32(pos, p.value as number, true);
        pos += 4;
      } else put(p.value as bigint);
    }
  }
  write(p.parts);
  return out;
}
