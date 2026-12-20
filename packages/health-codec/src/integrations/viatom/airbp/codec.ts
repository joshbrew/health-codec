import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes, viatomCrc8 } from "../codec.js";
import { checkmeCalendar } from "../checkme/calendar.js";
import type {
  ViatomAirBpFrame,
  ViatomAirBpInfo,
  ViatomAirBpBattery,
  ViatomAirBpConfig,
  ViatomAirBpData,
  ViatomAirBpStateName,
} from "./types.js";
/** Read-only public encoder:only INFO E1,battery E4 and config00. AirBP04/08 are measurement/test controls,not harmless live queries. */
export function encodeViatomAirBpRequest(command: 0 | 225 | 228): Uint8Array {
  if (![0, 225, 228].includes(command)) throw new ViatomError("input");
  const bytes = Uint8Array.of(165, 0, 0, command, 0, 0, 0, 0, 0);
  bytes[8] = viatomCrc8(bytes.subarray(0, 8));
  return bytes;
}
/** Strict incremental selected A5/00,length31+error flag,CRC8/07 decoder. No scan/resync across corrupted pinned frames.
 * One fixed bounded scratch buffer;each original complete frame is detached once. Burst output capped256.
 */
export function createViatomAirBpDecoder(maxPayloadBytes = 8192) {
  const max = viatomBound(maxPayloadBytes, 1, 65535),
    scratch = new Uint8Array(max + 9);
  let count = 0,
    needed = 8,
    failed = false;
  return {
    get bufferedBytes() {
      return count;
    },
    push(input: Uint8Array): ViatomAirBpFrame[] {
      if (failed) throw new ViatomError("closed");
      if (
        !(input instanceof Uint8Array) ||
        (typeof SharedArrayBuffer !== "undefined" &&
          input.buffer instanceof SharedArrayBuffer)
      )
        throw new ViatomError("input");
      if (input.length > 1048576) throw new ViatomError("capacity");
      const frames: ViatomAirBpFrame[] = [];
      try {
        let offset = 0;
        while (offset < input.length) {
          const n = Math.min(needed - count, input.length - offset);
          scratch.set(input.subarray(offset, offset + n), count);
          count += n;
          offset += n;
          if (count < needed) continue;
          if (needed === 8) {
            if (scratch[0] !== 165 || scratch[1] !== 0)
              throw new ViatomError("format");
            const length =
              new DataView(scratch.buffer).getUint32(4, true) & 0x7fffffff;
            if (length > max) throw new ViatomError("capacity");
            needed = length + 9;
            continue;
          }
          const raw = scratch.slice(0, needed);
          if (viatomCrc8(raw.subarray(0, -1)) !== raw.at(-1))
            throw new ViatomError("format");
          if (frames.length >= 256) throw new ViatomError("capacity");
          frames.push({
            family: "airbp",
            command: raw[3],
            packet: 0,
            ackRaw: raw[2],
            status: (raw[7] >>> 7) as 0 | 1,
            payload: raw.slice(8, -1),
            raw,
          });
          count = 0;
          needed = 8;
        }
        return frames;
      } catch (e) {
        failed = true;
        throw e;
      }
    },
  };
}
const bytes = (b: Uint8Array, min: number) => {
  if (!(b instanceof Uint8Array)) throw new ViatomError("input");
  if (b.length < min) throw new ViatomError("format");
  return viatomBytes(b, min);
};
const view = (b: Uint8Array) =>
  new DataView(b.buffer, b.byteOffset, b.byteLength);
export function decodeViatomAirBpInfo(input: Uint8Array): ViatomAirBpInfo {
  const raw = bytes(input, 43),
    d = view(raw),
    serialBytes = raw.slice(9, 20);
  let end = serialBytes.length;
  while (end && serialBytes[end - 1] === 0) end--;
  // INFO identity has exact printable ASCII pins;no lossy UTF8 replacement/trimming or marketing aliases.
  const serial = String.fromCharCode(...serialBytes.subarray(0, end));
  if (!/^[\x20-\x7e]{1,11}$/.test(serial)) throw new ViatomError("format");
  return {
    profile: "airbp-sdk139-info43",
    raw,
    hardwareByteRaw: raw[0],
    firmware: [raw[4], raw[3], raw[2], raw[1]],
    bootloader: [raw[8], raw[7], raw[6], raw[5]],
    serial,
    serialBytes,
    deviceType: d.getUint16(20, true),
    protocolVersion: [raw[23], raw[22]],
    calendar: checkmeCalendar(raw.subarray(24, 31)),
    communicateMaxLengthRaw: d.getUint16(31, true),
    protocolMaxLengthRaw: d.getUint16(33, true),
    branchBytes: raw.slice(35, 43),
  };
}
export function decodeViatomAirBpBattery(
  input: Uint8Array,
): ViatomAirBpBattery {
  const raw = bytes(input, 4),
    millivoltsRaw = view(raw).getUint16(2, true);
  return {
    raw,
    stateRaw: raw[0],
    state: (["normal", "charging", "charged", "low"] as const)[raw[0]] ?? null,
    percentRaw: raw[1],
    millivoltsRaw,
    volts: millivoltsRaw / 1000,
  };
}
export function decodeViatomAirBpConfig(input: Uint8Array): ViatomAirBpConfig {
  const raw = bytes(input, 30),
    d = view(raw);
  return {
    raw,
    previousCalibrationZeroRaw: d.getUint32(0, true),
    lastCalibrationZeroRaw: d.getUint32(4, true),
    calibrationSlopeRaw: d.getUint32(8, true),
    slopePressureRaw: d.getUint16(12, true),
    stopPressureRaw: d.getUint16(14, true),
    sleepTicksRaw: d.getUint32(16, true),
    calibrationTicksRaw: d.getUint32(20, true),
    resetTicksRaw: d.getUint32(24, true),
    sleepFlagRaw: raw[28],
    beepCodeRaw: raw[29],
    beepOn: raw[29] === 0,
  };
}
const states: readonly ViatomAirBpStateName[] = [
  "inflating",
  "stop-pumping",
  "measuring",
  "result",
  "pump-again",
  "failed-noise",
  "failed-weak-signal",
  "failed-air-leak",
  "failed-air-blocked",
  "system-error",
  "insufficient-pumping",
  "over-range",
  "pressure-over-300-stop-pumping",
  "pump-timeout",
  "result-irregular-heartbeat",
  "result-disturbance",
  "finished-user-deflate",
  "finished-over-pumped",
];
/** Native result/state/pressure payloads and extensions;no clinical validity inference or timestamp conversion. */
export function decodeViatomAirBpLive(
  command: 4 | 6 | 7 | 8,
  input: Uint8Array,
): ViatomAirBpData {
  if (command === 4 || command === 8) {
    const raw = bytes(input, 4),
      d = view(raw),
      pressureRaw = d.getUint16(0, true),
      secondWordRaw = d.getUint16(2, true);
    return {
      kind: "pressure",
      raw,
      pressureRaw,
      valueMmHg: pressureRaw / 100,
      sdkPressureMmHg: Math.trunc(pressureRaw / 100),
      secondWordRaw,
      secondWordSdkScaled: Math.trunc(secondWordRaw / 100),
      unit: "mmHg",
    };
  }
  if (command === 6) {
    const raw = bytes(input, 1);
    if (raw.length > 4) throw new ViatomError("format");
    let codeRaw = 0;
    for (let i = 0; i < raw.length; i++) codeRaw += raw[i] * 2 ** (8 * i);
    return {
      kind: "state",
      raw,
      codeRaw,
      sdkSignedCode: codeRaw | 0,
      state: states[codeRaw] ?? null,
    };
  }
  if (command === 7) {
    const raw = bytes(input, 16),
      d = view(raw);
    return {
      kind: "result",
      raw,
      calendar: checkmeCalendar(raw.subarray(0, 7)),
      clockBasis: "device-civil",
      stateCodeRaw: raw[7],
      state: states[raw[7]] ?? null,
      systolicRaw: d.getUint16(8, true),
      diastolicRaw: d.getUint16(10, true),
      meanRaw: d.getUint16(12, true),
      pulseRate: d.getUint16(14, true),
      pressureUnit: "native",
      validity: "not-specified",
    };
  }
  throw new ViatomError("input");
}
