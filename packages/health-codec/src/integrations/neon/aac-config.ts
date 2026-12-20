import { NeonError, type NeonStreamDescriptor } from "./models.js";
import { neonBytes, neonInteger } from "./codec.js";

export interface NeonAacAudioSpecificConfig {
  readonly audioObjectType: 2;
  readonly codec: "mp4a.40.2";
  readonly sampleRate: number;
  readonly samplingFrequencyIndex: number;
  readonly channelConfiguration: number;
  readonly channels: number;
  readonly frameSamples: 960 | 1024;
  /** Explicit optional sync extension disables SBR;undefined means it was not signaled. Enabled SBR is unsupported. */
  readonly signaledSbr: false | undefined;
  /** Owned exact ASC;not an ADTS header or an AAC frame. */
  readonly description: Uint8Array;
}
/** Independent bounded AAC-LC AudioSpecificConfig reader. Explicit frequency and channel configurations1–7 supported.
 * Accepts the standard optional SBR-disabled sync extension. PCE,enabled HE/SBR/PS,core dependence and other extensions reject.
 */
export function readNeonAacAudioSpecificConfig(
  input: Uint8Array,
): NeonAacAudioSpecificConfig {
  const description = neonBytes(input, 64);
  if (description.length < 2) throw new NeonError("format");
  let position = 0;
  const take = (n: number) => {
    if (position + n > description.length * 8) throw new NeonError("format");
    let v = 0;
    for (let i = 0; i < n; i++, position++)
      v = v * 2 + ((description[position >> 3] >> (7 - (position & 7))) & 1);
    return v;
  };
  const audioObjectType = take(5);
  if (audioObjectType !== 2) throw new NeonError("unsupported");
  const samplingFrequencyIndex = take(4),
    rates = [
      96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000,
      11025, 8000, 7350,
    ];
  if (samplingFrequencyIndex === 13 || samplingFrequencyIndex === 14)
    throw new NeonError("format");
  const sampleRate =
    samplingFrequencyIndex === 15 ? take(24) : rates[samplingFrequencyIndex];
  if (!sampleRate) throw new NeonError("format");
  const channelConfiguration = take(4);
  if (channelConfiguration < 1 || channelConfiguration > 7)
    throw new NeonError("unsupported");
  const frameSamples = take(1) ? 960 : 1024;
  if (take(1) || take(1)) throw new NeonError("unsupported");
  let signaledSbr: false | undefined;
  if (description.length * 8 - position > 7) {
    if (take(11) !== 0x2b7 || take(5) !== 5 || take(1) !== 0)
      throw new NeonError("unsupported");
    signaledSbr = false;
  }
  // Only octet-alignment padding may follow the explicitly understood configuration.
  if (description.length * 8 - position > 7) throw new NeonError("unsupported");
  while (position < description.length * 8)
    if (take(1)) throw new NeonError("format");
  return {
    audioObjectType: 2,
    codec: "mp4a.40.2",
    sampleRate,
    samplingFrequencyIndex,
    channelConfiguration,
    channels: channelConfiguration === 7 ? 8 : channelConfiguration,
    frameSamples,
    signaledSbr,
    description,
  };
}
export interface NeonAacConfiguration extends NeonAacAudioSpecificConfig {
  readonly mode: "AAC-hbr";
  readonly clockRate: number;
  readonly durationTicks: 960 | 1024;
  readonly sizeLength: 13;
  readonly indexLength: 3;
  readonly indexDeltaLength: 3;
  /** Decimal MPEG4 profile-level-id as signaled;not inferred decoder support. */
  readonly profileLevelId: number;
  /** Case-folded names,original trimmed values;complete original fmtp remains in raw descriptor. */
  readonly attributes: Readonly<Record<string, string>>;
}
/** Explicit non-interleaved RFC3640 AAC-hbr/AAC-LC subset. No fixed Neon sample-rate/channel assumptions.
 * Clock must equal the ASC sample rate in this implementation. Optional nonzero timing/auxiliary/interleave fields reject.
 */
export function parseNeonAacConfiguration(
  descriptor: NeonStreamDescriptor,
): NeonAacConfiguration {
  if (
    !descriptor ||
    descriptor.sensor !== "audio" ||
    typeof descriptor.encoding !== "string" ||
    descriptor.encoding.toLowerCase() !== "mpeg4-generic"
  )
    throw new NeonError("unsupported");
  neonInteger(descriptor.payloadType, 0, 127);
  neonInteger(descriptor.clockRate, 1, 0xffffff);
  if (
    typeof descriptor.sdp !== "string" ||
    descriptor.sdp.length > 262144 ||
    typeof descriptor.fmtp !== "string" ||
    descriptor.fmtp.length > 16384
  )
    throw new NeonError("input");
  const fields = descriptor.fmtp.split(";"),
    attributes: Record<string, string> = Object.create(null);
  if (fields.length > 128) throw new NeonError("capacity");
  for (const field of fields) {
    if (!field.trim()) continue;
    const split = field.indexOf("="),
      name = field.slice(0, split).trim().toLowerCase(),
      value = field.slice(split + 1).trim();
    if (
      split < 1 ||
      !name ||
      !/^[a-z0-9!#$&^_.+\-]+$/.test(name) ||
      !value ||
      /[^\x20-\x7e]/.test(value) ||
      Object.hasOwn(attributes, name)
    )
      throw new NeonError("format");
    attributes[name] = value;
  }
  function decimal(name: string, required = false) {
    const value = attributes[name];
    if (value === undefined) {
      if (required) throw new NeonError("format");
      return 0;
    }
    if (
      !/^\d+$/.test(value) ||
      !Number.isSafeInteger(Number(value)) ||
      Number(value) > 0xffffffff
    )
      throw new NeonError("format");
    return Number(value);
  }
  if (
    attributes.mode?.toLowerCase() !== "aac-hbr" ||
    decimal("streamtype", true) !== 5
  )
    throw new NeonError("unsupported");
  const profileLevelId = decimal("profile-level-id", true);
  if (profileLevelId > 255) throw new NeonError("format");
  if (
    decimal("sizelength", true) !== 13 ||
    decimal("indexlength", true) !== 3 ||
    decimal("indexdeltalength", true) !== 3
  )
    throw new NeonError("unsupported");
  if (Object.hasOwn(attributes, "constantsize"))
    throw new NeonError("unsupported");
  for (const key of [
    "ctsdeltalength",
    "dtsdeltalength",
    "randomaccessindication",
    "streamstateindication",
    "auxiliarydatasizelength",
    "maxdisplacement",
    "de-interleavebuffersize",
  ])
    if (decimal(key) !== 0) throw new NeonError("unsupported");
  if (attributes.objecttype !== undefined && decimal("objecttype") !== 64)
    throw new NeonError("unsupported");
  const hex = attributes.config;
  if (!hex || hex.length % 2 || !/^[a-fA-F0-9]+$/.test(hex))
    throw new NeonError("format");
  if (hex.length > 128) throw new NeonError("capacity");
  const asc = readNeonAacAudioSpecificConfig(
    Uint8Array.from(hex.match(/../g)!, (s) => parseInt(s, 16)),
  );
  if (descriptor.clockRate !== asc.sampleRate)
    throw new NeonError("unsupported");
  if (descriptor.channels !== undefined) {
    neonInteger(descriptor.channels, 1, 256);
    if (descriptor.channels !== asc.channels) throw new NeonError("format");
  }
  if (
    attributes.constantduration !== undefined &&
    decimal("constantduration") !== asc.frameSamples
  )
    throw new NeonError("unsupported");
  return {
    ...asc,
    mode: "AAC-hbr",
    clockRate: descriptor.clockRate,
    durationTicks: asc.frameSamples,
    sizeLength: 13,
    indexLength: 3,
    indexDeltaLength: 3,
    profileLevelId,
    attributes: Object.freeze(attributes),
  };
}
