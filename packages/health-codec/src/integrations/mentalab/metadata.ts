import { readLslProfile } from "../../bridges/lsl-profile.js";
import type { LslDescriptor } from "../../bridges/types.js";
import {
  MentalabError,
  type MentalabConfig,
  type MentalabMetadata,
  type MentalabChannelMetadata,
} from "./types.js";
export const mentalabMetrics = ["eeg", "emg", "ecg", "eog"] as const;
export const mentalabOrientationNames = [
  "ax",
  "ay",
  "az",
  "gx",
  "gy",
  "gz",
  "mx",
  "my",
  "mz",
  "quat_w",
  "quat_x",
  "quat_y",
  "quat_z",
] as const;
export const mentalabOrientationUnits = [
  "mg",
  "mg",
  "mg",
  "mdps",
  "mdps",
  "mdps",
  "mgauss",
  "mgauss",
  "mgauss",
  "1",
  "1",
  "1",
  "1",
] as const;
export function mentalabInteger(
  value: number,
  min: number,
  max: number,
): number {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new MentalabError("capacity");
  return value;
}
function text(v: unknown): asserts v is string {
  if (
    typeof v !== "string" ||
    !v.length ||
    v.length > 256 ||
    /[\x00-\x1f\x7f]/.test(v)
  )
    throw new MentalabError("input");
}
/** Copy host selections before asynchronous setup. No implicit physiology or model/radio inference. */
export function validateMentalabConfig<const C extends MentalabConfig>(
  input: C,
): Readonly<C> {
  if (!input || typeof input !== "object") throw new MentalabError("input");
  text(input.uid);
  text(input.deviceName);
  const base = {
    uid: input.uid,
    deviceName: input.deviceName,
    kind: input.kind,
  };
  if (input.kind === "markers") return Object.freeze(base) as Readonly<C>;
  if (input.kind === "orientation") {
    if (input.channelCount !== 9 && input.channelCount !== 13)
      throw new MentalabError("input");
    return Object.freeze({
      ...base,
      channelCount: input.channelCount,
    }) as Readonly<C>;
  }
  if (
    input.kind !== "exg" ||
    !Array.isArray(input.channelNames) ||
    input.channelNames.length < 1 ||
    input.channelNames.length > 32 ||
    !Number.isFinite(input.sampleRateHz) ||
    input.sampleRateHz <= 0 ||
    input.sampleRateHz > 1e7
  )
    throw new MentalabError("input");
  const channelNames = Object.freeze(
      Array.from(input.channelNames, (v) => {
        text(v);
        return v;
      }),
    ),
    selections: Partial<
      Record<(typeof mentalabMetrics)[number], readonly number[]>
    > = {};
  for (const metric of mentalabMetrics)
    if (input[metric] !== undefined) {
      const rows = input[metric]!;
      if (
        !Array.isArray(rows) ||
        !rows.length ||
        rows.length > channelNames.length
      )
        throw new MentalabError("input");
      const copy = Array.from(rows, (n) => {
        if (!Number.isInteger(n) || n < 0 || n >= channelNames.length)
          throw new MentalabError("input");
        return n;
      });
      if (new Set(copy).size !== copy.length) throw new MentalabError("input");
      selections[metric] = Object.freeze(copy);
    }
  if (!Object.keys(selections).length) throw new MentalabError("input");
  return Object.freeze({
    ...base,
    channelNames,
    sampleRateHz: input.sampleRateHz,
    ...selections,
  }) as unknown as Readonly<C>;
}
/** Exact explorepy LslServer outlet contract, including name/source_id asymmetry and9-data/13-description motion layout. */
export async function readMentalabMetadata<const C extends MentalabConfig>(
  input: LslDescriptor,
  value: C,
): Promise<MentalabMetadata<C["kind"]>> {
  const config: MentalabConfig = validateMentalabConfig(
      value,
    ) as MentalabConfig,
    markers = config.kind === "markers",
    orientation = config.kind === "orientation",
    suffix = markers ? "_Marker" : orientation ? "_ORN" : "_ExG",
    sourceId = config.deviceName + (markers ? "_Markers" : suffix),
    p = await readLslProfile(
      input,
      {
        uid: config.uid,
        sourceId,
        type: markers ? "Markers" : orientation ? "ORN" : "ExG",
        format: markers ? "string" : "float32",
        irregular: markers,
        descFields: markers ? [] : ["manufacturer"],
        channelFields: markers ? [] : ["name", "unit", "type"],
        channelNameField: "name",
        metadataRows: markers
          ? 0
          : orientation
            ? 13
            : config.channelNames.length,
      },
      (code) => new MentalabError(code),
    );
  const rate = markers ? 0 : orientation ? 20 : config.sampleRateHz,
    count = markers
      ? 1
      : orientation
        ? config.channelCount
        : config.channelNames.length;
  if (
    p.descriptor.name !== config.deviceName + suffix ||
    p.descriptor.sampleRateHz !== rate ||
    p.descriptor.channels.length !== count ||
    (!markers && p.desc.manufacturer !== "Mentalab")
  )
    throw new MentalabError("metadata");
  if (
    markers &&
    (p.descriptor.channels[0].label !== "Channel 1" ||
      p.descriptor.channels[0].unit !== "unknown")
  )
    throw new MentalabError("metadata");
  const channels = p.channels.map((r, index): MentalabChannelMetadata => {
    const name = orientation
        ? mentalabOrientationNames[index]
        : !markers
          ? config.channelNames[index]
          : undefined,
      unit = orientation ? mentalabOrientationUnits[index] : "uV",
      type = orientation ? "ORN" : "ExG";
    if (
      r.name !== name ||
      r.unit !== unit ||
      r.type !== type ||
      (r.label !== undefined && r.label !== name)
    )
      throw new MentalabError("metadata");
    return Object.freeze({
      index,
      name: name!,
      unit,
      type,
      transmitted: index < count,
    });
  });
  return Object.freeze({
    profile: "mentalab-explorepy-e0263d7",
    kind: config.kind,
    manufacturer: markers ? null : "Mentalab",
    descriptor: p.descriptor,
    channels: Object.freeze(channels),
    clock: "publisher-push-time-no-utc",
    values: markers
      ? "publisher-marker-strings"
      : orientation
        ? "publisher-scaled-motion"
        : "publisher-scaled-rounded-uV",
  }) as MentalabMetadata<C["kind"]>;
}
