import { ViatomError } from "../types.js";
import { viatomBytes } from "../codec.js";
import type { ViatomCheckmePodLive } from "./types.js";
/** Strict20-byte parameters + u16 sample count + signed16LE pulse waveform. No silent count repair,padding,scaling or frame sniffing. */
export function decodeViatomCheckmePodLive(
  input: Uint8Array,
  options: { readonly profile: "checkme-pod-param20-i16-v1" },
): ViatomCheckmePodLive {
  if (!options || options.profile !== "checkme-pod-param20-i16-v1")
    throw new ViatomError("input");
  const raw = viatomBytes(input, 22, 65535),
    d = new DataView(raw.buffer),
    count = d.getUint16(20, true);
  if (raw.length !== 22 + count * 2) throw new ViatomError("format");
  const values = new Int16Array(count);
  for (let i = 0; i < count; i++) values[i] = d.getInt16(22 + 2 * i, true);
  return {
    profile: options.profile,
    raw,
    parameters: {
      heartRate: d.getUint16(0, true),
      oxygenSaturation: d.getUint16(2, true),
      perfusionIndexRaw: raw[4],
      perfusionIndexPercent: raw[4] / 10,
      temperatureRaw: d.getUint16(5, true),
      temperatureCelsius: d.getUint16(5, true) / 10,
      sensorFlagsRaw: raw[7],
      oxygenProbeState: raw[7] & 3,
      temperatureProbeState: (raw[7] >>> 2) & 3,
      unknownSensorBits: raw[7] & 240,
      batteryState: raw[8],
      batteryPercent: raw[9],
      runStatus: raw[10],
      raw: raw.slice(0, 20),
    },
    wave: {
      values,
      raw: raw.slice(22),
      declaredSamples: count,
      unit: "native-count",
      sampleRateHz: 125,
      clockBasis: "sample-index-within-response",
    },
  };
}
