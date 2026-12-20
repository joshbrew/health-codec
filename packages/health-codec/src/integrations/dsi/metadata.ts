import { readLslProfile } from "../../bridges/lsl-profile.js";
import type { LslDescriptor } from "../../bridges/types.js";
import { DsiError, type DsiConfig, type DsiMetadata } from "./types.js";
export function dsiInteger(n: number, min: number, max: number) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new DsiError("capacity");
  return n;
}
export function dsiText(v: unknown, max = 1024): asserts v is string {
  if (
    typeof v !== "string" ||
    !v.length ||
    v.length > max ||
    /[\x00-\x1f\x7f]/.test(v)
  )
    throw new DsiError("metadata");
}
export function freezeDsi<T>(v: T): Readonly<T> {
  if (v && typeof v === "object") {
    for (const c of Object.values(v))
      if (c && typeof c === "object") freezeDsi(c);
    Object.freeze(v);
  }
  return v;
}
/** Immutable concrete row map; repeated/overlapping keys or inferred trigger widths are rejected. */
export function validateDsiConfig<const Config extends DsiConfig>(
  input: Config,
): Readonly<Config> {
  if (!input || typeof input !== "object") throw new DsiError("input");
  dsiText(input.uid, 1024);
  if (
    !Array.isArray(input.eeg) ||
    !input.eeg.length ||
    input.eeg.length > 256 ||
    (input.triggers !== undefined &&
      (!Array.isArray(input.triggers) ||
        !input.triggers.length ||
        input.triggers.length > 16))
  )
    throw new DsiError("input");
  const keys = new Set<string>();
  for (const ch of [...input.eeg, ...(input.triggers ?? [])]) {
    if (!ch || typeof ch !== "object") throw new DsiError("input");
    dsiText(ch.key, 256);
    dsiText(ch.label, 1024);
    if (keys.has(ch.key)) throw new DsiError("input");
    keys.add(ch.key);
  }
  for (const ch of input.triggers ?? [])
    if (![4, 8].includes(ch.bits) || ch.label !== "TRG")
      throw new DsiError("input");
  // Copy only the declared contract rather than retaining arbitrary host objects or getters.
  return freezeDsi({
    uid: input.uid,
    eeg: input.eeg.map((c) => ({ key: c.key, label: c.label })),
    ...(input.triggers
      ? {
          triggers: input.triggers.map((c) => ({
            key: c.key,
            label: c.label,
            bits: c.bits,
          })),
        }
      : {}),
  }) as unknown as Readonly<Config>;
}
/** Bounded shared XML envelope plus the pinned dsi2lsl manufacturer/reference/row semantics. */
export async function readDsiMetadata(
  input: LslDescriptor,
  config: DsiConfig,
): Promise<DsiMetadata> {
  config = validateDsiConfig(config);
  const p = await readLslProfile(
    input,
    {
      uid: config.uid,
      descFields: ["manufacturer", "reference/label"],
      channelFields: ["label", "unit", "type"],
    },
    (code) => new DsiError(code),
  );
  if (p.desc.manufacturer !== "WearableSensing") throw new DsiError("metadata");
  const reference = p.desc["reference/label"];
  dsiText(reference, 4096);
  for (const [i, ch] of p.descriptor.channels.entries())
    if (ch.unit !== "microvolts" || p.channels[i].type !== "EEG")
      throw new DsiError("metadata");
  for (const ch of [...config.eeg, ...(config.triggers ?? [])])
    if (
      !p.descriptor.channels.some(
        (c) => c.key === ch.key && c.label === ch.label,
      )
    )
      throw new DsiError("metadata");
  return freezeDsi({
    profile: "dsi2lsl-2020" as const,
    manufacturer: "WearableSensing" as const,
    reference,
    descriptor: p.descriptor,
    clock: "publisher-push-time-no-utc" as const,
    processing: "publisher-montage-and-filtering-not-reversed" as const,
  });
}
