import {
  viatomSdkText as text,
  viatomSdkVersion as version,
  readViatomSdkInfo38,
  viatomSdkInfoStringBytes,
} from "../sdk-info.js";
import type {
  ViatomVentilatorMetadataData,
  ViatomVentilatorVentilationValues,
} from "./metadata-types.js";
/** Internal canonical read-only metadata dispatch table;query names/code/expected kind are shared by encoder/session. */
export const ventilatorQueries = Object.freeze({
  "rt-param": Object.freeze({ command: 54, kind: "parameters" }),
  "rt-state": Object.freeze({ command: 53, kind: "state" }),
  info: Object.freeze({ command: 225, kind: "info" }),
  "version-info": Object.freeze({ command: 21, kind: "version-info" }),
  "system-setting": Object.freeze({ command: 22, kind: "system-setting" }),
  "measure-setting": Object.freeze({ command: 24, kind: "measure-setting" }),
  "ventilation-setting": Object.freeze({
    command: 32,
    kind: "ventilation-setting",
  }),
  "warning-setting": Object.freeze({ command: 34, kind: "warning-setting" }),
} as const);
/** Internal reader of the caller-owned validated body; no extra copies on the waveform path. */
export function decodeVentilatorMetadata(
  command: number,
  input: Uint8Array,
): ViatomVentilatorMetadataData | null {
  if (![21, 22, 24, 32, 34, 225].includes(command)) return null;
  const raw = input,
    d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  if (command === 225 && raw.length >= 38) return readViatomSdkInfo38(raw);
  if (command === 21 && raw.length >= 17)
    return {
      kind: "version-info",
      raw,
      hardwareVersion: text(raw.subarray(0, 1), true),
      softwareVersion: version(raw, 1),
      bootloaderVersion: version(raw, 5),
      bluetoothVersion: version(raw, 9),
      algorithmVersion: version(raw, 13),
      extensions: raw.slice(17),
    };
  if (command === 22 && raw.length >= 9)
    return {
      kind: "system-setting",
      raw,
      pressureUnitRaw: raw[0],
      pressureUnit: raw[0] === 0 ? "cmH2O" : raw[0] === 1 ? "hPa" : null,
      languageRaw: raw[1],
      brightnessRaw: raw[2],
      autoOffSecondsRaw: raw[3],
      replacements: {
        filter: raw[4],
        mask: raw[5],
        tube: raw[6],
        tank: raw[7],
      },
      volumeRaw: raw[8],
      extensions: raw.slice(9),
    };
  if (command === 24 && raw.length >= 10)
    return {
      kind: "measure-setting",
      raw,
      humidificationRaw: raw[0],
      pressureReduce: { eprRaw: raw[1], iprRaw: raw[2] },
      autoSwitchRaw: raw[3],
      autoStart: !!(raw[3] & 1),
      autoEnd: !!(raw[3] & 2),
      unknownAutoSwitchBitsRaw: raw[3] & 252,
      preHeatRaw: raw[4],
      preHeat: raw[4] === 1,
      rampPressureRaw: raw[5],
      rampPressure: raw[5] / 10,
      sdkRampPressure: Math.fround(raw[5] / 10),
      rampTimeMinutesRaw: raw[6],
      tubeTypeRaw: raw[7],
      maskTypeRaw: raw[8],
      maskPressureRaw: raw[9],
      maskPressure: raw[9] / 10,
      sdkMaskPressure: Math.fround(raw[9] / 10),
      pressureUnit: "device-setting-required",
      extensions: raw.slice(10),
    };
  if (command === 32 && raw.length >= 14) {
    const values: ViatomVentilatorVentilationValues = {
        cpapPressure: raw[1] / 10,
        apapPressureMax: raw[2] / 10,
        apapPressureMin: raw[3] / 10,
        pressureInhale: raw[4] / 10,
        pressureExhale: raw[5] / 10,
        inhaleDuration: raw[6] / 10,
        respiratoryRate: raw[7],
        pressureRaiseDurationMs: d.getUint16(8, true),
        inhaleSensitive: raw[10],
        exhaleSensitive: raw[11],
        inhaleDurationMax: raw[12] / 10,
        inhaleDurationMin: raw[13] / 10,
      },
      sdkValues = { ...values };
    for (const key of [
      "cpapPressure",
      "apapPressureMax",
      "apapPressureMin",
      "pressureInhale",
      "pressureExhale",
      "inhaleDuration",
      "inhaleDurationMax",
      "inhaleDurationMin",
    ] as const)
      sdkValues[key] = Math.fround(values[key]);
    return {
      kind: "ventilation-setting",
      raw,
      ventilationModeRaw: raw[0],
      prefixRaw: raw.slice(0, 14),
      values,
      sdkValues,
      pressureUnit: "device-setting-required",
      extensions: raw.slice(14),
    };
  }
  if (command === 34 && raw.length >= 10)
    return {
      kind: "warning-setting",
      raw,
      leakSecondsRaw: raw[0],
      minuteVentilationLowRaw: raw[1],
      tidalVolumeLowRaw: d.getUint16(2, true),
      respiratoryRateHighRaw: raw[4],
      respiratoryRateLowRaw: raw[5],
      oxygenSaturationLowRaw: raw[6],
      heartRateHighRaw: raw[7],
      heartRateLowRaw: raw[8],
      apneaSecondsRaw: raw[9],
      extensions: raw.slice(10),
    };
  return null;
}
/** Queue accounting for dynamically created source text only;static tags/keys are shared. */
export function ventilatorMetadataStringBytes(value: unknown): number {
  const d = value as ViatomVentilatorMetadataData;
  if (d.kind === "info") return viatomSdkInfoStringBytes(d);
  if (d.kind === "version-info")
    return (
      2 *
      [
        d.hardwareVersion.value ?? "",
        d.hardwareVersion.sdk,
        d.softwareVersion,
        d.bootloaderVersion,
        d.bluetoothVersion,
        d.algorithmVersion,
      ].reduce((n, s) => n + s.length, 0)
    );
  return 0;
}
