// src/local/viatom/bbsm-bs1.ts
import { ViatomError as ViatomError12 } from "../viatom-types.js";

// src/integrations/viatom/bbsm-bs1/codec.ts
import { ViatomError as ViatomError4 } from "../viatom-types.js";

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

// src/integrations/viatom/bbsm-bs1/records.ts
import { ViatomError as ViatomError2 } from "../viatom-types.js";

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

// src/integrations/viatom/bbsm-bs1/records.ts
var trim2 = (s) => s.replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, "");
function bs1FileDisplayName(selection) {
  if (typeof selection === "string") return selection;
  if (!selection || typeof selection !== "object" || Array.isArray(selection))
    throw new ViatomError2("input");
  return trim2(viatomSdkSignedByteText(viatomBytes(selection.raw, 16, 16)));
}
function snapshotBs1FileName(selection) {
  if (typeof selection === "string") {
    bs1FileNameBody(selection);
    return selection;
  }
  if (!selection || typeof selection !== "object" || Array.isArray(selection))
    throw new ViatomError2("input");
  const raw = viatomBytes(selection.raw, 16, 16), sdkName = trim2(viatomSdkSignedByteText(raw));
  if (!sdkName) throw new ViatomError2("input");
  return { raw, index: 0, sdkName, utf8: viatomSdkText(raw, true), size: null };
}
function bs1FileNameBody(selection) {
  let name;
  if (typeof selection === "string") {
    if (!selection || selection === "." || selection === ".." || /[\u0000-\u001f\u007f/\\:*?"<>|]/.test(selection))
      throw new ViatomError2("input");
    name = new TextEncoder().encode(selection);
    if (name.length > 16 || new TextDecoder().decode(name) !== selection)
      throw new ViatomError2("input");
  } else {
    if (!selection || typeof selection !== "object" || Array.isArray(selection))
      throw new ViatomError2("input");
    name = viatomBytes(selection.raw, 16, 16);
    if (!trim2(viatomSdkSignedByteText(name))) throw new ViatomError2("input");
  }
  const body = new Uint8Array(20);
  body.set(name);
  return body;
}
function encodeBs1FileCommand(command, body, counter) {
  const n = command === 242 ? 20 : command === 243 ? 4 : command === 244 ? 0 : -1;
  if (n < 0 || body.length !== n) throw new ViatomError2("unsupported");
  return encodeViatomRequest("oxy2", command, counter, body);
}
function readList(raw, maxFiles) {
  const count = raw[0];
  if (count > maxFiles) throw new ViatomError2("capacity");
  const end = 1 + 16 * count;
  if (end > raw.length) return null;
  const files = Array.from(
    { length: count },
    (_, index) => {
      const name = raw.slice(1 + index * 16, 17 + index * 16);
      return {
        raw: name,
        index,
        sdkName: trim2(viatomSdkSignedByteText(name)),
        utf8: viatomSdkText(name, true),
        size: null
      };
    }
  );
  return {
    kind: "file-list",
    raw,
    countRaw: count,
    sdkCountSigned: count << 24 >> 24,
    sdkWouldSkipEntries: count >= 128,
    files,
    sdkFileNames: count < 128 ? files.map((f) => f.sdkName) : [],
    clockBasis: "not-established",
    extensions: raw.slice(end)
  };
}
function decodeViatomBs1FileList(input, maxFiles = 255) {
  const max = viatomBound(maxFiles, 1, 255), raw = viatomBytes(input, 1, 65535), result = readList(raw, max);
  if (!result) throw new ViatomError2("format");
  return result;
}
function decodeBs1FileData(command, raw, maxFiles) {
  if (command === 241 && raw.length >= 1) return readList(raw, maxFiles);
  if (command === 242 && raw.length >= 4) {
    const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    return {
      kind: "file-start",
      raw,
      declaredBytesRaw: d.getUint32(0, true),
      sdkDeclaredBytes: d.getInt32(0, true),
      extensions: raw.slice(4)
    };
  }
  if (command === 243 || command === 244)
    return { kind: command === 243 ? "file-data" : "file-end", raw };
  return null;
}
function decodeViatomBs1FileContent(fileName, input, maxBytes = 4194304) {
  return bs1OwnedFileContent(
    fileName,
    viatomBytes(input, 1, viatomBound(maxBytes, 1, 67108864))
  );
}
function bs1OwnedFileContent(fileName, content) {
  if (typeof fileName !== "string" || !fileName || fileName.length > 256)
    throw new ViatomError2("input");
  return {
    kind: "file-content",
    fileName,
    content,
    layout: "sdk139-uninterpreted-content",
    clockBasis: "not-established",
    integrity: "not-established"
  };
}
function bs1FileStringBytes(data) {
  const d = data;
  return d.kind === "file-list" ? d.files.reduce(
    (n, f) => n + 2 * (f.sdkName.length + (f.utf8.value?.length ?? 0) + f.utf8.sdk.length),
    0
  ) : 0;
}

// src/integrations/viatom/a5-readonly.ts
import { ViatomError as ViatomError3 } from "../viatom-types.js";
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
      if (ended || failed) throw new ViatomError3("closed");
      ended = true;
      if (inner.bufferedBytes) throw new ViatomError3("format");
      return { frames };
    },
    push(input) {
      if (ended || failed) throw new ViatomError3("closed");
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
  if (!frame || frame.family !== family) throw new ViatomError3("input");
  viatomBound(frame.command, 0, 255);
  viatomBound(frame.packageTypeRaw, 0, 255);
  viatomBound(frame.counterRaw, 0, 255);
  const wire = viatomBytes(frame.raw, 8, 65543);
  if (wire[0] !== 165 || (wire[1] ^ wire[2]) !== 255 || wire[1] !== frame.command || wire[3] !== frame.packageTypeRaw || wire[4] !== frame.counterRaw || wire.length !== 8 + (wire[5] | wire[6] << 8) || viatomCrc8(wire.subarray(0, -1)) !== wire.at(-1))
    throw new ViatomError3("format");
  return wire.slice(7, -1);
}

// src/integrations/viatom/bbsm-bs1/codec.ts
var bs1Queries = Object.freeze({
  "file-list": Object.freeze({
    command: 241,
    kind: "file-list",
    minimum: 1,
    packageTypeOne: false
  }),
  info: Object.freeze({
    command: 225,
    kind: "info",
    minimum: 38,
    packageTypeOne: false
  }),
  battery: Object.freeze({
    command: 228,
    kind: "battery",
    minimum: 4,
    packageTypeOne: true
  }),
  config: Object.freeze({
    command: 0,
    kind: "config",
    minimum: 12,
    packageTypeOne: true
  }),
  realtime: Object.freeze({
    command: 2,
    kind: "realtime",
    minimum: 20,
    packageTypeOne: false
  })
});
function createViatomBs1Decoder(maxPayloadBytes = 8192) {
  return createViatomA5ReadonlyDecoder("bbsm-bs1", maxPayloadBytes);
}
function encodeViatomBs1Query(query, counter = 0) {
  if (!Object.hasOwn(bs1Queries, query)) throw new ViatomError4("input");
  return encodeViatomRequest("oxy2", bs1Queries[query].command, counter);
}
function decodeViatomBs1Battery(input) {
  const raw = viatomBytes(input, 4, 65535), d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), mv = d.getUint16(2, true);
  return {
    kind: "battery",
    raw,
    stateRaw: raw[0],
    state: raw[0] === 0 ? "normal" : raw[0] === 1 ? "charging" : raw[0] === 2 ? "charged" : raw[0] === 3 ? "low-battery" : null,
    percentRaw: raw[1],
    millivoltsRaw: mv,
    volts: mv / 1e3,
    sdkVolts: Math.fround(mv / 1e3),
    extensions: raw.slice(4)
  };
}
function switches(raw) {
  return {
    raw,
    kickQuiltOn: !!(raw & 1),
    tempOn: !!(raw & 2),
    rrOn: !!(raw & 4),
    lieDownSleepOn: !!(raw & 8),
    unknownBitsRaw: raw & 240
  };
}
function decodeViatomBs1Data(frame, maxFiles = 255) {
  viatomBound(maxFiles, 1, 255);
  const raw = readViatomA5ReadonlyBody(frame, "bbsm-bs1"), command = frame.command, d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  if (command === 255) {
    raw.fill(0);
    throw new ViatomError4("access-required");
  }
  const policy = Object.values(bs1Queries).find((q) => q.command === command);
  if ((policy?.packageTypeOne || [242, 243, 244].includes(command)) && frame.packageTypeRaw !== 1)
    return {
      kind: "response-error",
      command,
      packageTypeRaw: frame.packageTypeRaw,
      raw
    };
  if (policy && raw.length < policy.minimum)
    return { kind: "opaque", command, raw, reason: "short-known-prefix" };
  const file = decodeBs1FileData(command, raw, maxFiles);
  if (file) return file;
  if (command === 241)
    return { kind: "opaque", command, raw, reason: "incomplete-file-list" };
  if (command === 242)
    return { kind: "opaque", command, raw, reason: "short-known-prefix" };
  if (command === 225) return readViatomSdkInfo38(raw);
  if (command === 228) return decodeViatomBs1Battery(raw);
  if (command === 0) {
    const lo = d.getUint16(3, true), hi = d.getUint16(5, true), lamp = raw[10];
    return {
      kind: "config",
      raw,
      lampSwitch: switches(raw[0]),
      beepSwitch: switches(raw[1]),
      remindSwitch: switches(raw[2]),
      tempLowRaw: lo,
      tempHighRaw: hi,
      tempLowCelsius: lo / 10,
      tempHighCelsius: hi / 10,
      sdkTempLowCelsius: Math.fround(lo / 10),
      sdkTempHighCelsius: Math.fround(hi / 10),
      rrLowRaw: raw[7],
      rrHighRaw: raw[8],
      warningSensitiveRaw: raw[9],
      lampWorkTimeRaw: lamp,
      lampWorkTime: lamp === 0 ? { mode: "always-on", minutes: null } : lamp === 255 ? { mode: "off", minutes: null } : { mode: "minutes", minutes: lamp },
      dropTempCelsiusRaw: raw[11],
      extensions: raw.slice(12)
    };
  }
  if (command === 2) {
    const t = d.getInt16(9, true), flags = raw[11];
    return {
      kind: "realtime",
      raw,
      durationSecondsRaw: d.getUint32(0, true),
      sdkDuration: d.getInt32(0, true),
      deviceStatusRaw: raw[4],
      attitudeRaw: raw[5],
      attitudeAlarm: raw[5] === 3,
      leadOffRaw: raw[6],
      leadOff: raw[6] === 1,
      respiratoryRateRaw: raw[7],
      respiratoryRateUnit: "breaths/min",
      breathAlarmRaw: raw[8],
      temperatureRaw: t,
      temperatureCelsius: t / 10,
      sdkTemperatureCelsius: Math.fround(t / 10),
      temperatureFlagsRaw: flags,
      tempAlarmRaw: flags & 3,
      temperatureBit2: !!(flags & 4),
      sdkKickQuiltAlarm: !!(flags & 4),
      unknownTemperatureBitsRaw: flags & 248,
      battery: decodeViatomBs1Battery(raw.subarray(12, 16)),
      startupRaw: d.getUint32(16, true),
      sdkStartup: d.getInt32(16, true),
      validity: "not-established",
      extensions: raw.slice(20)
    };
  }
  return { kind: "opaque", command, raw, reason: "unsupported-command" };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/viatom/bbsm-bs1/native.ts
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

// src/integrations/viatom/bbsm-bs1/access.ts
var viatomBs1Access = Object.freeze({
  profile: "bbsm-bs1-sdk139-plaintext-readonly",
  payloadMode: "explicit-plaintext",
  plaintextAssurance: "caller-selected-not-cryptographically-verified",
  automaticEncryptionDetection: false,
  nativeHandshake: false,
  encryptedSession: Object.freeze({
    status: "requires-session-contract",
    implemented: false,
    reason: "missing-explicit-bootstrap-contract",
    requirements: Object.freeze([
      "exact-bs1-model-branch-and-firmware-contract",
      "caller-controlled-bootstrap-key-token-and-id-policy",
      "ff-package-type-decrypted-type-length-reserved-and-key-validation",
      "per-command-encrypted-error-empty-reply-policy",
      "bounded-provider-ownership-key-erasure-and-close",
      "independent-authorized-known-answer-vectors"
    ])
  }),
  sourceIdentity: "host-selected-link-not-authenticated-device-or-patient",
  unknownConnectionOptions: "rejected-before-io",
  storedContent: "uninterpreted-public-sdk-filecontent"
});
var connectionKeys = /* @__PURE__ */ new Set([
  "profile",
  "source",
  "expectedDeviceId",
  "device",
  "openLink",
  "signal",
  "timeoutMs",
  "closeTimeoutMs",
  "maxPayloadBytes",
  "maxBufferedFrames",
  "maxBufferedBytes",
  "maxFiles"
]);
var isBs1ConnectionKey = (key) => connectionKeys.has(key);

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

// src/integrations/viatom/bbsm-bs1/native.ts
var viatomBs1Gatt = viatomGatt2.oxy2;
var ViatomBs1QueryError = class extends ViatomError9 {
  constructor(response) {
    super(response.data.kind === "response-error" ? "device" : "format");
    this.response = response;
  }
  response;
};
function snapshotBs1(input) {
  if (!input || typeof input !== "object" || Array.isArray(input) || Reflect.ownKeys(input).some((k) => !isBs1ConnectionKey(k)) || input.profile !== "bbsm-bs1-sdk139-plaintext-readonly" || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.openLink !== void 0 && typeof input.openLink !== "function")
    throw new ViatomError9("input");
  viatomBound(input.maxPayloadBytes ?? 8192, 1, 65535);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 1048576, 1, 67108864);
  viatomBound(input.maxFiles ?? 255, 1, 255);
  viatomBound(input.timeoutMs ?? 5e3, 1, 3e5);
  viatomBound(input.closeTimeoutMs ?? 2e3, 1, 3e4);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId })
  };
}
function createViatomBs1(input) {
  const o = snapshotBs1(input), max = o.maxPayloadBytes ?? 8192, capacity = o.maxBufferedFrames ?? 128, budget = o.maxBufferedBytes ?? 1048576, decoder = createViatomBs1Decoder(max), queue = createViatomQueue(
    capacity
  );
  let received = 0, delivered = 0, discarded = 0, queuedBytes = 0, closing;
  const clear = () => {
    discarded += queue.clear();
    queuedBytes = 0;
  };
  const record = (frame) => ({
    kind: "bbsm-bs1-data",
    source: o.source,
    index: received++,
    frame,
    data: decodeViatomBs1Data(frame, o.maxFiles ?? 255),
    clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs },
    clockBasis: "host-receipt"
  });
  function arrayBytes(v) {
    if (ArrayBuffer.isView(v)) return v.byteLength;
    return v && typeof v === "object" ? Object.values(v).reduce((n, x) => n + arrayBytes(x), 0) : 0;
  }
  const session = createViatomCommandSession({
    ...o,
    protocol: viatomBs1Gatt,
    decoder,
    rejectPartialWithoutRequest: false,
    sensitiveCommands: [255],
    encode: (command, seq, body) => {
      if ([242, 243, 244].includes(command))
        return encodeBs1FileCommand(command, body, seq);
      const key = Object.keys(bs1Queries).find((k) => bs1Queries[k].command === command);
      if (!key) throw new ViatomError9("unsupported");
      return encodeViatomBs1Query(key, seq);
    },
    // Source dispatcher correlates by command, not echoed counter. One operation owns the selected link.
    matches: () => true,
    validate: () => {
    },
    initialize: async () => {
    },
    onUnsolicited: (frame) => {
      if (frame.command === 255) {
        frame.raw.fill(0);
        frame.payload.fill(0);
        throw new ViatomError9("access-required");
      }
      const reading = record(frame), charge = frame.raw.byteLength + frame.payload.byteLength + arrayBytes(reading.data) + (reading.data.kind === "info" ? viatomSdkInfoStringBytes(reading.data) : bs1FileStringBytes(reading.data));
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError9("capacity");
      queue.push({ reading, charge });
      queuedBytes += charge;
      return true;
    }
  });
  session.signal.addEventListener("abort", clear, { once: true });
  const take = () => {
    const slot = queue.shift();
    if (!slot) return null;
    queuedBytes -= slot.charge;
    delivered++;
    return slot.reading;
  };
  const query = (key) => session.operation(async () => {
    const p = bs1Queries[key], r = record(await session.exchange(p.command));
    if (r.data.kind !== p.kind) throw new ViatomBs1QueryError(r);
    delivered++;
    return r;
  });
  const transfer = createViatomFileTransfer(session, o.source, "bbsm-bs1", {
    encodeName: bs1FileNameBody,
    displayName: bs1FileDisplayName,
    exchange: async (command, body) => {
      const f = await session.exchange(command, body);
      if (f.packageTypeRaw !== 1 || command === 242 && f.payload.length < 4)
        throw new ViatomBs1QueryError(record(f));
      received++;
      delivered++;
      return f;
    }
  });
  const readFile = async (name, options) => transfer.readFile(snapshotBs1FileName(name), options);
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    getInfo: () => query("info"),
    getBattery: () => query("battery"),
    getConfig: () => query("config"),
    getRtData: () => query("realtime"),
    getFileList: () => query("file-list"),
    readFile,
    async readFileContent(name, options) {
      const download = await readFile(name, options);
      return {
        download,
        data: bs1OwnedFileContent(download.name, download.bytes)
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
      model: "BBSM BS1",
      sdkModelId: 185,
      deviceId: o.expectedDeviceId,
      identity: "selected-link-no-native-identity",
      payloadMode: "explicit-plaintext",
      security: viatomBs1Access,
      mode: "readonly-passive-setup",
      automaticClockSync: false,
      automaticPolling: false,
      maxPayloadBytes: max,
      maxBufferedFrames: capacity,
      maxBufferedBytes: budget,
      maxFiles: o.maxFiles ?? 255,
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

// src/integrations/viatom/bbsm-bs1/device.ts
import { ViatomError as ViatomError10 } from "../viatom-types.js";
function viatomBs1Device(mapping, input) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => !["respiration", "temperature", "events", "profile"].includes(k) || v !== true
  ))
    throw new ViatomError10("input");
  const o = snapshotBs1(input), routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (c) => key === "profile" ? { kind: "bbsm-bs1-profile", profile: c.metadata() } : key === "events" ? c.read() : c.getRtData(),
        select: (r) => {
          if (r.kind === "bbsm-bs1-profile") return r.profile;
          if (key === "events")
            return {
              done: false,
              data: {
                events: [
                  {
                    clock: r.clock,
                    code: {
                      system: "viatom/bbsm-bs1",
                      value: r.frame.command
                    },
                    channel: r.data.kind
                  }
                ]
              },
              raw: [r]
            };
          if (r.data.kind !== "realtime") return;
          return key === "respiration" ? r.data : {
            values: Float64Array.of(r.data.temperatureCelsius),
            unit: "Cel",
            realtime: r.data
          };
        }
      }
    ])
  );
  return pullDevice({
    id: "viatom:bbsm-bs1",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_input, signal) => createViatomBs1({ ...o, signal })
  });
}

// src/integrations/viatom/bbsm-bs1/file-device.ts
import { ViatomError as ViatomError11 } from "../viatom-types.js";
function viatomBs1FileDevice(mapping, input) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => !["events", "profile"].includes(k) || v !== true
  ) || !input || typeof input !== "object" || Array.isArray(input) || Reflect.ownKeys(input).some(
    (k) => typeof k !== "string" || !["maxBytes", "bytes", "fileName", "source", "native"].includes(k)
  ) || (input.native !== void 0 ? !input.native || typeof input.native !== "object" || Array.isArray(input.native) || input.bytes !== void 0 || input.source !== void 0 || input.fileName !== void 0 : !(input.bytes instanceof Uint8Array)))
    throw new ViatomError11("input");
  if (input.native && Reflect.ownKeys(input.native).some(
    (k) => k !== "fileName" && k !== "download" && !isBs1ConnectionKey(k)
  ))
    throw new ViatomError11("input");
  const download = input.native?.download;
  if (download !== void 0 && (!download || typeof download !== "object" || Array.isArray(download) || Reflect.ownKeys(download).some(
    (k) => typeof k !== "string" || !["maxChunks", "timeoutMs", "onChunk"].includes(k)
  )))
    throw new ViatomError11("input");
  const max = viatomBound(input.maxBytes ?? 4194304, 1, 67108864), connectionInput = input.native ? (({ fileName: _, download: __, ...rest }) => rest)(input.native) : null, native = connectionInput ? snapshotBs1(connectionInput) : null, source = native ? native.source : createSource({ ...input.source }), saved = input.bytes ? decodeViatomBs1FileContent(input.fileName, input.bytes, max) : null, name = input.native ? snapshotBs1FileName(input.native.fileName) : null, policy = download ? { ...download } : void 0;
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
        read: async (c) => ({
          source,
          data: c.data,
          acquisition: c.acquisition,
          done: true
        }),
        select: (r) => key === "events" ? {
          done: true,
          data: {
            events: [
              {
                code: {
                  system: "viatom/bbsm-bs1",
                  value: "file-content"
                },
                channel: "uninterpreted-file"
              }
            ]
          },
          raw: [r.data]
        } : {
          model: "BBSM BS1",
          sdkModelId: 185,
          fileName: r.data.fileName,
          byteLength: r.data.content.byteLength,
          layout: r.data.layout,
          clockBasis: r.data.clockBasis,
          integrity: r.data.integrity
        }
      }
    ])
  );
  return pullDevice({
    id: "viatom:bbsm-bs1-file",
    transport: native ? source.transport : "file",
    routes,
    isDone: (r) => r.done,
    connect: async (_setup, signal) => {
      let data = saved, acquisition = null;
      if (native) {
        const c = createViatomBs1({ ...native, signal });
        try {
          await c.ready;
          const result = await c.readFileContent(name, {
            ...policy,
            maxBytes: max,
            signal
          }), metadata = c.metadata(), close = await c.close();
          if (close.forced || !close.linkClosed || metadata.fileReadClosed !== true)
            throw new ViatomError11("transport");
          data = result.data;
          acquisition = { metadata, download: result.download, close };
        } catch (error) {
          await c.close();
          throw error;
        }
      }
      let closed = false;
      return {
        data,
        acquisition,
        get closed() {
          return closed;
        },
        async close() {
          closed = true;
        }
      };
    }
  });
}
export {
  ViatomBs1QueryError,
  ViatomError12 as ViatomError,
  createViatomBs1,
  createViatomBs1Decoder,
  decodeViatomBs1Battery,
  decodeViatomBs1Data,
  decodeViatomBs1FileContent,
  decodeViatomBs1FileList,
  encodeViatomBs1Query,
  viatomBs1Access,
  viatomBs1Device,
  viatomBs1FileDevice,
  viatomBs1Gatt
};
