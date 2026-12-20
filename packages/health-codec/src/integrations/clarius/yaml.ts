import { HealthImportError as E, utf8Length } from "../../files/binary.js";
import { fields, uint } from "./codec.js";
import type {
  ClariusSidecarParseOptions,
  ClariusSidecarValue as V,
  ClariusSidecarObject,
} from "./sidecar-types.js";
export function parseOptions(input: ClariusSidecarParseOptions = {}) {
  const o = fields(input, [
    "maxDocumentBytes",
    "maxValues",
    "maxDepth",
    "maxLineBytes",
    "magnetometerUnit",
  ]);
  if (
    o.magnetometerUnit !== undefined &&
    !["unresolved", "gauss", "earth-field-normalized"].includes(
      o.magnetometerUnit as string,
    )
  )
    throw new E("input");
  return Object.freeze({
    maxDocumentBytes: uint(
      o.maxDocumentBytes === undefined ? 1048576 : o.maxDocumentBytes,
      1,
      16777216,
    ),
    maxValues: uint(
      o.maxValues === undefined ? 200000 : o.maxValues,
      1,
      1000000,
    ),
    maxDepth: uint(o.maxDepth === undefined ? 32 : o.maxDepth, 1, 64),
    maxLineBytes: uint(
      o.maxLineBytes === undefined ? 65536 : o.maxLineBytes,
      1,
      1048576,
    ),
    magnetometerUnit: (o.magnetometerUnit ?? "unresolved") as
      "unresolved" | "gauss" | "earth-field-normalized",
  });
}
export function textBytes(text: string) {
  try {
    return utf8Length(text);
  } catch {
    throw new E("format");
  }
}
/** Native scalar rules only:units/dates/plain words stay strings;no Date objects,alias expansion or constructors. */
function scalar(s: string): V {
  if (!s) return null;
  if (s[0] === '"') {
    try {
      const v = JSON.parse(s);
      if (typeof v !== "string") throw 0;
      textBytes(v);
      return v;
    } catch {
      throw new E("format");
    }
  }
  if (s[0] === "'") {
    if (s.at(-1) !== "'") throw new E("format");
    const inner = s.slice(1, -1);
    if (/(^|[^'])'([^']|$)/.test(inner)) throw new E("format");
    return inner.replace(/''/g, "'");
  }
  if (/^[!&*]|^<<\s*:|^[|>]/.test(s)) throw new E("unsupported");
  if (/^(?:null|~)$/i.test(s)) return null;
  if (/^(?:true|false)$/i.test(s)) return s.toLowerCase() === "true";
  if (/^[+-]?\.inf$/i.test(s)) return s[0] === "-" ? -Infinity : Infinity;
  if (/^\.nan$/i.test(s)) return NaN;
  if (/^[+-]?\d+$/.test(s)) {
    if (s.length > 4096) throw new E("capacity");
    const n = Number(s);
    return Number.isSafeInteger(n) ? n : BigInt(s);
  }
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) {
    const n = Number(s);
    if (
      !Number.isFinite(n) ||
      (Number.isInteger(n) && !Number.isSafeInteger(n))
    )
      throw new E("format");
    return n;
  }
  return s;
}
function unquoteKey(s: string): string {
  s = s.trim();
  const v = s[0] === '"' || s[0] === "'" ? scalar(s) : s;
  if (typeof v !== "string" || !v || v === "<<") throw new E("format");
  if (/^[!&*{[]/.test(v)) throw new E("unsupported");
  return v;
}
/** Find a separator outside quotes and nested flow collections. */
function split(text: string, separator: string): string[] {
  let start = 0,
    depth = 0,
    quote = "",
    escaped = false,
    tokenStart = true;
  const parts: string[] = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (quote === '"' && c === "\\" && !escaped) {
        escaped = true;
        continue;
      }
      if (c === quote && !escaped) {
        if (quote === "'" && text[i + 1] === "'") {
          i++;
          continue;
        }
        quote = "";
      }
      escaped = false;
      continue;
    }
    if ((c === '"' || c === "'") && tokenStart) {
      quote = c;
      tokenStart = false;
      continue;
    }
    if (c === "{" || c === "[") depth++;
    if (c === "}" || c === "]") {
      if (--depth < 0) throw new E("format");
    }
    if (c === separator && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
    if (":,{[".includes(c)) tokenStart = true;
    else if (!/\s/.test(c)) tokenStart = false;
  }
  if (quote || depth) throw new E("format");
  parts.push(text.slice(start));
  return parts;
}
function comment(text: string): string {
  let q = "",
    escape = false,
    tokenStart = true;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (q === '"' && c === "\\" && !escape) {
        escape = true;
        continue;
      }
      if (c === q && !escape) {
        if (q === "'" && text[i + 1] === "'") {
          i++;
          continue;
        }
        q = "";
      }
      escape = false;
    } else if ((c === '"' || c === "'") && tokenStart) {
      q = c;
      tokenStart = false;
    } else if (c === "#" && (i === 0 || /\s/.test(text[i - 1])))
      return text.slice(0, i).trimEnd();
    else if (":,{[".includes(c)) tokenStart = true;
    else if (!/\s/.test(c)) tokenStart = false;
  }
  return text.trimEnd();
}
/** Selected Clarius mapping/sequence/flow dialect,including its non-YAML concatenated TGC scalar.
 * Deliberately not a general YAML loader:tags,anchors,aliases,merge keys and multiline scalars reject. */
export function parseNativeYaml(
  text: string,
  options: ReturnType<typeof parseOptions>,
): ClariusSidecarObject {
  if (typeof text !== "string") throw new E("input");
  if (
    text.length > options.maxDocumentBytes ||
    textBytes(text) > options.maxDocumentBytes
  )
    throw new E("capacity");
  let values = 0;
  const charge = () => {
    if (++values > options.maxValues) throw new E("capacity");
  };
  const rows: { indent: number; body: string }[] = [];
  let sawEnd = false;
  for (const original of text.split(/\r\n|\n|\r/)) {
    if (textBytes(original) > options.maxLineBytes) throw new E("capacity");
    let s = original;
    if (rows.length === 0 && s.charCodeAt(0) === 0xfeff) s = s.slice(1);
    if (/^ *\t/.test(s) || s.includes("\0")) throw new E("format");
    const body = comment(s).trim();
    if (!body) continue;
    if (body === "---" || body === "...") {
      sawEnd = rows.length > 0;
      continue;
    }
    if (sawEnd) throw new E("format");
    rows.push({ indent: s.length - s.trimStart().length, body });
  }
  function flow(s: string, depth: number, key?: string): V {
    if (depth > options.maxDepth) throw new E("capacity");
    charge();
    s = s.trim();
    if (key === "tgc" && s[0] !== '"' && s[0] !== "'") return s;
    if (s[0] === "{") {
      if (s.at(-1) !== "}") throw new E("format");
      const result: Record<string, V> = Object.create(null),
        inside = s.slice(1, -1).trim();
      if (inside)
        for (const part of split(inside, ",")) {
          const pieces = split(part, ":");
          if (pieces.length < 2) throw new E("format");
          const k = unquoteKey(pieces.shift()!);
          charge();
          if (Object.hasOwn(result, k)) throw new E("format");
          result[k] = flow(pieces.join(":"), depth + 1, k);
        }
      return Object.freeze(result);
    }
    if (s[0] === "[") {
      if (s.at(-1) !== "]") throw new E("format");
      const inside = s.slice(1, -1).trim();
      return Object.freeze(
        inside ? split(inside, ",").map((x) => flow(x, depth + 1)) : [],
      );
    }
    return scalar(s);
  }
  function block(
    at: number,
    indent: number,
    depth: number,
  ): { value: V; next: number } {
    if (rows[at].body.startsWith("{") || rows[at].body.startsWith("["))
      return { value: flow(rows[at].body, depth), next: at + 1 };
    if (depth > options.maxDepth) throw new E("capacity");
    charge();
    const sequence = rows[at].body === "-" || rows[at].body.startsWith("- ");
    const result: Record<string, V> | V[] = sequence ? [] : Object.create(null);
    while (at < rows.length && rows[at].indent === indent) {
      const row = rows[at];
      if (sequence) {
        if (row.body !== "-" && !row.body.startsWith("- "))
          throw new E("format");
        const rest = row.body.slice(1).trim();
        if (rest) (result as V[]).push(flow(rest, depth + 1));
        else if (rows[at + 1]?.indent > indent) {
          const child = block(at + 1, rows[at + 1].indent, depth + 1);
          (result as V[]).push(child.value);
          at = child.next;
          continue;
        } else (result as V[]).push(null);
      } else {
        const pieces = split(row.body, ":");
        if (pieces.length < 2) throw new E("format");
        const key = unquoteKey(pieces.shift()!);
        charge();
        if (Object.hasOwn(result, key)) throw new E("format");
        const rest = pieces.join(":").trim();
        if (rest)
          (result as Record<string, V>)[key] = flow(rest, depth + 1, key);
        else if (rows[at + 1]?.indent > indent) {
          const child = block(at + 1, rows[at + 1].indent, depth + 1);
          (result as Record<string, V>)[key] = child.value;
          at = child.next;
          continue;
        } else (result as Record<string, V>)[key] = null;
      }
      at++;
      if (at < rows.length && rows[at].indent > indent) throw new E("format");
    }
    return { value: Object.freeze(result), next: at };
  }
  if (!rows.length) return Object.freeze(Object.create(null));
  if (rows[0].indent !== 0) throw new E("format");
  const parsed = block(0, 0, 0);
  if (
    parsed.next !== rows.length ||
    !parsed.value ||
    typeof parsed.value !== "object" ||
    Array.isArray(parsed.value)
  )
    throw new E("format");
  return parsed.value as ClariusSidecarObject;
}
export function object(v: unknown): v is ClariusSidecarObject {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
