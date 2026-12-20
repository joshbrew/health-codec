import { readViatomInfo38 } from "./info38.js";
import {
  ViatomError,
  type ViatomFamily,
  type ViatomWireFamily,
  type ViatomFrame,
  type ViatomLive,
  type ViatomWave,
  type ViatomInfo,
  type ViatomConfig,
  type ViatomBattery,
} from "./types.js";
export const viatomBound = (n: number, min: number, max: number) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new ViatomError("input");
  return n;
};
export function viatomBytes(
  input: Uint8Array,
  min = 0,
  max = 65535,
): Uint8Array {
  if (
    !(input instanceof Uint8Array) ||
    (typeof SharedArrayBuffer !== "undefined" &&
      input.buffer instanceof SharedArrayBuffer)
  )
    throw new ViatomError("input");
  if (input.length < min || input.length > max)
    throw new ViatomError("capacity");
  return new Uint8Array(input);
}
export function viatomCrc8(bytes: Uint8Array): number {
  let crc = 0;
  for (const b of bytes) {
    crc ^= b;
    for (let i = 0; i < 8; i++)
      crc = crc & 128 ? ((crc << 1) ^ 7) & 255 : (crc << 1) & 255;
  }
  return crc;
}
export function encodeViatomRequest(
  family: ViatomWireFamily,
  command: number,
  sequence = 0,
  payload: Uint8Array = new Uint8Array(0),
): Uint8Array {
  if (
    ![
      "oxy",
      "oxy2",
      "er1",
      "er2",
      "er3",
      "ecn",
      "lepod",
      "bp2",
      "bp2w",
      "lpbp2w",
      "bp3",
      "pf10aw1",
      "oxy-s3",
      "oxy-s2",
      "oxy-si",
    ].includes(family)
  )
    throw new ViatomError("input");
  viatomBound(command, 0, 255);
  viatomBound(sequence, 0, family === "oxy" ? 65535 : 255);
  const body = viatomBytes(payload),
    out = new Uint8Array(body.length + 8);
  out.set([family === "oxy" ? 170 : 165, command, command ^ 255]);
  if (family === "oxy") {
    out[3] = sequence & 255;
    out[4] = sequence >> 8;
  } else {
    out[3] = 0;
    out[4] = sequence;
  }
  out[5] = body.length & 255;
  out[6] = body.length >> 8;
  out.set(body, 7);
  out[out.length - 1] = viatomCrc8(out.subarray(0, -1));
  return out;
}
/** Fixed-capacity fragmented reply decoder. Corrupt bytes fail closed;no speculative resync or silent discard. */
export function createViatomDecoder<const F extends ViatomWireFamily>(
  family: F,
  maxPayloadBytes = 8192,
) {
  if (
    ![
      "oxy",
      "oxy2",
      "er1",
      "er2",
      "er3",
      "ecn",
      "lepod",
      "bp2",
      "bp2w",
      "lpbp2w",
      "bp3",
      "pf10aw1",
      "oxy-s3",
      "oxy-s2",
      "oxy-si",
    ].includes(family)
  )
    throw new ViatomError("input");
  const limit = viatomBound(maxPayloadBytes, 1, 65535),
    buffer = new Uint8Array(limit + 8);
  let used = 0,
    expected = 7,
    failed = false;
  return {
    /** Nonzero means a partial native frame remains;never discard it to assume a no-reply handshake succeeded. */
    get bufferedBytes() {
      return used;
    },
    reset() {
      buffer.fill(0);
      used = 0;
      expected = 7;
      failed = false;
    },
    push(input: Uint8Array): readonly (ViatomFrame & { readonly family: F })[] {
      if (failed) throw new ViatomError("closed");
      const bytes = viatomBytes(input, 1, 65536),
        frames: (ViatomFrame & { readonly family: F })[] = [];
      let p = 0,
        sensitiveInput = false;
      try {
        while (p < bytes.length) {
          const n = Math.min(expected - used, bytes.length - p);
          buffer.set(bytes.subarray(p, p + n), used);
          used += n;
          p += n;
          if (family !== "oxy" && used >= 2 && buffer[1] === 255)
            sensitiveInput = true;
          if (used < expected) continue;
          if (expected === 7) {
            if (
              buffer[0] !== (family === "oxy" ? 85 : 165) ||
              (buffer[1] ^ buffer[2]) !== 255
            )
              throw new ViatomError("format");
            const length = buffer[5] | (buffer[6] << 8);
            if (length > limit) throw new ViatomError("capacity");
            expected = length + 8;
            continue;
          }
          const raw = buffer.slice(0, used);
          if (viatomCrc8(raw.subarray(0, -1)) !== raw[raw.length - 1]) {
            if (family !== "oxy" && raw[1] === 255) raw.fill(0);
            throw new ViatomError("format");
          }
          frames.push({
            family,
            sequence: family === "oxy" ? raw[3] | (raw[4] << 8) : raw[4],
            status: family === "oxy" ? raw[1] : raw[3],
            command: family === "oxy" ? undefined : raw[1],
            payload: raw.slice(7, -1),
            raw,
          });
          if (frames.length > 64) throw new ViatomError("capacity");
          // Returned frames own their snapshots;do not retain AUTH/key bytes in reusable parser scratch.
          if (family !== "oxy" && raw[1] === 255) buffer.fill(0, 0, used);
          used = 0;
          expected = 7;
        }
        return frames;
      } catch (e) {
        failed = true;
        for (const frame of frames)
          if (frame.command === 255) {
            frame.raw.fill(0);
            frame.payload.fill(0);
          }
        throw e;
      } finally {
        if (sensitiveInput) {
          bytes.fill(0);
          if (failed) buffer.fill(0);
        }
      }
    },
  };
}
const word = (b: Uint8Array, o: number) => b[o] | (b[o + 1] << 8);
const dword = (b: Uint8Array, o: number) =>
  new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(o, true);
const badSpo2 = (n: number) => n === 0 || n === 127 || n === 255;
const badPulse = (n: number) =>
  n === 0 || n === 255 || n === 511 || n === 65535;
function wave(
  bytes: Uint8Array,
  start: number,
  withOffset: boolean,
): ViatomWave {
  const header = withOffset ? 6 : 2;
  if (bytes.length < start + header) throw new ViatomError("format");
  const n = word(bytes, start + (withOffset ? 4 : 0));
  if (bytes.length !== start + header + n) throw new ViatomError("format");
  const values = bytes.slice(start + header),
    marker = Uint8Array.from(values, (v) => (v === 156 || v === 246 ? 1 : 0));
  return {
    values,
    marker,
    sourceOffset: withOffset ? dword(bytes, start) : undefined,
    unit: "native-count",
    sampleRateHz: null,
    raw: bytes.slice(start),
  };
}
export function decodeViatomLive(
  family: ViatomFamily,
  command: number,
  input: Uint8Array,
): ViatomLive {
  const raw = viatomBytes(input),
    d = raw;
  if (family === "oxy2") {
    if (command !== 4) throw new ViatomError("unsupported");
    if (d.length < 20) throw new ViatomError("format");
    return {
      family,
      command,
      spo2: d[6],
      pulseRate: word(d, 8),
      piRaw: d[7],
      spo2Invalid: badSpo2(d[6]),
      pulseInvalid: badPulse(word(d, 8)),
      piScale: 10,
      batteryState: d[12],
      batteryPercent: d[13],
      motion: d[11],
      sensor: d[5],
      runStatus: d[4],
      flags: d[10],
      reportedDuration: dword(d, 0),
      wave: d.length === 20 ? undefined : wave(d, 20, true),
      raw,
    };
  }
  if (family !== "oxy" || ![23, 27].includes(command))
    throw new ViatomError("unsupported");
  if (d.length < 12) throw new ViatomError("format");
  const pr = word(d, 1);
  if (command === 23)
    return {
      family,
      command,
      spo2: d[0],
      pulseRate: pr,
      spo2Invalid: badSpo2(d[0]),
      pulseInvalid: badPulse(pr),
      piRaw: d[10],
      piScale: 10,
      steps: dword(d, 3),
      batteryPercent: d[7],
      batteryState: d[8],
      motion: d[9],
      leadOn: !!(d[11] & 1),
      flags: d[11],
      raw,
    };
  return {
    family,
    command,
    spo2: d[0],
    pulseRate: pr,
    spo2Invalid: badSpo2(d[0]),
    pulseInvalid: badPulse(pr),
    piRaw: d[5],
    piScale: 10,
    batteryPercent: d[3],
    batteryState: d[4],
    runStatus: d[6],
    wave: wave(d, 10, false),
    raw,
  };
}
/** Only known INFO keys are typed;unknown JSON fields are preserved without merging them into implementation objects. */
export function decodeViatomInfo(
  family: ViatomFamily,
  input: Uint8Array,
): ViatomInfo {
  const raw = viatomBytes(input, 1, 8192);
  if (family === "oxy") {
    let text: string;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(raw);
    } catch {
      throw new ViatomError("format");
    }
    const a = text.indexOf("{"),
      z = text.lastIndexOf("}");
    if (
      a < 0 ||
      z < a ||
      !/^[\s\x00]*$/.test(text.slice(0, a) + text.slice(z + 1))
    )
      throw new ViatomError("format");
    let json: Record<string, unknown>;
    try {
      json = JSON.parse(text.slice(a, z + 1));
    } catch {
      throw new ViatomError("format");
    }
    if (!json || typeof json !== "object" || Array.isArray(json))
      throw new ViatomError("format");
    const known: Record<string, string | number> = {};
    for (const k of [
      "SN",
      "SoftwareVer",
      "HardwareVer",
      "BootloaderVer",
      "FileVer",
      "Model",
      "Region",
      "SPCPVer",
      "CurMode",
      "CurState",
      "BranchCode",
      "CurTIME",
      "CurBAT",
      "CurBatState",
      "FileList",
      "CurOxiThr",
      "OxiSwitch",
      "HRSwitch",
      "HRLowThr",
      "HRHighThr",
      "CurMotor",
      "LightingMode",
      "LightStr",
    ])
      if (Object.hasOwn(json, k)) {
        const v = json[k];
        if (typeof v !== "string" && typeof v !== "number")
          throw new ViatomError("format");
        known[k] = v;
      }
    return { family, ...known, json, raw };
  }
  if (family !== "oxy2") throw new ViatomError("format");
  return { family, ...readViatomInfo38(raw) };
}
export function decodeViatomConfig(input: Uint8Array): ViatomConfig {
  const raw = viatomBytes(input, 40, 8192);
  return {
    switches: raw[0],
    spo2Threshold: raw[1],
    pulseLow: raw[2],
    pulseHigh: raw[3],
    motor: raw[4],
    buzzer: raw[5],
    displayMode: raw[6],
    brightness: raw[7],
    storageInterval: raw[8],
    utcOffsetTenthsRaw: raw[9],
    raw,
  };
}
export function decodeViatomBattery(input: Uint8Array): ViatomBattery {
  const raw = viatomBytes(input, 4, 8192);
  return { state: raw[0], percent: raw[1], millivolts: word(raw, 2), raw };
}
