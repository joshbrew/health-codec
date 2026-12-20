import {
  Budget,
  definitions,
  substitute,
  argumentsFor,
  numeric,
  arrayStorage,
  range,
  fail,
  type Ref,
  type Env,
  type Definition,
} from "./shared.js";
import { utf8Length } from "../../files/binary.js";
import type { MrdNumericType } from "./types.js";

class NumberToken {
  constructor(readonly text: string) {}
}
/** Lossless Yardl JSON dialect: integer lexemes never pass through Number; Python NaN/Infinity tokens are explicit. Duplicate keys reject. */
export function parseLine(text: string, b: Budget): unknown {
  let at = 0;
  const ws = () => {
    while (at < text.length && /[\x20\t\r\n]/.test(text[at])) at++;
  };
  function string() {
    const start = at++;
    let escaped = false;
    while (at < text.length) {
      const c = text[at++];
      if (!escaped && c === '"') {
        let value: string;
        try {
          value = JSON.parse(text.slice(start, at));
          if (utf8Length(value) > b.limits.maxStringBytes) fail("bounds");
        } catch (e) {
          if (e instanceof Error && e.name === "MrdError") throw e;
          return fail("format");
        }
        b.add(1, value.length * 2);
        return value;
      }
      if (c === "\\" && !escaped) escaped = true;
      else escaped = false;
    }
    return fail("truncated");
  }
  function value(depth: number): unknown {
    b.depth(depth);
    b.add(1, 32);
    ws();
    const c = text[at];
    if (c === '"') return string();
    if (c === "{" || c === "[") {
      at++;
      const object = c === "{",
        out = object ? Object.create(null) : [];
      ws();
      const end = object ? "}" : "]";
      if (text[at] === end) {
        at++;
        return out;
      }
      while (true) {
        if (object) {
          if (text[at] !== '"') fail("format");
          const key = string();
          if (Object.hasOwn(out, key)) fail("format");
          ws();
          if (text[at++] !== ":") fail("format");
          out[key] = value(depth + 1);
        } else out.push(value(depth + 1));
        ws();
        const next = text[at++];
        if (next === end) return out;
        if (next !== ",") fail("format");
        ws();
      }
    }
    for (const [token, result] of [
      ["true", true],
      ["false", false],
      ["null", null],
    ] as const)
      if (text.startsWith(token, at)) {
        at += token.length;
        return result;
      }
    const match =
      /^(?:-Infinity|Infinity|NaN|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(
        text.slice(at),
      );
    if (!match) return fail("format");
    at += match[0].length;
    return new NumberToken(match[0]);
  }
  const result = value(0);
  ws();
  if (at !== text.length) fail("format");
  return result;
}
export function object(value: unknown): Record<string, unknown> {
  return value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    !(value instanceof NumberToken)
    ? (value as Record<string, unknown>)
    : fail("value");
}
function int(value: unknown, type: string) {
  if (
    !(value instanceof NumberToken) ||
    !/^-?(?:0|[1-9]\d*)$/.test(value.text) ||
    value.text.replace("-", "").length > 20
  )
    fail("value");
  const n = BigInt((value as NumberToken).text),
    r = range[type];
  if (!r || n < r[0] || n > r[1]) fail("value");
  return n;
}
function float(value: unknown, type: string) {
  if (!(value instanceof NumberToken)) return fail("value");
  const n = Number(value.text);
  return type === "float32" ? Math.fround(n) : n;
}
function calendar(value: unknown) {
  if (typeof value !== "string") return fail("value");
  const m = /^(-?\d{4,})-(\d{2})-(\d{2})$/.exec(value);
  if (!m || m[1].replace("-", "").length > 10) fail("value");
  let y = BigInt(m![1]);
  const month = Number(m![2]),
    day = Number(m![3]),
    leap = y % 4n === 0n && (y % 100n !== 0n || y % 400n === 0n),
    days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (month < 1 || month > 12 || day < 1 || day > days[month - 1])
    fail("value");
  y -= month <= 2 ? 1n : 0n;
  const era = (y >= 0n ? y : y - 399n) / 400n,
    yoe = y - era * 400n,
    doy = BigInt(
      Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1,
    );
  return {
    daysSinceEpoch:
      era * 146097n + yoe * 365n + yoe / 4n - yoe / 100n + doy - 719468n,
    lexical: value,
  };
}
function time(value: unknown) {
  if (typeof value !== "string") return fail("value");
  const m = /^(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?$/.exec(value);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59 || Number(m[3]) > 59)
    fail("value");
  return (
    BigInt(Number(m![1]) * 3600 + Number(m![2]) * 60 + Number(m![3])) *
      1000000000n +
    BigInt((m![4] ?? "").padEnd(9, "0"))
  );
}
/** Compare the expected inert schema without evaluating it or rounding any numeric token. Object order is irrelevant, array order is significant. */
export function schemaEqual(actual: unknown, expected: unknown): boolean {
  if (typeof expected === "number")
    return actual instanceof NumberToken && actual.text === String(expected);
  if (expected === null || typeof expected !== "object")
    return actual === expected;
  if (Array.isArray(expected))
    return (
      Array.isArray(actual) &&
      actual.length === expected.length &&
      expected.every((e, i) => schemaEqual(actual[i], e))
    );
  if (
    !actual ||
    typeof actual !== "object" ||
    Array.isArray(actual) ||
    actual instanceof NumberToken
  )
    return false;
  const a = actual as Record<string, unknown>,
    e = expected as Record<string, unknown>,
    keys = Object.keys(e);
  return (
    Object.keys(a).length === keys.length &&
    keys.every((k) => Object.hasOwn(a, k) && schemaEqual(a[k], e[k]))
  );
}
type Compound = Exclude<Ref, string | null | readonly unknown[]>;
export function jsonValue(
  value: unknown,
  t: Ref,
  b: Budget,
  env: Env = {},
  depth = 0,
): unknown {
  b.depth(depth);
  t = substitute(t, env);
  if (t === null) {
    if (value !== null) fail("value");
    return null;
  }
  if (typeof t === "string") {
    if (t.startsWith("Mrd."))
      return definitionValue(value, definitions[t.slice(4)], b, env, depth + 1);
    if (t === "string") {
      if (typeof value !== "string") fail("value");
      return value;
    }
    if (t === "bool") {
      if (typeof value !== "boolean") fail("value");
      return value;
    }
    if (t === "date") return calendar(value);
    if (t === "time") return time(value);
    if (t === "float32" || t === "float64") return float(value, t);
    if (t.startsWith("complexfloat")) {
      if (!Array.isArray(value) || value.length !== 2) fail("value");
      const v = value as unknown[];
      return [
        float(v[0], t.endsWith("32") ? "float32" : "float64"),
        float(v[1], t.endsWith("32") ? "float32" : "float64"),
      ];
    }
    if (!Object.hasOwn(range, t)) return fail("schema");
    const n = int(value, t);
    return ["uint64", "int64", "size"].includes(t) ? n : Number(n);
  }
  if (Array.isArray(t)) {
    if (t.length === 2 && t[0] === null)
      return value === null
        ? null
        : jsonValue(value, t[1] as Ref, b, env, depth + 1);
    const v = object(value),
      keys = Object.keys(v);
    if (keys.length !== 1) fail("value");
    const entry = (t as readonly { tag: string; type: Ref }[]).find(
      (e) => e.tag === keys[0],
    );
    if (!entry) return fail("value");
    return {
      kind: entry.tag,
      value: jsonValue(v[keys[0]], entry.type, b, env, depth + 1),
    };
  }
  const r = t as Compound;
  if (r.name) {
    const d = definitions[r.name.slice(4)];
    if (!d) return fail("schema");
    return definitionValue(
      value,
      d,
      b,
      argumentsFor(d, r.typeArguments ?? [], env),
      depth + 1,
    );
  }
  if (r.vector) {
    if (
      !Array.isArray(value) ||
      (r.vector.length !== undefined && value.length !== r.vector.length)
    )
      fail("value");
    const a = value as unknown[];
    b.add(a.length);
    return a.map((v) => jsonValue(v, r.vector!.items, b, env, depth + 1));
  }
  if (r.map) {
    const v = object(value),
      keys = Object.keys(v);
    b.add(keys.length, keys.length * 48);
    return new Map(
      keys.map((k) => [k, jsonValue(v[k], r.map!.values, b, env, depth + 1)]),
    );
  }
  if (r.array) {
    const a = r.array,
      dims = a.dimensions;
    let shape: bigint[], values: unknown[];
    if (Array.isArray(dims) && dims.every((d) => d.length !== undefined)) {
      shape = dims.map((d) => BigInt(d.length!));
      if (!Array.isArray(value)) fail("value");
      values = value as unknown[];
    } else {
      const v = object(value);
      if (
        Object.keys(v).length !== 2 ||
        !Object.hasOwn(v, "shape") ||
        !Object.hasOwn(v, "data") ||
        !Array.isArray(v.shape) ||
        !Array.isArray(v.data)
      )
        fail("value");
      const s = v.shape as unknown[];
      if (s.length > b.limits.maxDimensions) fail("bounds");
      if (
        dims !== undefined &&
        s.length !== (typeof dims === "number" ? dims : dims.length)
      )
        fail("value");
      shape = s.map((v) => int(v, "uint64"));
      values = v.data as unknown[];
    }
    const count = b.shape(shape);
    if (values.length !== count) fail("value");
    const item = substitute(a.items, env);
    if (typeof item === "string" && Object.hasOwn(numeric, item)) {
      const type = item as MrdNumericType,
        d = numeric[type],
        data = arrayStorage(type, count, b);
      for (let i = 0; i < count; i++) {
        const v = jsonValue(values[i], item, b, env, depth + 1);
        if (d.components === 2) {
          const pair = v as number[];
          (data as Float32Array | Float64Array)[i * 2] = pair[0];
          (data as Float32Array | Float64Array)[i * 2 + 1] = pair[1];
        } else if (
          data instanceof BigInt64Array ||
          data instanceof BigUint64Array
        )
          data[i] = v as bigint;
        else data[i] = v as number;
      }
      return { kind: "numeric", type, shape, data, components: d.components };
    }
    b.add(count);
    return {
      kind: "objects",
      shape,
      data: values.map((v) => jsonValue(v, a.items, b, env, depth + 1)),
    };
  }
  return fail("schema");
}
function definitionValue(
  value: unknown,
  d: Definition,
  b: Budget,
  env: Env,
  depth: number,
): unknown {
  if (!d) return fail("schema");
  b.depth(depth);
  if (d.fields) {
    const v = object(value),
      allowed = new Set(d.fields.map((f) => f.name));
    if (Object.keys(v).some((k) => !allowed.has(k))) fail("schema");
    b.add(d.fields.length, d.fields.length * 32);
    const out: Record<string, unknown> = Object.create(null);
    for (const f of d.fields) {
      let x = v[f.name];
      if (!Object.hasOwn(v, f.name)) {
        if (Array.isArray(f.type) && f.type[0] === null) x = null;
        else fail("schema");
      }
      out[f.name] = jsonValue(x, f.type, b, env, depth + 1);
    }
    return out;
  }
  if (d.values) {
    const type = d.base ?? "int32";
    if (d.base && Array.isArray(value)) {
      let flags = 0n;
      for (const v of value) {
        const entry = d.values.find((e) => e.symbol === v);
        if (!entry) fail("value");
        flags |= BigInt(entry!.value);
      }
      return flags;
    }
    if (typeof value === "string") {
      const entry = d.values.find((e) => e.symbol === value);
      if (!entry) fail("value");
      return d.base === "uint64" ? BigInt(entry!.value) : entry!.value;
    }
    const n = int(value, type);
    return type === "uint64" || type === "int64" ? n : Number(n);
  }
  if (d.type !== undefined) return jsonValue(value, d.type, b, env, depth + 1);
  return fail("schema");
}
