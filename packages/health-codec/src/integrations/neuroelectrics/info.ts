import { utf8, utf8Length } from "../../files/binary.js";
import { NeuroelectricsError, type NeuroelectricsInfo } from "./types.js";

export function neInteger(n: number, min: number, max: number): number {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new NeuroelectricsError("input");
  return n;
}
export function neText(s: string): string {
  if (
    typeof s !== "string" ||
    !s.length ||
    s.length > 256 ||
    /[\x00-\x1f\x7f]/.test(s)
  )
    throw new NeuroelectricsError("input");
  return s;
}
/** Bounded companion metadata parser. Unknown sections/fields remain in text/fields; known duplicate scalars and invalid numeric declarations fail explicitly. */
export function readNeuroelectricsInfo(
  input: string | Uint8Array,
  options: { readonly maxBytes?: number } = {},
): NeuroelectricsInfo {
  const max = neInteger(options.maxBytes ?? 262144, 1, 1048576);
  let text: string;
  try {
    if (typeof input === "string") {
      if (input.length > max || utf8Length(input) > max)
        throw new NeuroelectricsError("capacity");
      text = input;
    } else {
      if (
        !(input instanceof Uint8Array) ||
        !(input.buffer instanceof ArrayBuffer)
      )
        throw new NeuroelectricsError("input");
      if (input.byteLength > max) throw new NeuroelectricsError("capacity");
      text = utf8(new Uint8Array(input));
    }
  } catch (e) {
    throw e instanceof NeuroelectricsError
      ? e
      : new NeuroelectricsError("format");
  }
  if (text.includes("\0")) throw new NeuroelectricsError("format");
  const fields: { key: string; value: string; line: number }[] = [],
    montage: { channel: number; label: string }[] = [];
  const result: Record<string, unknown> = {},
    seen = new Set<string>(),
    channels = new Set<number>();
  const strings: Record<string, string> = {
    "Device class": "deviceClass",
    "Device ID": "deviceId",
    "Device MAC": "deviceId",
    "Communication type": "communicationType",
    "Software's version": "softwareVersion",
    "NIC version": "softwareVersion",
    "Firmware's version": "firmwareVersion",
    "Firmware version": "firmwareVersion",
    "EEG units": "eegUnit",
    "Accelerometer units": "accelerometerUnit",
    "Info Version": "infoVersion",
    "Operative system": "operatingSystem",
    "SDCard Filename": "sdCardFilename",
    "Additional channel": "additionalChannel",
    "Additional channel status": "additionalChannel",
    "Number of packets lost": "packetLoss",
  };
  const numbers: Record<string, string> = {
    "Number of EEG channels": "eegChannels",
    "Number of records of EEG": "eegRecords",
    "EEG sampling rate": "eegSamplingRateHz",
    "Effective EEG sampling rate": "effectiveEegSamplingRateHz",
    "Number of channels of Accelerometer": "accelerometerChannels",
    "Accelerometer sampling rate": "accelerometerSamplingRateHz",
    "StartDate (firstEEGtimestamp)": "startTimestampMs",
    "StartDate (first EEG timestamp)": "startTimestampMs",
    "Total number of channels": "totalChannels",
    "EEG recording configured duration (s)": "configuredDurationSeconds",
  };
  const filterNames: Record<string, string> = {
      "Line filter status": "line",
      "FIR filter status": "fir",
      "EOG correction filter status": "eogCorrection",
      "Reference filter status": "reference",
    },
    filters: Record<string, string> = {};
  for (const [index, line] of text.split(/\r\n|\n|\r/).entries()) {
    const colon = line.indexOf(":");
    if (colon < 0) continue;
    const key = line.slice(0, colon).trim(),
      value = line.slice(colon + 1).trim();
    fields.push(Object.freeze({ key, value, line: index + 1 }));
    const match = /^Channel\s+(\d+)$/.exec(key);
    if (match) {
      const channel = Number(match[1]);
      if (
        !Number.isSafeInteger(channel) ||
        channel < 1 ||
        channel > 256 ||
        channels.has(channel) ||
        !value ||
        value.length > 256
      )
        throw new NeuroelectricsError("format", index + 1);
      channels.add(channel);
      montage.push(Object.freeze({ channel, label: value }));
      continue;
    }
    const isString = Object.hasOwn(strings, key),
      isNumber = Object.hasOwn(numbers, key);
    if (Object.hasOwn(filterNames, key)) {
      const name = filterNames[key];
      if (Object.hasOwn(filters, name) || !value || value.length > 256)
        throw new NeuroelectricsError("format", index + 1);
      filters[name] = value;
      continue;
    }
    const target =
      (isString ? strings[key] : undefined) ??
      (isNumber ? numbers[key] : undefined) ??
      (key === "Accelerometer data" ? "accelerometerEnabled" : undefined);
    if (!target) continue;
    if (seen.has(target)) throw new NeuroelectricsError("format", index + 1);
    seen.add(target);
    if (isString) {
      if (!value || value.length > 256)
        throw new NeuroelectricsError("format", index + 1);
      result[target] = value;
    } else if (target === "accelerometerEnabled") {
      if (value !== "ON" && value !== "OFF")
        throw new NeuroelectricsError("format", index + 1);
      result[target] = value === "ON";
    } else {
      const rate = target.endsWith("RateHz"),
        duration = target === "configuredDurationSeconds",
        match = rate
          ? /^([0-9]+(?:\.[0-9]+)?)\s+Samples\/second$/.exec(value)
          : duration
            ? /^(\d+(?:\.\d+)?)$/.exec(value)
            : /^(-?\d+)$/.exec(value);
      const number = match ? Number(match[1]) : NaN;
      if (
        !Number.isFinite(number) ||
        (rate
          ? number <= 0 || number > 1000000
          : duration
            ? number < 0
            : !Number.isSafeInteger(number) ||
              (target !== "startTimestampMs" && number < 0))
      )
        throw new NeuroelectricsError("format", index + 1);
      result[target] = number;
    }
  }
  return Object.freeze({
    ...result,
    text,
    fields: Object.freeze(fields),
    montage: Object.freeze(montage),
    filters: Object.freeze(filters),
  }) as NeuroelectricsInfo;
}
