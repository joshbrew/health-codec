import { parseBoundedJson, type JsonValue } from "../../files/json.js";
import { EmotiBitError, type EmotiBitPacket } from "./types.js";
export type EmotiBitJsonValue = JsonValue;
/** Native printConfigInfo()/writeInfoJson() fields. Unknown setup keys remain visible;no calibration is applied. Null retains native invalid/missing numeric metadata. */
export interface EmotiBitSensorSetup {
  readonly range?: number | null;
  readonly acc_bwp?: number | null;
  readonly acc_us?: number | null;
  readonly gyr_bwp?: number | null;
  readonly gyr_us?: number | null;
  readonly samples_averaged?: number | null;
  readonly oversampling_rate?: number | null;
  readonly resolution?: string;
  readonly LED_power_level?: number | null;
  readonly LED_mode?: number | null;
  readonly pulse_width?: number | null;
  readonly ADC_range?: number | null;
  readonly eda_series_resistance?: number | null;
  readonly adc_bits?: number | null;
  readonly enable_digital_filter?: boolean;
  readonly eda_transform_slope?: number | null;
  readonly eda_transform_intercept?: number | null;
  readonly voltage_reference_1?: number | null;
  readonly voltage_reference_2?: number | null;
  readonly EDA_feedback_amp_resistance?: number | null;
  readonly EDR_amplification?: number | null;
  readonly EDA_crossover_filter_frequency?: number | null;
  readonly VCC?: number | null;
  readonly ISR_ADC_offset_correction?: number | null;
  readonly [key: string]: JsonValue | undefined;
}
/** Exact source field names/spellings,including 'degrees celcius' and 'mS'. Rates are declarations,not measured sample timing. */
export interface EmotiBitStreamInfo {
  readonly name: string;
  readonly type: string;
  readonly typeTags: readonly string[];
  readonly channel_count: number;
  readonly channel_format: string;
  readonly nominal_srate?: number | null;
  readonly units?: string;
  readonly setup?: EmotiBitSensorSetup;
  readonly sensor_part_number?: string;
  readonly sensor_serial_number_a?: number;
  readonly sensor_serial_number_b?: number;
  /** Firmware continuous thermopile branch writes this outside setup. Retained at that native location. */
  readonly oversampling_rate?: number | null;
  readonly [key: string]: JsonValue | EmotiBitSensorSetup | undefined;
}
export interface EmotiBitDeviceInfo {
  readonly name: "EmotiBitData";
  readonly type: string;
  readonly source_id?: string;
  readonly hardware_version?: string;
  readonly sku?: string;
  readonly device_id?: string;
  readonly feather_version?: string;
  readonly feather_wifi_mac_addr?: string;
  readonly firmware_version?: string;
  readonly firmware_variant?: string;
  readonly created_at?: string;
  readonly [key: string]: JsonValue | undefined;
}
export interface EmotiBitInfoFile {
  /** Host-selected external sidecar;not automatic live negotiation or proof of device/file identity. */
  readonly device: EmotiBitDeviceInfo;
  readonly streams: readonly EmotiBitStreamInfo[];
  /** Complete original JSON records,including future/unknown fields. */
  readonly records: readonly {
    readonly info: EmotiBitDeviceInfo | EmotiBitStreamInfo;
    readonly [key: string]: JsonValue | EmotiBitDeviceInfo | EmotiBitStreamInfo;
  }[];
  readonly raw: Uint8Array;
}
const record = (v: JsonValue | undefined): Record<string, JsonValue> => {
  if (!v || typeof v !== "object" || Array.isArray(v))
    throw new EmotiBitError("format");
  return v as Record<string, JsonValue>;
};
/** Read a caller-owned .info.json sidecar,maximum256KiB/16384 values/16levels/128 records. Duplicate keys,ambiguous tags,unsafe integers and invalid known fields reject. No I/O or inferred unit/rate defaults. */
export function decodeEmotiBitInfoJson(input: Uint8Array): EmotiBitInfoFile {
  if (
    !(input instanceof Uint8Array) ||
    !(input.buffer instanceof ArrayBuffer) ||
    !input.length ||
    input.length > 262144
  )
    throw new EmotiBitError("capacity");
  const raw = new Uint8Array(input);
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      raw,
    );
  } catch {
    throw new EmotiBitError("format");
  }
  const json = parseBoundedJson(text, 16384, 16, (c) => new EmotiBitError(c));
  if (!Array.isArray(json) || !json.length || json.length > 128)
    throw new EmotiBitError("format");
  let device: EmotiBitDeviceInfo | undefined;
  const streams: EmotiBitStreamInfo[] = [],
    tags = new Set<string>();
  const strings = [
    "source_id",
    "hardware_version",
    "sku",
    "device_id",
    "feather_version",
    "feather_wifi_mac_addr",
    "firmware_version",
    "firmware_variant",
    "created_at",
    "units",
    "sensor_part_number",
    "channel_format",
  ];
  const numbers = [
    "range",
    "acc_bwp",
    "acc_us",
    "gyr_bwp",
    "gyr_us",
    "samples_averaged",
    "oversampling_rate",
    "LED_power_level",
    "LED_mode",
    "pulse_width",
    "ADC_range",
    "eda_series_resistance",
    "adc_bits",
    "eda_transform_slope",
    "eda_transform_intercept",
    "voltage_reference_1",
    "voltage_reference_2",
    "EDA_feedback_amp_resistance",
    "EDR_amplification",
    "EDA_crossover_filter_frequency",
    "VCC",
    "ISR_ADC_offset_correction",
  ];
  for (const row of json) {
    const info = record(record(row).info);
    if (typeof info.name !== "string" || typeof info.type !== "string")
      throw new EmotiBitError("format");
    for (const key of strings)
      if (info[key] !== undefined && typeof info[key] !== "string")
        throw new EmotiBitError("format");
    if (info.name === "EmotiBitData") {
      if (device || info.typeTags !== undefined)
        throw new EmotiBitError("format");
      device = info as unknown as EmotiBitDeviceInfo;
      continue;
    }
    if (
      !Array.isArray(info.typeTags) ||
      !info.typeTags.length ||
      info.typeTags.length > 256 ||
      !Number.isSafeInteger(info.channel_count) ||
      info.channel_count !== info.typeTags.length ||
      typeof info.channel_format !== "string"
    )
      throw new EmotiBitError("format");
    for (const tag of info.typeTags) {
      if (
        typeof tag !== "string" ||
        !/^[\x21-\x7e]{2}$/.test(tag) ||
        tag.includes(",") ||
        tags.has(tag)
      )
        throw new EmotiBitError("format");
      tags.add(tag);
    }
    if (
      info.nominal_srate !== undefined &&
      info.nominal_srate !== null &&
      (typeof info.nominal_srate !== "number" || info.nominal_srate < 0)
    )
      throw new EmotiBitError("format");
    for (const key of ["sensor_serial_number_a", "sensor_serial_number_b"])
      if (
        info[key] !== undefined &&
        (!Number.isSafeInteger(info[key]) ||
          Number(info[key]) < 0 ||
          Number(info[key]) > 4294967295)
      )
        throw new EmotiBitError("format");
    if (
      info.oversampling_rate !== undefined &&
      info.oversampling_rate !== null &&
      typeof info.oversampling_rate !== "number"
    )
      throw new EmotiBitError("format");
    if (info.setup !== undefined) {
      const setup = record(info.setup);
      for (const key of numbers)
        if (
          setup[key] !== undefined &&
          setup[key] !== null &&
          typeof setup[key] !== "number"
        )
          throw new EmotiBitError("format");
      if (
        (setup.resolution !== undefined &&
          typeof setup.resolution !== "string") ||
        (setup.enable_digital_filter !== undefined &&
          typeof setup.enable_digital_filter !== "boolean")
      )
        throw new EmotiBitError("format");
    }
    streams.push(info as unknown as EmotiBitStreamInfo);
  }
  if (!device) throw new EmotiBitError("format");
  return Object.freeze({
    device,
    streams: Object.freeze(streams),
    records: json as unknown as EmotiBitInfoFile["records"],
    raw,
  });
}
/** Explicit tag lookup;does not apply calibration,reconcile clock origins or verify that a sidecar matches the live tracker. */
export function emotiBitChannelInfo(
  file: EmotiBitInfoFile,
  tag: string,
): EmotiBitStreamInfo | undefined {
  return file.streams.find((s) => s.typeTags.includes(tag));
}
export interface EmotiBitModeStatus {
  readonly recording:
    | { readonly state: "RB"; readonly filename: string }
    | { readonly state: "RE" };
  readonly power: "MN" | "ML" | "MM" | "MO" | "MH";
  /** Observed native EM status,not a correlated control/SD flush acknowledgement. */
  readonly raw: EmotiBitPacket;
}
/** Pinned firmware EM uses RS,RB,<filename>,PS,<mode> with dataLength4 (the filename is not counted),or RS,RE,PS,<mode>. */
export function emotiBitModeStatus(packet: EmotiBitPacket): EmotiBitModeStatus {
  if (
    packet.header.typeTag !== "EM" ||
    packet.header.protocolVersion !== 1 ||
    packet.truncated ||
    packet.header.dataLength !== 4
  )
    throw new EmotiBitError("format");
  const t =
    packet.tokens.at(-1) === "" ? packet.tokens.slice(0, -1) : packet.tokens;
  const active = t[1] === "RB",
    power = t[active ? 4 : 3];
  if (
    t[0] !== "RS" ||
    !["RB", "RE"].includes(t[1]) ||
    t.length !== (active ? 5 : 4) ||
    (active && !t[2]) ||
    t[active ? 3 : 2] !== "PS" ||
    !["MN", "ML", "MM", "MO", "MH"].includes(power)
  )
    throw new EmotiBitError("format");
  return {
    recording: active ? { state: "RB", filename: t[2] } : { state: "RE" },
    power: power as EmotiBitModeStatus["power"],
    raw: packet,
  };
}
