import { ViatomError } from "../types.js";
import {
  viatomBytes,
  viatomBound,
  createViatomDecoder,
  encodeViatomRequest,
} from "../codec.js";
import { readViatomInfo38 } from "../info38.js";
import { readViatomOpticalRows } from "../oxy-models/raw-ppg.js";
import type {
  ViatomS3Frame,
  ViatomS3Info,
  ViatomS3Data,
  ViatomS3Streams,
} from "./types.js";
/** Selected A5 plaintext envelope only;no automatic fallback to classic AA/55 or encrypted/FE60 editions. */
export function createViatomS3Decoder(maxPayloadBytes = 8192) {
  return createViatomDecoder("oxy-s3", maxPayloadBytes) as {
    readonly bufferedBytes: number;
    reset(): void;
    push(bytes: Uint8Array): readonly ViatomS3Frame[];
  };
}
export function encodeViatomS3Request(
  command: 225 | 16,
  sequence: number,
  body: Uint8Array = new Uint8Array(),
): Uint8Array {
  if (
    ![225, 16].includes(command) ||
    (command === 225 && body.length !== 0) ||
    (command === 16 && (body.length !== 1 || body[0] > 15))
  )
    throw new ViatomError("input");
  viatomBound(sequence, 0, 254);
  return encodeViatomRequest("oxy-s3", command, sequence, body);
}
/** Validates a complete explicit mask and emits bits0 parameters,1 wave,2 PPG,3 accelerometer. */
export function viatomS3StreamMask(s: ViatomS3Streams): number {
  const keys = ["parameters", "wave", "ppg", "accelerometer"] as const;
  if (
    !s ||
    typeof s !== "object" ||
    Array.isArray(s) ||
    Object.keys(s).length !== 4 ||
    !keys.every((k) => Object.hasOwn(s, k) && typeof s[k] === "boolean")
  )
    throw new ViatomError("input");
  return keys.reduce((mask, k, i) => mask | (s[k] ? 1 << i : 0), 0);
}
export function decodeViatomS3Info(input: Uint8Array): ViatomS3Info {
  const raw = viatomBytes(input, 38),
    { projectId, ...fields } = readViatomInfo38(raw, "sdk-utf8");
  return {
    ...fields,
    family: "oxy-s3",
    headerProfile: "oxy-s3-info38-sdk139",
    serialLengthRaw: raw[37],
    reserved18To19: raw.subarray(18, 20),
    reserved33To36: raw.subarray(33, 37),
    extensions: raw.subarray(38 + fields.serialBytes.length),
  };
}
/** Pure selected automatic payloads17/18/19/20 decimal;unknown commands fail instead of borrowing another layout. */
export function decodeViatomS3Data(
  command: 17 | 18 | 19 | 20,
  input: Uint8Array,
): ViatomS3Data {
  const raw = viatomBytes(input),
    d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength),
    u32 = (p: number) => d.getUint32(p, true);
  if (command === 17) {
    if (raw.length < 15) throw new ViatomError("format");
    const iv = raw[14];
    return {
      kind: "parameters",
      durationRaw: u32(0),
      durationSdkSigned: d.getInt32(0, true),
      runStatus: raw[4],
      sensorState: raw[5],
      spo2: raw[6],
      perfusionIndexRaw: raw[7],
      perfusionIndexPercent: raw[7] / 10,
      pulseRate: d.getUint16(8, true),
      flagsRaw: raw[10],
      flagBit0: (raw[10] & 1) as 0 | 1,
      motion: raw[11],
      batteryState: raw[12],
      batteryPercent: raw[13],
      intervalFlagsRaw: iv,
      invalidIvState: iv & 3,
      spo2IvState: (iv >> 2) & 3,
      hrIvState: (iv >> 4) & 3,
      vectorIvState: iv >> 6,
      sleep:
        raw.length < 80
          ? null
          : {
              startTimestampRaw: u32(28),
              endTimestampRaw: u32(32),
              awakeDurationRaw: u32(36),
              deepDurationRaw: u32(40),
              lightDurationRaw: u32(44),
              totalDurationRaw: u32(48),
              wakeCountRaw: raw[52],
              quietRaw: raw[68],
              sleepStateRaw: raw[69],
              clockBasis: "native-words",
              interpretation: "vendor-summary",
            },
      raw,
    };
  }
  if (command === 18) {
    if (raw.length < 6) throw new ViatomError("format");
    const count = d.getUint16(4, true);
    if (raw.length !== 6 + count) throw new ViatomError("format");
    const values = raw.subarray(6),
      marker = new Uint8Array(count),
      sdkDisplayValues = new Uint8Array(count),
      sdkInvertedValues = new Int16Array(count);
    for (let i = 0; i < count; i++) {
      let value = values[i];
      marker[i] = value === 156 ? 1 : 0;
      if (value === 156 && count > 1)
        value =
          i === 0
            ? values[1]
            : i === count - 1
              ? values[i - 1]
              : Math.floor((values[i - 1] + values[i + 1]) / 2);
      sdkDisplayValues[i] = value;
      sdkInvertedValues[i] = 127 - value;
    }
    return {
      kind: "wave",
      sourceOffset: u32(0),
      offsetSdkSigned: d.getInt32(0, true),
      count,
      values,
      marker,
      sdkDisplayValues,
      sdkInvertedValues,
      unit: "native-count",
      sampleRateHz: null,
      continuity: "not-established",
      raw,
    };
  }
  if (command === 19)
    return {
      kind: "ppg",
      ...readViatomOpticalRows(raw),
      unit: "native-count",
      nominalSampleRateHz: null,
      cadenceVerified: false,
      continuity: "not-established",
      raw,
    };
  if (command === 20) {
    if (raw.length < 2) throw new ViatomError("format");
    const count = d.getUint16(0, true);
    if (raw.length !== 2 + count * 6) throw new ViatomError("format");
    const x = new Int16Array(count),
      y = new Int16Array(count),
      z = new Int16Array(count);
    for (let i = 0, p = 2; i < count; i++, p += 6) {
      x[i] = d.getInt16(p, true);
      y[i] = d.getInt16(p + 2, true);
      z[i] = d.getInt16(p + 4, true);
    }
    return {
      kind: "accelerometer",
      count,
      x,
      y,
      z,
      unit: "native-count",
      sampleRateHz: null,
      calibration: "not-established",
      raw,
    };
  }
  throw new ViatomError("unsupported");
}
