import { readLslProfile } from "../../bridges/lsl-profile.js";
import type { LslDescriptor } from "../../bridges/types.js";
import {
  TmsiError,
  type TmsiConfig,
  type TmsiMetadata,
  type TmsiChannelMetadata,
  type TmsiSelection,
  type TmsiMetric,
} from "./types.js";
export const tmsiMetrics = ["eeg", "emg", "ecg", "eog"] as const;
export function tmsiInteger(n: number, min: number, max: number): number {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new TmsiError("capacity");
  return n;
}
function text(v: unknown, max = 1024): asserts v is string {
  if (
    typeof v !== "string" ||
    !v.length ||
    v.length > max ||
    /[\x00-\x1f\x7f]/.test(v)
  )
    throw new TmsiError("metadata");
}
function freeze<T>(v: T): Readonly<T> {
  if (v && typeof v === "object") {
    for (const child of Object.values(v))
      if (child && typeof child === "object") freeze(child);
    Object.freeze(v);
  }
  return v;
}
/** One immutable source/row map; a row cannot acquire competing physiological meanings through two getters. */
export function validateTmsiConfig<const C extends TmsiConfig>(
  input: C,
): Readonly<C> {
  if (!input || typeof input !== "object") throw new TmsiError("input");
  text(input.uid);
  text(input.sourceId, 256);
  if (!/^tmsi-\d+$/.test(input.sourceId)) throw new TmsiError("input");
  const out: Partial<Record<TmsiMetric, readonly TmsiSelection[]>> = {},
    keys = new Set<string>();
  for (const metric of tmsiMetrics) {
    const rows = input[metric];
    if (rows === undefined) continue;
    if (!Array.isArray(rows) || !rows.length || rows.length > 256)
      throw new TmsiError("input");
    out[metric] = Array.from(rows, (c) => {
      if (!c || typeof c !== "object") throw new TmsiError("input");
      text(c.key, 256);
      text(c.label);
      text(c.unit);
      if (keys.has(c.key)) throw new TmsiError("input");
      keys.add(c.key);
      return { key: c.key, label: c.label, unit: c.unit };
    });
  }
  if (!keys.size || keys.size > 256) throw new TmsiError("input");
  return freeze({
    uid: input.uid,
    sourceId: input.sourceId,
    ...out,
  }) as unknown as Readonly<C>;
}
/** Shared bounded XML envelope plus TMSi's indexed row/synchronization profile. */
export async function readTmsiMetadata(
  input: LslDescriptor,
  config: TmsiConfig,
): Promise<TmsiMetadata> {
  config = validateTmsiConfig(config);
  const p = await readLslProfile(
    input,
    {
      uid: config.uid,
      sourceId: config.sourceId,
      descFields: [
        "manufacturer",
        "synchronization/offset_mean",
        "synchronization/offset_std",
      ],
      channelFields: ["label", "index", "unit", "type"],
    },
    (code) => new TmsiError(code),
  );
  if (p.desc.manufacturer !== "TMSi") throw new TmsiError("metadata");
  const channels: TmsiChannelMetadata[] = p.channels.map((r, i) => {
    if (
      r.index !== String(i) ||
      !["EEG", "STATUS", "COUNTER", "-"].includes(r.type)
    )
      throw new TmsiError("metadata");
    return {
      ...p.descriptor.channels[i],
      label: r.label,
      index: i,
      type: r.type as TmsiChannelMetadata["type"],
    };
  });
  for (const metric of tmsiMetrics)
    for (const selected of config[metric] ?? []) {
      const row = channels.find((c) => c.key === selected.key);
      if (
        !row ||
        row.label !== selected.label ||
        row.unit !== selected.unit ||
        row.type === "STATUS" ||
        row.type === "COUNTER"
      )
        throw new TmsiError("metadata");
    }
  const mean = p.desc["synchronization/offset_mean"],
    std = p.desc["synchronization/offset_std"];
  if (
    !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(mean.trim()) ||
    !Number.isFinite(Number(mean)) ||
    Number(std) !== 0.0008
  )
    throw new TmsiError("metadata");
  return freeze({
    profile: "tmsi-python-5.3" as const,
    manufacturer: "TMSi" as const,
    descriptor: p.descriptor,
    channels,
    synchronization: {
      offsetMeanSeconds: Number(mean),
      offsetStdSeconds: 0.0008 as const,
    },
    clock: "publisher-chunk-end-local-clock" as const,
    acquisition: "live-or-replay-not-advertised" as const,
  });
}
