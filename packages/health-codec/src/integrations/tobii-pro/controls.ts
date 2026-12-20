import {
  TobiiProError,
  tobiiProControlGroups,
  type TobiiProValue,
} from "./types.js";
import { snapshotTobiiProValue } from "./codec.js";
import type {
  TobiiProControl,
  TobiiProCalibrationMode,
} from "./control-types.js";
export function tobiiProControlPolicy(input: readonly TobiiProControl[] = []) {
  if (
    !Array.isArray(input) ||
    input.length > 3 ||
    new Set(input).size !== input.length ||
    input.some((v) => !tobiiProControlGroups.includes(v))
  )
    throw new TobiiProError("input");
  return Object.freeze([...input]);
}
const statuses = new Set([
  "calibration_status_failure",
  "calibration_status_success",
  "calibration_status_success_left_eye",
  "calibration_status_success_right_eye",
]);
const validities = new Set([
  "validity_invalid_and_not_used",
  "validity_valid_but_not_used",
  "validity_valid_and_used",
]);
const record = (v: unknown): v is Record<string, any> =>
  !!v &&
  typeof v === "object" &&
  !Array.isArray(v) &&
  !(v instanceof Uint8Array);
const text = (v: unknown, empty = false) =>
  typeof v === "string" &&
  (empty || v.length > 0) &&
  v.length <= 4096 &&
  !/[\x00-\x1f\x7f]/.test(v);
const point = (v: unknown, n: number, finite = false) =>
  Array.isArray(v) &&
  v.length === n &&
  v.every((x) => typeof x === "number" && (!finite || Number.isFinite(x)));
function fields(input: unknown, keys: readonly string[]) {
  if (
    !record(input) ||
    Reflect.ownKeys(input).length !== keys.length ||
    keys.some((k) => !Object.hasOwn(input, k))
  )
    throw new TobiiProError("input");
  for (const k of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, k)!;
    if (
      typeof k !== "string" ||
      !keys.includes(k) ||
      !d.enumerable ||
      !("value" in d)
    )
      throw new TobiiProError("input");
  }
  return input;
}
export function tobiiProControlArgument(
  method: string,
  value: unknown,
  mode: TobiiProCalibrationMode | null,
): TobiiProValue {
  if (
    [
      "getSystemTimeStamp",
      "getAllGazeOutputFrequencies",
      "getGazeOutputFrequency",
      "getAllEyeTrackingModes",
      "getEyeTrackingMode",
      "getDisplayArea",
      "retrieveCalibrationData",
      "clearAppliedLicenses",
      "calibrationCompute",
      "calibrationLeave",
    ].includes(method)
  ) {
    if (value !== undefined) throw new TobiiProError("input");
    return null;
  }
  if (method === "setGazeOutputFrequency") {
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0)
      throw new TobiiProError("input");
    return value;
  }
  if (method === "setEyeTrackingMode" || method === "setDeviceName") {
    if (!text(value, method === "setDeviceName"))
      throw new TobiiProError("input");
    return value as string;
  }
  if (method === "setDisplayArea") {
    const o = fields(value, ["bottom_left", "top_left", "top_right"]);
    if (!Object.values(o).every((v) => point(v, 3, true)))
      throw new TobiiProError("input");
    return snapshotTobiiProValue(o, 4096);
  }
  const blob = (v: unknown) => {
    if (
      !(v instanceof Uint8Array) ||
      !(v.buffer instanceof ArrayBuffer) ||
      !v.byteLength ||
      v.byteLength > 1048576
    )
      throw new TobiiProError("input");
    return Uint8Array.from(v);
  };
  if (method === "applyCalibrationData") return blob(value);
  if (method === "applyLicenses") {
    if (!Array.isArray(value) || !value.length || value.length > 16)
      throw new TobiiProError("input");
    let bytes = 0;
    for (const v of value) {
      if (
        !(v instanceof Uint8Array) ||
        !v.byteLength ||
        v.byteLength > 1048576 - bytes
      )
        throw new TobiiProError("input");
      bytes += v.byteLength;
    }
    return value.map(blob);
  }
  if (method === "calibrationEnter") {
    if (value !== "screen" && value !== "monocular")
      throw new TobiiProError("input");
    return value;
  }
  if (method === "calibrationCollect" || method === "calibrationDiscard") {
    const o = fields(
      value,
      mode === "monocular" ? ["x", "y", "eye"] : ["x", "y"],
    );
    if (
      !["x", "y"].every(
        (k) =>
          typeof o[k] === "number" &&
          Number.isFinite(o[k]) &&
          o[k] >= 0 &&
          o[k] <= 1,
      ) ||
      (mode === "monocular" &&
        ![
          "selected_eye_left",
          "selected_eye_right",
          "selected_eye_both",
        ].includes(o.eye))
    )
      throw new TobiiProError("input");
    return snapshotTobiiProValue(o, 4096);
  }
  throw new TobiiProError("input");
}
/** Normalizes only SDK object properties into the existing wire dictionary. Bounds/checks complete expected outputs;no numeric/string repair or omitted samples. */
export function validateTobiiProControlResult<
  M extends keyof import("./control-types.js").TobiiProControlResults,
>(
  method: M,
  input: unknown,
): import("./control-types.js").TobiiProControlResults[M];
export function validateTobiiProControlResult(
  method: string,
  input: unknown,
): unknown {
  const value: unknown = snapshotTobiiProValue(input, 4194304);
  if (
    [
      "setGazeOutputFrequency",
      "setEyeTrackingMode",
      "setDisplayArea",
      "setDeviceName",
      "applyCalibrationData",
      "clearAppliedLicenses",
      "calibrationEnter",
      "calibrationDiscard",
      "calibrationLeave",
    ].includes(method)
  ) {
    if (value !== null) throw new TobiiProError("format");
    return undefined;
  }
  if (method === "getSystemTimeStamp") {
    if (!(
      (typeof value === "number" && Number.isSafeInteger(value)) ||
      (typeof value === "bigint" && value >= -(1n << 63n) && value < 1n << 63n)
    ))
      throw new TobiiProError("format");
    return value;
  }
  if (method === "getGazeOutputFrequency") {
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0)
      throw new TobiiProError("format");
    return value;
  }
  if (method === "getAllGazeOutputFrequencies") {
    if (
      !Array.isArray(value) ||
      value.length > 256 ||
      value.some((v) => typeof v !== "number" || !Number.isFinite(v) || v <= 0)
    )
      throw new TobiiProError("format");
    return value;
  }
  if (method === "getEyeTrackingMode") {
    if (!text(value)) throw new TobiiProError("format");
    return value;
  }
  if (method === "getAllEyeTrackingModes") {
    if (
      !Array.isArray(value) ||
      value.length > 256 ||
      value.some((v) => !text(v))
    )
      throw new TobiiProError("format");
    return value;
  }
  if (method === "getDisplayArea") {
    if (
      !record(value) ||
      !["bottom_left", "bottom_right", "top_left", "top_right"].every((k) =>
        point(value[k], 3),
      ) ||
      typeof value.width !== "number" ||
      typeof value.height !== "number"
    )
      throw new TobiiProError("format");
    return value;
  }
  if (method === "retrieveCalibrationData") {
    if (
      value !== null &&
      (!(value instanceof Uint8Array) || value.byteLength > 1048576)
    )
      throw new TobiiProError("format");
    return value;
  }
  if (method === "applyLicenses") {
    if (!Array.isArray(value) || value.length > 16)
      throw new TobiiProError("format");
    let bytes = 0;
    for (const v of value) {
      if (
        !record(v) ||
        !record(v.license_key) ||
        !(v.license_key.key_string instanceof Uint8Array) ||
        !text(v.validation_result) ||
        v.license_key.key_string.length > 1048576 - bytes
      )
        throw new TobiiProError("format");
      bytes += v.license_key.key_string.length;
    }
    return value;
  }
  if (method === "calibrationCollect") {
    if (typeof value !== "string" || !statuses.has(value))
      throw new TobiiProError("format");
    return value;
  }
  if (method === "calibrationCompute") {
    if (
      !record(value) ||
      !statuses.has(value.status) ||
      !Array.isArray(value.calibration_points) ||
      value.calibration_points.length > 64
    )
      throw new TobiiProError("format");
    let samples = 0;
    for (const p of value.calibration_points) {
      if (
        !record(p) ||
        !point(p.position_on_display_area, 2) ||
        !Array.isArray(p.calibration_samples) ||
        p.calibration_samples.length > 512 - samples
      )
        throw new TobiiProError("format");
      samples += p.calibration_samples.length;
      for (const s of p.calibration_samples)
        if (
          !record(s) ||
          !["left_eye", "right_eye"].every(
            (eye) =>
              record(s[eye]) &&
              point(s[eye].position_on_display_area, 2) &&
              validities.has(s[eye].validity),
          )
        )
          throw new TobiiProError("format");
    }
    return value;
  }
  throw new TobiiProError("input");
}
/** Bounded reported enumeration only. Original SDK order/duplicates remain;no selection/subscription/owner inference. */
export function validateTobiiProDiscovery(
  input: unknown,
  maxDevices = 64,
): Omit<import("./control-types.js").TobiiProDiscovery, "complete" | "close"> {
  const v: unknown = snapshotTobiiProValue(input, 1048576);
  if (
    !record(v) ||
    v.packageVersion !== "2.1.0" ||
    !text(v.sdkVersion) ||
    !Array.isArray(v.pythonVersion) ||
    v.pythonVersion.length !== 3 ||
    !v.pythonVersion.every((x) => Number.isSafeInteger(x) && x >= 0) ||
    !Array.isArray(v.devices) ||
    v.devices.length > maxDevices
  )
    throw new TobiiProError("format");
  for (const d of v.devices)
    if (
      !record(d) ||
      ![
        "address",
        "serial_number",
        "device_name",
        "model",
        "firmware_version",
        "runtime_version",
      ].every((k) => text(d[k], true)) ||
      !d.address ||
      !d.serial_number ||
      !Array.isArray(d.device_capabilities) ||
      d.device_capabilities.length > 64 ||
      !d.device_capabilities.every((x) => text(x))
    )
      throw new TobiiProError("format");
  return v as unknown as Omit<
    import("./control-types.js").TobiiProDiscovery,
    "complete" | "close"
  >;
}
