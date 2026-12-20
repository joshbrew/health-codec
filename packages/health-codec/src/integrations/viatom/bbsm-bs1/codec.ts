import { ViatomError } from "../types.js";
import { viatomBytes, viatomBound, encodeViatomRequest } from "../codec.js";
import { decodeBs1FileData } from "./records.js";
import {
  createViatomA5ReadonlyDecoder,
  readViatomA5ReadonlyBody,
} from "../a5-readonly.js";
import { readViatomSdkInfo38 } from "../sdk-info.js";
import type {
  ViatomBs1Frame,
  ViatomBs1Data,
  ViatomBs1Battery,
  ViatomBs1Switch,
  ViatomBs1QueryData,
} from "./types.js";

/** Single finite query policy shared by encoder, dispatcher and native session. */
export const bs1Queries = Object.freeze({
  "file-list": Object.freeze({
    command: 241,
    kind: "file-list",
    minimum: 1,
    packageTypeOne: false,
  }),
  info: Object.freeze({
    command: 225,
    kind: "info",
    minimum: 38,
    packageTypeOne: false,
  }),
  battery: Object.freeze({
    command: 228,
    kind: "battery",
    minimum: 4,
    packageTypeOne: true,
  }),
  config: Object.freeze({
    command: 0,
    kind: "config",
    minimum: 12,
    packageTypeOne: true,
  }),
  realtime: Object.freeze({
    command: 2,
    kind: "realtime",
    minimum: 20,
    packageTypeOne: false,
  }),
} as const);
/** BS1 source handler scans A5 only, despite shared SDK DTO support for other containers. */
export function createViatomBs1Decoder(maxPayloadBytes = 8192) {
  return createViatomA5ReadonlyDecoder("bbsm-bs1", maxPayloadBytes);
}
/** Five empty read-only queries. No arbitrary command/body, clock sync, reset, configuration setter or authentication. */
export function encodeViatomBs1Query(
  query: keyof ViatomBs1QueryData,
  counter = 0,
) {
  if (!Object.hasOwn(bs1Queries, query)) throw new ViatomError("input");
  return encodeViatomRequest("oxy2", bs1Queries[query].command, counter);
}
/** Canonical four-byte BS1 battery body; complete bytes and unknown suffix retained. */
export function decodeViatomBs1Battery(input: Uint8Array): ViatomBs1Battery {
  const raw = viatomBytes(input, 4, 65535),
    d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength),
    mv = d.getUint16(2, true);
  return {
    kind: "battery",
    raw,
    stateRaw: raw[0],
    state:
      raw[0] === 0
        ? "normal"
        : raw[0] === 1
          ? "charging"
          : raw[0] === 2
            ? "charged"
            : raw[0] === 3
              ? "low-battery"
              : null,
    percentRaw: raw[1],
    millivoltsRaw: mv,
    volts: mv / 1000,
    sdkVolts: Math.fround(mv / 1000),
    extensions: raw.slice(4),
  };
}
function switches(raw: number): ViatomBs1Switch {
  return {
    raw,
    kickQuiltOn: !!(raw & 1),
    tempOn: !!(raw & 2),
    rrOn: !!(raw & 4),
    lieDownSleepOn: !!(raw & 8),
    unknownBitsRaw: raw & 240,
  };
}
/** Explicit plaintext A5 boundary, with source-specific status rules; owned raw body is authoritative. */
export function decodeViatomBs1Data(
  frame: ViatomBs1Frame,
  maxFiles = 255,
): ViatomBs1Data {
  viatomBound(maxFiles, 1, 255);
  const raw = readViatomA5ReadonlyBody(frame, "bbsm-bs1"),
    command = frame.command,
    d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  if (command === 255) {
    raw.fill(0);
    throw new ViatomError("access-required");
  }
  const policy = Object.values(bs1Queries).find((q) => q.command === command);
  if (
    (policy?.packageTypeOne || [242, 243, 244].includes(command)) &&
    frame.packageTypeRaw !== 1
  )
    return {
      kind: "response-error",
      command,
      packageTypeRaw: frame.packageTypeRaw,
      raw,
    };
  if (policy && raw.length < policy.minimum)
    return { kind: "opaque", command, raw, reason: "short-known-prefix" };
  const file = decodeBs1FileData(command, raw, maxFiles);
  if (file) return file;
  if (command === 241)
    return { kind: "opaque", command, raw, reason: "incomplete-file-list" };
  if (command === 242)
    return { kind: "opaque", command, raw, reason: "short-known-prefix" };
  if (command === 225) return readViatomSdkInfo38(raw);
  if (command === 228) return decodeViatomBs1Battery(raw);
  if (command === 0) {
    const lo = d.getUint16(3, true),
      hi = d.getUint16(5, true),
      lamp = raw[10];
    return {
      kind: "config",
      raw,
      lampSwitch: switches(raw[0]),
      beepSwitch: switches(raw[1]),
      remindSwitch: switches(raw[2]),
      tempLowRaw: lo,
      tempHighRaw: hi,
      tempLowCelsius: lo / 10,
      tempHighCelsius: hi / 10,
      sdkTempLowCelsius: Math.fround(lo / 10),
      sdkTempHighCelsius: Math.fround(hi / 10),
      rrLowRaw: raw[7],
      rrHighRaw: raw[8],
      warningSensitiveRaw: raw[9],
      lampWorkTimeRaw: lamp,
      lampWorkTime:
        lamp === 0
          ? { mode: "always-on", minutes: null }
          : lamp === 255
            ? { mode: "off", minutes: null }
            : { mode: "minutes", minutes: lamp },
      dropTempCelsiusRaw: raw[11],
      extensions: raw.slice(12),
    };
  }
  if (command === 2) {
    const t = d.getInt16(9, true),
      flags = raw[11];
    return {
      kind: "realtime",
      raw,
      durationSecondsRaw: d.getUint32(0, true),
      sdkDuration: d.getInt32(0, true),
      deviceStatusRaw: raw[4],
      attitudeRaw: raw[5],
      attitudeAlarm: raw[5] === 3,
      leadOffRaw: raw[6],
      leadOff: raw[6] === 1,
      respiratoryRateRaw: raw[7],
      respiratoryRateUnit: "breaths/min",
      breathAlarmRaw: raw[8],
      temperatureRaw: t,
      temperatureCelsius: t / 10,
      sdkTemperatureCelsius: Math.fround(t / 10),
      temperatureFlagsRaw: flags,
      tempAlarmRaw: flags & 3,
      temperatureBit2: !!(flags & 4),
      sdkKickQuiltAlarm: !!(flags & 4),
      unknownTemperatureBitsRaw: flags & 248,
      battery: decodeViatomBs1Battery(raw.subarray(12, 16)),
      startupRaw: d.getUint32(16, true),
      sdkStartup: d.getInt32(16, true),
      validity: "not-established",
      extensions: raw.slice(20),
    };
  }
  return { kind: "opaque", command, raw, reason: "unsupported-command" };
}
