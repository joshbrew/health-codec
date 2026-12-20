// src/local/viatom/ventilator.ts
import { ViatomError as ViatomError12 } from "../viatom-types.js";

// src/integrations/viatom/a5-readonly.ts
import { ViatomError as ViatomError2 } from "../viatom-types.js";

// src/integrations/viatom/codec.ts
import {
  ViatomError
} from "../viatom-types.js";
var viatomBound = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new ViatomError("input");
  return n;
};
function viatomBytes(input, min = 0, max = 65535) {
  if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer)
    throw new ViatomError("input");
  if (input.length < min || input.length > max)
    throw new ViatomError("capacity");
  return new Uint8Array(input);
}
function viatomCrc8(bytes) {
  let crc = 0;
  for (const b of bytes) {
    crc ^= b;
    for (let i = 0; i < 8; i++)
      crc = crc & 128 ? (crc << 1 ^ 7) & 255 : crc << 1 & 255;
  }
  return crc;
}
function encodeViatomRequest(family, command, sequence = 0, payload = new Uint8Array(0)) {
  if (![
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
    "oxy-si"
  ].includes(family))
    throw new ViatomError("input");
  viatomBound(command, 0, 255);
  viatomBound(sequence, 0, family === "oxy" ? 65535 : 255);
  const body = viatomBytes(payload), out = new Uint8Array(body.length + 8);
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
function createViatomDecoder(family, maxPayloadBytes = 8192) {
  if (![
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
    "oxy-si"
  ].includes(family))
    throw new ViatomError("input");
  const limit = viatomBound(maxPayloadBytes, 1, 65535), buffer = new Uint8Array(limit + 8);
  let used = 0, expected = 7, failed = false;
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
    push(input) {
      if (failed) throw new ViatomError("closed");
      const bytes = viatomBytes(input, 1, 65536), frames = [];
      let p = 0, sensitiveInput = false;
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
            if (buffer[0] !== (family === "oxy" ? 85 : 165) || (buffer[1] ^ buffer[2]) !== 255)
              throw new ViatomError("format");
            const length = buffer[5] | buffer[6] << 8;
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
            sequence: family === "oxy" ? raw[3] | raw[4] << 8 : raw[4],
            status: family === "oxy" ? raw[1] : raw[3],
            command: family === "oxy" ? void 0 : raw[1],
            payload: raw.slice(7, -1),
            raw
          });
          if (frames.length > 64) throw new ViatomError("capacity");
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
    }
  };
}

// src/integrations/viatom/a5-readonly.ts
function createViatomA5ReadonlyDecoder(family, maxPayloadBytes = 8192) {
  const inner = createViatomDecoder("oxy2", maxPayloadBytes);
  let frames = 0, failed = false, ended = false;
  return {
    get bufferedBytes() {
      return inner.bufferedBytes;
    },
    reset() {
      inner.reset();
      frames = 0;
      failed = false;
      ended = false;
    },
    finish() {
      if (ended || failed) throw new ViatomError2("closed");
      ended = true;
      if (inner.bufferedBytes) throw new ViatomError2("format");
      return { frames };
    },
    push(input) {
      if (ended || failed) throw new ViatomError2("closed");
      try {
        if (input instanceof Uint8Array && !input.length) {
          viatomBytes(input, 0, 0);
          return [];
        }
        const rows = inner.push(input).map((f) => ({
          family,
          command: f.command,
          packageTypeRaw: f.status,
          counterRaw: f.sequence,
          raw: f.raw,
          payload: f.payload
        }));
        frames += rows.length;
        return rows;
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  };
}
function readViatomA5ReadonlyBody(frame, family) {
  if (!frame || frame.family !== family) throw new ViatomError2("input");
  viatomBound(frame.command, 0, 255);
  viatomBound(frame.packageTypeRaw, 0, 255);
  viatomBound(frame.counterRaw, 0, 255);
  const wire = viatomBytes(frame.raw, 8, 65543);
  if (wire[0] !== 165 || (wire[1] ^ wire[2]) !== 255 || wire[1] !== frame.command || wire[3] !== frame.packageTypeRaw || wire[4] !== frame.counterRaw || wire.length !== 8 + (wire[5] | wire[6] << 8) || viatomCrc8(wire.subarray(0, -1)) !== wire.at(-1))
    throw new ViatomError2("format");
  return wire.slice(7, -1);
}

// src/integrations/viatom/ventilator/codec.ts
import { ViatomError as ViatomError4 } from "../viatom-types.js";

// src/integrations/viatom/checkme/calendar.ts
var monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function validCheckmeCalendar(value) {
  if (!value || !Number.isInteger(value.year) || value.year < 1 || value.year > 9999 || !Number.isInteger(value.month) || value.month < 1 || value.month > 12 || !Number.isInteger(value.day) || value.day < 1 || !Number.isInteger(value.hour) || value.hour < 0 || value.hour > 23 || !Number.isInteger(value.minute) || value.minute < 0 || value.minute > 59 || !Number.isInteger(value.second) || value.second < 0 || value.second > 59) return false;
  const leap = value.year % 4 === 0 && (value.year % 100 !== 0 || value.year % 400 === 0);
  return value.day <= (value.month === 2 && leap ? 29 : monthDays[value.month - 1]);
}
function checkmeCalendar(b) {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), year = d.getUint16(0, true), month = b[2], day = b[3], hour = b[4], minute = b[5], second = b[6];
  const value = {
    year,
    month,
    day,
    hour,
    minute,
    second,
    valid: false
  };
  value.valid = validCheckmeCalendar(value);
  return value;
}

// src/integrations/viatom/sdk-text.ts
function viatomSdkSignedByteText(bytes) {
  return Array.from(
    bytes,
    (n) => String.fromCharCode(n < 128 ? n : n + 65280)
  ).join("");
}

// src/integrations/viatom/sdk-info.ts
var strict = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
var sdk = new TextDecoder("utf-8", { ignoreBOM: true });
var trim = (s) => s.replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, "");
function viatomSdkText(input, trimEdges = false) {
  const raw = input.slice();
  let value = null;
  try {
    value = strict.decode(raw);
    if (trimEdges) value = trim(value);
  } catch {
  }
  const source = sdk.decode(raw);
  return {
    raw,
    value,
    sdk: trimEdges ? trim(source) : source,
    replacementBasis: "web-textdecoder"
  };
}
var viatomSdkVersion = (raw, start) => Array.from(raw.slice(start, start + 4)).reverse().join(".");
function readViatomSdkInfo38(raw) {
  const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const serialLengthRaw = raw[37], sdkSerialLength = Math.min(serialLengthRaw, 18), end = Math.min(raw.length, 38 + sdkSerialLength);
  return {
    kind: "info",
    raw,
    hardwareVersionRaw: raw[0],
    sdkHardwareVersion: viatomSdkSignedByteText(raw.subarray(0, 1)),
    softwareVersion: viatomSdkVersion(raw, 1),
    bootloaderVersion: viatomSdkVersion(raw, 5),
    branchCode: viatomSdkText(raw.subarray(9, 17)),
    fileVersionRaw: raw[17],
    deviceTypeRaw: d.getUint16(20, true),
    protocolVersion: raw[22] + "." + raw[23],
    sdkProtocolVersion: (raw[22] << 24 >> 24 >>> 0) + "." + (raw[23] << 24 >> 24 >>> 0),
    calendar: checkmeCalendar(raw.subarray(24, 31)),
    clockBasis: "device-local-civil-unspecified-zone",
    protocolMaxLengthRaw: d.getUint16(31, true),
    serialLengthRaw,
    sdkSerialLength,
    serialLengthCapped: serialLengthRaw > 18,
    serialTruncated: 38 + sdkSerialLength > raw.length,
    serial: viatomSdkText(raw.subarray(38, end), true),
    reservedRaw: Uint8Array.of(raw[18], raw[19], ...raw.subarray(33, 37)),
    extensions: raw.slice(end)
  };
}
function viatomSdkInfoStringBytes(d) {
  return 2 * [
    d.sdkHardwareVersion,
    d.softwareVersion,
    d.bootloaderVersion,
    d.protocolVersion,
    d.sdkProtocolVersion,
    d.branchCode.value ?? "",
    d.branchCode.sdk,
    d.serial.value ?? "",
    d.serial.sdk
  ].reduce((n, s) => n + s.length, 0);
}

// src/integrations/viatom/ventilator/metadata.ts
var ventilatorQueries = Object.freeze({
  "rt-param": Object.freeze({ command: 54, kind: "parameters" }),
  "rt-state": Object.freeze({ command: 53, kind: "state" }),
  info: Object.freeze({ command: 225, kind: "info" }),
  "version-info": Object.freeze({ command: 21, kind: "version-info" }),
  "system-setting": Object.freeze({ command: 22, kind: "system-setting" }),
  "measure-setting": Object.freeze({ command: 24, kind: "measure-setting" }),
  "ventilation-setting": Object.freeze({
    command: 32,
    kind: "ventilation-setting"
  }),
  "warning-setting": Object.freeze({ command: 34, kind: "warning-setting" })
});
function decodeVentilatorMetadata(command, input) {
  if (![21, 22, 24, 32, 34, 225].includes(command)) return null;
  const raw = input, d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  if (command === 225 && raw.length >= 38) return readViatomSdkInfo38(raw);
  if (command === 21 && raw.length >= 17)
    return {
      kind: "version-info",
      raw,
      hardwareVersion: viatomSdkText(raw.subarray(0, 1), true),
      softwareVersion: viatomSdkVersion(raw, 1),
      bootloaderVersion: viatomSdkVersion(raw, 5),
      bluetoothVersion: viatomSdkVersion(raw, 9),
      algorithmVersion: viatomSdkVersion(raw, 13),
      extensions: raw.slice(17)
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
        tank: raw[7]
      },
      volumeRaw: raw[8],
      extensions: raw.slice(9)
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
      extensions: raw.slice(10)
    };
  if (command === 32 && raw.length >= 14) {
    const values = {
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
      inhaleDurationMin: raw[13] / 10
    }, sdkValues = { ...values };
    for (const key of [
      "cpapPressure",
      "apapPressureMax",
      "apapPressureMin",
      "pressureInhale",
      "pressureExhale",
      "inhaleDuration",
      "inhaleDurationMax",
      "inhaleDurationMin"
    ])
      sdkValues[key] = Math.fround(values[key]);
    return {
      kind: "ventilation-setting",
      raw,
      ventilationModeRaw: raw[0],
      prefixRaw: raw.slice(0, 14),
      values,
      sdkValues,
      pressureUnit: "device-setting-required",
      extensions: raw.slice(14)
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
      extensions: raw.slice(10)
    };
  return null;
}
function ventilatorMetadataStringBytes(value) {
  const d = value;
  if (d.kind === "info") return viatomSdkInfoStringBytes(d);
  if (d.kind === "version-info")
    return 2 * [
      d.hardwareVersion.value ?? "",
      d.hardwareVersion.sdk,
      d.softwareVersion,
      d.bootloaderVersion,
      d.bluetoothVersion,
      d.algorithmVersion
    ].reduce((n, s) => n + s.length, 0);
  return 0;
}

// src/integrations/viatom/ventilator/records.ts
import { ViatomError as ViatomError3 } from "../viatom-types.js";
function ventilatorListBody(input) {
  if (!input || ![1, 2].includes(input.recordType))
    throw new ViatomError3("input");
  const start = viatomBound(input.startTimeRaw, 0, 4294967295), body = new Uint8Array(10);
  new DataView(body.buffer).setUint32(0, start, true);
  body[4] = input.recordType;
  return body;
}
function encodeViatomVentilatorFileListQuery(input, counter = 0) {
  return encodeViatomRequest("oxy2", 49, counter, ventilatorListBody(input));
}
function ventilatorFileName(name) {
  if (typeof name !== "string" || !name || name === "." || name === ".." || /[\u0000-\u001f\u007f/\\:*?"<>|]/.test(name))
    throw new ViatomError3("input");
  const encoded = new TextEncoder().encode(name);
  if (encoded.length > 32 || new TextDecoder().decode(encoded) !== name)
    throw new ViatomError3("input");
  const body = new Uint8Array(36);
  body.set(encoded);
  return body;
}
function encodeVentilatorFileCommand(command, body, counter) {
  const length = command === 49 ? 10 : command === 50 ? 36 : command === 51 ? 4 : command === 52 ? 0 : -1;
  if (length < 0 || body.length !== length)
    throw new ViatomError3("unsupported");
  return encodeViatomRequest("oxy2", command, counter, body);
}
function decodeVentilatorFileData(command, raw, maxRecords = 4096) {
  if (command === 49 && raw.length >= 12) {
    const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), count = d.getUint16(10, true);
    if (count > maxRecords) throw new ViatomError3("capacity");
    if (12 + count * 10 > raw.length) return null;
    return {
      kind: "record-list",
      raw,
      startTimeRaw: d.getUint32(0, true),
      recordTypeRaw: raw[4],
      countRaw: count,
      reservedRaw: raw.slice(5, 10),
      records: Array.from({ length: count }, (_, i) => {
        const offset = 12 + i * 10;
        return {
          raw: raw.slice(offset, offset + 10),
          measureTimeRaw: d.getUint32(offset, true),
          updateTimeRaw: d.getUint32(offset + 4, true),
          reservedRaw: raw.slice(offset + 8, offset + 10),
          clockBasis: "device-seconds-unspecified-epoch-zone"
        };
      }),
      clockBasis: "device-seconds-unspecified-epoch-zone",
      extensions: raw.slice(12 + count * 10)
    };
  }
  if (command === 50 && raw.length >= 4) {
    const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    return {
      kind: "file-start",
      raw,
      declaredBytesRaw: d.getUint32(0, true),
      sdkDeclaredBytes: d.getInt32(0, true),
      extensions: raw.slice(4)
    };
  }
  if (command === 51 || command === 52)
    return { kind: command === 51 ? "file-data" : "file-end", raw };
  return null;
}
var summaryKeys = [
  "duration",
  "usageDays",
  "moreThan4hDays",
  "meanSecond",
  "spont",
  "ahiCount",
  "aiCount",
  "hiCount",
  "oaiCount",
  "caiCount",
  "rearCount",
  "sniCount",
  "pbCount",
  "takeOffCount",
  "llTime"
];
var metricLayout = [
  ["pressure", 10, 4],
  ["ipap", 10, 4],
  ["epap", 10, 4],
  ["vt", 1, 3],
  ["mv", 10, 3],
  ["leak", 10, 4],
  ["rr", 1, 3],
  ["ti", 10, 3],
  ["ie", 1e4, 3],
  ["spo2", 1, 0],
  ["pr", 1, 2],
  ["hr", 1, 2]
];
function decodeViatomVentilatorStatistics(input, maxBytes = 4194304) {
  const max = viatomBound(maxBytes, 314, 67108864), raw = viatomBytes(input, 314, max), d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const summary = Object.fromEntries(
    summaryKeys.map((key, i) => [key, d.getUint32(10 + i * 4, true)])
  );
  const sdkSummary = Object.fromEntries(
    summaryKeys.map((key, i) => [key, d.getInt32(10 + i * 4, true)])
  );
  const metrics = Object.fromEntries(
    metricLayout.map(([key, divisor, reportIndex], i) => {
      const words = Uint32Array.from(
        { length: 5 },
        (_, j) => d.getUint32(74 + i * 20 + j * 4, true)
      ), values = Float64Array.from(words, (n) => n / divisor);
      const signed = Int32Array.from(words, (n) => n | 0), sdkValues = divisor === 1 ? signed : Float32Array.from(signed, (n) => Math.fround(n) / divisor);
      return [key, { raw: words, values, sdkValues, divisor, reportIndex }];
    })
  );
  return {
    kind: "statistics",
    layout: "sdk139-fixed314",
    raw,
    fileVersionRaw: raw[0],
    fileTypeRaw: raw[1],
    summary,
    sdkSummary,
    metrics,
    reservedRaw: Uint8Array.from([
      ...raw.subarray(2, 10),
      ...raw.subarray(70, 74)
    ]),
    extensions: raw.subarray(314),
    pressureUnit: "device-setting-required",
    integrity: "not-established"
  };
}

// src/integrations/viatom/ventilator/codec.ts
function createViatomVentilatorDecoder(maxPayloadBytes = 8192) {
  return createViatomA5ReadonlyDecoder("ventilator", maxPayloadBytes);
}
function encodeViatomVentilatorQuery(query, counter = 0) {
  if (!Object.hasOwn(ventilatorQueries, query)) throw new ViatomError4("input");
  return encodeViatomRequest("oxy2", ventilatorQueries[query].command, counter);
}
function decodeViatomVentilatorParameters(input) {
  const raw = viatomBytes(input, 24, 65535), d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), words = Uint16Array.from(
    { length: 12 },
    (_, i) => d.getUint16(2 * i, true)
  ), keys = [
    "pressure",
    "ipap",
    "epap",
    "vt",
    "mv",
    "leak",
    "rr",
    "ti",
    "ie",
    "spo2",
    "pr",
    "hr"
  ], div = [10, 10, 10, 1, 10, 10, 1, 10, 1e4, 1, 1, 1], values = Object.fromEntries(
    keys.map((k, i) => [k, words[i] / div[i]])
  ), sdkValues = Object.fromEntries(
    keys.map((k, i) => [
      k,
      div[i] === 1 ? words[i] : Math.fround(words[i] / div[i])
    ])
  );
  return {
    kind: "parameters",
    raw,
    words,
    values,
    sdkValues,
    pressureUnit: "device-setting-required",
    extensions: raw.slice(24)
  };
}
function decodeViatomVentilatorData(frame, maxSamples = 4096, maxRecords = 4096) {
  const limit = viatomBound(maxSamples, 1, 16384);
  viatomBound(maxRecords, 1, 6553);
  const raw = readViatomA5ReadonlyBody(frame, "ventilator"), d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), command = frame.command;
  if (frame.packageTypeRaw !== 1)
    return {
      kind: "response-error",
      command,
      packageTypeRaw: frame.packageTypeRaw,
      raw
    };
  const metadata = decodeVentilatorMetadata(command, raw);
  if (metadata) return metadata;
  const fileData = decodeVentilatorFileData(command, raw, maxRecords);
  if (fileData) return fileData;
  if (command === 49 && raw.length >= 12)
    return { kind: "opaque", command, raw, reason: "incomplete-record-list" };
  if (command === 54 && raw.length >= 24)
    return decodeViatomVentilatorParameters(raw);
  if (command === 53 && raw.length >= 4)
    return {
      kind: "state",
      raw,
      ventilationModeRaw: raw[0],
      ventilatedRaw: raw[1],
      ventilated: raw[1] === 1,
      deviceModeRaw: raw[2],
      standardRaw: raw[3],
      extensions: raw.slice(4)
    };
  if (command === 55 && raw.length >= 8)
    return {
      kind: "event",
      raw,
      deviceTimestampRaw: d.getUint32(0, true),
      clockBasis: "device-seconds-unspecified-epoch-zone",
      alarmRaw: raw[4],
      alarm: raw[4] === 1,
      alarmLevelRaw: raw[5],
      eventIdRaw: d.getUint16(6, true),
      extensions: raw.slice(8)
    };
  if (command === 57 && raw.length >= 44) {
    const waveCountRaw = d.getUint16(40, true), volumeCountRaw = d.getUint16(42, true), required = 44 + 4 * waveCountRaw + 2 * volumeCountRaw;
    if (waveCountRaw > limit || volumeCountRaw > limit)
      throw new ViatomError4("capacity");
    if (required > raw.length)
      return { kind: "opaque", command, raw, reason: "incomplete-wave-body" };
    const pressureRaw = new Int16Array(waveCountRaw), pressureSdk = new Float32Array(waveCountRaw), flowRaw = new Int16Array(waveCountRaw), volumeRaw = new Uint16Array(volumeCountRaw);
    for (let i = 0; i < waveCountRaw; i++) {
      pressureRaw[i] = d.getInt16(44 + 4 * i, true);
      pressureSdk[i] = pressureRaw[i] / 10;
      flowRaw[i] = d.getInt16(46 + 4 * i, true);
    }
    for (let i = 0; i < volumeCountRaw; i++)
      volumeRaw[i] = d.getUint16(44 + 4 * waveCountRaw + 2 * i, true);
    return {
      kind: "realtime",
      raw,
      parameters: decodeViatomVentilatorParameters(raw.subarray(0, 40)),
      waveCountRaw,
      volumeCountRaw,
      pressureRaw,
      pressureSdk,
      flowRaw,
      volumeRaw,
      sampleRateHz: null,
      continuity: "not-established",
      extensions: raw.slice(required)
    };
  }
  return {
    kind: "opaque",
    command,
    raw,
    reason: [21, 22, 24, 32, 34, 225, 49, 50, 53, 54, 55, 57].includes(command) ? "short-known-prefix" : "unsupported-command"
  };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/viatom/ventilator/native.ts
import { ViatomError as ViatomError9, viatomGatt as viatomGatt2 } from "../viatom-types.js";

// src/integrations/viatom/command-session.ts
import {
  openCommandGatt
} from "../command-gatt.js";
import { ViatomError as ViatomError6, viatomGatt } from "../viatom-types.js";
import { viatomLinkOwners as owners } from "../viatom-ownership.js";

// src/integrations/viatom/bounded-queue.ts
import { ViatomError as ViatomError5 } from "../viatom-types.js";
function createViatomQueue(capacity) {
  const slots = new Array(viatomBound(capacity, 1, 65536));
  let head = 0, size = 0;
  return {
    get size() {
      return size;
    },
    push(value) {
      if (size === capacity) throw new ViatomError5("capacity");
      slots[(head + size++) % capacity] = value;
    },
    shift() {
      if (!size) return null;
      const value = slots[head];
      slots[head] = void 0;
      head = (head + 1) % capacity;
      size--;
      return value;
    },
    clear() {
      const discarded = size;
      slots.fill(void 0);
      head = 0;
      size = 0;
      return discarded;
    }
  };
}

// src/integrations/viatom/command-session.ts
function createViatomCommandSession(input) {
  const o = {
    ...input,
    protocol: input.protocol ? { ...input.protocol } : viatomGatt.oxy
  };
  if (typeof o.expectedDeviceId !== "string" || !o.expectedDeviceId || o.expectedDeviceId.length > 256 || [o.device, o.openLink].filter(Boolean).length !== 1 || typeof o.initialize !== "function" || o.openLink !== void 0 && typeof o.openLink !== "function" || typeof o.encode !== "function" || typeof o.matches !== "function" || typeof o.validate !== "function" || !o.decoder || typeof o.decoder.push !== "function" || o.onUnsolicited !== void 0 && typeof o.onUnsolicited !== "function")
    throw new ViatomError6("input");
  const timeout = viatomBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4), pause = viatomBound(o.writePauseMs ?? 0, 0, 1e3), decoder = o.decoder, life = new AbortController(), pending = /* @__PURE__ */ new Set(), transformCapacity = viatomBound(o.maxPendingFrames ?? 32, 1, 4096), transformBudget = viatomBound(o.maxPendingBytes ?? 1048576, 1, 67108864), transforms = o.transformFrame ? createViatomQueue(transformCapacity) : void 0, sensitive = new Set(o.sensitiveCommands ?? []);
  if (o.transformFrame !== void 0 && (typeof o.transformFrame !== "function" || typeof o.frameBytes !== "function") || o.dispose !== void 0 && typeof o.dispose !== "function" || [...sensitive].some((n) => !Number.isInteger(n) || n < 0 || n > 255))
    throw new ViatomError6("input");
  let transforming = false, inFlightBytes = 0, pendingTransformFrames = 0, pendingTransformBytes = 0;
  if (o.signal?.aborted) throw new ViatomError6("aborted");
  let sequence = viatomBound(o.initialSequence ?? 0, 0, 254), link, owned = false, closed = false, busy = false, frames = 0, failure, closing, request;
  const normalize = (e) => e instanceof ViatomError6 ? e : new ViatomError6("transport");
  const check = () => {
    if (closed)
      throw failure ?? new ViatomError6(o.signal?.aborted ? "aborted" : "closed");
  };
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const fail = (e) => {
    failure ??= e ? normalize(e) : new ViatomError6("transport");
    request?.reject(failure);
    void close();
  };
  async function bounded2(fn, ms = timeout) {
    check();
    let timer, cancelled;
    try {
      return await Promise.race([
        track(
          Promise.resolve().then(() => {
            check();
            return fn();
          })
        ),
        new Promise((_, reject) => {
          timer = setTimeout(() => {
            failure ??= new ViatomError6("deadline");
            reject(failure);
            void close();
          }, ms);
        }),
        new Promise((_, reject) => {
          cancelled = () => reject(
            failure ?? new ViatomError6(o.signal?.aborted ? "aborted" : "closed")
          );
          life.signal.addEventListener("abort", cancelled, { once: true });
          if (life.signal.aborted) cancelled();
        })
      ]);
    } finally {
      clearTimeout(timer);
      if (cancelled) life.signal.removeEventListener("abort", cancelled);
    }
  }
  const eraseSensitive = (frame) => {
    if (sensitive.has(frame.command ?? -1)) {
      frame.payload?.fill(0);
      frame.raw?.fill(0);
    }
  };
  function deliver(stamped) {
    check();
    const r = request;
    if (r && stamped.command === r.command) {
      if (!o.matches(stamped, r.sequence)) throw new ViatomError6("ownership");
      o.validate(stamped);
      request = void 0;
      r.resolve(stamped);
    } else if (!o.onUnsolicited?.(stamped)) throw new ViatomError6("ownership");
  }
  async function drainTransforms() {
    if (transforming || closed) return;
    transforming = true;
    try {
      while (!closed) {
        const slot = transforms.shift();
        if (!slot) break;
        inFlightBytes = slot.bytes;
        try {
          const frame = await bounded2(
            async () => o.transformFrame(slot.frame)
          );
          check();
          deliver(frame);
        } catch (e) {
          eraseSensitive(slot.frame);
          throw e;
        } finally {
          pendingTransformFrames--;
          pendingTransformBytes -= slot.bytes;
          inFlightBytes = 0;
        }
      }
    } catch (e) {
      fail(e);
    } finally {
      transforming = false;
    }
  }
  function receive(bytes, nativeReceiptTimeMs, channel) {
    if (closed) return;
    const receivedTimeMs = nativeReceiptTimeMs ?? Date.now();
    let parsed = [];
    try {
      if (!Number.isSafeInteger(receivedTimeMs)) throw new ViatomError6("input");
      parsed = decoder.push(bytes, channel);
      for (const frame of parsed) {
        frames++;
        const stamped = { ...frame, receivedTimeMs };
        if (transforms) {
          const charge = o.frameBytes(stamped);
          if (!Number.isSafeInteger(charge) || charge < 1)
            throw new ViatomError6("input");
          if (pendingTransformFrames >= transformCapacity || charge > transformBudget - pendingTransformBytes)
            throw new ViatomError6("capacity");
          transforms.push({ frame: stamped, bytes: charge });
          pendingTransformFrames++;
          pendingTransformBytes += charge;
        } else deliver(stamped);
      }
      if (transforms) void drainTransforms();
      if ((o.rejectPartialWithoutRequest ?? true) && !request && decoder.bufferedBytes)
        throw new ViatomError6("ownership");
    } catch (e) {
      for (const frame of parsed) eraseSensitive(frame);
      fail(e);
    }
  }
  function waitPause() {
    return track(
      new Promise((resolve, reject) => {
        const finish = () => {
          clearTimeout(timer);
          life.signal.removeEventListener("abort", abort2);
          resolve();
        }, abort2 = () => {
          clearTimeout(timer);
          life.signal.removeEventListener("abort", abort2);
          reject(failure ?? new ViatomError6("closed"));
        }, timer = setTimeout(finish, pause);
        life.signal.addEventListener("abort", abort2, { once: true });
        if (life.signal.aborted) abort2();
      })
    );
  }
  async function writePacket(bytes, sensitive2 = false) {
    const width = Math.min(20, link.maxWriteBytes);
    for (let p = 0; p < bytes.length; p += width) {
      check();
      const part = bytes.slice(p, p + width);
      try {
        await track(link.write(part));
      } finally {
        if (sensitive2) part.fill(0);
      }
      if (p + width < bytes.length && pause) await waitPause();
    }
  }
  async function send(command, body = new Uint8Array()) {
    check();
    if (request) throw new ViatomError6("busy");
    const seq = sequence;
    sequence = (sequence + 1) % 255;
    let bytes;
    try {
      await bounded2(async () => {
        try {
          bytes = await o.encode(command, seq, body);
          await writePacket(bytes, sensitive.has(command));
        } finally {
          if (sensitive.has(command)) bytes?.fill(0);
        }
      });
    } finally {
      if (sensitive.has(command)) bytes?.fill(0);
    }
    check();
    return { raw: bytes, acknowledgement: "transport-write-only" };
  }
  const exchange = async (command, body = new Uint8Array(), override) => {
    check();
    if (request) throw new ViatomError6("busy");
    const seq = override === void 0 ? sequence : viatomBound(override, 0, 255);
    if (override === void 0) sequence = (sequence + 1) % 255;
    let bytes;
    const result = await bounded2(async () => {
      try {
        bytes = await o.encode(command, seq, body);
        check();
        let resolve, reject;
        const reply = new Promise((a, b) => {
          resolve = a;
          reject = b;
        });
        void reply.catch(() => {
        });
        request = { command, sequence: seq, resolve, reject };
        await writePacket(bytes, sensitive.has(command));
        return await reply;
      } finally {
        request = void 0;
        if (sensitive.has(command)) bytes?.fill(0);
      }
    });
    check();
    return result;
  };
  const abort = () => {
    void close();
  };
  o.signal?.addEventListener("abort", abort, { once: true });
  const ready = (async () => {
    link = await bounded2(async () => {
      const candidate = await (o.openLink ? o.openLink(life.signal, fail) : openCommandGatt(
        {
          device: o.device,
          expectedDeviceId: o.expectedDeviceId,
          protocol: o.protocol,
          Error: ViatomError6
        },
        life.signal,
        fail
      ));
      if (closed) {
        if (candidate && typeof candidate.close === "function" && !owners.has(candidate))
          await candidate.close();
        throw new ViatomError6("closed");
      }
      return candidate;
    });
    if (!link || typeof link !== "object" || typeof link.close !== "function")
      throw new ViatomError6("input");
    if (owners.has(link)) throw new ViatomError6("ownership");
    owners.add(link);
    owned = true;
    if (typeof link.subscribe !== "function" || typeof link.write !== "function" || typeof link.closed !== "boolean")
      throw new ViatomError6("input");
    if (link.closed) throw new ViatomError6("ownership");
    if (link.id !== o.expectedDeviceId) throw new ViatomError6("ownership");
    viatomBound(link.maxWriteBytes, 1, 512);
    await bounded2(() => link.ready);
    await bounded2(() => link.subscribe(receive));
    await o.initialize(exchange);
    check();
  })().catch((e) => {
    throw normalize(e);
  });
  void ready.catch(fail);
  function close() {
    if (closing) return closing;
    closed = true;
    decoder.reset?.();
    if (transforms) {
      let slot;
      while (slot = transforms.shift()) eraseSensitive(slot.frame);
      pendingTransformFrames = inFlightBytes ? 1 : 0;
      pendingTransformBytes = inFlightBytes;
    }
    o.signal?.removeEventListener("abort", abort);
    request?.reject(
      failure ?? new ViatomError6(o.signal?.aborted ? "aborted" : "closed")
    );
    request = void 0;
    closing = new Promise(
      (resolve) => {
        let done = false;
        const finish = (forced, linkClosed) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          resolve({ forced, linkClosed });
        }, timer = setTimeout(() => {
          if (owned || !link) life.abort();
          void Promise.resolve().then(() => o.dispose?.()).catch(() => {
          });
          if (owned) void link?.close().catch(() => {
          });
          finish(true, false);
        }, closeTimeout);
        void Promise.resolve().then(async () => {
          if (owned || !link) life.abort();
          const disposal = o.dispose ? Promise.resolve().then(() => o.dispose()).catch(() => false) : void 0;
          let forced = false, linkClosed = false;
          if (owned && link) {
            try {
              const r = await link.close();
              forced = r.forced !== false;
              linkClosed = !forced && link.closed;
            } catch {
              forced = true;
            }
          }
          if (linkClosed) {
            await Promise.allSettled([...pending]);
            if (!done) owners.delete(link);
          } else if (!link && pending.size) forced = true;
          if (disposal && !await disposal) forced = true;
          finish(forced, linkClosed);
        }).catch(() => finish(true, false));
      }
    );
    return closing;
  }
  async function operation(fn, signal) {
    check();
    if (busy) throw new ViatomError6("busy");
    busy = true;
    const cancelled = () => fail(new ViatomError6("aborted"));
    signal?.addEventListener("abort", cancelled, { once: true });
    try {
      if (signal?.aborted) cancelled();
      await ready;
      check();
      const result = await fn();
      check();
      return result;
    } catch (e) {
      void close();
      throw normalize(e);
    } finally {
      signal?.removeEventListener("abort", cancelled);
      busy = false;
    }
  }
  return Object.freeze({
    ready,
    get closed() {
      return closed;
    },
    exchange,
    send,
    signal: life.signal,
    operation,
    bounded: bounded2,
    fail,
    check,
    close,
    stats: () => ({
      frames,
      ...transforms ? { pendingTransformFrames, pendingTransformBytes } : {}
    })
  });
}

// src/integrations/viatom/ventilator/types.ts
var viatomVentilatorModels = Object.freeze({
  R20: 107,
  R21: 115,
  R10: 116,
  R11: 117,
  LERES: 108
});

// src/integrations/viatom/file-transfer.ts
import { ViatomError as ViatomError8 } from "../viatom-types.js";

// src/integrations/viatom/files.ts
import {
  ViatomError as ViatomError7
} from "../viatom-types.js";
function encodeViatomFileName(family, name) {
  const limit = family === "oxy" ? 64 : family === "oxy2" ? 16 : 0;
  if (!limit || typeof name !== "string" || name.length < 1 || name.length > limit || !/^[A-Za-z0-9_.-]+$/.test(name) || name === "." || name === "..")
    throw new ViatomError7("input");
  const bytes = new TextEncoder().encode(name), out = new Uint8Array(family === "oxy" ? bytes.length + 1 : 20);
  out.set(bytes);
  return out;
}

// src/integrations/viatom/file-transfer.ts
var fileOptionKeys = /* @__PURE__ */ new Set([
  "maxBytes",
  "maxChunks",
  "timeoutMs",
  "signal",
  "onChunk"
]);
function createViatomFileTransfer(session, source, family, policy = {}) {
  const exchange = policy.exchange ?? session.exchange, [startCommand, dataCommand, endCommand] = policy.commands ?? [
    242,
    243,
    244
  ];
  let state = "none";
  return {
    fileReadClosed: () => state === "none" ? null : state === "closed",
    async readFile(selection, options = {}) {
      if (!options || typeof options !== "object" || Array.isArray(options) || Reflect.ownKeys(options).some((k) => !fileOptionKeys.has(k)))
        throw new ViatomError8("input");
      const name = policy.displayName ? policy.displayName(selection) : selection;
      if (typeof name !== "string" || !name) throw new ViatomError8("input");
      const body = policy.encodeName ? policy.encodeName(selection) : encodeViatomFileName("oxy2", selection), max = viatomBound(options.maxBytes ?? 4194304, 1, 67108864), maxChunks = viatomBound(options.maxChunks ?? 8192, 1, 65536), duration = viatomBound(options.timeoutMs ?? 12e4, 1, 36e5), signal = options.signal, onChunk = options.onChunk;
      if (onChunk !== void 0 && typeof onChunk !== "function")
        throw new ViatomError8("input");
      if (signal?.aborted) throw new ViatomError8("aborted");
      return session.operation(async () => {
        const timer = setTimeout(
          () => session.fail(new ViatomError8("deadline")),
          duration
        );
        let end, attempted = false;
        try {
          attempted = true;
          state = "possibly-open";
          const start = await exchange(startCommand, body);
          if (policy.sizeReplyBytes ? start.payload.length !== policy.sizeReplyBytes : start.payload.length < 4)
            throw new ViatomError8("format");
          const size = new DataView(
            start.payload.buffer,
            start.payload.byteOffset,
            start.payload.byteLength
          ).getUint32(0, true);
          if (!size) throw new ViatomError8("format");
          if (size > max) throw new ViatomError8("capacity");
          const bytes = new Uint8Array(size);
          let offset = 0, chunks = 0;
          while (offset < size) {
            if (chunks >= maxChunks) throw new ViatomError8("capacity");
            const position = new Uint8Array(4);
            new DataView(position.buffer).setUint32(0, offset, true);
            const frame = await exchange(dataCommand, position), n = frame.payload.length;
            if (!n || n > size - offset) throw new ViatomError8("format");
            bytes.set(frame.payload, offset);
            if (onChunk)
              await session.bounded(async () => {
                await onChunk({
                  source,
                  family,
                  name,
                  offset,
                  total: size,
                  block: chunks,
                  done: offset + n === size,
                  raw: frame
                });
              });
            offset += n;
            chunks++;
          }
          end = await exchange(endCommand);
          state = "closed";
          return {
            source,
            family,
            name,
            bytes,
            declaredBytes: size,
            chunks,
            start,
            end,
            complete: true
          };
        } finally {
          try {
            if (attempted && !end && !session.closed) {
              await exchange(endCommand);
              state = "closed";
            }
          } finally {
            clearTimeout(timer);
          }
        }
      }, signal);
    }
  };
}

// src/integrations/viatom/ventilator/access.ts
var viatomVentilatorAccess = Object.freeze({
  profile: "ventilator-sdk139-plaintext-readonly",
  payloadMode: "explicit-plaintext",
  automaticEncryptionDetection: false,
  nativeHandshake: false,
  encryptedSession: Object.freeze({
    status: "requires-session-contract",
    implemented: false,
    reason: "missing-explicit-bootstrap-contract",
    requirements: Object.freeze([
      "exact-model-branch-and-firmware-contract",
      "caller-controlled-bootstrap-key-token-and-id-policy",
      "bootstrap-request-and-returned-key-validation",
      "per-command-encrypted-error-empty-reply-policy",
      "bounded-provider-ownership-key-erasure-and-close",
      "independent-authorized-known-answer-vectors"
    ])
  }),
  unknownConnectionOptions: "rejected-before-io"
});
var ventilatorConnectionKeys = /* @__PURE__ */ new Set([
  "profile",
  "model",
  "source",
  "expectedDeviceId",
  "device",
  "openLink",
  "signal",
  "timeoutMs",
  "closeTimeoutMs",
  "maxPayloadBytes",
  "maxSamples",
  "maxBufferedFrames",
  "maxBufferedBytes",
  "maxRecords"
]);
var isVentilatorConnectionKey = (key) => typeof key === "string" && ventilatorConnectionKeys.has(key);

// src/integrations/viatom/ventilator/native.ts
var viatomVentilatorGatt = viatomGatt2.oxy;
var ViatomVentilatorQueryError = class extends ViatomError9 {
  constructor(response) {
    super(response.data.kind === "response-error" ? "device" : "format");
    this.response = response;
  }
  response;
};
function snapshotVentilator(input) {
  if (!input || typeof input !== "object" || Array.isArray(input) || Reflect.ownKeys(input).some((k) => !isVentilatorConnectionKey(k)) || input.profile !== "ventilator-sdk139-plaintext-readonly" || !Object.hasOwn(viatomVentilatorModels, input.model) || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.openLink !== void 0 && typeof input.openLink !== "function")
    throw new ViatomError9("input");
  viatomBound(input.maxPayloadBytes ?? 8192, 1, 65535);
  viatomBound(input.maxSamples ?? 4096, 1, 16384);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 1048576, 1, 67108864);
  viatomBound(input.maxRecords ?? 4096, 1, 6553);
  viatomBound(input.timeoutMs ?? 5e3, 1, 3e5);
  viatomBound(input.closeTimeoutMs ?? 2e3, 1, 3e4);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId })
  };
}
function createViatomVentilator(input) {
  const o = snapshotVentilator(input), max = o.maxPayloadBytes ?? 8192, samples = o.maxSamples ?? 4096, capacity = o.maxBufferedFrames ?? 128, budget = o.maxBufferedBytes ?? 1048576, maxRecords = o.maxRecords ?? 4096, decoder = createViatomVentilatorDecoder(max), queue = createViatomQueue(capacity);
  let received = 0, delivered = 0, discarded = 0, queuedBytes = 0, closing;
  const clear = () => {
    discarded += queue.clear();
    queuedBytes = 0;
  }, record = (frame) => ({
    kind: "ventilator-data",
    source: o.source,
    index: received++,
    frame,
    data: decodeViatomVentilatorData(frame, samples, maxRecords),
    clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs },
    clockBasis: "host-receipt"
  });
  function arrayBytes(value) {
    if (ArrayBuffer.isView(value)) return value.byteLength;
    if (value && typeof value === "object")
      return Object.values(value).reduce(
        (n, v) => n + arrayBytes(v),
        0
      );
    return 0;
  }
  const session = createViatomCommandSession({
    ...o,
    protocol: viatomVentilatorGatt,
    decoder,
    rejectPartialWithoutRequest: false,
    encode: (command, seq, body) => {
      if ([49, 50, 51, 52].includes(command))
        return encodeVentilatorFileCommand(command, body, seq);
      const key = Object.keys(ventilatorQueries).find((k) => ventilatorQueries[k].command === command);
      if (!key) throw new ViatomError9("unsupported");
      return encodeViatomVentilatorQuery(key, seq);
    },
    matches: () => true,
    validate: () => {
    },
    initialize: async () => {
    },
    onUnsolicited: (frame) => {
      if ([1, 2, 255].includes(frame.command)) {
        frame.raw.fill(0);
        frame.payload.fill(0);
        throw new ViatomError9("access-required");
      }
      const r = record(frame), charge = frame.raw.byteLength + frame.payload.byteLength + arrayBytes(r.data) + ventilatorMetadataStringBytes(r.data);
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError9("capacity");
      queue.push({ reading: r, charge });
      queuedBytes += charge;
      return true;
    }
  });
  session.signal.addEventListener("abort", clear, { once: true });
  const take = () => {
    const r = queue.shift();
    if (!r) return null;
    queuedBytes -= r.charge;
    delivered++;
    return r.reading;
  };
  const query = (key) => session.operation(async () => {
    const policy = ventilatorQueries[key];
    const r = record(await session.exchange(policy.command));
    if (r.data.kind !== policy.kind) throw new ViatomVentilatorQueryError(r);
    delivered++;
    return r;
  });
  const transfer = createViatomFileTransfer(session, o.source, "ventilator", {
    commands: [50, 51, 52],
    encodeName: ventilatorFileName,
    exchange: async (command, body) => {
      const frame = await session.exchange(command, body);
      if (frame.packageTypeRaw !== 1 || command === 50 && frame.payload.length < 4)
        throw new ViatomVentilatorQueryError(record(frame));
      received++;
      delivered++;
      return frame;
    }
  });
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    getRtParam: () => query("rt-param"),
    getRtState: () => query("rt-state"),
    getInfo: () => query("info"),
    getVersionInfo: () => query("version-info"),
    getSystemSetting: () => query("system-setting"),
    getMeasureSetting: () => query("measure-setting"),
    getVentilationSetting: () => query("ventilation-setting"),
    getWarningSetting: () => query("warning-setting"),
    getFileList(request) {
      const body = ventilatorListBody(request);
      return session.operation(async () => {
        const r = record(await session.exchange(49, body));
        if (r.data.kind !== "record-list")
          throw new ViatomVentilatorQueryError(r);
        delivered++;
        return r;
      });
    },
    readFile: transfer.readFile,
    async readStatisticsFile(name, options) {
      const download = await transfer.readFile(name, options);
      return {
        download,
        data: decodeViatomVentilatorStatistics(
          download.bytes,
          Math.max(314, options?.maxBytes ?? 4194304)
        )
      };
    },
    async read() {
      await session.ready;
      session.check();
      return take();
    },
    async readBatch(limit = 64) {
      const count = viatomBound(limit, 1, 256);
      await session.ready;
      session.check();
      const out = [];
      while (out.length < count) {
        const r = take();
        if (!r) break;
        out.push(r);
      }
      return out;
    },
    metadata: () => ({
      profile: o.profile,
      model: o.model,
      sdkModelId: viatomVentilatorModels[o.model],
      deviceId: o.expectedDeviceId,
      identity: "selected-link-no-native-identity",
      payloadMode: "explicit-plaintext",
      security: viatomVentilatorAccess,
      mode: "readonly-passive-setup",
      pressureUnit: "device-setting-required",
      automaticClockSync: false,
      automaticPolling: false,
      maxPayloadBytes: max,
      maxSamples: samples,
      maxBufferedFrames: capacity,
      maxBufferedBytes: budget,
      maxRecords,
      fileReadClosed: transfer.fileReadClosed()
    }),
    stats: () => ({
      ...session.stats(),
      queuedFrames: queue.size,
      queuedBytes,
      pendingBytes: decoder.bufferedBytes,
      receivedRecords: received,
      deliveredRecords: delivered,
      discardedRecords: discarded
    }),
    close() {
      if (closing) return closing;
      const partialBytes = decoder.bufferedBytes;
      clear();
      return closing = session.close().then((r) => ({
        ...r,
        discardedRecords: discarded,
        partialBytes,
        nativeAcquisitionStopped: false
      }));
    }
  });
}

// src/api/types.ts
var healthGetters = {
  lipids: "getLipids",
  force: "getForce",
  torque: "getTorque",
  imaging: "getImaging",
  sleep: "getSleep",
  heartRate: "getHeartRate",
  hrv: "getHrv",
  ppg: "getPpg",
  nirs: "getNirs",
  ecg: "getEcg",
  eeg: "getEeg",
  eog: "getEog",
  gaze: "getGaze",
  pupil: "getPupil",
  video: "getVideo",
  audio: "getAudio",
  emg: "getEmg",
  accelerometer: "getAccelerometer",
  gyroscope: "getGyroscope",
  magnetometer: "getMagnetometer",
  pressure: "getPressure",
  eda: "getEda",
  steps: "getSteps",
  activity: "getActivity",
  nutrition: "getNutrition",
  hydration: "getHydration",
  glucose: "getGlucose",
  weight: "getWeight",
  temperature: "getTemperature",
  oxygenSaturation: "getOxygenSaturation",
  bloodPressure: "getBloodPressure",
  respiration: "getRespiration",
  bodyComposition: "getBodyComposition",
  power: "getPower",
  speed: "getSpeed",
  cadence: "getCadence",
  events: "getEvents",
  profile: "getProfile",
  devices: "getDevices"
};

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/api/callback.ts
var LocalDeviceError = class extends Error {
  constructor(code) {
    super(`Local source ${code}`);
    this.code = code;
    this.name = "LocalDeviceError";
  }
  code;
};

// src/api/pull.ts
var bounded = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new RangeError("Invalid pull source limits");
  return n;
};
function pullDevice(options) {
  options = { ...options };
  const firstWait = bounded(options.emptyPollMs ?? 10, 1, 1e3), maxWait = bounded(options.maxEmptyPollMs ?? 250, firstWait, 5e3), maxSkip = bounded(options.maxSkippedReadings ?? 64, 1, 4096);
  if (typeof options.connect !== "function" || options.validate !== void 0 && typeof options.validate !== "function" || options.isDone !== void 0 && typeof options.isDone !== "function")
    throw new TypeError("Invalid pull source");
  const routes = /* @__PURE__ */ new Map();
  for (const [key, value] of Object.entries(options.routes ?? {})) {
    if (!Object.hasOwn(healthGetters, key) || !value || typeof value.read !== "function" || typeof value.select !== "function" || value.raw !== void 0 && typeof value.raw !== "function" || value.readerKey !== void 0 && (typeof value.readerKey !== "string" || !value.readerKey.length || value.readerKey.length > 256 || value.readerKey.includes("\0")))
      throw new TypeError("Invalid pull route");
    routes.set(key, Object.freeze({ ...value }));
  }
  if (!routes.size) throw new TypeError("At least one pull route required");
  let current;
  function close(s, error = new LocalDeviceError("closed")) {
    if (s.closing) return s.closing;
    s.closed = true;
    s.error ??= error;
    s.closePending = true;
    s.closing = Promise.resolve().then(async () => {
      if (s.connection) s.lastClose = await s.connection.close();
    }).finally(() => {
      s.closePending = false;
    });
    s.life.abort();
    return s.closing;
  }
  const fail = (s, error) => {
    void close(
      s,
      error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")
    ).catch(() => {
    });
  };
  const check = (s) => {
    if (s.closed || s.connection?.closed)
      throw s.error ?? new LocalDeviceError("closed");
  };
  function wait(s, ms) {
    return new Promise((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        s.life.signal.removeEventListener("abort", abort);
        reject(s.error ?? new LocalDeviceError("aborted"));
      };
      const timer = setTimeout(() => {
        s.life.signal.removeEventListener("abort", abort);
        resolve();
      }, ms);
      s.life.signal.addEventListener("abort", abort, { once: true });
      if (s.life.signal.aborted) abort();
    });
  }
  async function* consume(metric, _request, context) {
    const s = current, route = routes.get(metric);
    if (!s || s.connection !== context.session || !route)
      throw new LocalDeviceError("closed");
    check(s);
    const readerKey = route.readerKey ?? "";
    if (s.readers.has(readerKey)) throw new LocalDeviceError("busy");
    if (context.signal.aborted) throw new LocalDeviceError("aborted");
    s.readers.add(readerKey);
    const abort = () => fail(s, new LocalDeviceError("aborted"));
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      let pause = firstWait, skipped = 0;
      for (; ; ) {
        check(s);
        s.pulls++;
        const raw = await route.read(s.connection);
        check(s);
        if (raw === null) {
          s.emptyPulls++;
          await wait(s, pause);
          pause = Math.min(pause * 2, maxWait);
          continue;
        }
        pause = firstWait;
        const end = options.isDone?.(raw);
        if (end !== void 0 && typeof end !== "boolean") {
          void Promise.resolve(end).catch(() => {
          });
          throw new LocalDeviceError("invalid-output");
        }
        const done = end === true;
        const data = route.select(raw, s.connection);
        if (data && typeof data.then === "function")
          throw new LocalDeviceError("invalid-output");
        if (data === void 0) {
          s.ignored++;
          if (done) return;
          if (++skipped > maxSkip) throw new LocalDeviceError("capacity");
          continue;
        }
        skipped = 0;
        s.delivered++;
        yield healthReading(data, route.raw ? route.raw(raw) : raw);
        if (done) return;
      }
    } catch (error) {
      fail(s, error);
      throw error;
    } finally {
      context.signal.removeEventListener("abort", abort);
      s.readers.delete(readerKey);
    }
  }
  const streams = {}, readers = {};
  for (const metric of routes.keys()) {
    streams[metric] = (request, context) => consume(metric, request, context);
    readers[healthGetters[metric]] = async (request, context) => {
      const iterator = consume(metric, request, context);
      try {
        const first = await iterator.next();
        if (first.done) throw new LocalDeviceError("closed");
        return first.value;
      } finally {
        await iterator.return(void 0);
      }
    };
  }
  const api = Object.freeze({
    connection() {
      if (!current?.connection) throw new LocalDeviceError("closed");
      check(current);
      return current.connection;
    },
    stats: () => Object.freeze({
      pulls: current?.pulls ?? 0,
      emptyPulls: current?.emptyPulls ?? 0,
      ignored: current?.ignored ?? 0,
      delivered: current?.delivered ?? 0
    }),
    get lastCloseResult() {
      return current?.lastClose;
    }
  });
  return Object.freeze({
    id: options.id,
    transport: options.transport,
    ...readers,
    streams: Object.freeze(streams),
    api,
    async setup(input, context) {
      if (current && (current.opening || current.closePending || !current.closed))
        throw new LocalDeviceError("busy");
      const s = {
        closed: false,
        readers: /* @__PURE__ */ new Set(),
        opening: true,
        closePending: false,
        life: new AbortController(),
        pulls: 0,
        emptyPulls: 0,
        ignored: 0,
        delivered: 0
      };
      current = s;
      const abort = () => fail(s, new LocalDeviceError("aborted"));
      context.signal.addEventListener("abort", abort, { once: true });
      try {
        if (context.signal.aborted) throw new LocalDeviceError("aborted");
        const result = options.connect(input, s.life.signal);
        s.connection = result && typeof result.then === "function" ? await result : result;
        if (s.closed || context.signal.aborted) {
          s.lastClose = await s.connection.close();
          throw s.error ?? new LocalDeviceError("aborted");
        }
        s.life.signal.addEventListener(
          "abort",
          () => {
            void close(s).catch(() => {
            });
          },
          { once: true }
        );
        await s.connection.ready;
        check(s);
        await options.validate?.(s.connection, input);
        check(s);
        return healthReady(s.connection);
      } catch (error) {
        if (!s.connection && error && typeof error === "object") {
          const receipt = Object.getOwnPropertyDescriptor(error, "closeResult");
          if (receipt && "value" in receipt) s.lastClose = receipt.value;
        }
        await close(s).catch(() => {
        });
        throw error;
      } finally {
        s.opening = false;
        context.signal.removeEventListener("abort", abort);
      }
    },
    async disconnect(context) {
      if (current?.connection === context.session) await close(current);
    }
  });
}

// src/integrations/viatom/ventilator/device.ts
import { ViatomError as ViatomError10 } from "../viatom-types.js";
function viatomVentilatorDevice(mapping, input) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => ![
      "respiration",
      "heartRate",
      "oxygenSaturation",
      "events",
      "profile"
    ].includes(k) || v !== true
  ))
    throw new ViatomError10("input");
  const o = snapshotVentilator(input), routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (c) => key === "profile" ? { kind: "ventilator-profile", profile: c.metadata() } : key === "events" ? c.read() : c.getRtParam(),
        select: (r) => {
          if (r.kind === "ventilator-profile") return r.profile;
          const d = r.data;
          if (key === "events")
            return {
              data: {
                events: [
                  {
                    clock: r.clock,
                    code: {
                      system: "viatom/ventilator",
                      value: d.kind === "event" ? d.eventIdRaw : r.frame.command
                    },
                    channel: d.kind
                  }
                ]
              },
              raw: [r]
            };
          if (d.kind !== "parameters") return;
          if (key === "respiration") return d;
          return key === "heartRate" ? {
            values: Uint16Array.of(d.values.hr),
            unit: "bpm",
            sourceField: "hr",
            parameters: d
          } : {
            values: Uint16Array.of(d.values.spo2),
            unit: "%",
            parameters: d
          };
        }
      }
    ])
  );
  return pullDevice({
    id: "viatom:ventilator:" + o.model,
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_input, signal) => createViatomVentilator({ ...o, signal })
  });
}

// src/integrations/viatom/ventilator/codes.ts
var viatomVentilatorCodes = Object.freeze({
  alarmLevel: Object.freeze({
    NONE: 0,
    LOW: 0,
    MIDDLE: 0,
    HIGH: 0,
    VERY_HIGH: 0
  }),
  response: Object.freeze({
    TYPE_NORMAL_RESPONSE: 1,
    TYPE_FILE_NOT_FOUND: 224,
    TYPE_FILE_READ_FAILED: 225,
    TYPE_FILE_WRITE_FAILED: 226,
    TYPE_FIRMWARE_UPDATE_FAILED: 227,
    TYPE_LANGUAGE_UPDATE_FAILED: 228,
    TYPE_INSUFFICIENT_DATA_LENGTH: 238,
    TYPE_PARAM_ILLEGAL: 241,
    TYPE_PERMISSION_DENIED: 242,
    TYPE_DECRYPT_FAILED: 243,
    TYPE_DEVICE_BUSY: 251,
    TYPE_CMD_FORMAT_ERROR: 252,
    TYPE_CMD_NOT_SUPPORTED: 253,
    TYPE_NORMAL_ERROR: 255
  }),
  event: Object.freeze({
    LINE_DISCONNECT: 1,
    LINE_CLOG: 2,
    HIGH_AIR_LEAKAGE: 3,
    HIGH_RR: 4,
    LOW_RR: 5,
    LOW_TIDAL_VOLUME: 6,
    MINUTES_VTL_LOW: 7,
    HYPOXIC_SATURATION: 8,
    HR_PR_HIGH: 9,
    HR_PR_LOW: 10,
    APNEA: 11,
    POWER_DOWN: 12,
    TURBINE_NOT_CONNECT: 101,
    TURBINE_TEMP_ERROR: 102,
    TURBINE_LOCKED_ROTOR: 103,
    TURBINE_POWER_ERROR: 104,
    HEATING_ERROR: 201,
    HEATING_NOT_CONNECT: 202,
    HEATING_TEMP_ERROR: 203,
    FLOW_SENSOR_ERROR: 301,
    PRESSURE_SENSOR_ERROR: 302,
    FLOW_COMM_ERROR: 303,
    VTL_FLOW_TOO_LARGE: 304,
    VTL_FLOW_TOO_SMALL: 305,
    VTL_PRESSURE_TOO_LARGE: 306,
    VTL_PRESSURE_TOO_SMALL: 307,
    LOW_SENSOR_PRESSURE: 308,
    TEST_FLOW_TOO_LARGE: 309,
    TEST_FLOW_TOO_SMALL: 310,
    TEST_FLOW_COMM_ERROR: 311,
    TEST_PRESSURE_TOO_LARGE: 312,
    TEST_PRESSURE_TOO_SMALL: 313,
    TEMP_HUMI_ERROR: 314,
    ATMOSPHERIC_SENSOR_ERROR: 315,
    EST_PRESSURE_ERROR: 316,
    PWR_VOLTAGE_ERROR: 401,
    PWR_VOLTAGE_TOO_SMALL: 402,
    PWR_VOLTAGE_TOO_LARGE: 403,
    EEPROM_ERROR: 501,
    RTC_ERROR: 502,
    NEED_TO_CALIBRATE: 503,
    ABNORMAL_REBOOT: 504,
    EVENT_OA: 601,
    EVENT_CA: 602,
    EVENT_UA: 603,
    EVENT_H: 604,
    EVENT_RERA: 605,
    EVENT_SNORING: 606,
    EVENT_PB: 607,
    EVENT_LL: 608,
    EVENT_DROPOFF: 609,
    EVENT_SPONT: 610
  })
});

// src/integrations/viatom/ventilator/statistics-device.ts
import { ViatomError as ViatomError11 } from "../viatom-types.js";
function viatomVentilatorStatisticsDevice(mapping, input) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => !["respiration", "heartRate", "oxygenSaturation", "profile"].includes(
      k
    ) || v !== true
  ) || !input || typeof input !== "object" || Array.isArray(input) || Reflect.ownKeys(input).some(
    (k) => typeof k !== "string" || !["maxBytes", "bytes", "source", "native"].includes(k)
  ) || (input.native !== void 0 ? !input.native || typeof input.native !== "object" || Array.isArray(input.native) || input.bytes !== void 0 || input.source !== void 0 : !(input.bytes instanceof Uint8Array)))
    throw new ViatomError11("input");
  if (input.native && Reflect.ownKeys(input.native).some(
    (k) => k !== "fileName" && k !== "download" && !isVentilatorConnectionKey(k)
  ))
    throw new ViatomError11("input");
  const download = input.native?.download;
  if (download !== void 0 && (!download || typeof download !== "object" || Array.isArray(download) || Reflect.ownKeys(download).some(
    (k) => typeof k !== "string" || !["maxChunks", "timeoutMs", "onChunk"].includes(k)
  )))
    throw new ViatomError11("input");
  const connectionInput = input.native ? (({ fileName: _, download: __, ...connection }) => connection)(
    input.native
  ) : null;
  const max = viatomBound(input.maxBytes ?? 4194304, 314, 67108864), native = connectionInput ? snapshotVentilator(connectionInput) : null, source = native ? native.source : createSource({ ...input.source }), bytes = input.bytes ? viatomBytes(input.bytes, 314, max) : void 0, name = input.native?.fileName, policy = download ? { ...download } : void 0;
  if (native) ventilatorFileName(name);
  if (policy) {
    viatomBound(policy.maxChunks ?? 8192, 1, 65536);
    viatomBound(policy.timeoutMs ?? 12e4, 1, 36e5);
    if (policy.onChunk !== void 0 && typeof policy.onChunk !== "function")
      throw new ViatomError11("input");
  }
  const routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (c) => ({ source, data: c.data, done: true }),
        select: (r) => {
          if (key === "heartRate" || key === "oxygenSaturation") {
            const field = key === "heartRate" ? "hr" : "spo2", metric = r.data.metrics[field];
            return {
              values: Float64Array.of(metric.values[metric.reportIndex]),
              unit: key === "heartRate" ? "bpm" : "%",
              representation: "aggregate-report-slot",
              clockBasis: "aggregate-no-timeline",
              sourceField: field,
              metric
            };
          }
          return r.data;
        }
      }
    ])
  );
  return pullDevice({
    id: "viatom:ventilator-statistics",
    transport: native ? source.transport : "file",
    routes,
    isDone: (r) => r.done,
    connect: async (_setup, signal) => {
      let data, acquisition = null;
      if (native) {
        const c = createViatomVentilator({ ...native, signal });
        try {
          await c.ready;
          const r = await c.readStatisticsFile(name, {
            ...policy,
            maxBytes: max,
            signal
          }), metadata = c.metadata(), closed2 = await c.close();
          if (closed2.forced || !closed2.linkClosed || metadata.fileReadClosed !== true)
            throw new ViatomError11("transport");
          data = r.data;
          acquisition = { metadata, download: r.download, close: closed2 };
        } catch (e) {
          await c.close();
          throw e;
        }
      } else data = decodeViatomVentilatorStatistics(bytes, max);
      let closed = false;
      return {
        data,
        acquisition,
        get closed() {
          return closed;
        },
        close: async () => {
          closed = true;
        }
      };
    }
  });
}
export {
  ViatomError12 as ViatomError,
  ViatomVentilatorQueryError,
  createViatomVentilator,
  createViatomVentilatorDecoder,
  decodeViatomVentilatorData,
  decodeViatomVentilatorParameters,
  decodeViatomVentilatorStatistics,
  encodeViatomVentilatorFileListQuery,
  encodeViatomVentilatorQuery,
  viatomVentilatorAccess,
  viatomVentilatorCodes,
  viatomVentilatorDevice,
  viatomVentilatorGatt,
  viatomVentilatorModels,
  viatomVentilatorStatisticsDevice
};
