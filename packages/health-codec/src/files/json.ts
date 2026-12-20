import { utf8Length } from "./binary.js";
export type JsonValue =
  | null
  | boolean
  | number
  | string
  | readonly JsonValue[]
  | { readonly [key: string]: JsonValue };
/** Explicit metadata mode retains unsafe lexical JSON integers as native bigint;default readers stay strict. */
export type LosslessJsonValue =
  | null
  | boolean
  | number
  | bigint
  | string
  | readonly LosslessJsonValue[]
  | { readonly [key: string]: LosslessJsonValue };
export function parseBoundedJson(
  text: string,
  maxValues: number,
  maxDepth: number,
  error: (code: "format" | "capacity") => Error,
): JsonValue;
export function parseBoundedJson(
  text: string,
  maxValues: number,
  maxDepth: number,
  error: (code: "format" | "capacity") => Error,
  options: { readonly unsafeIntegers: "bigint"; readonly nonFinite?: "number" },
): LosslessJsonValue;
export function parseBoundedJson(
  text: string,
  maxValues: number,
  maxDepth: number,
  error: (code: "format" | "capacity") => Error,
  options:
    { readonly nonFinite: "number" } | { readonly unsafeIntegers: "number" },
): JsonValue;
/** Bounded JSON with duplicate-key rejection. Default readers reject unsafe integers;
 * explicit bigint/IEEE754 protocol modes preserve their respective native number semantics. */
export function parseBoundedJson(
  text: string,
  maxValues: number,
  maxDepth: number,
  error: (code: "format" | "capacity") => Error,
  options?: {
    /** Explicit IEEE754 protocol boundary only;typed integer fields must still enforce safe integer ranges. */
    readonly unsafeIntegers?: "bigint" | "number";
    readonly nonFinite?: "number";
  },
): LosslessJsonValue {
  let at = 0,
    count = 0;
  const fail = (): never => {
    throw error("format");
  };
  const ws = () => {
    while (at < text.length && " \r\n\t".includes(text[at])) at++;
  };
  const charge = () => {
    if (++count > maxValues) throw error("capacity");
  };
  const string = (): string => {
    const start = at++;
    let escaped = false;
    while (at < text.length) {
      const c = text[at++];
      if (!escaped && c === '"') {
        try {
          const s = JSON.parse(text.slice(start, at));
          utf8Length(s);
          return s;
        } catch {
          return fail();
        }
      }
      if (!escaped && c === "\\") escaped = true;
      else escaped = false;
    }
    return fail();
  };
  const numeric = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;
  const read = (depth: number): LosslessJsonValue => {
    if (depth > maxDepth) throw error("capacity");
    charge();
    ws();
    const c = text[at];
    if (c === '"') return string();
    // Explicit Python JSON export boundary only. Default callers remain strict JSON.
    if (options?.nonFinite === "number")
      for (const [token, value] of [
        ["NaN", NaN],
        ["Infinity", Infinity],
        ["-Infinity", -Infinity],
      ] as const) {
        if (text.startsWith(token, at)) {
          at += token.length;
          return value;
        }
      }
    if (c === "{" || c === "[") {
      const object = c === "{",
        result: Record<string, LosslessJsonValue> | LosslessJsonValue[] = object
          ? Object.create(null)
          : [];
      at++;
      ws();
      if (text[at] === (object ? "}" : "]")) {
        at++;
        return Object.freeze(result);
      }
      while (true) {
        if (object) {
          if (text[at] !== '"') return fail();
          charge();
          const k = string();
          ws();
          if (text[at++] !== ":" || Object.hasOwn(result, k)) return fail();
          (result as Record<string, LosslessJsonValue>)[k] = read(depth + 1);
        } else (result as LosslessJsonValue[]).push(read(depth + 1));
        ws();
        const next = text[at++];
        if (next === (object ? "}" : "]")) return Object.freeze(result);
        if (next !== ",") return fail();
        ws();
      }
    }
    for (const [token, value] of [
      ["true", true],
      ["false", false],
      ["null", null],
    ] as const)
      if (text.startsWith(token, at)) {
        at += token.length;
        return value;
      }
    numeric.lastIndex = at;
    const m = numeric.exec(text);
    if (!m) return fail();
    at = numeric.lastIndex;
    const n = Number(m[0]);
    if (
      !Number.isFinite(n) ||
      (Number.isInteger(n) &&
        !Number.isSafeInteger(n) &&
        options?.unsafeIntegers !== "number")
    ) {
      if (options?.unsafeIntegers === "bigint" && /^-?\d+$/.test(m[0])) {
        if (m[0].length > 4096) throw error("capacity");
        return BigInt(m[0]);
      }
      return fail();
    }
    // Reject lexical integers that rounded into the safe range via a fraction/exponent.
    const [mantissa, exponent = "0"] = m[0].toLowerCase().split("e"),
      digits = mantissa.replace("-", "").replace(".", ""),
      scale = Number(exponent) - (mantissa.split(".")[1]?.length ?? 0);
    if (Number.isInteger(n) && scale < 0) {
      const tail = -scale;
      if (
        tail > digits.length
          ? !/^0+$/.test(digits)
          : !/^0*$/.test(digits.slice(-tail))
      )
        return fail();
    }
    return n;
  };
  const value = read(0);
  ws();
  if (at !== text.length) return fail();
  return value;
}
