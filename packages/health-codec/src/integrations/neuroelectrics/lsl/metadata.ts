import { readLslProfile } from "../../../bridges/lsl-profile.js";
import type { LslDescriptor } from "../../../bridges/types.js";
import {
  NeuroelectricsLslError as E,
  type NeuroelectricsLslConfig,
  type NeuroelectricsLslKind,
  type NeuroelectricsLslMetadata,
} from "./types.js";
export const neuroelectricsLslProfiles = Object.freeze({
  eeg: Object.freeze({
    type: "EEG",
    format: "float32",
    rate: 500,
    counts: [8, 20, 32],
  }),
  accelerometer: Object.freeze({
    type: "Accelerometer",
    format: "float32",
    rate: 100,
    counts: [3],
  }),
  events: Object.freeze({
    type: "Markers",
    format: "int32",
    rate: 0,
    counts: [1],
  }),
  quality: Object.freeze({
    type: "Quality",
    format: "float32",
    rate: 1,
    counts: [8, 20, 32],
  }),
} as const);
function object(v: unknown, keys: readonly string[]): Record<string, unknown> {
  if (
    !v ||
    typeof v !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    throw new E("input");
  const out: Record<string, unknown> = {};
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k)!;
    if (
      typeof k !== "string" ||
      !keys.includes(k) ||
      !d.enumerable ||
      !("value" in d)
    )
      throw new E("input");
    out[k] = d.value;
  }
  return out;
}
function text(v: unknown, max = 1024): string {
  if (
    typeof v !== "string" ||
    !v.length ||
    v.length > max ||
    /[\x00-\x1f\x7f]/.test(v)
  )
    throw new E("input");
  return v;
}
export function neLslInteger(v: number, min: number, max: number): number {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new E("capacity");
  return v;
}
/** Immutable explicit NIC outlet contract. No source-ID/MAC/unit/axis inference. */
export function validateNeuroelectricsLslConfig<
  const C extends NeuroelectricsLslConfig,
>(input: C): Readonly<C> {
  const v = object(input, [
      "kind",
      "uid",
      "sourceId",
      "channels",
      "unit",
      "axes",
    ]),
    kind = v.kind as NeuroelectricsLslKind;
  if (!Object.hasOwn(neuroelectricsLslProfiles, kind)) throw new E("input");
  const profile = neuroelectricsLslProfiles[kind];
  if (
    !Array.isArray(v.channels) ||
    !(profile.counts as readonly number[]).includes(v.channels.length)
  )
    throw new E("input");
  const channels = Object.freeze(
    Array.from(v.channels, (input, i) => {
      const c = object(input, ["key", "label", "unit"]);
      if (c.key !== `channel:${i}`) throw new E("input");
      return Object.freeze({
        key: c.key,
        label: text(c.label),
        unit: text(c.unit),
      });
    }),
  );
  const unit = text(v.unit, 256);
  if (
    (kind === "eeg" && !["microvolts", "uV", "µV"].includes(unit)) ||
    (kind === "events" && unit !== "code") ||
    (kind === "quality" && unit !== "device-native")
  )
    throw new E("input");
  let axes;
  if (kind === "accelerometer") {
    const a = object(v.axes, ["x", "y", "z"]),
      keys = [a.x, a.y, a.z];
    if (
      new Set(keys).size !== 3 ||
      keys.some((k) => !channels.some((c) => c.key === k))
    )
      throw new E("input");
    axes = Object.freeze({ x: a.x, y: a.y, z: a.z });
  } else if (v.axes !== undefined) throw new E("input");
  return Object.freeze({
    kind,
    uid: text(v.uid),
    sourceId: text(v.sourceId, 4096),
    unit,
    channels,
    ...(axes ? { axes } : {}),
  }) as unknown as Readonly<C>;
}
export async function readNeuroelectricsLslMetadata(
  d: LslDescriptor,
  input: NeuroelectricsLslConfig,
): Promise<NeuroelectricsLslMetadata> {
  const config = validateNeuroelectricsLslConfig(input),
    spec = neuroelectricsLslProfiles[config.kind];
  const p = await readLslProfile(
    d,
    {
      uid: config.uid,
      sourceId: config.sourceId,
      type: spec.type,
      format: spec.format,
      irregular: config.kind === "events",
      metadataRows: "optional",
      channelFields: [],
      optionalChannelFields: ["label", "unit"],
      descFields: [],
    },
    (code) => new E(code),
  );
  if (
    p.descriptor.sampleRateHz !== spec.rate ||
    p.descriptor.channels.length !== config.channels.length ||
    p.descriptor.channels.some(
      (c, i) =>
        c.key !== config.channels[i].key ||
        c.label !== config.channels[i].label ||
        c.unit !== config.channels[i].unit,
    )
  )
    throw new E("metadata");
  // Preserve absent native units as unknown. A meaningful native declaration cannot contradict the selected physical unit.
  if (
    config.kind === "eeg" &&
    p.descriptor.channels.some(
      (c) =>
        c.unit !== "unknown" && !["microvolts", "uV", "µV"].includes(c.unit),
    )
  )
    throw new E("metadata");
  if (
    config.kind === "accelerometer" &&
    p.descriptor.channels.some(
      (c) => c.unit !== "unknown" && c.unit !== config.unit,
    )
  )
    throw new E("metadata");
  return Object.freeze({
    profile: "nic-historical-lsl",
    kind: config.kind,
    unit: config.unit,
    descriptor: p.descriptor,
    clock: "original-lsl-seconds-not-utc",
    processing: "publisher-processing-not-reversed",
    unitProvenance: "host-selected-nic-profile",
  });
}
