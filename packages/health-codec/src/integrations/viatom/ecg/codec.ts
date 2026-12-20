import { decodeViatomInfo, viatomBytes } from "../codec.js";
import { ViatomError, viatomGatt } from "../types.js";
import { viatomEcgGain } from "./gain.js";
import type {
  ViatomEcgFamily,
  ViatomEcgLive,
  ViatomEcgInfo,
  ViatomEcgCalibration,
} from "./types.js";
/** Same granted GATT service as classic Oxy;the ECG A5 envelopes/payloads are selected explicitly by family. */
export const viatomEcgGatt = viatomGatt.oxy;
export function decodeViatomEcgInfo<const F extends ViatomEcgFamily>(
  family: F,
  input: Uint8Array,
): ViatomEcgInfo<F> {
  if (!["er1", "er2", "er3", "lepod"].includes(family))
    throw new ViatomError("input");
  const parsed = decodeViatomInfo("oxy2", input);
  if (parsed.family !== "oxy2") throw new ViatomError("format");
  const { family: _wire, projectId: _reserved, ...data } = parsed;
  return {
    ...data,
    family,
    reserved18To19: data.raw.slice(18, 20),
    headerProfile: "lepu-info-maxlen31-serial38",
  };
}
/** Strict native20-byte parameters +u16 count+signed16LE samples. No tail repair,sentinel interpolation,filtering or clock reconstruction. */
export function decodeViatomEcgLive<const F extends "er1" | "er2">(
  family: F,
  input: Uint8Array,
  calibration: ViatomEcgCalibration = "native-counts",
): ViatomEcgLive<F> {
  if (!["er1", "er2"].includes(family)) throw new ViatomError("input");
  const scale = viatomEcgGain(calibration);
  const raw = viatomBytes(input, 22),
    view = new DataView(raw.buffer),
    count = view.getUint16(20, true);
  if (raw.length !== 22 + count * 2) throw new ViatomError("format");
  const values = new Int16Array(count),
    invalid = new Uint8Array(count),
    millivolts = scale === null ? null : new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const n = view.getInt16(22 + i * 2, true);
    values[i] = n;
    invalid[i] = n === 32767 ? 1 : 0;
    if (millivolts) millivolts[i] = invalid[i] ? NaN : n * scale!;
  }
  const hr = view.getUint16(0, true),
    flags = raw[2],
    run = raw[8],
    duration = view.getUint32(4, true);
  return {
    family,
    parameters: {
      heartRate: hr,
      heartRateInvalid: hr === 0 || hr === 65535,
      systemFlags: flags,
      rFlag: family === "er2" ? !!(flags & 1) : null,
      signalPoor: family === "er2" ? !!(flags & 4) : null,
      batteryState: family === "er2" ? flags >>> 6 : null,
      batteryPercent: raw[3],
      recordTimeRaw: duration,
      recordTimeSeconds: family === "er1" && !(run & 2) ? null : duration,
      runStatus: run,
      currentState: run & 15,
      lastState: run >>> 4,
      leadOn: family === "er1" ? (run & 7) !== 7 : null,
      raw: raw.slice(0, 20),
    },
    wave: {
      values,
      invalid,
      unit: "native-count",
      sampleRateHz: 125,
      millivolts,
      scaleMillivoltsPerCount: scale,
      calibration,
      raw: raw.slice(20),
    },
    raw,
  } as ViatomEcgLive<F>;
}
