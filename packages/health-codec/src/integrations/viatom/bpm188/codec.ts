import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { validCheckmeCalendar } from "../checkme/calendar.js";
import type {
  ViatomBpm188Command,
  ViatomBpm188Frame,
  ViatomBpm188Info,
  ViatomBpm188Record,
  ViatomBpm188Data,
  ViatomBpm188StateName,
  ViatomBpm188ErrorName,
} from "./types.js";
/** Protocol XOR starts at40 and covers bytes2..last-1;not the cuff A5 CRC8. */
function checksum(raw: Uint8Array) {
  let n = 64;
  for (let i = 2; i < raw.length - 1; i++) n ^= raw[i];
  return n;
}
const command = (code: number): ViatomBpm188Command =>
  code === 0xab
    ? 3
    : code === 0xb0
      ? 4
      : code === 0xb1 || code === 0xb3
        ? 23
        : code === 0xb2
          ? 24
          : code === 0x1c
            ? 26
            : code === 0x3c
              ? 27
              : 25;
/** Public readonly encoder only:INFO3,state24 or history23. No SDK time/start/stop command. */
export function encodeViatomBpm188Request(type: 3 | 23 | 24) {
  if (![3, 23, 24].includes(type)) throw new ViatomError("input");
  const raw =
    type === 23
      ? Uint8Array.of(2, 64, 220, 5, 177, 0, 0, 0, 0, 0)
      : Uint8Array.of(2, 64, 220, 1, type === 3 ? 171 : 178, 0);
  raw[raw.length - 1] = checksum(raw);
  return raw;
}
/** Selected0240DD,signed-positive content length1..127,one XOR byte. Fixed132-byte scratch;strict corruption failure. */
export function createViatomBpm188Decoder() {
  const scratch = new Uint8Array(132);
  let count = 0,
    needed = 4,
    failed = false;
  return {
    get bufferedBytes() {
      return count;
    },
    push(input: Uint8Array): ViatomBpm188Frame[] {
      if (failed) throw new ViatomError("closed");
      if (
        !(input instanceof Uint8Array) ||
        (typeof SharedArrayBuffer !== "undefined" &&
          input.buffer instanceof SharedArrayBuffer)
      )
        throw new ViatomError("input");
      if (input.length > 1048576) throw new ViatomError("capacity");
      const frames: ViatomBpm188Frame[] = [];
      try {
        let offset = 0;
        while (offset < input.length) {
          const n = Math.min(needed - count, input.length - offset);
          scratch.set(input.subarray(offset, offset + n), count);
          count += n;
          offset += n;
          if (count < needed) continue;
          if (needed === 4) {
            if (
              scratch[0] !== 2 ||
              scratch[1] !== 64 ||
              scratch[2] !== 221 ||
              scratch[3] < 1 ||
              scratch[3] > 127
            )
              throw new ViatomError("format");
            needed = scratch[3] + 5;
            continue;
          }
          const raw = scratch.slice(0, needed);
          if (checksum(raw) !== raw.at(-1)) throw new ViatomError("format");
          if (frames.length >= 256) throw new ViatomError("capacity");
          frames.push({
            family: "bpm188",
            command: command(raw[4]),
            messageCodeRaw: raw[4],
            contentBytes: raw[3],
            payload: raw.slice(5, -1),
            raw,
          });
          count = 0;
          needed = 4;
        }
        return frames;
      } catch (e) {
        failed = true;
        throw e;
      }
    },
  };
}
const snapshot = (b: Uint8Array, min: number) => {
    if (!(b instanceof Uint8Array)) throw new ViatomError("input");
    if (b.length < min) throw new ViatomError("format");
    return viatomBytes(b, min, 126);
  },
  signed = (n: number) => (n > 127 ? n - 256 : n);
export function decodeViatomBpm188Info(input: Uint8Array): ViatomBpm188Info {
  const raw = snapshot(input, 5),
    year = 2000 + raw[2],
    month = raw[3],
    day = raw[4];
  return {
    profile: "bpm188-sdk139-info",
    raw,
    mainVersionRaw: raw[0],
    secondVersionRaw: raw[1],
    sdkMainVersion: signed(raw[0]),
    sdkSecondVersion: signed(raw[1]),
    version: `${raw[0]}.${raw[1]}`,
    sdkVersion: `${signed(raw[0])}.${signed(raw[1])}`,
    dateFields: {
      yearByteRaw: raw[2],
      year,
      sdkSignedYear: 2000 + signed(raw[2]),
      month,
      day,
      valid: validCheckmeCalendar({
        year,
        month,
        day,
        hour: 0,
        minute: 0,
        second: 0,
      }),
    },
  };
}
/** Complete14-byte record payload,BE16 pressures/store ID and minute-precision civil fields. Never read checksum as missing record data. */
export function decodeViatomBpm188Record(
  input: Uint8Array,
): ViatomBpm188Record {
  const raw = snapshot(input, 14),
    d = new DataView(raw.buffer),
    year = 2000 + raw[9],
    month = raw[10],
    day = raw[11],
    hour = raw[12],
    minute = raw[13];
  return {
    raw,
    systolicRaw: d.getUint16(0, false),
    diastolicRaw: d.getUint16(2, false),
    irregularHrFlagRaw: raw[4],
    irregularHr: raw[4] !== 0,
    pulseRate: raw[5],
    deviceUserIdRaw: raw[6],
    storeId: d.getUint16(7, false),
    calendar: {
      yearByteRaw: raw[9],
      year,
      month,
      day,
      hour,
      minute,
      precision: "minute",
      valid: validCheckmeCalendar({
        year,
        month,
        day,
        hour,
        minute,
        second: 0,
      }),
    },
    clockBasis: "device-civil",
    pressureUnit: "native",
    validity: "not-specified",
  };
}
const states: readonly ViatomBpm188StateName[] = [
  "time-setting",
  "history",
  "measuring",
  "pressurizing",
  "deflating-pulse-indication",
  "measurement-end",
  "standby",
];
const errors: readonly ViatomBpm188ErrorName[] = [
  "sensor-vibration",
  "insufficient-heart-signal",
  "abnormal-result",
  "cuff-loose-or-air-leak",
  "tube-blocked",
  "pressure-fluctuation",
  "pressure-over-limit",
  "calibration-invalid",
];
/** Consumes a decoded frame. Unknown non-control message bytes are the SDK's BE16 live pressure path. */
export function decodeViatomBpm188Data(
  frame: ViatomBpm188Frame,
): ViatomBpm188Data {
  if (!frame || frame.family !== 'bpm188') throw new ViatomError('input');
  viatomBound(frame.messageCodeRaw,0,255);
  if (command(frame.messageCodeRaw) !== frame.command)
    throw new ViatomError("input");
  if (frame.command === 23 || frame.command === 26) {
    const record = decodeViatomBpm188Record(frame.payload);
    return frame.command === 26
      ? { kind: "result", record }
      : {
          kind: "history-record",
          record,
          bankTerminal: frame.messageCodeRaw === 0xb3,
        };
  }
  if (frame.command === 24) {
    const raw = snapshot(frame.payload, 1),
      codeRaw = raw[0];
    return { kind: "state", raw, codeRaw, state: states[codeRaw] ?? null };
  }
  if (frame.command === 27) {
    const raw = snapshot(frame.payload, 6),
      codeRaw = raw[5];
    return {
      kind: "measurement-error",
      raw,
      codeRaw,
      error: errors[codeRaw - 1] ?? null,
    };
  }
  if (frame.command === 25) {
    const raw = snapshot(frame.payload, 1);
    return {
      kind: "pressure",
      pressureRaw: frame.messageCodeRaw * 256 + raw[0],
      unit: "native",
      raw,
    };
  }
  throw new ViatomError("input");
}
