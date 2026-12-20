import {
  createViatomA5ReadonlyDecoder,
  readViatomA5ReadonlyBody,
} from "../a5-readonly.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes, encodeViatomRequest } from "../codec.js";
import type {
  ViatomVentilatorFrame,
  ViatomVentilatorParameters,
  ViatomVentilatorValues,
  ViatomVentilatorData,
} from "./types.js";
import { ventilatorQueries, decodeVentilatorMetadata } from "./metadata.js";
import type { ViatomVentilatorQueryData } from "./metadata-types.js";
import { decodeVentilatorFileData } from "./records.js";
/** Reuse canonical A5/inverse/u16LE/CRC07 container,with ventilator-owned package type/counter semantics. */
export function createViatomVentilatorDecoder(maxPayloadBytes = 8192) {
  return createViatomA5ReadonlyDecoder("ventilator", maxPayloadBytes);
}
/** Eight read-only metadata/settings/telemetry queries; no arbitrary command/body encoder. */
export function encodeViatomVentilatorQuery(
  query: keyof ViatomVentilatorQueryData,
  counter = 0,
) {
  if (!Object.hasOwn(ventilatorQueries, query)) throw new ViatomError("input");
  return encodeViatomRequest("oxy2", ventilatorQueries[query].command, counter);
}
export function decodeViatomVentilatorParameters(
  input: Uint8Array,
): ViatomVentilatorParameters {
  const raw = viatomBytes(input, 24, 65535),
    d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength),
    words = Uint16Array.from({ length: 12 }, (_, i) =>
      d.getUint16(2 * i, true),
    ),
    keys = [
      "pressure",
      "ipap",
      "epap",
      "vt",
      "mv",
      "leak",
      "rr",
      "ti",
      "ie",
      "spo2",
      "pr",
      "hr",
    ] as const,
    div = [10, 10, 10, 1, 10, 10, 1, 10, 10000, 1, 1, 1],
    values = Object.fromEntries(
      keys.map((k, i) => [k, words[i] / div[i]]),
    ) as unknown as ViatomVentilatorValues,
    sdkValues = Object.fromEntries(
      keys.map((k, i) => [
        k,
        div[i] === 1 ? words[i] : Math.fround(words[i] / div[i]),
      ]),
    ) as unknown as ViatomVentilatorValues;
  return {
    kind: "parameters",
    raw,
    words,
    values,
    sdkValues,
    pressureUnit: "device-setting-required",
    extensions: raw.slice(24),
  };
}
/** Explicit plaintext payload boundary. No decryption/key/firmware autodetection is attempted. */
export function decodeViatomVentilatorData(
  frame: ViatomVentilatorFrame,
  maxSamples = 4096,
  maxRecords = 4096,
): ViatomVentilatorData {
  const limit = viatomBound(maxSamples, 1, 16384);
  viatomBound(maxRecords, 1, 6553);
  const raw = readViatomA5ReadonlyBody(frame, "ventilator"),
    d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength),
    command = frame.command;
  if (frame.packageTypeRaw !== 1)
    return {
      kind: "response-error",
      command,
      packageTypeRaw: frame.packageTypeRaw,
      raw,
    };
  const metadata = decodeVentilatorMetadata(command, raw);
  if (metadata) return metadata;
  const fileData = decodeVentilatorFileData(command, raw, maxRecords);
  if (fileData) return fileData;
  if (command === 49 && raw.length >= 12)
    return { kind: "opaque", command, raw, reason: "incomplete-record-list" };
  if (command === 54 && raw.length >= 24)
    return decodeViatomVentilatorParameters(raw);
  if (command === 53 && raw.length >= 4)
    return {
      kind: "state",
      raw,
      ventilationModeRaw: raw[0],
      ventilatedRaw: raw[1],
      ventilated: raw[1] === 1,
      deviceModeRaw: raw[2],
      standardRaw: raw[3],
      extensions: raw.slice(4),
    };
  if (command === 55 && raw.length >= 8)
    return {
      kind: "event",
      raw,
      deviceTimestampRaw: d.getUint32(0, true),
      clockBasis: "device-seconds-unspecified-epoch-zone",
      alarmRaw: raw[4],
      alarm: raw[4] === 1,
      alarmLevelRaw: raw[5],
      eventIdRaw: d.getUint16(6, true),
      extensions: raw.slice(8),
    };
  if (command === 57 && raw.length >= 44) {
    const waveCountRaw = d.getUint16(40, true),
      volumeCountRaw = d.getUint16(42, true),
      required = 44 + 4 * waveCountRaw + 2 * volumeCountRaw;
    if (waveCountRaw > limit || volumeCountRaw > limit)
      throw new ViatomError("capacity");
    if (required > raw.length)
      return { kind: "opaque", command, raw, reason: "incomplete-wave-body" };
    const pressureRaw = new Int16Array(waveCountRaw),
      pressureSdk = new Float32Array(waveCountRaw),
      flowRaw = new Int16Array(waveCountRaw),
      volumeRaw = new Uint16Array(volumeCountRaw);
    for (let i = 0; i < waveCountRaw; i++) {
      pressureRaw[i] = d.getInt16(44 + 4 * i, true);
      pressureSdk[i] = pressureRaw[i] / 10;
      flowRaw[i] = d.getInt16(46 + 4 * i, true);
    }
    for (let i = 0; i < volumeCountRaw; i++)
      volumeRaw[i] = d.getUint16(44 + 4 * waveCountRaw + 2 * i, true);
    return {
      kind: "realtime",
      raw,
      parameters: decodeViatomVentilatorParameters(raw.subarray(0, 40)),
      waveCountRaw,
      volumeCountRaw,
      pressureRaw,
      pressureSdk,
      flowRaw,
      volumeRaw,
      sampleRateHz: null,
      continuity: "not-established",
      extensions: raw.slice(required),
    };
  }
  return {
    kind: "opaque",
    command,
    raw,
    reason: [21, 22, 24, 32, 34, 225, 49, 50, 53, 54, 55, 57].includes(command)
      ? "short-known-prefix"
      : "unsupported-command",
  };
}
