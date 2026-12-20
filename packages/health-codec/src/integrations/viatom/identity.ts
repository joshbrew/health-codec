import {
  ViatomError,
  type ViatomInfo,
  type ViatomClassicIdentity,
} from "./types.js";
/** Stable classic INFO pins. Volatile battery/time/FileList values are deliberately not authorization fields. */
export function snapshotViatomIdentity(
  value: ViatomClassicIdentity | undefined,
  family: string,
): ViatomClassicIdentity | undefined {
  if (value === undefined) return;
  const valid = (v: unknown) =>
    typeof v === "string"
      ? v.length > 0 && v.length <= 256
      : typeof v === "number" && Number.isFinite(v);
  if (
    family !== "oxy" ||
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    !["SN", "SoftwareVer", "HardwareVer"].every((k) =>
      Object.hasOwn(value, k),
    ) ||
    Object.keys(value).some(
      (k) =>
        !["SN", "SoftwareVer", "HardwareVer", "BranchCode", "Model"].includes(
          k,
        ),
    ) ||
    ![value.SN, value.SoftwareVer, value.HardwareVer].every(valid) ||
    [value.BranchCode, value.Model].some((v) => v !== undefined && !valid(v))
  )
    throw new ViatomError("input");
  return { ...value };
}
/** Canonical identity check for setup,INFO refresh,file-list refresh and prepared readback. No volatile JSON equality. */
export function pinViatomInfo(
  info: ViatomInfo,
  serial: string | number | undefined,
  pins: ViatomClassicIdentity | undefined,
): void {
  if (
    serial !== undefined &&
    String(info.family === "oxy" ? info.SN : info.serial) !== String(serial)
  )
    throw new ViatomError("ownership");
  if (!pins) return;
  if (info.family !== "oxy") throw new ViatomError("ownership");
  for (const key of [
    "SN",
    "SoftwareVer",
    "HardwareVer",
    "BranchCode",
    "Model",
  ] as const)
    if (pins[key] !== undefined && info[key] !== pins[key])
      throw new ViatomError("ownership");
}
