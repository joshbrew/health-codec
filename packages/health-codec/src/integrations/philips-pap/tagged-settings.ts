import { HealthImportError } from "../../files/binary.js";

/** One bounded TLV cursor for PRS1 settings/alarm records. Caller supplies profile-specific minimums;unknown zero-length entries remain lossless. */
export function* nativePrs1Settings(
  raw: Uint8Array,
  budget: { remaining: number },
  minimum: (code: number) => number,
) {
  let offset = 0;
  while (offset < raw.length) {
    if (budget.remaining-- <= 0) throw new HealthImportError("capacity");
    if (raw.length - offset < 2)
      throw new HealthImportError("truncated", offset);
    const code = raw[offset],
      length = raw[offset + 1],
      begin = offset + 2,
      end = begin + length,
      used = minimum(code);
    if (end > raw.length) throw new HealthImportError("truncated", offset);
    if (length < used) throw new HealthImportError("format", offset);
    yield {
      code,
      length,
      offset,
      used,
      raw: raw.subarray(offset, end),
      data: raw.subarray(begin, end),
    };
    offset = end;
  }
}
/** Retain every occurrence;never expose a last-wins configuration. */
export function prs1SettingsIndex(
  entries: readonly { readonly code: number }[],
) {
  const byCode: Record<number, number[]> = Object.create(null);
  for (const [index, entry] of entries.entries())
    (byCode[entry.code] ??= []).push(index);
  const duplicateCodes = Object.freeze(
    Object.keys(byCode)
      .map(Number)
      .filter((code) => byCode[code].length > 1),
  );
  for (const indices of Object.values(byCode)) Object.freeze(indices);
  return { byCode: Object.freeze(byCode), duplicateCodes };
}
