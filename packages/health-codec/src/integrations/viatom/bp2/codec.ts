import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes, decodeViatomInfo } from "../codec.js";
import type { ViatomBp2DecodeOptions, ViatomBp2Status, ViatomBp2Parameter, ViatomBp2Live } from "./types.js";
import type {ViatomBp2Info} from "./native-types.js";

const signedByte = (n: number) => n >= 128 ? n - 256 : n;
export function bp2DecodePolicy(o: ViatomBp2DecodeOptions) {
  if (!o || o.profile !== "bp2-sdk139-rt") throw new ViatomError("input");
  const calibration = o.calibration ?? "native-counts";
  if (calibration !== "native-counts" && calibration !== "sdk-0.003098") throw new ViatomError("input");
  return { calibration, max: viatomBound(o.maxWaveSamples ?? 4096, 0, 32751) };
}
const states: Readonly<Record<number, ViatomBp2Status["state"]>> = {
  0: "sleep", 1: "history", 2: "charging", 3: "ready", 4: "bp-measuring", 5: "bp-end", 6: "ecg-measuring", 7: "ecg-end",
  15: "bp-average-measuring", 16: "bp-average-wait", 17: "bp-average-end", 20: "ven",
};
function status(raw: Uint8Array): ViatomBp2Status {
  const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), battery = raw.slice(1, 5);
  return { deviceStatusRaw: raw[0], sdkDeviceStatus: signedByte(raw[0]), state: states[raw[0]] ?? null,
    battery: { statusRaw: raw[1], state: (["normal", "charging", "charged", "low"] as const)[raw[1]] ?? null,
      percentRaw: raw[2], millivoltsRaw: d.getUint16(3, true), volts: d.getUint16(3, true) / 1000, raw: battery },
    averageCount: raw[5], averageWaitTick: raw[6], flagRaw: raw[7], sdkFlag: raw[7] === 1, reserved: raw[8], raw };
}
/** Exact nine-byte native06 status payload. Pure decode,no device I/O/CRC/identity attestation. */
export function decodeViatomBp2Status(input: Uint8Array, options: ViatomBp2DecodeOptions): ViatomBp2Status {
  bp2DecodePolicy(options);
  if (!(input instanceof Uint8Array)) throw new ViatomError("input");
  if (input.length !== 9) throw new ViatomError("format");
  return status(viatomBytes(input, 9, 9));
}
function parameter(type: number, raw: Uint8Array): ViatomBp2Parameter {
  const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), u16 = (at: number) => d.getUint16(at, true);
  if (type === 0) return { kind: "bp-measuring", type, pressureRaw: u16(1), sdkPressure: Math.trunc(u16(1) / 100), pressureUnit: "native",
    pulseCode: raw[3], pulse: raw[3] === 1, pulseRate: u16(4), deflateCode: raw[6], deflate: raw[6] === 1, byte0: raw[0], raw };
  if (type === 1) return { kind: "bp-result", type, deflateCode: raw[0], deflate: raw[0] === 1,
    pressureRaw: u16(1), sdkPressure: u16(1), pressureUnit: "native", systolicRaw: u16(3), diastolicRaw: u16(5), meanRaw: u16(7),
    pulseRate: u16(9), resultCodeRaw: raw[11], sdkResultCode: signedByte(raw[11]), raw };
  if (type === 2) { const flags = d.getUint32(4, true); return { kind: "ecg-measuring", type,
    durationRaw: d.getUint32(0, true), sdkDuration: d.getInt32(0, true), flagsRaw: flags, unknownFlags: (flags & 0xfffffffc) >>> 0,
    poorSignal: !!(flags & 1), leadOff: !!(flags & 2), heartRate: u16(8), raw }; }
  if (type === 3) return { kind: "ecg-result", type, resultRaw: d.getUint32(0, true), sdkResultCode: d.getInt32(0, true),
    heartRate: u16(4), qrsRaw: u16(6), pvcsRaw: u16(8), qtcRaw: u16(10), raw };
  return { kind: "opaque", type, raw };
}
/** Exact BP2 realtime08 payload:9-byte status,type,20-byte parameters,u16 declared size,even signed16 tail.
 * Unknown parameter types stay opaque. Explicit profile selects SDK1.3.9 pulse semantics;not BP2W or old firmware.
 * Declared size is preserved without guessing its unit. Capacity checked before snapshots/arrays.
 */
export function decodeViatomBp2Live(input: Uint8Array, options: ViatomBp2DecodeOptions): ViatomBp2Live {
  const o = bp2DecodePolicy(options);
  if (!(input instanceof Uint8Array)) throw new ViatomError("input");
  if (input.length < 32 || input.length > 65535 || (input.length - 32) % 2) throw new ViatomError("format");
  const count = (input.length - 32) / 2;
  if (count > o.max) throw new ViatomError("capacity");
  const raw = viatomBytes(input), type = raw[9], ecg = type === 2 || type === 3,
    waveRaw = raw.slice(32), d = new DataView(waveRaw.buffer), values = new Int16Array(count), sdkZeroMarker = new Uint8Array(count),
    millivolts = ecg && o.calibration === "sdk-0.003098" ? new Float64Array(count) : null;
  for (let i = 0; i < count; i++) { const n = d.getInt16(i * 2, true); values[i] = n; sdkZeroMarker[i] = n === 32767 ? 1 : 0;
    if (millivolts) millivolts[i] = n * 0.003098; }
  return { profile: options.profile, status: status(raw.slice(0, 9)), parameter: parameter(type, raw.slice(10, 30)),
    wave: { values, sdkZeroMarker, unit: "native-count", documentedSampleRateHz: ecg ? 250 : null,
      calibration: o.calibration, millivolts, declaredSizeRaw: raw[30] | (raw[31] << 8), sampleCount: count, raw: waveRaw }, raw, clockBasis: "not-provided" };
}
/** Selected SDK1.3.9 fixed38-byte INFO header plus declared ASCII serial (0..18 bytes).
 * Reuses canonical binary field extraction;reserved17..19 never become Oxy project/file fields.
 * Source calendar bytes stay unnormalized because month basis/timezone are not established here.
 */
export function decodeViatomBp2Info(input:Uint8Array):ViatomBp2Info{
  const parsed=decodeViatomInfo("oxy2",input);
  if(parsed.family!=="oxy2")throw new ViatomError("format");
  const {family:_family,fileVersion:_file,projectId:_project,...data}=parsed;
  return {...data,family:"bp2",headerProfile:"bp2-sdk139-info38",reserved17To19:data.raw.slice(17,20)};
}
