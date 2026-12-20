import { createSource } from "../../core/index.js";
import {
  TekscanError,
  type TekscanMovieOptions,
  type TekscanExpected,
} from "./types.js";
/** Internal data-only snapshot. Bounds precede source opening or worker creation. */
export function tekscanObject(
  input: unknown,
  keys: readonly string[],
): Record<string, unknown> {
  if (
    !input ||
    typeof input !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(input))
  )
    throw new TekscanError("input");
  const out: Record<string, unknown> = Object.create(null),
    own = Reflect.ownKeys(input);
  if (own.length > keys.length) throw new TekscanError("input");
  for (const key of own) {
    const d = Object.getOwnPropertyDescriptor(input, key)!;
    if (typeof key !== "string" || !keys.includes(key) || !("value" in d))
      throw new TekscanError("input");
    out[key] = d.value;
  }
  return out;
}
function bound(v: unknown, defaultValue: number, min: number, max: number) {
  v ??= defaultValue;
  if (!Number.isSafeInteger(v) || (v as number) < min || (v as number) > max)
    throw new TekscanError("input");
  return v as number;
}
/** Validate and snapshot all parser configuration without opening a file. Source
 * and expected pins are immutable; an optional AbortSignal stays caller-owned. */
export function validateTekscanMovieOptions(
  input: TekscanMovieOptions,
): Readonly<TekscanMovieOptions> {
  const o = tekscanObject(input, [
    "source",
    "expected",
    "signal",
    "maxBytes",
    "maxLineBytes",
    "chunkBytes",
    "timeoutMs",
    "maxCells",
    "maxFrames",
    "maxHeaderBytes",
    "maxFrameBytes",
    "maxTokenCodeUnits",
  ]);
  const e = tekscanObject(o.expected, ["version", "hardware", "sensorType"]);
  for (const k of ["version", "hardware", "sensorType"])
    if (
      typeof e[k] !== "string" ||
      !(e[k] as string).length ||
      (e[k] as string).length > 256 ||
      /[\x00-\x1f\x7f]/.test(e[k] as string)
    )
      throw new TekscanError("input");
  const s = tekscanObject(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport",
  ]);
  for (const k of ["targetUserId", "connectionId", "deviceId", "transport"])
    if (
      typeof s[k] !== "string" ||
      !(s[k] as string).trim() ||
      (s[k] as string).length > 256 ||
      /[\x00-\x1f\x7f]/.test(s[k] as string)
    )
      throw new TekscanError("input");
  let source;
  try {
    source = createSource(s as unknown as TekscanMovieOptions["source"]);
  } catch {
    throw new TekscanError("input");
  }
  if (o.signal !== undefined && !(o.signal instanceof AbortSignal))
    throw new TekscanError("input");
  return Object.freeze({
    source,
    expected: Object.freeze(e) as unknown as TekscanExpected,
    ...(o.signal === undefined ? {} : { signal: o.signal as AbortSignal }),
    maxBytes: bound(o.maxBytes, 268435456, 1, 8589934592),
    maxLineBytes: bound(o.maxLineBytes, 65536, 32, 1048576),
    chunkBytes: bound(o.chunkBytes, 65536, 1, 1048576),
    timeoutMs: bound(o.timeoutMs, 15000, 1, 300000),
    maxCells: bound(o.maxCells, 262144, 1, 1048576),
    maxFrames: bound(o.maxFrames, 1000000, 1, 10000000),
    maxHeaderBytes: bound(o.maxHeaderBytes, 65536, 32, 1048576),
    maxFrameBytes: bound(o.maxFrameBytes, 8388608, 32, 33554432),
    maxTokenCodeUnits: bound(o.maxTokenCodeUnits, 64, 1, 4096),
  });
}
