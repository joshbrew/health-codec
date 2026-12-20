import {
  ViatomError,
  type ViatomRecordOptions,
  type ViatomRecordHeader,
  type ViatomRecording,
  type ViatomRecordBlock,
  type ViatomSummary,
} from "./types.js";
import { viatomBound, viatomBytes } from "./codec.js";
/** Exact native stored oximetry. No duplicate merging,time-zone conversion,sample clipping or score recomputation. */
export function openViatomRecording(
  input: Uint8Array,
  options: ViatomRecordOptions,
): ViatomRecording {
  const o = { ...options },
    max = viatomBound(o.maxBytes ?? 4194304, 40, 67108864),
    maxSamples = viatomBound(o.maxSamples ?? 1000000, 1, 8000000);
  if (
    !["oxy", "oxy2"].includes(o.family) ||
    (o.checksum !== undefined && !["require", "preserve"].includes(o.checksum))
  )
    throw new ViatomError("input");
  const bytes = viatomBytes(input, 40, max),
    d = new DataView(bytes.buffer),
    u16 = (p: number) => d.getUint16(p, true),
    u32 = (p: number) => d.getUint32(p, true);
  let header: ViatomRecordHeader,
    start: number,
    stride: 2 | 3 | 5,
    count: number;
  if (o.family === "oxy") {
    if (![3, 5].includes(bytes[0]) || bytes[1] !== 0)
      throw new ViatomError("unsupported");
    if ((bytes.length - 40) % 5 !== 0) throw new ViatomError("format");
    start = 40;
    stride = 5;
    count = (bytes.length - 40) / 5;
    const year = u16(2),
      month = bytes[4],
      day = bytes[5],
      hour = bytes[6],
      minute = bytes[7],
      second = bytes[8],
      duration = u16(13),
      date = new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    date.setUTCHours(hour, minute, second, 0);
    if (
      year < 1970 ||
      year > 9999 ||
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day ||
      hour > 23 ||
      minute > 59 ||
      second > 59
    )
      throw new ViatomError("format");
    const summary: ViatomSummary = {
      asleepSeconds: u16(15),
      averageSpo2: bytes[17],
      minimumSpo2: bytes[18],
      drops3: bytes[19],
      drops4: bytes[20],
      percentBelow90: bytes[21],
      secondsBelow90: u16(22),
      dipsBelow90: bytes[24],
      oxygenScoreRaw: bytes[25],
      steps: u32(26),
    };
    header = {
      family: "oxy",
      version: bytes[0],
      mode: bytes[1],
      samples: count,
      stride,
      header: bytes.slice(0, 40),
      summary,
      declaredBytes: u32(9),
      integrity: "not-provided",
      timing: {
        kind: "device-calendar",
        year,
        month,
        day,
        hour,
        minute,
        second,
        durationSeconds: duration,
        nominalInterval: count
          ? {
              numerator: duration,
              denominator: count,
              source: "duration/count",
            }
          : null,
      },
    };
  } else {
    if (
      bytes.length < 58 ||
      bytes[0] !== 1 ||
      bytes[1] !== 3 ||
      bytes.subarray(2, 8).some((b) => b !== 0)
    )
      throw new ViatomError("unsupported");
    const t = bytes.length - 48;
    if (u32(t + 4) !== 0xda5a1248) throw new ViatomError("format");
    const channel = bytes[t + 17],
      width = bytes[t + 18];
    if (channel > 1 || width !== (channel === 0 ? 2 : 3))
      throw new ViatomError("unsupported");
    start = 10;
    stride = width as 2 | 3;
    if ((t - start) % stride !== 0) throw new ViatomError("format");
    count = (t - start) / stride;
    if (u32(t + 12) !== count || bytes[t + 16] === 0)
      throw new ViatomError("format");
    let sum = 0;
    for (let i = 0; i < t; i++) sum = (sum + bytes[i]) >>> 0;
    const verified = sum === u32(t);
    if (!verified && o.checksum !== "preserve") throw new ViatomError("format");
    header = {
      family: "oxy2",
      version: bytes[0],
      samples: count,
      stride,
      header: bytes.slice(0, 10),
      trailer: bytes.slice(t),
      headerTag: u16(8),
      declaredCount: u32(t + 12),
      integrity: verified ? "sum32-verified" : "sum32-mismatch",
      timing: {
        kind: "device-wall-word",
        word8: u32(t + 8),
        intervalSeconds: bytes[t + 16],
        interpretation: "source-profile-not-utc",
      },
      summary: {
        asleepSeconds: u16(t + 32),
        averageSpo2: bytes[t + 34],
        minimumSpo2: bytes[t + 35],
        drops3: bytes[t + 36],
        drops4: bytes[t + 37],
        percentBelow90: bytes[t + 38],
        secondsBelow90: u16(t + 39),
        dipsBelow90: bytes[t + 41],
        oxygenScoreRaw: bytes[t + 42],
        steps: u32(t + 43),
        averagePulse: bytes[t + 47],
      },
    };
  }
  if (count > maxSamples) throw new ViatomError("capacity");
  return Object.freeze({
    metadata: () => structuredClone(header),
    bytes: () => new Uint8Array(bytes),
    readBlock(from: number, n: number): ViatomRecordBlock {
      viatomBound(from, 0, count);
      viatomBound(n, 0, Math.min(count - from, 4096));
      const spo2 = new Uint8Array(n),
        pulseRate = new Uint16Array(n),
        flags = new Uint8Array(n),
        motion = o.family === "oxy2" && stride === 2 ? null : new Uint8Array(n),
        spo2Invalid = new Uint8Array(n),
        pulseInvalid = new Uint8Array(n),
        sampleIndices = new Uint32Array(n);
      for (let i = 0; i < n; i++) {
        const p = start + (from + i) * stride,
          s = bytes[p],
          r = stride === 5 ? u16(p + 1) : bytes[p + 1];
        spo2[i] = s;
        pulseRate[i] = r;
        sampleIndices[i] = from + i;
        spo2Invalid[i] = s === 0 || s === 127 || s === 255 ? 1 : 0;
        pulseInvalid[i] =
          r === 0 || r === 255 || r === 511 || r === 65535 ? 1 : 0;
        flags[i] =
          stride === 5 ? bytes[p + 4] : stride === 3 ? bytes[p + 2] : 0;
        if (motion) motion[i] = stride === 5 ? bytes[p + 3] : flags[i] & 63;
      }
      return {
        start: from,
        count: n,
        sampleIndices,
        spo2,
        pulseRate,
        flags,
        motion,
        spo2Invalid,
        pulseInvalid,
        raw: bytes.slice(start + from * stride, start + (from + n) * stride),
        done: from + n === count,
      };
    },
  });
}
