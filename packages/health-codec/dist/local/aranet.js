// src/integrations/aranet/device.ts
import { pullDevice } from "../api/local.js";
import { healthAction } from "../api/index.js";

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/aranet/client.ts
import { openCommandGattChannels } from "./command-gatt.js";

// src/integrations/aranet/types.ts
var AranetError = class extends Error {
  constructor(code) {
    super(`Aranet ${code}`);
    this.code = code;
    this.name = "AranetError";
  }
  code;
};

// src/integrations/aranet/quantity.ts
var aranetQuantity = (raw, unit, divisor = 1, invalid = false) => ({ raw, value: invalid ? null : raw / divisor, unit, valid: !invalid });
var aranetTemperature = (raw) => aranetQuantity(raw, "degC", 20, (raw & 49152) !== 0);
var aranetPressure = (raw) => aranetQuantity(raw, "hPa", 10, (raw & 32768) !== 0);
var aranetHumidity2 = (raw) => aranetQuantity(raw, "%", 10, (raw & 32768) !== 0);

// src/integrations/aranet/codec.ts
var aranetModels = Object.freeze(["aranet4", "aranet2", "radiation", "radon-plus", "radon-one"]);
var uuid = (n) => `f0cd${n}-95da-4f4b-9ac8-aa55d312af0c`;
var aranetUuids = Object.freeze({ service: "0000fce0-0000-1000-8000-00805f9b34fb", legacyService: uuid("1400"), command: uuid("1402"), current4: uuid("1503"), current4Extended: uuid("3001"), currentOther: uuid("1504"), state: uuid("1401"), totalReadings: uuid("2001"), interval: uuid("2002"), historyV1: uuid("2003"), age: uuid("2004"), historyV2: uuid("2005"), informationService: "0000180a-0000-1000-8000-00805f9b34fb" });
function aranetProfile(model, service = "current", format = "extended", notificationHistory = false) {
  if (!aranetModels.includes(model) || !["current", "legacy"].includes(service) || !["extended", "basic"].includes(format) || model !== "aranet4" && (service === "legacy" || format === "basic")) throw new AranetError("input");
  if (typeof notificationHistory !== "boolean" || notificationHistory && !["aranet4", "aranet2"].includes(model)) throw new AranetError("input");
  return Object.freeze({ model, service: service === "current" ? aranetUuids.service : aranetUuids.legacyService, currentCharacteristic: model === "aranet4" ? format === "basic" ? aranetUuids.current4 : aranetUuids.current4Extended : aranetUuids.currentOther, identity: "host-selected-model", historyProtocol: "v2", notificationHistoryEnabled: notificationHistory, rawWaveforms: false });
}
var average = (v, o) => {
  const raw = v.getUint32(o + 4, true), progress = raw >= 4278190080;
  return { timeSeconds: v.getUint32(o, true), raw, valueBqM3: progress ? null : raw, progress: progress ? raw & 16777215 : null };
};
function decodeAranetCurrent(model, input, format = "extended") {
  aranetProfile(model, "current", format);
  const length = model === "aranet4" ? format === "basic" ? 9 : 13 : model === "aranet2" ? 12 : model === "radiation" ? 28 : 47;
  if (!(input instanceof Uint8Array) || input.byteLength !== length) throw new AranetError("format");
  const raw = input.slice(), v = new DataView(raw.buffer), u = (o) => v.getUint16(o, true), temp = (o) => aranetTemperature(u(o)), pressure = (o) => aranetPressure(u(o)), humidity = (o) => aranetHumidity2(u(o));
  if (model === "aranet4") return { model, raw, batteryPercent: v.getUint8(7), co2: aranetQuantity(u(0), "ppm", 1, (u(0) & 32768) !== 0), temperature: temp(2), pressure: pressure(4), humidity: aranetQuantity(v.getUint8(6), "%"), statusCode: v.getUint8(8), ...format === "extended" ? { intervalSeconds: u(9), ageSeconds: u(11) } : {} };
  if (u(0) !== (model === "aranet2" ? 2 : model === "radiation" ? 4 : 3)) throw new AranetError("format");
  const base = { model, raw, intervalSeconds: u(2), ageSeconds: u(4), batteryPercent: v.getUint8(6) };
  if (model === "aranet2") {
    const statusBits = v.getUint8(11);
    return { ...base, temperature: temp(7), humidity: humidity(9), statusBits, temperatureStatus: statusBits >> 2 & 3, humidityStatus: statusBits & 3 };
  }
  if (model === "radiation") return { ...base, doseRateNSvPerHour: v.getUint32(7, true), doseTotalNSv: v.getBigUint64(11, true), accumulationSeconds: v.getBigUint64(19, true), statusBits: v.getUint8(27) };
  const radon = v.getUint32(13, true);
  return { ...base, radon: aranetQuantity(radon, "Bq/m3", 1, radon >= 7936), pressure: pressure(9), statusCode: v.getUint8(17), averages: { hours24: average(v, 18), days7: average(v, 26), days30: average(v, 34) }, ...model === "radon-plus" ? { temperature: temp(7), humidity: humidity(11) } : {} };
}

// src/integrations/aranet/history.ts
var definitions = { temperature: { code: 1, width: 2 }, humidity: { code: 2, width: 1 }, pressure: { code: 3, width: 2 }, co2: { code: 4, width: 2 }, humidity2: { code: 5, width: 2 }, doseRate: { code: 8, width: 3 }, doseTotal: { code: 9, width: 8 }, radon: { code: 10, width: 4 } };
var aranetHistoryParameters = Object.freeze(Object.fromEntries(Object.entries(definitions).map(([k, v]) => [k, Object.freeze({ ...v })])));
function aranetHistoryParameter(model, parameter) {
  const allowed = { aranet4: ["temperature", "humidity", "pressure", "co2"], aranet2: ["temperature", "humidity2"], radiation: ["doseRate", "doseTotal"], "radon-plus": ["temperature", "humidity2", "pressure", "radon"], "radon-one": ["pressure", "radon"] };
  if (!Object.hasOwn(allowed, model) || !allowed[model].includes(parameter)) throw new AranetError("input");
}
var integer = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new AranetError("input");
  return n;
};
function aranetHistoryCommand(parameter, startIndex = 1) {
  if (!Object.hasOwn(definitions, parameter)) throw new AranetError("input");
  integer(startIndex, 1, 65535);
  const b = Uint8Array.of(97, definitions[parameter].code, startIndex & 255, startIndex >> 8);
  return b;
}
function decodeAranetHistory(parameter, input) {
  if (!Object.hasOwn(definitions, parameter)) throw new AranetError("input");
  if (!(input instanceof Uint8Array) || input.byteLength < 10 || input.byteLength > 512) throw new AranetError("format");
  const raw = input.slice(), v = new DataView(raw.buffer), d = definitions[parameter], header = { parameterCode: v.getUint8(0), intervalSeconds: v.getUint16(1, true), totalReadings: v.getUint16(3, true), ageSeconds: v.getUint16(5, true), startIndex: v.getUint16(7, true), count: v.getUint8(9) }, used = 10 + header.count * d.width;
  if (header.parameterCode !== d.code || used > raw.length || header.count > 0 && (header.startIndex < 1 || header.startIndex + header.count - 1 > header.totalReadings)) throw new AranetError("format");
  const values = [];
  for (let i = 0, o = 10; i < header.count; i++, o += d.width) {
    let value;
    if (parameter === "doseTotal") {
      const word = v.getBigUint64(o, true), valid = (word & 0x8000000000000000n) === 0n;
      value = { raw: word, value: valid ? word : null, valid, unit: "nSv" };
    } else {
      const word = d.width === 1 ? v.getUint8(o) : d.width === 4 ? v.getUint32(o, true) : v.getUint16(o, true);
      value = parameter === "temperature" ? aranetTemperature(word) : parameter === "pressure" ? aranetPressure(word) : parameter === "humidity2" ? aranetHumidity2(word) : parameter === "humidity" ? aranetQuantity(word, "%") : parameter === "co2" ? aranetQuantity(word, "ppm", 1, (word & 32768) !== 0) : parameter === "doseRate" ? { raw: word, value: word & 32768 ? null : word * 10, unit: "nSv/h", valid: !(word & 32768) } : aranetQuantity(word, "Bq/m3", 1, word >= 7936);
    }
    values.push(value);
  }
  return { protocol: "v2", parameter, header, values, raw, trailingBytes: raw.subarray(used) };
}
async function* streamAranetHistory(session, parameter, input = {}) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input))) throw new AranetError("input");
  const fields = {}, allowed = ["startIndex", "endIndex", "maxRecords", "maxPages", "maxBytes", "maxEmptyPages", "idlePollMs", "timeoutMs", "signal"];
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== "string" || !allowed.includes(key) || !d.enumerable || !("value" in d)) throw new AranetError("input");
    fields[key] = d.value;
  }
  const o = fields;
  const start = integer(o.startIndex ?? 1, 1, 65535), end = o.endIndex === void 0 ? void 0 : integer(o.endIndex, start, 65535), maxRecords = integer(o.maxRecords ?? 4096, 1, 65535), maxPages = integer(o.maxPages ?? 256, 1, 1e4), maxBytes = integer(o.maxBytes ?? 1048576, 10, 67108864), maxEmpty = integer(o.maxEmptyPages ?? 20, 0, 100), idle = integer(o.idlePollMs ?? 100, 10, 1e3), timeout = integer(o.timeoutMs ?? 15e3, 1, 12e4);
  if (o.signal !== void 0 && !(o.signal instanceof AbortSignal) || end !== void 0 && end - start + 1 > maxRecords) throw new AranetError("input");
  aranetHistoryParameter(session.model, parameter);
  session.check();
  if (o.signal?.aborted) throw new AranetError("aborted");
  session.acquire();
  let failed = false, pages = 0, bytes = 0, empty = 0, expected = start, total, interval, lastAge, target = end;
  const began = performance.now();
  const abort = () => {
    failed = true;
    void session.close();
  }, check = () => {
    if (o.signal?.aborted || session.signal.aborted) throw new AranetError("aborted");
    session.check();
    if (performance.now() - began > timeout) throw new AranetError("deadline");
  };
  o.signal?.addEventListener("abort", abort, { once: true });
  const pending = (promise) => new Promise((resolve, reject) => {
    let settled = false;
    const finish = (e, v) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      session.signal.removeEventListener("abort", cancel);
      e ? reject(e) : resolve(v);
    }, cancel = () => finish(new AranetError("aborted")), timer = setTimeout(() => finish(new AranetError("deadline")), Math.max(0, timeout - (performance.now() - began)));
    session.signal.addEventListener("abort", cancel, { once: true });
    promise.then((v) => finish(void 0, v), (e) => finish(e instanceof AranetError ? e : new AranetError("transport")));
    if (session.signal.aborted) cancel();
  });
  const pause = () => new Promise((resolve, reject) => {
    const finish = (error) => {
      clearTimeout(timer);
      session.signal.removeEventListener("abort", cancel);
      error ? reject(error) : resolve();
    }, cancel = () => finish(new AranetError("aborted")), timer = setTimeout(() => finish(), idle);
    session.signal.addEventListener("abort", cancel, { once: true });
    if (session.signal.aborted) cancel();
  });
  try {
    for (; ; ) {
      check();
      if (++pages > maxPages) throw new AranetError("capacity");
      await pending(session.write(aranetHistoryCommand(parameter, expected)));
      check();
      const raw = await pending(session.read());
      check();
      bytes += raw.byteLength;
      if (bytes > maxBytes) throw new AranetError("capacity");
      if (raw.length < 10 || raw.length > 512) throw new AranetError("format");
      if (raw[0] !== definitions[parameter].code) {
        if (++empty > maxEmpty) throw new AranetError("capacity");
        await pending(pause());
        continue;
      }
      const frame = decodeAranetHistory(parameter, raw), h = frame.header;
      if (h.count === 0 && h.totalReadings !== 0) {
        if (++empty > maxEmpty) throw new AranetError("capacity");
        await pending(pause());
        continue;
      }
      if (total === void 0) {
        total = h.totalReadings;
        interval = h.intervalSeconds;
        target = Math.min(end ?? total, total);
        if (total > 0 && (start > total || target - start + 1 > maxRecords)) throw new AranetError("capacity");
      } else if (h.totalReadings !== total || h.intervalSeconds !== interval || lastAge !== void 0 && h.ageSeconds < lastAge) throw new AranetError("snapshot");
      lastAge = h.ageSeconds;
      empty = 0;
      if (h.count > 0 && h.startIndex !== expected) throw new AranetError("snapshot");
      const count = total === 0 ? 0 : Math.min(h.count, target - expected + 1);
      if (count < 0) throw new AranetError("format");
      const done = total === 0 || expected + count - 1 >= target, receivedTimeMs = session.clock();
      if (!Number.isFinite(receivedTimeMs)) throw new AranetError("input");
      yield { source: session.source, receivedTimeMs, parameter, values: frame.values.slice(0, count), startIndex: expected, count, done, frame };
      expected += count;
      if (done) return;
    }
  } catch (e) {
    failed = true;
    void session.close();
    throw e instanceof AranetError ? e : new AranetError("transport");
  } finally {
    o.signal?.removeEventListener("abort", abort);
    session.release();
    if (failed) void session.close();
  }
}

// src/integrations/aranet/notification-history.ts
var validParameter = (p) => ["temperature", "humidity", "humidity2", "pressure", "co2"].includes(p);
var integer2 = (v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new AranetError("input");
  return v;
};
function aranetNotificationCommand(parameter, startIndex, endIndex) {
  if (!validParameter(parameter)) throw new AranetError("input");
  integer2(startIndex, 1, 65535);
  integer2(endIndex, startIndex, 65535);
  return Uint8Array.of(130, aranetHistoryParameters[parameter].code, 0, 0, startIndex & 255, startIndex >> 8, endIndex & 255, endIndex >> 8);
}
function decodeAranetNotification(parameter, input) {
  if (!validParameter(parameter)) throw new AranetError("input");
  if (!(input instanceof Uint8Array) || input.length < 4 || input.length > 512) throw new AranetError("format");
  const raw = input.slice(), v = new DataView(raw.buffer), header = { parameterCode: raw[0], startIndex: v.getUint16(1, true), count: raw[3] }, width = parameter === "humidity" ? 1 : 2, used = 4 + header.count * width;
  if (header.parameterCode !== aranetHistoryParameters[parameter].code || used > raw.length || header.count > 0 && (header.startIndex < 1 || header.startIndex + header.count - 1 > 65535)) throw new AranetError("format");
  const values = [];
  for (let i = 0, o = 4; i < header.count; i++, o += width) {
    const word = width === 1 ? raw[o] : v.getUint16(o, true), q = parameter === "temperature" ? aranetTemperature(word) : parameter === "pressure" ? aranetPressure(word) : parameter === "humidity2" ? aranetHumidity2(word) : parameter === "co2" ? aranetQuantity(word, "ppm", 1, !!(word & 32768)) : aranetQuantity(word, "%");
    values.push(q);
  }
  return { protocol: "v1", parameter, header, values, raw, trailingBytes: raw.subarray(used) };
}
async function* streamAranetNotifications(s, parameter, input = {}) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input))) throw new AranetError("input");
  const fields = {}, allowed = ["startIndex", "endIndex", "maxRecords", "maxPackets", "maxBytes", "windowRecords", "maxBufferedPackets", "maxBufferedBytes", "timeoutMs", "signal"];
  for (const k of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, k);
    if (typeof k !== "string" || !allowed.includes(k) || !d.enumerable || !("value" in d)) throw new AranetError("input");
    fields[k] = d.value;
  }
  const o = fields;
  const start = integer2(o.startIndex ?? 1, 1, 65535), end = o.endIndex === void 0 ? void 0 : integer2(o.endIndex, start, 65535), maxRecords = integer2(o.maxRecords ?? 4096, 1, 65535), maxPackets = integer2(o.maxPackets ?? 4096, 1, 65535), maxBytes = integer2(o.maxBytes ?? 1048576, 4, 67108864), window = integer2(o.windowRecords ?? 16, 1, 64), bufferPackets = integer2(o.maxBufferedPackets ?? 32, 1, 256), bufferBytes = integer2(o.maxBufferedBytes ?? 8192, 4, 131072), timeout = integer2(o.timeoutMs ?? 15e3, 1, 12e4);
  if (o.signal !== void 0 && !(o.signal instanceof AbortSignal) || end !== void 0 && end - start + 1 > maxRecords || !validParameter(parameter)) throw new AranetError("input");
  aranetHistoryParameter(s.model, parameter);
  s.check();
  if (!s.enabled) throw new AranetError("unsupported");
  if (o.signal?.aborted) throw new AranetError("aborted");
  s.acquire();
  const began = performance.now();
  let expected = start, packets = 0, bytes = 0, total, interval, lastAge, failed = false, subscribed = false, callbackError, rejectWait;
  const abort = () => {
    rejectWait?.(new AranetError("aborted"));
    void s.close();
  }, check = () => {
    if (o.signal?.aborted || s.signal.aborted) throw new AranetError("aborted");
    s.check();
    if (performance.now() - began > timeout) throw new AranetError("deadline");
  };
  o.signal?.addEventListener("abort", abort, { once: true });
  const pending = (p) => new Promise((resolve, reject) => {
    let done = false;
    const finish = (e, v) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      s.signal.removeEventListener("abort", cancel);
      if (rejectWait === cancelWith) rejectWait = void 0;
      e ? reject(e) : resolve(v);
    }, cancelWith = (e) => finish(e), cancel = () => finish(new AranetError("aborted")), timer = setTimeout(() => finish(new AranetError("deadline")), Math.max(0, timeout - (performance.now() - began)));
    rejectWait = cancelWith;
    s.signal.addEventListener("abort", cancel, { once: true });
    p.then((v) => finish(void 0, v), (e) => finish(e instanceof AranetError ? e : new AranetError("transport")));
    if (s.signal.aborted) cancel();
  });
  try {
    for (; ; ) {
      check();
      const metadata = await pending(s.metadata());
      check();
      bytes += metadata.raw.totalReadings.length + metadata.raw.interval.length + metadata.raw.age.length;
      if (bytes > maxBytes) throw new AranetError("capacity");
      if (total === void 0) {
        total = metadata.totalReadings;
        interval = metadata.intervalSeconds;
        if (total > 0 && (start > total || Math.min(end ?? total, total) - start + 1 > maxRecords)) throw new AranetError("capacity");
      } else if (metadata.totalReadings !== total || metadata.intervalSeconds !== interval || lastAge !== void 0 && metadata.ageSeconds < lastAge) throw new AranetError("snapshot");
      lastAge = metadata.ageSeconds;
      const target = Math.min(end ?? total, total), windowEnd = Math.min(target, expected + window - 1), frames = [], values = [];
      if (total === 0) {
        const receivedTimeMs2 = s.clock();
        if (!Number.isFinite(receivedTimeMs2)) throw new AranetError("input");
        yield { protocol: "v1", source: s.source, receivedTimeMs: receivedTimeMs2, parameter, startIndex: expected, count: 0, done: true, values, frames, metadata };
        return;
      }
      const queue = [];
      let queuedBytes = 0, queueError, wake;
      const receive = (raw) => {
        try {
          if (!(raw instanceof Uint8Array) || raw.length < 4 || raw.length > 512) throw new AranetError("format");
          if (++packets > maxPackets || (bytes += raw.length) > maxBytes || queue.length >= bufferPackets || queuedBytes + raw.length > bufferBytes) throw new AranetError("capacity");
          queue.push(raw.slice());
          queuedBytes += raw.length;
        } catch (e) {
          queueError = e instanceof AranetError ? e : new AranetError("format");
          callbackError = queueError;
          void s.close();
        }
        wake?.();
      };
      await pending(s.write(aranetNotificationCommand(parameter, expected, windowEnd)));
      check();
      subscribed = true;
      await pending(s.subscribe(receive));
      check();
      let next = expected;
      while (next <= windowEnd) {
        check();
        if (queueError) throw queueError;
        if (!queue.length) {
          await pending(new Promise((resolve) => {
            wake = resolve;
          }));
          wake = void 0;
          continue;
        }
        const raw = queue.shift();
        queuedBytes -= raw.length;
        const frame = decodeAranetNotification(parameter, raw);
        if (!frame.header.count || frame.header.startIndex !== next || next + frame.header.count - 1 > windowEnd) throw new AranetError("snapshot");
        frames.push(frame);
        values.push(...frame.values);
        next += frame.header.count;
      }
      await pending(s.unsubscribe());
      subscribed = false;
      check();
      if (queueError) throw queueError;
      for (const raw of queue) {
        const frame = decodeAranetNotification(parameter, raw);
        if (frame.header.count) throw new AranetError("snapshot");
        frames.push(frame);
      }
      queue.length = 0;
      const receivedTimeMs = s.clock();
      if (!Number.isFinite(receivedTimeMs)) throw new AranetError("input");
      const done = windowEnd >= target;
      yield { protocol: "v1", source: s.source, receivedTimeMs, parameter, startIndex: expected, count: values.length, done, values, frames, metadata };
      expected = windowEnd + 1;
      if (done) return;
    }
  } catch (e) {
    failed = true;
    void s.close();
    throw callbackError ?? (e instanceof AranetError ? e : new AranetError("transport"));
  } finally {
    o.signal?.removeEventListener("abort", abort);
    if (subscribed) {
      failed = true;
      void s.close();
    }
    s.release();
    if (failed) void s.close();
  }
}

// src/integrations/aranet/settings.ts
var tags = { aranet4: 241, aranet2: 242, radiation: 244, "radon-plus": 243, "radon-one": 243 };
function decodeAranetState(model, input) {
  if (!Object.hasOwn(tags, model)) throw new AranetError("input");
  if (!(input instanceof Uint8Array) || input.length < 4 || input.length > 512 || input[0] !== tags[model]) throw new AranetError("format");
  const raw = input.slice(), c = raw[1], o = raw[2], radon = model === "radon-plus" || model === "radon-one";
  return { model, raw, nativeFlags: c, nativeOptions: o, bluetoothRange: o & 2 ? "extended" : "normal", smartHomeEnabled: !!(o & 128), loraEnabled: !!(c & 16), buzzer: model === "aranet2" ? "unavailable" : !(c & 1) ? "off" : radon ? "on" : c & 2 ? "each" : "once", temperatureDisplayUnit: model === "radiation" ? null : c & 32 ? "degC" : "degF", calibrationState: model !== "aranet4" ? null : c & 8 ? c & 4 ? "error" : "end-request" : c & 4 ? "in-progress" : "inactive", calibrationProgress: model === "aranet4" ? raw[3] : null, automaticCalibration: model === "aranet4" ? !!(c & 128) : null, warningPreset: model === "aranet2" ? raw[3] === 1 ? "ISO" : "custom" : null, pulseBeep: model === "radiation" ? !!(c & 32) : null, radiationDisplayUnit: model === "radiation" ? c & 128 ? "Sv" : "rem" : null, radonDisplayUnit: radon ? c & 128 ? "Bq/m3" : "pCi/L" : null };
}
function aranetSettingCommand(setting, value) {
  if (setting === "bluetoothRange" && (value === "normal" || value === "extended")) return Uint8Array.of(146, value === "extended" ? 1 : 0);
  if (setting === "smartHomeEnabled" && typeof value === "boolean") return Uint8Array.of(145, value ? 1 : 0);
  if (setting === "measurementInterval" && typeof value === "number" && [1, 2, 5, 10].includes(value)) return Uint8Array.of(144, value);
  throw new AranetError("input");
}

// src/integrations/aranet/client.ts
var integer3 = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new AranetError("input");
  return n;
};
var optionKeys = /* @__PURE__ */ new Set(["model", "targetUserId", "connectionId", "device", "bluetooth", "smartHomeEnabled", "service", "aranet4Format", "notificationHistory", "signal", "clock", "operationTimeoutMs", "minReadIntervalMs"]);
function aranetOptions(input) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input))) throw new AranetError("input");
  const out = {};
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== "string" || !optionKeys.has(key) || !d.enumerable || !("value" in d)) throw new AranetError("input");
    out[key] = d.value;
  }
  const o = out;
  aranetProfile(o.model, o.service, o.aranet4Format, o.notificationHistory);
  integer3(o.operationTimeoutMs ?? 1e4, 1, 6e4);
  integer3(o.minReadIntervalMs ?? 1e3, 0, 36e5);
  if (o.smartHomeEnabled !== void 0 && typeof o.smartHomeEnabled !== "boolean" || o.clock !== void 0 && typeof o.clock !== "function") throw new AranetError("input");
  if (o.signal !== void 0 && !(o.signal instanceof AbortSignal)) throw new AranetError("input");
  createSource({ targetUserId: o.targetUserId, connectionId: o.connectionId, deviceId: "pending", transport: "bluetooth" });
  return o;
}
async function connectAranet(input) {
  const o = aranetOptions(input), profile = aranetProfile(o.model, o.service, o.aranet4Format, o.notificationHistory);
  if (o.smartHomeEnabled !== true) throw new AranetError("input");
  const life = new AbortController(), timeout = o.operationTimeoutMs ?? 1e4, spacing = o.minReadIntervalMs ?? 1e3, clock = o.clock ?? Date.now;
  let closed = false, busy = false, sequence = 0, lastReadAt, link, closing;
  const cancels = /* @__PURE__ */ new Set();
  const check = () => {
    if (closed || life.signal.aborted) throw new AranetError(o.signal?.aborted ? "aborted" : "closed");
  };
  const bounded = (promise) => new Promise((resolve, reject) => {
    let done = false;
    const finish = (e, v) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cancels.delete(cancel);
      e ? reject(e) : resolve(v);
    }, cancel = (e) => finish(e), timer = setTimeout(() => {
      finish(new AranetError("deadline"));
      void close();
    }, timeout);
    cancels.add(cancel);
    promise.then((v) => finish(void 0, v), (e) => finish(e instanceof AranetError ? e : new AranetError("transport")));
    if (closed) cancel(new AranetError("closed"));
  });
  const abort = () => {
    void close();
  };
  function close() {
    if (closing) return closing;
    closed = true;
    o.signal?.removeEventListener("abort", abort);
    for (const cancel of [...cancels]) cancel(new AranetError(o.signal?.aborted ? "aborted" : "closed"));
    life.abort();
    closing = Promise.resolve().then(async () => {
      if (!link) return { forced: false };
      let timer;
      try {
        return await Promise.race([link.close(), new Promise((resolve) => {
          timer = setTimeout(() => resolve({ forced: true }), Math.min(timeout, 2e3));
        })]);
      } catch {
        return { forced: true };
      } finally {
        clearTimeout(timer);
      }
    });
    return closing;
  }
  async function operation(run) {
    check();
    if (busy) throw new AranetError("busy");
    busy = true;
    try {
      const result = await run();
      check();
      return result;
    } catch (e) {
      void close();
      throw e instanceof AranetError ? e : new AranetError("transport");
    } finally {
      busy = false;
    }
  }
  o.signal?.addEventListener("abort", abort, { once: true });
  try {
    if (o.signal?.aborted) throw new AranetError("aborted");
    const bluetooth = o.bluetooth ?? (typeof navigator === "undefined" ? void 0 : navigator.bluetooth);
    if (!o.device && (!bluetooth || !o.bluetooth && !globalThis.isSecureContext)) throw new AranetError("input");
    const device = o.device ?? await bounded(bluetooth.requestDevice({ filters: [{ namePrefix: o.model === "aranet4" ? "Aranet4" : o.model === "aranet2" ? "Aranet2" : o.model === "radiation" ? "Aranet\u2622" : "AranetRn" }], optionalServices: [profile.service, aranetUuids.informationService] }));
    check();
    link = openCommandGattChannels({ device, expectedDeviceId: device.id, Error: AranetError, channels: [{ id: "current", notify: false, writeWithResponse: true, protocol: { service: profile.service, command: aranetUuids.command, response: profile.currentCharacteristic, maxWriteBytes: 8, maxNotifyBytes: 512 } }, ...o.notificationHistory ? [{ id: "history-v1", notify: true, writeWithResponse: true, protocol: { service: profile.service, command: aranetUuids.command, response: aranetUuids.historyV1, maxWriteBytes: 8, maxNotifyBytes: 512 } }] : []] }, life.signal, () => {
      void close();
    });
    await bounded(link.ready);
    check();
    const source = createSource({ targetUserId: o.targetUserId, connectionId: o.connectionId, deviceId: device.id, transport: o.bluetooth?.transport ?? device.transport ?? "web-bluetooth" });
    const readWord = async (characteristic) => {
      const raw = await bounded(link.read(profile.service, characteristic, { maxBytes: 2 }));
      check();
      if (raw.length !== 2) throw new AranetError("format");
      return { value: new DataView(raw.buffer, raw.byteOffset, 2).getUint16(0, true), raw };
    };
    const readInterval = async () => {
      const r = await readWord(aranetUuids.interval);
      return { seconds: r.value, raw: r.raw };
    };
    const readState = async () => {
      const raw = await bounded(link.read(profile.service, aranetUuids.state, { maxBytes: 512 }));
      check();
      return decodeAranetState(o.model, raw);
    };
    const metadata = async () => {
      const count = await readWord(aranetUuids.totalReadings), interval = await readWord(aranetUuids.interval), age = await readWord(aranetUuids.age);
      return { totalReadings: count.value, intervalSeconds: interval.value, ageSeconds: age.value, raw: { totalReadings: count.raw, interval: interval.raw, age: age.raw } };
    };
    return Object.freeze({
      get closed() {
        return closed;
      },
      ready: Promise.resolve(),
      profile,
      source,
      current: () => operation(async () => {
        if (lastReadAt !== void 0) {
          const remaining = spacing - (performance.now() - lastReadAt);
          if (remaining > 0) await new Promise((resolve, reject) => {
            const fail = () => {
              clearTimeout(timer);
              life.signal.removeEventListener("abort", fail);
              reject(new AranetError("closed"));
            }, timer = setTimeout(() => {
              life.signal.removeEventListener("abort", fail);
              resolve();
            }, remaining);
            life.signal.addEventListener("abort", fail, { once: true });
            if (life.signal.aborted) fail();
          });
        }
        check();
        const raw = await bounded(link.read(profile.service, profile.currentCharacteristic, { maxBytes: 47 }));
        check();
        lastReadAt = performance.now();
        const receivedTimeMs = clock();
        if (!Number.isFinite(receivedTimeMs)) throw new AranetError("input");
        return { source, receivedTimeMs, sequence: sequence++, current: decodeAranetCurrent(o.model, raw, o.aranet4Format) };
      }),
      information: (field) => {
        const fields = { model: "2a24", serial: "2a25", firmware: "2a26", hardware: "2a27", manufacturer: "2a29" };
        if (!Object.hasOwn(fields, field)) return Promise.reject(new AranetError("input"));
        return operation(async () => {
          const raw = await bounded(link.read(aranetUuids.informationService, `0000${fields[field]}-0000-1000-8000-00805f9b34fb`, { maxBytes: 256 }));
          let value;
          try {
            value = new TextDecoder("utf-8", { fatal: true }).decode(raw);
          } catch {
            throw new AranetError("format");
          }
          return { field, value, raw };
        });
      },
      history: (parameter, input2 = {}) => streamAranetHistory({ model: o.model, source, signal: life.signal, clock, check, acquire() {
        check();
        if (busy) throw new AranetError("busy");
        busy = true;
      }, release() {
        busy = false;
      }, write: (command) => bounded(link.write(command)), read: () => bounded(link.read(profile.service, aranetUuids.historyV2, { maxBytes: 512 })), close }, parameter, input2),
      logMetadata: () => operation(metadata),
      settings: () => operation(async () => ({ state: await readState(), interval: await readInterval() })),
      setBluetoothRange: (value) => {
        const command = aranetSettingCommand("bluetoothRange", value);
        return operation(async () => {
          const previous = await readState();
          await bounded(link.write(command));
          const observed = await readState();
          return { setting: "bluetoothRange", requested: value, command, previous, observed, verified: observed.bluetoothRange === value };
        });
      },
      setSmartHomeIntegration: (enabled) => {
        const command = aranetSettingCommand("smartHomeEnabled", enabled);
        return operation(async () => {
          const previous = await readState();
          await bounded(link.write(command));
          const observed = await readState();
          return { setting: "smartHomeEnabled", requested: enabled, command, previous, observed, verified: observed.smartHomeEnabled === enabled };
        });
      },
      ...["aranet4", "aranet2"].includes(o.model) ? {
        notificationHistory: (parameter, input2 = {}) => streamAranetNotifications({ model: o.model, source, signal: life.signal, enabled: o.notificationHistory === true, clock, check, acquire() {
          check();
          if (busy) throw new AranetError("busy");
          busy = true;
        }, release() {
          busy = false;
        }, metadata, write: (command) => bounded(link.write(command)), subscribe: (receive) => bounded(link.subscribe(receive)), unsubscribe: () => bounded(link.unsubscribe()), close }, parameter, input2),
        setMeasurementInterval: (minutes) => {
          const command = aranetSettingCommand("measurementInterval", minutes);
          return operation(async () => {
            await readState();
            const previous = await readInterval();
            await bounded(link.write(command));
            const observed = await readInterval();
            return { setting: "measurementInterval", requestedMinutes: minutes, command, previous, observed, verified: observed.seconds === minutes * 60 };
          });
        }
      } : {},
      close
    });
  } catch (e) {
    const closeResult = await close(), error = e instanceof AranetError ? e : new AranetError("transport");
    Object.defineProperty(error, "closeResult", { value: closeResult });
    throw error;
  }
}

// src/integrations/aranet/device.ts
function aranetDevice(model, input) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input))) throw new AranetError("input");
  const fields = {};
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== "string" || key === "model" || key === "signal" || !d.enumerable || !("value" in d)) throw new AranetError("input");
    fields[key] = d.value;
  }
  const options = aranetOptions({ ...fields, model });
  const routes = { profile: { readerKey: "profile", read: async (c) => c.profile, select: (r) => r } };
  if (["aranet4", "aranet2", "radon-plus"].includes(model)) routes.temperature = { read: (c) => c.current(), select: (r) => "temperature" in r.current ? r.current.temperature : void 0 };
  if (["aranet4", "radon-plus", "radon-one"].includes(model)) routes.pressure = { read: (c) => c.current(), select: (r) => "pressure" in r.current ? r.current.pressure : void 0 };
  const base = pullDevice({ id: `aranet-${model}`, transport: "bluetooth", routes, connect: (setup, signal) => connectAranet({ ...options, ...setup, model, signal }) });
  return Object.freeze({ ...base, async setup(input2, context) {
    if (!input2 || typeof input2 !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input2))) throw new AranetError("input");
    const setup = {};
    for (const key of Reflect.ownKeys(input2)) {
      const d = Object.getOwnPropertyDescriptor(input2, key);
      if (typeof key !== "string" || !["device", "bluetooth", "smartHomeEnabled"].includes(key) || !d.enumerable || !("value" in d)) throw new AranetError("input");
      setup[key] = d.value;
    }
    if (options.device && setup.device && options.device !== setup.device || options.bluetooth && setup.bluetooth && options.bluetooth !== setup.bluetooth) throw new AranetError("ownership");
    const selected = { ...options, ...setup };
    if (selected.smartHomeEnabled !== void 0 && typeof selected.smartHomeEnabled !== "boolean") throw new AranetError("input");
    if (selected.smartHomeEnabled !== true) return healthAction({ kind: "bluetooth", description: "Enable Bluetooth and Smart Home Integration in Aranet Home;pair with the displayed PIN if requested,then confirm smartHomeEnabled:true. Select the exact model and firmware service. This is ambient environmental data." });
    return base.setup(setup, context);
  } });
}

// src/integrations/aranet/advertisement.ts
function decodeAranetAdvertisement(model, input) {
  if (!aranetModels.includes(model) || !input || input.manufacturerId !== 1794) throw new AranetError("input");
  const data = input.data, offset = model === "aranet4" ? 0 : 1;
  if (!(data instanceof Uint8Array) || data.length < offset + 5 || data.length > 64) throw new AranetError("format");
  const raw = data.slice(), v = new DataView(raw.buffer), u = (o) => v.getUint16(o, true);
  if (offset && raw[0] !== (model === "aranet2" ? 1 : model === "radiation" ? 2 : 3)) throw new AranetError("format");
  const flags = raw[offset], smartHomeEnabled = (flags & 32) !== 0, base = { model, manufacturerId: 1794, raw, flags: { raw: flags, disconnected: !!(flags & 1), calibrationState: flags >> 2 & 3, dfuActive: !!(flags & 16), smartHomeEnabled }, firmwareBytes: raw.slice(offset + 1, offset + 5) };
  if (!smartHomeEnabled) return { ...base, values: null };
  if (raw.length !== (model === "aranet4" ? 22 : 24)) throw new AranetError("format");
  const common = { batteryPercent: raw[model === "aranet4" ? 15 : 17], intervalSeconds: u(model === "aranet4" ? 17 : 19), ageSeconds: u(model === "aranet4" ? 19 : 21), counter: raw[model === "aranet4" ? 21 : 23] };
  let values;
  if (model === "aranet4") values = { ...common, co2: aranetQuantity(u(8), "ppm", 1, !!(u(8) & 32768)), temperature: aranetTemperature(u(10)), pressure: aranetPressure(u(12)), humidity: aranetQuantity(raw[14], "%"), statusCode: raw[16] };
  else if (model === "aranet2") {
    const statusBits = raw[18];
    values = { ...common, temperature: aranetTemperature(u(10)), humidity: aranetHumidity2(u(14)), statusBits, humidityStatus: statusBits & 3, temperatureStatus: statusBits >> 2 & 3 };
  } else if (model === "radiation") values = { ...common, doseTotalNSv: v.getUint32(6, true), accumulationSeconds: v.getUint32(10, true), doseRateNSvPerHour: u(14) };
  else values = { ...common, radon: aranetQuantity(u(8), "Bq/m3", 1, u(8) >= 7936), pressure: aranetPressure(u(12)), statusCode: raw[18], ...model === "radon-plus" ? { temperature: aranetTemperature(u(10)), humidity: aranetHumidity2(u(14)) } : {} };
  return { ...base, values };
}
export {
  AranetError,
  aranetDevice,
  aranetHistoryCommand,
  aranetHistoryParameters,
  aranetModels,
  aranetNotificationCommand,
  aranetProfile,
  aranetSettingCommand,
  aranetUuids,
  connectAranet,
  decodeAranetAdvertisement,
  decodeAranetCurrent,
  decodeAranetHistory,
  decodeAranetNotification,
  decodeAranetState
};
