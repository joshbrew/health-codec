import type { SourceIdentity } from "../../core/index.js";
import {
  EyeLinkError,
  type EyeLinkBatch,
  type EyeLinkKind,
  type EyeLinkProfile,
} from "./types.js";
import { eyeLinkSchemas, eyeLinkEyeSchema } from "./schema.js";
export const eyeLinkMissingData = -32768;
export const eyeLinkClock = Object.freeze({
  unit: "ms",
  epoch: null,
  domain: "eyelink-tracker",
} as const);
const fail = (): never => {
  throw new EyeLinkError("format");
};
/** Inspect descriptors before values: getters, symbols, hidden fields and exotic prototypes reject without evaluation. */
function object(v: unknown): Record<string, unknown> {
  if (
    !v ||
    typeof v !== "object" ||
    Array.isArray(v) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    return fail();
  const out: Record<string, unknown> = Object.create(null);
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k)!;
    if (typeof k !== "string" || !d.enumerable || !("value" in d))
      return fail();
    out[k] = d.value;
  }
  return out;
}
function exact(v: unknown, keys: readonly string[]) {
  const o = object(v);
  if (
    Object.keys(o).length !== keys.length ||
    keys.some((k) => !Object.hasOwn(o, k))
  )
    return fail();
  return o;
}
function array(v: unknown, max: number): unknown[] {
  if (
    !Array.isArray(v) ||
    v.length > max ||
    Reflect.ownKeys(v).length !== v.length + 1
  )
    return fail();
  const out: unknown[] = [];
  for (let i = 0; i < v.length; i++) {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !d.enumerable || !("value" in d)) return fail();
    out.push(d.value);
  }
  return out;
}
const integer = (v: unknown) =>
  typeof v === "number" && Number.isSafeInteger(v);
const text = (v: unknown, max = 2048): v is string =>
  typeof v === "string" &&
  v.length > 0 &&
  v.length <= max &&
  !/[\x00-\x1f\x7f]/.test(v);
/** Owner identity snapshot; no patient or device association is derived from sensor bytes. */
export function eyeLinkSource(v: unknown): Readonly<SourceIdentity> {
  const o = exact(v, ["targetUserId", "connectionId", "deviceId", "transport"]);
  if (Object.values(o).some((v) => !text(v)) || o.transport !== "native")
    throw new EyeLinkError("input");
  return Object.freeze({
    targetUserId: o.targetUserId as string,
    connectionId: o.connectionId as string,
    deviceId: o.deviceId as string,
    transport: "native",
  });
}
function fields(
  v: unknown,
  schema: Readonly<Record<string, string>>,
): Record<string, unknown> {
  const o = exact(v, Object.keys(schema)),
    out: Record<string, unknown> = {};
  for (const [k, type] of Object.entries(schema)) {
    const value = o[k];
    if (type === "eye")
      out[k] = value === null ? null : fields(value, eyeLinkEyeSchema);
    else if (["xy", "xyz", "numbers", "integers"].includes(type)) {
      const a = array(
        value,
        type === "numbers"
          ? 64
          : type === "integers"
            ? 8
            : type === "xy"
              ? 2
              : 3,
      );
      if (
        (type === "xy" && a.length !== 2) ||
        (type === "xyz" && a.length !== 3) ||
        a.some((n) =>
          type === "integers" ? !integer(n) : typeof n !== "number",
        )
      )
        return fail();
      out[k] = a;
    } else {
      if (
        type === "number"
          ? typeof value !== "number"
          : type === "integer"
            ? !integer(value)
            : type === "time"
              ? !(integer(value) || typeof value === "bigint")
              : type === "boolean"
                ? typeof value !== "boolean"
                : type === "text"
                  ? typeof value !== "string" || value.length > 4096
                  : true
      )
        return fail();
      out[k] = value;
    }
  }
  return out;
}
const codes: Record<EyeLinkKind, readonly number[]> = {
  sample: [200],
  eyeEvent: [3, 4, 5, 6, 7, 8, 9],
  raw: [],
  message: [24],
  button: [25],
  input: [28],
  lost: [63],
};
/** Strict, bounded snapshot of admitted getter results. Preserves NaN/Infinity/-0 and missing sentinels.
 * Unknown record kinds/fields fail explicitly; new SDK fields require an intentional schema extension.
 * Bounds:1..64 records;head-data64 numbers;button lists8;message4096 UTF-16 units.
 */
export function snapshotEyeLinkBatch(
  value: unknown,
  owner: SourceIdentity,
): EyeLinkBatch {
  const o = exact(value, ["source", "clock", "records"]),
    source = eyeLinkSource(o.source),
    pinned = eyeLinkSource(owner);
  if (
    Object.keys(source).some(
      (k) =>
        source[k as keyof SourceIdentity] !== pinned[k as keyof SourceIdentity],
    )
  )
    throw new EyeLinkError("ownership");
  const clock = exact(o.clock, ["unit", "epoch", "domain"]);
  if (
    clock.unit !== "ms" ||
    clock.epoch !== null ||
    clock.domain !== "eyelink-tracker"
  )
    return fail();
  const records = array(o.records, 64);
  if (!records.length) return fail();
  let last = -1;
  const result = records.map((value) => {
    const r = exact(value, ["kind", "sequence", "data"]);
    if (
      typeof r.kind !== "string" ||
      !Object.hasOwn(eyeLinkSchemas, r.kind) ||
      !integer(r.sequence) ||
      (r.sequence as number) <= last
    )
      return fail();
    last = r.sequence as number;
    const kind = r.kind as EyeLinkKind,
      data = fields(r.data, eyeLinkSchemas[kind]);
    if (kind !== "raw" && !codes[kind].includes(data.getType as number))
      return fail();
    return { kind, sequence: last, data };
  });
  // Runtime schema and kind-specific code checks above establish the mapped union.
  return {
    source,
    clock: eyeLinkClock,
    records: result,
  } as unknown as EyeLinkBatch;
}
export function snapshotEyeLinkProfile(
  value: unknown,
  address: string,
): EyeLinkProfile {
  const o = exact(value, [
    "address",
    "sdkVersion",
    "trackerVersion",
    "pupilUnit",
  ]);
  if (
    ![o.address, o.sdkVersion, o.trackerVersion].every((v) => text(v)) ||
    !["area-arbitrary", "diameter-arbitrary", "unknown"].includes(
      o.pupilUnit as string,
    )
  )
    return fail();
  if (o.address !== address) throw new EyeLinkError("ownership");
  return { ...o } as unknown as EyeLinkProfile;
}
