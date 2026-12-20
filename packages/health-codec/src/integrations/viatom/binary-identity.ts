import { ViatomError, type ViatomInfo } from "./types.js";
import { decodeViatomInfo, viatomBytes } from "./codec.js";
/** Optional OxyII stable INFO snapshot. Native calendar, negotiated packet length and reserved/extension bytes are volatile, not identity pins. */
export function snapshotViatomBinaryIdentity(
  input: Uint8Array | undefined,
  family: string,
): Uint8Array | undefined {
  if (input === undefined) return;
  if (family !== "oxy2") throw new ViatomError("input");
  const raw = viatomBytes(input, 38, 8192),
    known = decodeViatomInfo("oxy2", raw);
  if (known.family !== "oxy2" || !known.serialBytes.length)
    throw new ViatomError("input");
  return raw;
}
/** One canonical stable binary check for setup, prepared readback and INFO refresh. Source model IDs are never inferred. */
export function pinViatomBinaryInfo(
  info: ViatomInfo,
  payload: Uint8Array | undefined,
): void {
  if (!payload) return;
  const known = decodeViatomInfo("oxy2", payload);
  if (info.family !== "oxy2" || known.family !== "oxy2")
    throw new ViatomError("ownership");
  const equal = (
    a: readonly number[] | Uint8Array,
    b: readonly number[] | Uint8Array,
  ) => a.length === b.length && a.every((v, i) => v === b[i]);
  if (
    info.hardware !== known.hardware ||
    !equal(info.firmware, known.firmware) ||
    !equal(info.bootloader, known.bootloader) ||
    !equal(info.branchBytes, known.branchBytes) ||
    info.fileVersion !== known.fileVersion ||
    info.deviceType !== known.deviceType ||
    !equal(info.protocolBytes, known.protocolBytes) ||
    !equal(info.serialBytes, known.serialBytes)
  )
    throw new ViatomError("ownership");
}
