import { createSource } from "../../core/index.js";
import { KistlerError, type KistlerDatOptions } from "./types.js";
export function kistlerObject(
  v: unknown,
  keys: readonly string[],
): Record<string, unknown> {
  if (
    !v ||
    typeof v !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    throw new KistlerError("input");
  const out: Record<string, unknown> = Object.create(null);
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k)!;
    if (
      typeof k !== "string" ||
      !keys.includes(k) ||
      !d.enumerable ||
      !("value" in d)
    )
      throw new KistlerError("input");
    if (d.value !== undefined) out[k] = d.value;
  }
  return out;
}
function bound(v: unknown, fallback: number, min: number, max: number) {
  const n = v === undefined ? fallback : v;
  if (!Number.isSafeInteger(n) || (n as number) < min || (n as number) > max)
    throw new KistlerError("input");
  return n as number;
}
/** Inert data-only options snapshot. No source read, worker, SDK or download. */
export function validateKistlerDatOptions(input: KistlerDatOptions) {
  const o = kistlerObject(input, [
    "profile",
    "source",
    "signal",
    "batchRows",
    "maxRows",
    "maxFileBytes",
    "maxMemoryBytes",
    "maxBatchBytes",
    "timeoutMs",
    "closeTimeoutMs",
  ]);
  if (
    o.profile !== "observed-dll1-planar-f32-le" ||
    (o.signal !== undefined && !(o.signal instanceof AbortSignal))
  )
    throw new KistlerError("input");
  const s = kistlerObject(o.source, [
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
      throw new KistlerError("input");
  return Object.freeze({
    profile: "observed-dll1-planar-f32-le" as const,
    source: createSource(s as unknown as KistlerDatOptions["source"]),
    signal: o.signal as AbortSignal | undefined,
    batchRows: bound(o.batchRows, 256, 1, 4096),
    maxRows: bound(o.maxRows, 1000000, 0, 10000000),
    maxFileBytes: bound(o.maxFileBytes, 268435456, 32, 8 * 1024 ** 3),
    maxMemoryBytes: bound(o.maxMemoryBytes, 67108864, 32, 268435456),
    maxBatchBytes: bound(o.maxBatchBytes, 1048576, 32, 16777216),
    timeoutMs: bound(o.timeoutMs, 15000, 1, 300000),
    closeTimeoutMs: bound(o.closeTimeoutMs, 2000, 1, 30000),
  });
}
