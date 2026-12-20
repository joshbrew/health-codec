import { finite, integer, positive } from "../../../processing/filters.js";
import { readInt24 } from "../../../processing/tools.js";
import type { SignalChannel } from "../../../processing/processor.js";

export const polarUuids = Object.freeze({
  service: "fb005c80-02e7-f387-1cad-8acd2d8df0c8",
  control: "fb005c81-02e7-f387-1cad-8acd2d8df0c8",
  data: "fb005c82-02e7-f387-1cad-8acd2d8df0c8",
});
export const polarMeasurements = Object.freeze({
  ecg: 0,
  ppg: 1,
  accelerometer: 2,
  gyroscope: 5,
  magnetometer: 6,
  skinTemperature: 7,
  pressure: 11,
  temperature: 12,
} as const);
export type PolarMeasurement = keyof typeof polarMeasurements;
export type PolarSetting =
  | "sampleRateHz"
  | "resolutionBits"
  | "range"
  | "rangeMilliunit"
  | "channels"
  | "factor";
export type PolarSettings = Readonly<
  Partial<Record<PolarSetting, readonly number[]>>
>;
export interface PolarStreamSettings {
  measurement: PolarMeasurement;
  sampleRateHz: number;
  resolutionBits?: number;
  range?: number;
  rangeMilliunit?: number;
  channels?: number;
}
export interface PolarFeatures {
  readonly measurements: readonly PolarMeasurement[];
  readonly ppiSupported: boolean;
  readonly sdkModeSupported: boolean;
  readonly unhandledTypes: readonly number[];
}
export interface PolarPacket {
  measurement: PolarMeasurement;
  deviceTimeNs: bigint;
  frameType: number;
  compressed: boolean;
  channels: SignalChannel[];
  sampleCount: number;
}
const fields = [
  "sampleRateHz",
  "resolutionBits",
  "range",
  "rangeMilliunit",
  "channels",
  "factor",
] as const;
const widths = [2, 2, 2, 4, 1, 4];
export function measurementId(measurement: PolarMeasurement): number {
  if (!Object.hasOwn(polarMeasurements, measurement))
    throw new TypeError("Unsupported Polar measurement");
  return polarMeasurements[measurement];
}
export function decodePolarFeatures(view: DataView): PolarFeatures {
  if (view.byteLength < 3 || view.byteLength > 17 || view.getUint8(0) !== 0x0f)
    throw new RangeError("Invalid or unsupported Polar feature response");
  const types: number[] = [];
  for (let i = 1; i < view.byteLength; i++)
    for (let bit = 0; bit < 8; bit++)
      if (view.getUint8(i) & (2 ** bit)) types.push((i - 1) * 8 + bit);
  return Object.freeze({
    measurements: Object.freeze(
      (Object.keys(polarMeasurements) as PolarMeasurement[]).filter((m) =>
        types.includes(polarMeasurements[m]),
      ),
    ),
    ppiSupported: types.includes(3),
    sdkModeSupported: types.includes(9),
    unhandledTypes: Object.freeze(
      types.filter(
        (t) =>
          t !== 9 &&
          t !== 3 &&
          !(Object.values(polarMeasurements) as number[]).includes(t),
      ),
    ),
  });
}
/** Response-only FACTOR is float32; settings are TLVs, not a fixed packet layout. */
export function decodePolarSettings(view: DataView): PolarSettings {
  integer(view.byteLength, 0, 4096, "settings bytes");
  const result: Partial<Record<PolarSetting, readonly number[]>> = {};
  for (let at = 0; at < view.byteLength;) {
    if (at + 2 > view.byteLength)
      throw new RangeError("Truncated Polar setting header");
    const id = view.getUint8(at++),
      count = view.getUint8(at++),
      width = widths[id];
    if (!width || !count || at + width * count > view.byteLength)
      throw new RangeError("Unknown, empty or truncated Polar setting");
    const key = fields[id];
    if (result[key]) throw new RangeError("Duplicate Polar setting");
    const values: number[] = [];
    for (let n = 0; n < count; n++, at += width)
      values.push(
        id === 5
          ? positive(view.getFloat32(at, true), "Polar factor")
          : width === 1
            ? view.getUint8(at)
            : width === 2
              ? view.getUint16(at, true)
              : view.getUint32(at, true),
      );
    result[key] = Object.freeze(values);
  }
  return Object.freeze(result);
}
/** Only selected advertised settings are sent; no maximum-rate or range guess is made. */
export function encodePolarStart(
  input: PolarStreamSettings,
  advertised: PolarSettings,
): Uint8Array {
  const id = measurementId(input.measurement),
    expectedChannels = id === 0 || [7, 11, 12].includes(id) ? 1 : 3;
  integer(input.sampleRateHz, 1, 65535, "sampleRateHz");
  if (
    input.channels !== undefined &&
    id !== 1 &&
    id !== 0 &&
    input.channels !== expectedChannels
  )
    throw new RangeError("Unsupported Polar channel layout");
  const bytes = [2, id];
  for (let field = 0; field < 5; field++) {
    const key = fields[field],
      value = input[key as keyof Omit<PolarStreamSettings, "measurement">],
      supported = advertised[key];
    if (supported && value === undefined)
      throw new TypeError(`Select advertised Polar setting ${key}`);
    if (value === undefined) continue;
    integer(
      value,
      1,
      widths[field] === 1 ? 255 : widths[field] === 2 ? 65535 : 0xffffffff,
      key,
    );
    if (!supported?.includes(value))
      throw new RangeError(`Polar setting ${key} was not advertised`);
    bytes.push(field, 1);
    for (let b = 0; b < widths[field]; b++)
      bytes.push(Math.floor(value / 2 ** (8 * b)) & 255);
  }
  return Uint8Array.from(bytes);
}
export class PolarCommandError extends Error {
  constructor(
    readonly opcode: number,
    readonly measurementType: number,
    readonly status: number,
  ) {
    super(
      `Polar command ${opcode}/${measurementType} failed with status ${status}`,
    );
    this.name = "PolarCommandError";
  }
}
export function decodePolarResponse(view: DataView) {
  if (view.byteLength < 4 || view.getUint8(0) !== 0xf0)
    throw new RangeError("Invalid Polar control response");
  const opcode = view.getUint8(1),
    measurementType = view.getUint8(2),
    status = view.getUint8(3);
  if (status) throw new PolarCommandError(opcode, measurementType, status);
  if (view.byteLength < 5 || view.getUint8(4) > 1)
    throw new RangeError("Missing or invalid Polar continuation flag");
  return {
    opcode,
    measurementType,
    more: view.getUint8(4) === 1,
    payload: new Uint8Array(
      view.buffer,
      view.byteOffset + 5,
      view.byteLength - 5,
    ),
  };
}
const signed = (view: DataView, at: number, bytes: number) =>
  bytes === 1
    ? view.getInt8(at)
    : bytes === 2
      ? view.getInt16(at, true)
      : bytes === 4
        ? view.getInt32(at, true)
        : readInt24(view, at, true);
/** One notification, with owned channel arrays. Unknown formats fail rather than resembling valid data. */
export function decodePolarPacket(
  view: DataView,
  options: { factor?: number; maxSamples?: number } = {},
): PolarPacket {
  integer(view.byteLength, 11, 4096, "Polar packet bytes");
  const maxSamples = integer(
      options.maxSamples ?? 4096,
      1,
      65536,
      "maxSamples",
    ),
    factor = positive(options.factor ?? 1, "factor");
  const id = view.getUint8(0),
    measurement = (Object.keys(polarMeasurements) as PolarMeasurement[]).find(
      (m) => polarMeasurements[m] === id,
    );
  if (!measurement) throw new TypeError("Unsupported Polar packet measurement");
  const deviceTimeNs = view.getBigUint64(1, true),
    frameType = view.getUint8(9) & 127,
    compressed = Boolean(view.getUint8(9) & 128);
  if (measurement === "ecg" && !compressed && [1, 2, 3].includes(frameType))
    return decodePolarTaggedEcg(view, frameType, deviceTimeNs, maxSamples);
  let bytes: number,
    keys: string[],
    unit: string,
    scale = 1,
    floating = false,
    statusIndex = -1;
  if (measurement === "ecg") {
    if (compressed || frameType !== 0)
      throw new TypeError("Unsupported Polar ECG frame");
    bytes = 3;
    keys = ["ecg"];
    unit = "uV";
  } else if (measurement === "ppg") {
    if (frameType === 0) keys = ["ppg0", "ppg1", "ppg2", "ambient"];
    else if (compressed && [7, 8, 10, 13].includes(frameType)) {
      const n =
        frameType === 7 ? 16 : frameType === 8 ? 24 : frameType === 10 ? 20 : 2;
      keys = Array.from({ length: n }, (_, i) =>
        frameType === 10
          ? i < 8
            ? "red" + i
            : i < 14
              ? "green" + (i - 8)
              : "ir" + (i - 14)
          : "ppg" + i,
      );
      statusIndex = n;
      keys.push("ppgStatus");
    } else throw new TypeError("Unsupported Polar PPG frame");
    bytes = 3;
    unit = "count";
    if (compressed) scale = factor;
  } else if (measurement === "accelerometer") {
    if (compressed ? frameType > 1 : frameType > 2)
      throw new TypeError("Unsupported Polar accelerometer frame");
    bytes = compressed ? 2 : frameType + 1;
    keys = ["accX", "accY", "accZ"];
    unit = "mg";
    if (compressed) scale = factor * (frameType === 0 ? 1000 : 1);
  } else if (measurement === "gyroscope") {
    if (!compressed || frameType > 1)
      throw new TypeError("Unsupported Polar gyroscope frame");
    bytes = frameType === 0 ? 2 : 4;
    floating = frameType === 1;
    keys = ["gyroX", "gyroY", "gyroZ"];
    unit = "deg/s";
    scale = factor;
  } else if (measurement === "magnetometer") {
    if (!compressed || frameType > 1)
      throw new TypeError("Unsupported Polar magnetometer frame");
    bytes = 2;
    keys = ["magX", "magY", "magZ"];
    if (frameType === 1) {
      statusIndex = 3;
      keys.push("magCalibrationStatus");
    }
    unit = "Gauss";
    scale = factor / (frameType === 1 ? 1000 : 1);
  } else {
    if (frameType !== 0) throw new TypeError("Unsupported Polar scalar frame");
    bytes = 4;
    floating = true;
    keys = [measurement];
    unit = measurement === "pressure" ? "bar" : "degC";
    if (compressed) scale = factor;
  }
  finite(scale, "Polar scale");
  const countChannels = keys.length,
    stride = bytes * countChannels;
  let sampleCount: number;
  if (!compressed) {
    if ((view.byteLength - 10) % stride)
      throw new RangeError("Truncated Polar raw sample");
    sampleCount = (view.byteLength - 10) / stride;
  } else {
    if (view.byteLength < 10 + stride)
      throw new RangeError("Truncated Polar reference sample");
    sampleCount = 1;
    // Validate/count every delta block before allocating. Blocks restart at byte boundaries.
    for (let at = 10 + stride; at < view.byteLength;) {
      if (at + 2 > view.byteLength)
        throw new RangeError("Truncated Polar delta header");
      const bits = view.getUint8(at++),
        count = view.getUint8(at++);
      integer(bits, 1, 32, "delta bits");
      integer(count, 1, 255, "delta count");
      at += Math.ceil((bits * count * countChannels) / 8);
      sampleCount += count;
      if (at > view.byteLength)
        throw new RangeError("Truncated Polar delta samples");
      if (sampleCount > maxSamples)
        throw new RangeError("Polar sample budget exceeded");
    }
  }
  integer(sampleCount, 1, maxSamples, "Polar samples");
  const output = keys.map(() => new Float64Array(sampleCount));
  if (!compressed) {
    let at = 10;
    for (let sample = 0; sample < sampleCount; sample++)
      for (let channel = 0; channel < countChannels; channel++, at += bytes)
        output[channel][sample] = floating
          ? finite(view.getFloat32(at, true), "Polar float sample")
          : signed(view, at, bytes);
  } else {
    const previous = new Float64Array(countChannels);
    let at = 10,
      sample = 1;
    for (let c = 0; c < countChannels; c++, at += bytes)
      output[c][0] = previous[c] = signed(view, at, bytes);
    while (at < view.byteLength) {
      const bits = view.getUint8(at++),
        count = view.getUint8(at++),
        byteCount = Math.ceil((bits * count * countChannels) / 8);
      let bit = 0;
      for (let n = 0; n < count; n++, sample++)
        for (let c = 0; c < countChannels; c++) {
          let value = 0,
            used = 0;
          while (used < bits) {
            const shift = bit % 8,
              take = Math.min(8 - shift, bits - used);
            value +=
              ((view.getUint8(at + Math.floor(bit / 8)) >>> shift) &
                (2 ** take - 1)) *
              2 ** used;
            bit += take;
            used += take;
          }
          if (value >= 2 ** (bits - 1)) value -= 2 ** bits;
          previous[c] += value;
          if (floating) previous[c] = previous[c] | 0;
          else
            integer(
              previous[c],
              -2147483648,
              2147483647,
              "Polar delta accumulator",
            );
          output[c][sample] = previous[c];
        }
      at += byteCount;
    }
    const floatBits = floating ? new DataView(new ArrayBuffer(4)) : undefined;
    for (let c = 0; c < output.length; c++)
      for (let i = 0; i < output[c].length; i++) {
        if (c === statusIndex) {
          if (measurement === "ppg") output[c][i] = output[c][i] & 0xffffff;
          continue;
        }
        let value = output[c][i];
        if (floatBits) {
          floatBits.setInt32(0, value, true);
          value = finite(floatBits.getFloat32(0, true), "Polar float sample");
        }
        output[c][i] = finite(
          floating ? Math.fround(value * scale) : value * scale,
          "Polar scaled sample",
        );
      }
  }
  return {
    measurement,
    deviceTimeNs,
    frameType,
    compressed,
    sampleCount,
    channels: keys.map((key, i) => ({
      key,
      unit: i === statusIndex ? "code" : unit,
      values: output[i],
    })),
  };
}

function decodePolarTaggedEcg(
  view: DataView,
  type: number,
  deviceTimeNs: bigint,
  maxSamples: number,
): PolarPacket {
  const stride = type === 3 ? 7 : 3;
  if ((view.byteLength - 10) % stride)
    throw new RangeError("Truncated Polar tagged ECG");
  const n = integer(
    (view.byteLength - 10) / stride,
    1,
    maxSamples,
    "Polar ECG samples",
  );
  const keys =
    type === 1
      ? [
          "ecg",
          "oversampling",
          "skinContactCode",
          "contactImpedanceCode",
          "ecgPackedWord",
        ]
      : type === 2
        ? ["ecg", "ecgDataTag", "paceDataTag", "ecgPackedWord"]
        : ["ecgData0", "ecgData1", "ecgStatus"];
  const arrays = keys.map(() => new Float64Array(n));
  for (let i = 0, at = 10; i < n; i++, at += stride) {
    if (type === 3) {
      arrays[0][i] = readInt24(view, at, true);
      arrays[1][i] = readInt24(view, at + 3, true);
      arrays[2][i] = view.getUint8(at + 6);
    } else {
      const a = view.getUint8(at),
        b = view.getUint8(at + 1),
        c = view.getUint8(at + 2),
        word = a + (b << 8) + (c << 16);
      if (type === 1) {
        arrays[0][i] = a + ((b & 0x3f) << 8);
        arrays[1][i] = c & 1;
        arrays[2][i] = (c >> 1) & 3;
        arrays[3][i] = (c >> 3) & 3;
        arrays[4][i] = word;
      } else {
        arrays[0][i] = a + (b << 8) + ((c & 3) << 16);
        arrays[1][i] = (c >> 2) & 7;
        arrays[2][i] = (c >> 5) & 7;
        arrays[3][i] = word;
      }
    }
  }
  return {
    measurement: "ecg",
    deviceTimeNs,
    frameType: type,
    compressed: false,
    sampleCount: n,
    channels: keys.map((key, i) => ({
      key,
      unit: type === 3 ? (i < 2 ? "count" : "code") : i === 0 ? "uV" : "code",
      values: arrays[i],
    })),
  };
}

/** Irregular pulse intervals. A zero native timestamp means unavailable; flags/blocked samples are preserved, never silently filtered. */
export interface PolarPpiPacket {
  readonly measurement: "ppi";
  readonly deviceTimeNs: bigint;
  readonly frameType: 0;
  readonly compressed: false;
  readonly sampleCount: number;
  readonly heartRateBpm: Uint8Array;
  readonly intervalMs: Uint16Array;
  readonly errorEstimateMs: Uint16Array;
  readonly flags: Uint8Array;
  readonly blocker: Uint8Array;
  readonly skinContactStatus: Uint8Array;
  readonly skinContactSupported: Uint8Array;
  readonly sampleTimesNs: readonly (bigint | null)[];
}
export function decodePolarPpiPacket(
  view: DataView,
  options: { maxSamples?: number } = {},
): PolarPpiPacket {
  integer(view.byteLength, 16, 4096, "Polar PPI bytes");
  if (view.getUint8(0) !== 3 || view.getUint8(9) !== 0)
    throw new TypeError("Unsupported Polar PPI frame");
  if ((view.byteLength - 10) % 6)
    throw new RangeError("Truncated Polar PPI sample");
  const n = integer(
      (view.byteLength - 10) / 6,
      1,
      integer(options.maxSamples ?? 4096, 1, 65536, "maxSamples"),
      "Polar PPI samples",
    ),
    deviceTimeNs = view.getBigUint64(1, true),
    heartRateBpm = new Uint8Array(n),
    intervalMs = new Uint16Array(n),
    errorEstimateMs = new Uint16Array(n),
    flags = new Uint8Array(n),
    blocker = new Uint8Array(n),
    skinContactStatus = new Uint8Array(n),
    skinContactSupported = new Uint8Array(n),
    sampleTimesNs: Array<bigint | null> = Array(n).fill(null);
  for (let i = 0, at = 10; i < n; i++, at += 6) {
    heartRateBpm[i] = view.getUint8(at);
    intervalMs[i] = view.getUint16(at + 1, true);
    errorEstimateMs[i] = view.getUint16(at + 3, true);
    flags[i] = view.getUint8(at + 5);
    blocker[i] = flags[i] & 1;
    skinContactStatus[i] = (flags[i] >> 1) & 1;
    skinContactSupported[i] = (flags[i] >> 2) & 1;
  }
  if (deviceTimeNs !== 0n) {
    let time = deviceTimeNs;
    for (let i = n - 1; i >= 0; i--) {
      sampleTimesNs[i] = time;
      if (i > 0) {
        time -= BigInt(intervalMs[i]) * 1000000n;
        if (time < 0n) throw new RangeError("Polar PPI timestamp underflow");
      }
    }
  }
  return {
    measurement: "ppi",
    deviceTimeNs,
    frameType: 0,
    compressed: false,
    sampleCount: n,
    heartRateBpm,
    intervalMs,
    errorEstimateMs,
    flags,
    blocker,
    skinContactStatus,
    skinContactSupported,
    sampleTimesNs: Object.freeze(sampleTimesNs),
  };
}

export type PolarPpgMetadataSample =
  | {
      readonly kind: "gains";
      readonly numIntTs: readonly number[];
      readonly channel1GainTs: readonly number[];
      readonly channel2GainTs: readonly number[];
    }
  | { readonly kind: "operation-mode"; readonly operationMode: number }
  | { readonly kind: "sport-id"; readonly sportId: bigint };
export interface PolarPpgMetadataPacket {
  readonly measurement: "ppg";
  readonly deviceTimeNs: bigint;
  readonly frameType: 4 | 5 | 6 | 9 | 14;
  readonly samples: readonly PolarPpgMetadataSample[];
  readonly raw: Uint8Array;
}
/** Native PPG gain/mode/sport metadata has its own event shape; it is not a uniformly sampled optical channel. */
export function decodePolarPpgMetadata(
  view: DataView,
  options: { maxSamples?: number } = {},
): PolarPpgMetadataPacket {
  integer(view.byteLength, 11, 4096, "Polar metadata bytes");
  const type = view.getUint8(9);
  if (view.getUint8(0) !== 1 || ![4, 5, 6, 9, 14].includes(type))
    throw new TypeError("Unsupported Polar PPG metadata");
  const stride =
    type === 4 || type === 9 ? 36 : type === 14 ? 3 : type === 5 ? 4 : 8;
  if ((view.byteLength - 10) % stride)
    throw new RangeError("Truncated Polar PPG metadata");
  const count = integer(
    (view.byteLength - 10) / stride,
    1,
    integer(options.maxSamples ?? 4096, 1, 65536, "maxSamples"),
    "Polar metadata samples",
  );
  if (type === 6 && count !== 1)
    throw new RangeError("Ambiguous Polar sport metadata");
  const samples: PolarPpgMetadataSample[] = [];
  for (let at = 10; at < view.byteLength; at += stride) {
    if (type === 5)
      samples.push({
        kind: "operation-mode",
        operationMode: view.getUint32(at, true),
      });
    else if (type === 6)
      samples.push({ kind: "sport-id", sportId: view.getBigUint64(at, true) });
    else {
      const n = type === 14 ? 1 : 12,
        numIntTs: number[] = [],
        channel1GainTs: number[] = [],
        channel2GainTs: number[] = [];
      for (let i = 0; i < n; i++) {
        numIntTs.push(view.getUint8(at + i));
        channel1GainTs.push(view.getUint8(at + n + 2 * i) & 7);
        channel2GainTs.push(view.getUint8(at + n + 2 * i + 1) & 7);
      }
      samples.push({
        kind: "gains",
        numIntTs: Object.freeze(numIntTs),
        channel1GainTs: Object.freeze(channel1GainTs),
        channel2GainTs: Object.freeze(channel2GainTs),
      });
    }
  }
  return {
    measurement: "ppg",
    deviceTimeNs: view.getBigUint64(1, true),
    frameType: type as PolarPpgMetadataPacket["frameType"],
    samples: Object.freeze(samples),
    raw: Uint8Array.from(
      new Uint8Array(view.buffer, view.byteOffset, view.byteLength),
    ),
  };
}
