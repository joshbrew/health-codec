import { ViatomError } from "../types.js";
import { viatomBytes } from "../codec.js";
import { snapshotMonitorPolicy } from "./monitor-policy.js";
import { createViatomDeltaDecoder } from "./delta.js";
import type {
  ViatomMonitorFamily,
  ViatomMonitorLive,
  ViatomMonitorDecodeOptions,
  ViatomMonitorParameters,
  ViatomMonitorDecodedWave,
  ViatomMonitorCalendar,
} from "./monitor-types.js";
const leadKeys = [
  "RA",
  "RL",
  "LA",
  "LL",
  "V1",
  "V2",
  "V3",
  "V4",
  "V5",
  "V6",
] as const;
/** Codec-only current ER3/Lepod payload boundary. No transport,SDK,background tasks,device controls or stored-file/header guessing.
 * Defaults to raw compressed waveform preservation;explicitly declare the predictor codec and Lepod compression nibble to decode.
 */
export function decodeViatomMonitorLive<const F extends ViatomMonitorFamily>(
  family: F,
  input: Uint8Array,
  options: ViatomMonitorDecodeOptions<F> = {},
): ViatomMonitorLive<F> {
  if (
    !["er3", "lepod"].includes(family) ||
    !options ||
    typeof options !== "object"
  )
    throw new ViatomError("input");
  const policy = snapshotMonitorPolicy(family, options);
  const er3 = family === "er3",
    size = er3 ? 48 : 40,
    header = er3 ? 6 : 10,
    raw = viatomBytes(input, size + header),
    view = new DataView(raw.buffer),
    u16 = (p: number) => view.getUint16(p, true),
    u32 = (p: number) => view.getUint32(p, true);
  const calendar = (p: number): ViatomMonitorCalendar => ({
    year: u16(p),
    month: raw[p + 2],
    day: raw[p + 3],
    hour: raw[p + 4],
    minute: raw[p + 5],
    second: raw[p + 6],
    interpretation: "device-local-unvalidated",
  });
  const leadOff = Object.fromEntries(leadKeys.map((k) => [k, null])) as Record<
    (typeof leadKeys)[number],
    boolean | null
  >;
  const params = raw.slice(0, size);
  let parameters: ViatomMonitorParameters;
  if (er3) {
    for (let i = 0; i < 8; i++)
      leadOff[leadKeys[i + 2]] = !!(raw[40] & (1 << i));
    parameters = {
      heartRate: u16(0),
      pulseRate: u16(6),
      oxygenSaturation: raw[4],
      temperatureRaw: u16(2),
      temperatureCelsius: u16(2) / 100,
      perfusionIndexRaw: raw[5],
      perfusionIndexPercent: raw[5] / 10,
      respiratoryRate: u16(8),
      batteryState: raw[10] & 3,
      batteryPercent: raw[12],
      ecgLeadInserted: !!(raw[10] & 4),
      oxygenStatus: (raw[10] >>> 3) & 3,
      temperatureInserted: ((raw[10] >>> 5) & 3) === 1,
      measurementStatus: (raw[10] >>> 7) | ((raw[11] & 1) << 1),
      recordTimeSecondsRaw: u32(13),
      startCalendar: calendar(17),
      leadType: raw[24],
      leadOff,
      ecgRFlag: null,
      oxygenRFlag: null,
      raw: params,
    };
  } else {
    const order = [
      "RA",
      "LA",
      "LL",
      "RL",
      "V1",
      "V2",
      "V3",
      "V4",
      "V5",
      "V6",
    ] as const;
    for (let i = 0; i < 10; i++)
      leadOff[order[i]] = !!(raw[22 + (i >>> 3)] & (1 << (i & 7)));
    parameters = {
      heartRate: u16(24),
      pulseRate: u16(30),
      oxygenSaturation: raw[29],
      temperatureRaw: u16(37),
      temperatureCelsius: u16(37) / 100,
      perfusionIndexRaw: raw[32],
      perfusionIndexPercent: raw[32] / 10,
      respiratoryRate: raw[27],
      batteryState: raw[12],
      batteryPercent: raw[13],
      ecgLeadInserted: raw[20] === 1,
      oxygenStatus: raw[28],
      temperatureInserted: raw[36] === 1,
      measurementStatus: raw[0],
      recordTimeSecondsRaw: u32(8),
      startCalendar: calendar(1),
      leadType: raw[21],
      leadOff,
      ecgRFlag: !!(raw[26] & 1),
      oxygenRFlag: !!(raw[33] & 1),
      raw: params,
    };
  }
  const channels =
      parameters.leadType === 0
        ? 8
        : parameters.leadType >= 1 && parameters.leadType <= 7
          ? 4
          : null,
    compressed = raw.slice(size + header),
    firstIndexRaw = u32(size + (er3 ? 0 : 4)),
    declaredLengthRaw = u16(size + (er3 ? 4 : 8)),
    samplingRateCode = er3 ? null : raw[size] & 15,
    compressionType = er3 ? null : raw[size] >>> 4;
  let decoded: ViatomMonitorDecodedWave | null = null;
  const wave = policy.wave ?? "preserve";
  if (wave !== "preserve") {
    if (channels === null) throw new ViatomError("unsupported");
    if (!er3 && wave.expectedCompressionType !== compressionType)
      throw new ViatomError("unsupported");
    const calibration = wave.calibration ?? "native-counts";
    if ((declaredLengthRaw === 0) !== (compressed.length === 0))
      throw new ViatomError("format");
    const decoder = createViatomDeltaDecoder({
        channels,
        maxFramesPerPush: wave.maxFrames,
      }),
      block = decoder.push(compressed);
    decoder.finish();
    const channelLabels =
        channels === 8
          ? ["V6", "I", "II", "V1", "V2", "V3", "V4", "V5"]
          : ["native0", "I", "II", "native3"],
      scale =
        calibration === "native-counts"
          ? null
          : calibration === "documented-0.00244"
            ? 0.00244
            : 0.00244140625,
      channelMillivoltsPerCount = channelLabels.map((label) =>
        label.startsWith("native") ? null : scale,
      ),
      millivolts =
        scale === null
          ? null
          : Float64Array.from(block.values, (v, i) =>
              block.invalid[i] ||
              channelMillivoltsPerCount[i % channels] === null
                ? NaN
                : v * scale,
            );
    decoded = {
      ...block,
      channelLabels,
      calibration,
      channelMillivoltsPerCount,
      millivolts,
    };
  }
  return {
    family,
    profile: er3 ? "er3-48byte-parameters-v1" : "lepod-40byte-parameters-v1",
    parameters: er3
      ? {
          ...parameters,
          flags10: raw[10],
          flags11: raw[11],
          leadOffByte40: raw[40],
          leadSerialBytes: raw.slice(25, 40),
        }
      : {
          ...parameters,
          leadOffBytes22To23: raw.slice(22, 24),
          ecgFlags26: raw[26],
          oxygenFlags33: raw[33],
        },
    wave: {
      firstIndexRaw,
      declaredLengthRaw,
      predictorChannels: channels,
      samplingRateCode,
      compressionType,
      documentedNominalRateHz: 250,
      compressed,
      raw: raw.slice(size),
      decoded,
    },
    raw,
  } as ViatomMonitorLive<F>;
}
