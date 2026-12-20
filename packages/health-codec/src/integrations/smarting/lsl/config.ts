import { readLslProfile } from "../../../bridges/lsl-profile.js";
import type { LslDescriptor } from "../../../bridges/types.js";
import {
  SmartingLslError as E,
  type SmartingLslConfig,
  type SmartingLslMetadata,
} from "./types.js";
export function smartingFields(
  v: unknown,
  keys: readonly string[],
): Record<string, unknown> {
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
export function smartingText(v: unknown, max = 1024): string {
  if (
    typeof v !== "string" ||
    !v.trim() ||
    v.length > max ||
    /[\x00-\x1f\x7f]/.test(v)
  )
    throw new E("input");
  return v;
}
const object = smartingFields,
  text = smartingText;
export function smartingInteger(n: number, min: number, max: number): number {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new E("capacity");
  return n;
}
/** Copies all observed pins and explicit row selections before any asynchronous inlet operation. No model/rate/unit guessing. */
export function validateSmartingLslConfig<const C extends SmartingLslConfig>(
  input: C,
): Readonly<C> {
  const v = object(input, [
    "uid",
    "sourceId",
    "name",
    "type",
    "sampleRateHz",
    "format",
    "channels",
    "eeg",
    "gyroscope",
    "accelerometer",
    "magnetometer",
  ]);
  if (
    !["float32", "double64"].includes(v.format as string) ||
    typeof v.sampleRateHz !== "number" ||
    !Number.isFinite(v.sampleRateHz) ||
    v.sampleRateHz <= 0 ||
    v.sampleRateHz > 1e7 ||
    !Array.isArray(v.channels) ||
    v.channels.length < 1 ||
    v.channels.length > 256
  )
    throw new E("input");
  const channels = Object.freeze(
    Array.from(v.channels, (row, i) => {
      const c = object(row, ["key", "label", "unit"]);
      if (c.key !== `channel:${i}`) throw new E("input");
      return Object.freeze({
        key: c.key,
        label: text(c.label),
        unit: text(c.unit),
      });
    }),
  );
  const assigned = new Set<string>();
  const selected = (key: unknown, unit: string) => {
    const k = text(key, 256),
      c = channels.find((c) => c.key === k);
    if (!c || assigned.has(k) || (c.unit !== "unknown" && c.unit !== unit))
      throw new E("input");
    assigned.add(k);
    return k;
  };
  const selections: Record<string, unknown> = {};
  if (v.eeg !== undefined) {
    const s = object(v.eeg, ["rows", "unit"]),
      unit = text(s.unit);
    if (
      !Array.isArray(s.rows) ||
      !s.rows.length ||
      s.rows.length > channels.length
    )
      throw new E("input");
    const rows = Array.from(s.rows, (k) => selected(k, unit));
    if (new Set(rows).size !== rows.length) throw new E("input");
    selections.eeg = Object.freeze({ rows: Object.freeze(rows), unit });
  }
  for (const kind of ["gyroscope", "accelerometer", "magnetometer"])
    if (v[kind] !== undefined) {
      const s = object(v[kind], ["x", "y", "z", "unit"]),
        unit = text(s.unit),
        x = selected(s.x, unit),
        y = selected(s.y, unit),
        z = selected(s.z, unit);
      if (new Set([x, y, z]).size !== 3) throw new E("input");
      selections[kind] = Object.freeze({ x, y, z, unit });
    }
  return Object.freeze({
    uid: text(v.uid),
    sourceId: text(v.sourceId, 4096),
    name: text(v.name, 4096),
    type: text(v.type),
    sampleRateHz: v.sampleRateHz,
    format: v.format,
    channels,
    ...selections,
  }) as unknown as Readonly<C>;
}
/** Checks the actual single outlet's native descriptor/XML against host pins;metadata never authenticates the wearer. */
export async function readSmartingLslMetadata(
  d: LslDescriptor,
  input: SmartingLslConfig,
): Promise<SmartingLslMetadata> {
  const c = validateSmartingLslConfig(input),
    p = await readLslProfile(
      d,
      {
        uid: c.uid,
        sourceId: c.sourceId,
        type: c.type,
        format: c.format,
        descFields: [],
        channelFields: [],
        optionalChannelFields: ["label", "name", "unit"],
        metadataRows: "optional",
      },
      (code) => new E(code),
    );
  if (
    p.descriptor.name !== c.name ||
    p.descriptor.sampleRateHz !== c.sampleRateHz ||
    p.descriptor.channels.length !== c.channels.length ||
    p.descriptor.channels.some(
      (row, i) =>
        row.key !== c.channels[i].key ||
        row.label !== c.channels[i].label ||
        row.unit !== c.channels[i].unit,
    ) ||
    p.channels.some(
      (row, i) =>
        row.label === undefined &&
        row.name !== undefined &&
        row.name !== c.channels[i].label,
    )
  )
    throw new E("metadata");
  return Object.freeze({
    profile: "host-pinned-smarting-lsl",
    descriptor: p.descriptor,
    clock: "original-lsl-seconds-not-utc",
    unitProvenance: "host-selected-row-map-native-units-retained",
    processing: "publisher-processing-unknown-not-reversed",
  });
}
