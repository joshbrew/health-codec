import { snapshotNativeRecord } from "../../../local/native-record.js";
import { hapticsFields } from "../../../local/haptics-request.js";
import { haptxRosSchema } from "./schema.js";
import type {
  HaptxRosDecodeOptions,
  HaptxRosRecord,
  HaptxRosRecordName,
} from "./types.js";
export class HaptxRosError extends Error {
  constructor(readonly code: "input" | "format" | "capacity") {
    super(`HaptX ROS: ${code}`);
    this.name = "HaptxRosError";
  }
}
const fail = (code: "input" | "format" | "capacity"): never => {
  throw new HaptxRosError(code);
};
/** Internal bounds resolver;validates configuration without allocating a source snapshot. */
export function haptxRosDecodeLimits(options: HaptxRosDecodeOptions) {
  const o = hapticsFields(
    options,
    ["maxBytes", "maxValues", "maxDepth", "maxArrayLength"],
    () => new HaptxRosError("input"),
  );
  const bound = (key: string, fallback: number, max: number) => {
    const n = o[key] === undefined ? fallback : o[key];
    if (!Number.isSafeInteger(n) || (n as number) < 1 || (n as number) > max)
      return fail("input");
    return n as number;
  };
  return {
    maxBytes: bound("maxBytes", 1048576, 16777216),
    maxValues: bound("maxValues", 65536, 1000000),
    maxDepth: bound("maxDepth", 32, 64),
    maxArray: bound("maxArrayLength", 4096, 65536),
  };
}
/** Internal single-pass snapshot shared with the passive host envelope reader. */
export function snapshotHaptxRosInput(
  input: unknown,
  options: HaptxRosDecodeOptions,
) {
  return snapshotNativeRecord(input,haptxRosDecodeLimits(options),fail);
}

function validate(type: string, v: unknown): void {
  const vector = type.match(/^(.*)\[(\d*)\]$/);
  if (vector) {
    const scalar = vector[1],
      fixed = vector[2] ? Number(vector[2]) : undefined,
      expected =
        scalar === "float64"
          ? Float64Array.prototype
          : scalar === "int32"
            ? Int32Array.prototype
            : undefined;
    if (
      !Array.isArray(v) &&
      (!expected ||
        !v ||
        typeof v !== "object" ||
        Object.getPrototypeOf(v) !== expected)
    )
      return fail("format");
    const seq = v as readonly unknown[];
    if (fixed !== undefined && seq.length !== fixed) return fail("format");
    for (let i = 0; i < seq.length; i++) validate(scalar, seq[i]);
    return;
  }
  if (type === "float64") {
    if (typeof v !== "number") fail("format");
    return;
  }
  if (type === "string") {
    if (typeof v !== "string") fail("format");
    return;
  }
  if (type === "bool") {
    if (typeof v !== "boolean") fail("format");
    return;
  }
  if (type === "int32" || type === "nanosec") {
    if (
      !Number.isInteger(v) ||
      (v as number) < (type === "int32" ? -2147483648 : 0) ||
      (v as number) > (type === "int32" ? 2147483647 : 999999999)
    )
      fail("format");
    return;
  }
  if (!v || typeof v !== "object" || Array.isArray(v) || ArrayBuffer.isView(v))
    return fail("format");
  const fields = haptxRosSchema[type as HaptxRosRecordName];
  if (!fields) return fail("input");
  const obj = v as Record<string, unknown>;
  for (const [key, field] of Object.entries(fields)) {
    if (!Object.hasOwn(obj, key)) return fail("format");
    validate(field, obj[key]);
  }
  const pair =
    type === "FingerBrakeState"
      ? ["name", "activated"]
      : type === "TactorState"
        ? ["tactor_id", "inflation"]
        : type === "TactorGroupState"
          ? ["tactor_group", "inflation"]
          : undefined;
  if (pair) {
    const ids = obj[pair[0]] as readonly unknown[],
      values = obj[pair[1]] as readonly unknown[];
    if (ids.length !== values.length || new Set(ids).size !== ids.length)
      return fail("format");
  }
}
/** Internal validation of an already owned snapshot;does not copy or normalize it again. */
export function checkedHaptxRosValue<K extends HaptxRosRecordName>(
  type: K,
  value: unknown,
): HaptxRosRecord<K>["data"] {
  validate(type, value);
  return value as HaptxRosRecord<K>["data"];
}
/** Validate an already decoded ROS2 DTO in one bounded owned snapshot. No SDK,ROS runtime,network,publisher or timer is created.
 * FullHandState uses required empty nested arrays for unused components. Unknown fields remain on data/raw;raw float64 values
 * are not clamped,normalized or treated as actuator commands. Typed arrays are copied but remain mutable views.
 */
export function decodeHaptxRosRecord<K extends HaptxRosRecordName>(
  type: K,
  input: unknown,
  options: HaptxRosDecodeOptions = {},
): HaptxRosRecord<K> {
  if (typeof type !== "string" || !Object.hasOwn(haptxRosSchema, type))
    return fail("input");
  try {
    const { value } = snapshotHaptxRosInput(input, options);
    validate(type, value);
    return Object.freeze({
      type,
      data: value as HaptxRosRecord<K>["data"],
      raw: Object.freeze({ value }),
    });
  } catch (error) {
    if (error instanceof HaptxRosError) throw error;
    // Detached views and other invalid native objects never leak host exception text.
    return fail("format");
  }
}
