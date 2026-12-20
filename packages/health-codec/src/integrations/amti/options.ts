import { createSource } from "../../core/index.js";
import { AmtiError, type AmtiBsfOptions } from "./types.js";
export function amtiObject(
  value: unknown,
  keys: readonly string[],
): Record<string, unknown> {
  if (
    !value ||
    typeof value !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(value))
  )
    throw new AmtiError("input");
  const out: Record<string, unknown> = Object.create(null);
  for (const k of Reflect.ownKeys(value)) {
    const d = Object.getOwnPropertyDescriptor(value, k)!;
    if (
      typeof k !== "string" ||
      !keys.includes(k) ||
      !d.enumerable ||
      !("value" in d)
    )
      throw new AmtiError("input");
    if (d.value !== undefined) out[k] = d.value;
  }
  return out;
}
const bound = (v: unknown, fallback: number, min: number, max: number) => {
  const n = v === undefined ? fallback : v;
  if (!Number.isSafeInteger(n) || (n as number) < min || (n as number) > max)
    throw new AmtiError("input");
  return n as number;
};
/** Inert data-only snapshot;source identity comes from authorization,never participant text in the file. */
export function validateAmtiBsfOptions(input: AmtiBsfOptions) {
  const o = amtiObject(input, [
    "profile",
    "source",
    "signal",
    "batchRows",
    "maxFileBytes",
    "maxMemoryBytes",
    "maxBatchBytes",
    "maxInstruments",
    "maxRows",
    "timeoutMs",
    "closeTimeoutMs",
  ]);
  if (
    o.profile !== "bsf105-968-948-le" ||
    (o.signal !== undefined && !(o.signal instanceof AbortSignal))
  )
    throw new AmtiError("input");
  const s = amtiObject(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport",
  ]);
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"])
    if (
      typeof s[key] !== "string" ||
      !(s[key] as string).trim() ||
      (s[key] as string).length > 256 ||
      /[\x00-\x1f\x7f]/.test(s[key] as string)
    )
      throw new AmtiError("input");
  return Object.freeze({
    profile: "bsf105-968-948-le" as const,
    source: createSource(s as unknown as AmtiBsfOptions["source"]),
    signal: o.signal as AbortSignal | undefined,
    batchRows: bound(o.batchRows, 256, 1, 4096),
    maxFileBytes: bound(o.maxFileBytes, 268435456, 972, 8 * 1024 ** 3),
    maxMemoryBytes: bound(o.maxMemoryBytes, 67108864, 972, 268435456),
    maxBatchBytes: bound(o.maxBatchBytes, 1048576, 256, 16777216),
    maxInstruments: bound(o.maxInstruments, 16, 1, 64),
    maxRows: bound(o.maxRows, 1000000, 0, 10000000),
    timeoutMs: bound(o.timeoutMs, 15000, 1, 300000),
    closeTimeoutMs: bound(o.closeTimeoutMs, 2000, 1, 30000),
  });
}
