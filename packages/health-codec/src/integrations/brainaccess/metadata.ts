import { readLslProfile } from "../../bridges/lsl-profile.js";
import type { LslDescriptor } from "../../bridges/types.js";
import {
  BrainAccessError,
  type BrainAccessConfig,
  type BrainAccessMetadata,
  type BrainAccessMode,
  type BrainAccessChannelMetadata,
} from "./types.js";
export function brainAccessInteger(
  n: number,
  min: number,
  max: number,
): number {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new BrainAccessError("capacity");
  return n;
}
function text(v: unknown, max = 1024): asserts v is string {
  if (
    typeof v !== "string" ||
    !v.length ||
    v.length > max ||
    /[\x00-\x1f\x7f]/.test(v)
  )
    throw new BrainAccessError("input");
}
/** Immutable explicit native layout. No model-name, unit, radio or physical device inference. */
export function validateBrainAccessConfig<const C extends BrainAccessConfig>(
  input: C,
): Readonly<C> {
  if (!input || typeof input !== "object") throw new BrainAccessError("input");
  text(input.uid);
  text(input.sourceId);
  if (
    !Array.isArray(input.eeg) ||
    !input.eeg.length ||
    input.eeg.length > 64 ||
    (input.accelerometer !== undefined &&
      typeof input.accelerometer !== "boolean") ||
    (input.gyroscope !== undefined && typeof input.gyroscope !== "boolean") ||
    (input.outputMode !== undefined &&
      !["normal", "test_signal"].includes(input.outputMode)) ||
    (input.sampleRateHz !== undefined &&
      ![250, 500].includes(input.sampleRateHz))
  )
    throw new BrainAccessError("input");
  const eeg = Object.freeze(
    Array.from(input.eeg, (label) => {
      text(label, 256);
      return label;
    }),
  );
  return Object.freeze({
    uid: input.uid,
    sourceId: input.sourceId,
    eeg,
    ...(input.accelerometer === undefined
      ? {}
      : { accelerometer: input.accelerometer }),
    ...(input.gyroscope === undefined ? {} : { gyroscope: input.gyroscope }),
    ...(input.outputMode === undefined ? {} : { outputMode: input.outputMode }),
    ...(input.sampleRateHz === undefined
      ? {}
      : { sampleRateHz: input.sampleRateHz }),
  }) as unknown as Readonly<C>;
}
/** Shared bounded envelope plus exact EEG/[XYZ]/[gyroXYZ]/contact ordering, units, types and output mode. */
export async function readBrainAccessMetadata<
  const C extends BrainAccessConfig,
>(
  input: LslDescriptor,
  value: C,
): Promise<BrainAccessMetadata<BrainAccessMode<C>>> {
  const config = validateBrainAccessConfig(value),
    p = await readLslProfile(
      input,
      {
        uid: config.uid,
        sourceId: config.sourceId,
        descFields: ["manufacturer", "output_mode"],
        channelFields: ["label", "unit", "type"],
      },
      (code) => new BrainAccessError(code),
    );
  if (
    p.desc.manufacturer !== "Neurotechnology" ||
    p.desc.output_mode !== (config.outputMode ?? "normal") ||
    ![250, 500].includes(p.descriptor.sampleRateHz) ||
    (config.sampleRateHz !== undefined &&
      config.sampleRateHz !== p.descriptor.sampleRateHz)
  )
    throw new BrainAccessError("metadata");
  const expected: Omit<BrainAccessChannelMetadata, "key" | "index">[] =
    config.eeg.map((label) => ({ label, unit: "microvolt", type: "EEG" }));
  const accelerometerStart = config.accelerometer ? expected.length : undefined;
  if (config.accelerometer)
    for (const axis of ["x", "y", "z"])
      expected.push({ label: "Accel_" + axis, unit: "m/s^2", type: "Accel" });
  const gyroscopeStart = config.gyroscope ? expected.length : undefined;
  if (config.gyroscope)
    for (const axis of ["x", "y", "z"])
      expected.push({
        label: "Gyro_" + axis,
        unit: "deg/s",
        type: "Gyroscope",
      });
  const contactStart = expected.length;
  for (const label of config.eeg)
    expected.push({
      label: "contact_" + label,
      unit: "value",
      type: "contact",
    });
  if (expected.length !== p.channels.length)
    throw new BrainAccessError("metadata");
  const channels = expected.map((e, i) => {
    const row = p.channels[i];
    if (row.label !== e.label || row.unit !== e.unit || row.type !== e.type)
      throw new BrainAccessError("metadata");
    return Object.freeze({ ...e, key: p.descriptor.channels[i].key, index: i });
  });
  return Object.freeze({
    profile: "brainaccess-mobile-1.0-kotlin-2.2" as const,
    manufacturer: "Neurotechnology" as const,
    outputMode: p.desc.output_mode as BrainAccessMode<C>,
    sampleRateHz: p.descriptor.sampleRateHz as 250 | 500,
    descriptor: p.descriptor,
    channels: Object.freeze(channels),
    eegCount: config.eeg.length,
    contactStart,
    ...(accelerometerStart === undefined ? {} : { accelerometerStart }),
    ...(gyroscopeStart === undefined ? {} : { gyroscopeStart }),
    clock: "publisher-push-time-no-utc" as const,
    contactSemantics: "chunk-state-repeated-per-sample" as const,
    gapFill: "not-advertised" as const,
  });
}
