// src/integrations/actronika/reader.ts
import { snapshotNativeRecord } from "./native-record.js";

// src/local/haptics-request.ts
function assertHapticsSignal(value, error) {
  if (value === void 0) return;
  const s = value;
  if (!s || typeof s.aborted !== "boolean" || typeof s.addEventListener !== "function" || typeof s.removeEventListener !== "function")
    throw error();
}
function hapticsFields(input, keys, error) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
    throw error();
  const out = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== "string" || !keys.includes(key) || !d.enumerable || !("value" in d))
      throw error();
    out[key] = d.value;
  }
  return out;
}

// src/integrations/actronika/schema.ts
var actronikaSdkVersion = "1.6.1";
var actronikaSdkEnums = {
  "OutputType": {
    "E_AUTODETECT": 0,
    "E_BLUETOOTH": 1,
    "E_USB": 2,
    "E_WIFI": 3
  },
  "DeviceType": {
    "E_UNKNOWN": -1,
    "E_SKINETICVEST": 17826049,
    "E_HSDMK2": 19070975
  },
  "ConnectionState": {
    "E_RECONNECTING": 3,
    "E_DISCONNECTING": 2,
    "E_CONNECTING": 1,
    "E_CONNECTED": 0,
    "E_DISCONNECTED": -1
  },
  "EffectState": {
    "E_PLAY": 2,
    "E_MUTE": 1,
    "E_INITIALIZED": 0,
    "E_STOP": -1
  },
  "LogLevel": {
    "E_TRACE": 0,
    "E_DEBUG": 1,
    "E_INFO": 2,
    "E_WARN": 3,
    "E_ERR": 4
  },
  "ExpAudioPreset": {
    "E_CUSTOMDEVICE": 0,
    "E_SKINETIC": 1,
    "E_HSDMKI": 2,
    "E_HSDMKII": 3,
    "E_HSD0": 4
  }
};
for (const value of Object.values(actronikaSdkEnums)) Object.freeze(value);
Object.freeze(actronikaSdkEnums);
var actronikaSdkErrors = Object.freeze({
  "0": "ok",
  "-1": "other",
  "-2": "invalid-parameter",
  "-3": "device-not-connected",
  "-4": "output-not-supported",
  "-5": "invalid-json",
  "-6": "device-unreachable",
  "-7": "priority-command-pending",
  "-8": "no-board-slot",
  "-9": "no-sdk-instance",
  "-10": "invalid-message",
  "-11": "operation-running",
  "-12": "device-already-connected",
  "-13": "initialization-interrupted",
  "-14": "play-ignored",
  "-15": "portaudio",
  "-16": "socket",
  "-17": "ash-fx",
  "-50": "jni",
  "-100": "invalid-argument",
  "-99": "invalid-spn",
  "-98": "invalid-layout",
  "-97": "id-allocated",
  "-96": "invalid-sequence-id",
  "-95": "invalid-pattern-id",
  "-94": "pattern-in-use",
  "-93": "sequence-playing",
  "-92": "invalid-operation"
});
var actronikaSdkSchema = {
  "DeviceInfo": {
    "outputType": "int32",
    "serialNumber": "uint32",
    "deviceType": "int32",
    "deviceVersion": "string|null"
  },
  "EffectProperties": {
    "priority": "int32",
    "volume": "float32",
    "speed": "float32",
    "repeatCount": "int32",
    "repeatDelay": "float32",
    "playAtTime": "float32",
    "maxDuration": "float32",
    "effectBoost": "int32",
    "overridePatternBoost": "bool",
    "height": "float32",
    "heading": "float32",
    "tilting": "float32",
    "frontBackInversion": "bool",
    "upDownInversion": "bool",
    "rightLeftInversion": "bool",
    "frontBackAddition": "bool",
    "upDownAddition": "bool",
    "rightLeftAddition": "bool"
  },
  "ExpAudioSettings": {
    "deviceName": "string|null",
    "audioAPI": "string|null",
    "sampleRate": "int32",
    "bufferSize": "int32",
    "nbStreamChannel": "int32",
    "suggestedLatency": "float32"
  },
  "CAudioSettings": {
    "deviceName": "string|null",
    "audioAPI": "string|null",
    "sampleRate": "uint32",
    "bufferSize": "uint32",
    "nbStreamChannel": "int32",
    "suggestedLatency": "float32"
  },
  "ConnectionCallback": {
    "state": "int32",
    "error": "int32",
    "serialNumber": "uint32"
  },
  "LogCallback": {
    "level": "int32",
    "scope": "string|null",
    "message": "string|null"
  },
  "DeviceInfoList": "DeviceInfo[]"
};
for (const value of Object.values(actronikaSdkSchema)) if (typeof value === "object") Object.freeze(value);
Object.freeze(actronikaSdkSchema);

// src/integrations/actronika/reader.ts
var ActronikaRecordError = class extends Error {
  constructor(code) {
    super(`Actronika record: ${code}`);
    this.code = code;
    this.name = "ActronikaRecordError";
  }
  code;
};
var fail = (code) => {
  throw new ActronikaRecordError(code);
};
function actronikaDecodeLimits(options) {
  const o = hapticsFields(options, ["maxBytes", "maxValues", "maxDepth", "maxArrayLength"], () => new ActronikaRecordError("input"));
  const bound2 = (key, fallback, max) => {
    const n = o[key] === void 0 ? fallback : o[key];
    if (!Number.isSafeInteger(n) || n < 1 || n > max) return fail("input");
    return n;
  };
  return { maxBytes: bound2("maxBytes", 1048576, 16777216), maxValues: bound2("maxValues", 65536, 1e6), maxDepth: bound2("maxDepth", 32, 64), maxArray: bound2("maxArrayLength", 4096, 65536) };
}
function checkedActronikaValue(type, value) {
  validate(type, value);
  return value;
}
function validate(type, value) {
  if (type === "DeviceInfo[]") {
    if (!Array.isArray(value)) return fail("format");
    for (const record2 of value) validate("DeviceInfo", record2);
    return;
  }
  if (type === "string|null") {
    if (value !== null && typeof value !== "string") fail("format");
    return;
  }
  if (type === "bool") {
    if (typeof value !== "boolean") fail("format");
    return;
  }
  if (type === "float32") {
    if (typeof value !== "number") fail("format");
    return;
  }
  if (type === "int32" || type === "uint32") {
    if (!Number.isInteger(value) || value < (type === "int32" ? -2147483648 : 0) || value > (type === "int32" ? 2147483647 : 4294967295)) fail("format");
    return;
  }
  const schema = actronikaSdkSchema[type];
  if (!schema) return fail("input");
  if (typeof schema === "string") return validate(schema, value);
  if (!value || typeof value !== "object" || Array.isArray(value) || ArrayBuffer.isView(value)) return fail("format");
  const record = value;
  for (const [key, field] of Object.entries(schema)) {
    if (!Object.hasOwn(record, key)) return fail("format");
    validate(field, record[key]);
  }
}
function decodeActronikaRecord(type, input, options = {}) {
  if (typeof type !== "string" || !Object.hasOwn(actronikaSdkSchema, type)) return fail("input");
  try {
    const { value } = snapshotNativeRecord(input, actronikaDecodeLimits(options), fail);
    validate(type, value);
    return Object.freeze({ type, data: value, raw: Object.freeze({ contractVersion: actronikaSdkVersion, value }) });
  } catch (error) {
    if (error instanceof ActronikaRecordError) throw error;
    return fail("format");
  }
}

// src/integrations/actronika/device.ts
import { callbackDevice, LocalDeviceError } from "../api/callback.js";
import { healthReading } from "../api/index.js";
import { snapshotNativeRecord as snapshotNativeRecord2 } from "./native-record.js";

// src/files/binary.ts
var HealthImportError = class extends Error {
  constructor(code, offset = 0) {
    super(`Health file import failed: ${code} at ${offset}`);
    this.code = code;
    this.offset = offset;
    this.name = "HealthImportError";
  }
  code;
  offset;
};
function utf8Length(text3) {
  let length = 0;
  for (const c of text3) {
    const n = c.codePointAt(0);
    if (n >= 55296 && n <= 57343) throw new HealthImportError("format");
    length += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
  }
  return length;
}

// src/integrations/actronika/device.ts
var ActronikaDeviceError = class extends Error {
  constructor(code) {
    super(`Actronika device: ${code}`);
    this.code = code;
    this.name = "ActronikaDeviceError";
  }
  code;
};
var fail2 = (code) => {
  throw new ActronikaDeviceError(code);
};
var fields = (input, keys) => hapticsFields(input, keys, () => new ActronikaDeviceError("input"));
var owners = /* @__PURE__ */ new WeakMap();
function text(value) {
  if (typeof value !== "string" || !value.length || value.length > 256 || /[\x00-\x1f\x7f]/.test(value)) return false;
  try {
    utf8Length(value);
    return true;
  } catch {
    return false;
  }
}
var int32 = (value) => Number.isInteger(value) && value >= -2147483648 && value <= 2147483647;
function bound(value, fallback, max) {
  const n = value === void 0 ? fallback : value;
  if (!Number.isSafeInteger(n) || n < 1 || n > max) return fail2("input");
  return n;
}
var smallLimits = { maxBytes: 65536, maxValues: 4096, maxDepth: 12, maxArray: 128 };
function small(input) {
  return snapshotNativeRecord2(input, smallLimits, fail2).value;
}
function selection(input) {
  const s = fields(small(input), ["serialNumber", "outputType", "deviceType", "deviceVersion"]);
  if (!Number.isInteger(s.serialNumber) || s.serialNumber < 1 || s.serialNumber > 4294967294 || ![1, 2, 3].includes(s.outputType) || !int32(s.deviceType) || s.deviceType === -1 || s.deviceVersion !== void 0 && !text(s.deviceVersion)) return fail2("input");
  return Object.freeze({ ...s });
}
function method(input, key) {
  let p = input;
  for (let depth = 0; p && typeof p === "object" && depth < 8; depth++, p = Object.getPrototypeOf(p)) {
    const d = Object.getOwnPropertyDescriptor(p, key);
    if (d) return "value" in d && typeof d.value === "function" ? d.value : void 0;
  }
  return void 0;
}
var Session = class {
  constructor(config, onFailure) {
    this.config = config;
    this.onFailure = onFailure;
  }
  config;
  onFailure;
  native;
  descriptor;
  closed = false;
  validated = 0;
  lastSequence = 0;
  lastReceivedMonotonicNs;
  lastConnectionEvent;
  lastFailure;
  lastCloseResult;
  earlySession;
  nativeClose;
  closing;
  nativeClosing;
  lifetime = new AbortController();
  detach = () => {
  };
  receipt(input) {
    const r = small(input), s = this.config.request.selection;
    const knownSession = this.descriptor?.sessionId ?? this.earlySession;
    if (!r || r.sourceId !== this.config.request.sourceId || !text(r.sessionId) || knownSession && r.sessionId !== knownSession || r.serialNumber !== s.serialNumber || r.outputType !== s.outputType || !(r.instanceId === null || int32(r.instanceId) && r.instanceId >= 0) || this.descriptor && r.instanceId !== this.descriptor.instanceId || typeof r.forced !== "boolean") return fail2("format");
    for (const key of ["callbacksDrained", "disconnected", "sdkReleased", "ownedLogCallbackReleased"]) if (typeof r[key] !== "boolean" || !r.forced && !r[key]) return fail2("format");
    return r;
  }
  report(native) {
    this.lastCloseResult = Object.freeze({ status: "reported", forced: native.forced, native });
    if (!native.forced && owners.get(this.config.host) === this) owners.delete(this.config.host);
  }
  cleanup() {
    if (this.nativeClosing) return this.nativeClosing;
    if (!this.native || !this.nativeClose) {
      this.lastCloseResult ??= Object.freeze({ status: "unconfirmed", forced: true, code: "source" });
      return Promise.resolve();
    }
    this.nativeClosing = Promise.resolve().then(async () => {
      try {
        this.report(this.receipt(await this.nativeClose.call(this.native)));
      } catch (error) {
        this.lastCloseResult = Object.freeze({ status: "unconfirmed", forced: true, code: error instanceof ActronikaDeviceError ? "format" : "source" });
      }
    });
    return this.nativeClosing;
  }
  close() {
    if (this.closing) {
      void this.cleanup();
      return this.closing;
    }
    this.closed = true;
    this.detach();
    this.closing = Promise.resolve().then(async () => {
      let timer;
      try {
        await Promise.race([this.cleanup(), new Promise((resolve) => {
          timer = setTimeout(() => {
            this.lastCloseResult = Object.freeze({ status: "unconfirmed", forced: true, code: "deadline" });
            resolve();
          }, this.config.closeTimeoutMs);
        })]);
      } finally {
        clearTimeout(timer);
      }
    });
    this.lifetime.abort();
    return this.closing;
  }
  fault(code) {
    if (this.closed) return;
    this.lastFailure = code;
    void this.close();
    this.onFailure(new LocalDeviceError(code === "capacity" ? "capacity" : code === "aborted" ? "aborted" : code === "source" ? "source-error" : "invalid-output"));
  }
  async open(push, signal, startSignal) {
    if (signal.aborted || startSignal?.aborted) return fail2("aborted");
    if (owners.has(this.config.host)) return fail2("busy");
    owners.set(this.config.host, this);
    const abort = () => this.fault("aborted");
    const lifetimeAbort = () => {
      if (!this.descriptor) this.lastFailure ??= "aborted";
      void this.close();
    };
    signal.addEventListener("abort", lifetimeAbort, { once: true });
    startSignal?.addEventListener("abort", abort, { once: true });
    this.detach = () => {
      signal.removeEventListener("abort", lifetimeAbort);
      startSignal?.removeEventListener("abort", abort);
    };
    try {
      const native = await this.config.open.call(this.config.host, this.config.request, {
        push: async (input) => {
          if (this.closed || this.lifetime.signal.aborted) return fail2("closed");
          try {
            const { value, bytes } = snapshotNativeRecord2(input, this.config.decode, fail2), r = value;
            if (!r || r.sourceId !== this.config.request.sourceId || !text(r.sessionId) || this.descriptor && r.sessionId !== this.descriptor.sessionId || this.earlySession && r.sessionId !== this.earlySession) return fail2("identity");
            if (!Number.isSafeInteger(r.sequence) || r.sequence <= this.lastSequence || typeof r.receivedMonotonicNs !== "bigint" || r.receivedMonotonicNs < 0n || r.receivedMonotonicNs > 18446744073709551615n || this.lastReceivedMonotonicNs !== void 0 && r.receivedMonotonicNs < this.lastReceivedMonotonicNs) return fail2("identity");
            if (r.recordType === "ConnectionCallback") {
              if (r.scope !== "device") return fail2("identity");
              checkedActronikaValue("ConnectionCallback", r.record);
              if (r.record.serialNumber !== this.config.request.selection.serialNumber) return fail2("identity");
              this.lastConnectionEvent = r;
            } else if (r.recordType === "LogCallback") {
              if (!this.config.request.logs || r.scope !== "sdk-global") return fail2("identity");
              checkedActronikaValue("LogCallback", r.record);
            } else return fail2("format");
            this.earlySession ??= r.sessionId;
            this.lastSequence = r.sequence;
            this.lastReceivedMonotonicNs = r.receivedMonotonicNs;
            this.validated++;
            if (r.recordType === "ConnectionCallback" && (r.record.state !== 0 || r.record.error !== 0)) return fail2("source");
            await push(r, bytes);
          } catch (error) {
            const code = error instanceof ActronikaDeviceError ? error.code : error instanceof ActronikaRecordError ? error.code === "capacity" ? "capacity" : "format" : error instanceof LocalDeviceError ? error.code === "capacity" ? "capacity" : "closed" : "format";
            if (code === "capacity" && (this.lastFailure === void 0 || this.lastFailure === "aborted")) this.lastFailure = "capacity";
            this.fault(code);
            throw new ActronikaDeviceError(code);
          }
        },
        fail: () => this.fault("source")
      }, this.lifetime.signal);
      this.native = native;
      this.nativeClose = method(native, "close");
      if (!native || !this.nativeClose) return fail2("format");
      const property = Object.getOwnPropertyDescriptor(native, "descriptor");
      if (!property || !("value" in property)) return fail2("format");
      const d = small(property.value), s = this.config.request.selection;
      if (!d || d.sourceId !== this.config.request.sourceId || !text(d.sessionId) || this.earlySession && d.sessionId !== this.earlySession || d.sdkVersion !== this.config.request.expectedSdkVersion || !int32(d.instanceId) || d.instanceId < 0 || d.connectionState !== 0 || d.logs !== this.config.request.logs) return fail2("identity");
      checkedActronikaValue("DeviceInfo", d.device);
      if (d.device.serialNumber !== s.serialNumber || d.device.outputType !== s.outputType || d.device.deviceType !== s.deviceType || s.deviceVersion !== void 0 && d.device.deviceVersion !== s.deviceVersion) return fail2("identity");
      this.descriptor = d;
      const closed = native.closed;
      if (typeof closed !== "boolean") return fail2("format");
      if (this.closed || signal.aborted || startSignal?.aborted || closed) {
        await this.cleanup();
        return fail2("closed");
      }
      return this;
    } catch (error) {
      this.lastFailure ??= error instanceof ActronikaDeviceError ? error.code : error instanceof ActronikaRecordError ? "format" : "source";
      if (!this.native && error && typeof error === "object") {
        const d = Object.getOwnPropertyDescriptor(error, "closeResult");
        if (d && "value" in d) try {
          this.report(this.receipt(d.value));
        } catch {
        }
      }
      await this.close();
      throw new ActronikaDeviceError(this.lastFailure);
    } finally {
      startSignal?.removeEventListener("abort", abort);
      if (this.closed) this.detach();
    }
  }
};
function actronikaDevice(options) {
  const o = fields(options, ["host", "sourceId", "selection", "logs", "decode", "maxBufferedReadings", "maxBufferedBytes", "closeTimeoutMs"]);
  const api = o.host && typeof o.host === "object" ? Object.getOwnPropertyDescriptor(o.host, "api") : void 0, open = method(o.host, "open");
  if (!o.host || typeof o.host !== "object" || !api || !("value" in api) || !api.value || typeof api.value !== "object" || !open || !text(o.sourceId) || o.logs !== void 0 && typeof o.logs !== "boolean") return fail2("input");
  const decode = Object.freeze({ ...fields(o.decode === void 0 ? {} : o.decode, ["maxBytes", "maxValues", "maxDepth", "maxArrayLength"]) });
  const request = Object.freeze({ sourceId: o.sourceId, selection: selection(o.selection), expectedSdkVersion: actronikaSdkVersion, logs: o.logs === true }), config = { host: o.host, open, request, decode: actronikaDecodeLimits(decode), closeTimeoutMs: bound(o.closeTimeoutMs, 5e3, 3e4) };
  const sizes = /* @__PURE__ */ new WeakMap();
  let last;
  const bridge = callbackDevice({ id: "actronika", transport: "native-sdk-host", routes: { events: { select: (event) => event } }, retainedBytes: (r) => sizes.get(r) ?? 0, maxBufferedReadings: bound(o.maxBufferedReadings, 4, 64), maxBufferedBytes: bound(o.maxBufferedBytes, 1048576, 67108864), connect: async (input, callbacks, signal) => {
    const start = fields(input ?? {}, ["signal"]);
    assertHapticsSignal(start.signal, () => new ActronikaDeviceError("input"));
    const owner = owners.get(config.host);
    if (owner) return fail2(owner.lastCloseResult?.forced ? "ownership" : "busy");
    const s = last = new Session(config, callbacks.fail);
    return s.open((event, bytes) => {
      sizes.set(event, bytes);
      return callbacks.push(event);
    }, signal, start.signal);
  } });
  return Object.freeze({ ...bridge, commands: Object.freeze({ status(input, context) {
    fields(input ?? {}, []);
    if (context.signal.aborted) return fail2("aborted");
    const s = last;
    if (!s || context.session !== s || !s.descriptor) return fail2("closed");
    return Object.freeze({ descriptor: s.descriptor, closed: s.closed, lastConnectionEvent: s.lastConnectionEvent ?? null, lastFailure: s.lastFailure ?? null, cleanup: s.lastCloseResult ?? null, validated: s.validated, lastSequence: s.lastSequence, lastReceivedMonotonicNs: s.lastReceivedMonotonicNs ?? null });
  } }), reservedCommands: Object.freeze(["status"]), getProfile(input, context) {
    fields(input ?? {}, []);
    const s = bridge.api.connection();
    if (context.signal.aborted) return fail2("aborted");
    if (context.session !== s) return fail2("closed");
    return healthReading(s.descriptor, s.descriptor);
  }, api: Object.freeze({ native: api.value, connection: () => bridge.api.connection().native, stats: () => Object.freeze({ ...bridge.api.bufferStats(), validated: last?.validated ?? 0, lastSequence: last?.lastSequence ?? 0, lastReceivedMonotonicNs: last?.lastReceivedMonotonicNs }), get lastCloseResult() {
    return last?.lastCloseResult;
  }, get lastFailure() {
    return last?.lastFailure;
  }, get lastConnectionEvent() {
    return last?.lastConnectionEvent;
  } }) });
}

// src/integrations/actronika/effects.ts
import { snapshotNativeRecord as snapshotNativeRecord3 } from "./native-record.js";
var ActronikaEffectError = class extends Error {
  constructor(code, nativeStatus) {
    super(`Actronika effect: ${code}`);
    this.code = code;
    this.nativeStatus = nativeStatus;
    this.name = "ActronikaEffectError";
  }
  code;
  nativeStatus;
};
var fail3 = (code) => {
  throw new ActronikaEffectError(code);
};
var fields2 = (value, keys) => hapticsFields(value, keys, () => new ActronikaEffectError("input"));
var owners2 = /* @__PURE__ */ new WeakMap();
var ints = (v, min = -2147483648, max = 2147483647) => Number.isInteger(v) && v >= min && v <= max;
var text2 = (v) => typeof v === "string" && v.length > 0 && v.length <= 256 && !/[\x00-\x1f\x7f]/.test(v);
function copy(value) {
  return snapshotNativeRecord3(value, { maxBytes: 65536, maxValues: 4096, maxDepth: 12, maxArray: 128 }, () => fail3("input")).value;
}
function data(value, key) {
  if (!value || typeof value !== "object") return fail3("input");
  const d = Object.getOwnPropertyDescriptor(value, key);
  if (!d || !("value" in d)) return fail3("input");
  return d.value;
}
function method2(value, key) {
  for (let p = value, depth = 0; p && depth < 8; p = Object.getPrototypeOf(p), depth++) {
    const d = Object.getOwnPropertyDescriptor(p, key);
    if (d) {
      if ("value" in d && typeof d.value === "function") return d.value;
      break;
    }
  }
  return fail3("input");
}
var propertyKeys = ["priority", "volume", "speed", "repeatCount", "repeatDelay", "playAtTime", "maxDuration", "effectBoost", "overridePatternBoost", "height", "heading", "tilting", "frontBackInversion", "upDownInversion", "rightLeftInversion", "frontBackAddition", "upDownAddition", "rightLeftAddition"];
function properties(value, max) {
  const p = fields2(value, propertyKeys);
  for (const k of propertyKeys) {
    if (["overridePatternBoost", "frontBackInversion", "upDownInversion", "rightLeftInversion", "frontBackAddition", "upDownAddition", "rightLeftAddition"].includes(k)) {
      if (typeof p[k] !== "boolean") return fail3("input");
    } else if (typeof p[k] !== "number" || !Number.isFinite(p[k]) || !Number.isFinite(Math.fround(p[k]))) return fail3("input");
  }
  if (!ints(p.priority, 1, 10) || !ints(p.repeatCount, 0) || !ints(p.effectBoost, -100, 100) || p.volume < 0 || p.volume > 250 || p.speed < 0.01 || p.speed > 100 || p.repeatDelay < 0 || p.playAtTime < 0 || p.maxDuration <= 0 || p.maxDuration > max || Math.fround(p.maxDuration) <= 0 || Math.fround(p.maxDuration) > max || Math.fround(p.playAtTime) >= Math.fround(p.maxDuration) || p.height < -1 || p.height > 1) return fail3("input");
  return Object.freeze(p);
}
function createActronikaEffectController(options) {
  const o = fields2(options, ["sdk", "connection", "signal", "maxDurationSeconds", "maxEffects"]);
  if (!o.sdk || typeof o.sdk !== "object" || !o.connection || typeof o.connection !== "object" || !o.signal) return fail3("input");
  assertHapticsSignal(o.signal, () => new ActronikaEffectError("input"));
  const sdk = o.sdk, connection = o.connection, signal = o.signal;
  const duration = o.maxDurationSeconds === void 0 ? 30 : o.maxDurationSeconds, capacity = o.maxEffects === void 0 ? 4 : o.maxEffects;
  if (typeof duration !== "number" || !Number.isFinite(duration) || duration <= 0 || Math.fround(duration) <= 0 || duration > 300 || !ints(capacity, 1, 32)) return fail3("input");
  const max = duration, maxEffects = capacity;
  const descriptor = copy(data(connection, "descriptor"));
  if (!descriptor || !text2(descriptor.sourceId) || !text2(descriptor.sessionId) || descriptor.sdkVersion !== "1.6.1" || !ints(descriptor.instanceId, 0) || descriptor.connectionState !== 0 || typeof descriptor.logs !== "boolean" || !descriptor.device || !ints(descriptor.device.serialNumber, 1, 4294967294) || ![1, 2, 3].includes(descriptor.device.outputType) || !ints(descriptor.device.deviceType) || descriptor.device.deviceType === -1 || !(descriptor.device.deviceVersion === null || text2(descriptor.device.deviceVersion))) return fail3("input");
  const scope = Object.freeze({ sourceId: descriptor.sourceId, sessionId: descriptor.sessionId, instanceId: descriptor.instanceId, serialNumber: descriptor.device.serialNumber, outputType: descriptor.device.outputType });
  const tools = Object.fromEntries(["ski_playEffect", "ski_stopEffect", "ski_effectState", "ski_connectionStatus", "ski_getSkineticSerialNumber", "ski_getSkineticType"].map((k) => [k, method2(sdk, k)]));
  const token = {}, active = /* @__PURE__ */ new Map();
  const closeEffects = [];
  let operations = 0;
  let closed = false, uncertain = false, claimed = false, closing = false, lastFailure, lastCloseResult;
  const call = (key, ...args) => tools[key].call(sdk, scope.instanceId, ...args);
  function claim() {
    const list = owners2.get(sdk) ?? /* @__PURE__ */ new Map();
    if (list.has(scope.instanceId) && list.get(scope.instanceId) !== token) return fail3("busy");
    list.set(scope.instanceId, token);
    owners2.set(sdk, list);
    claimed = true;
  }
  function release() {
    const list = owners2.get(sdk);
    if (claimed && list?.get(scope.instanceId) === token) {
      list.delete(scope.instanceId);
      if (!list.size) owners2.delete(sdk);
    }
    claimed = false;
  }
  function identity() {
    const d = copy(data(connection, "descriptor"));
    if (d.sourceId !== scope.sourceId || d.sessionId !== scope.sessionId || d.instanceId !== scope.instanceId || d.sdkVersion !== "1.6.1" || d.device?.serialNumber !== scope.serialNumber || d.device.outputType !== scope.outputType || d.device.deviceType !== descriptor.device.deviceType || d.device.deviceVersion !== descriptor.device.deviceVersion) return fail3("identity");
    if (connection.closed !== false) return fail3("closed");
    if (call("ski_getSkineticSerialNumber") !== scope.serialNumber || call("ski_getSkineticType") !== descriptor.device.deviceType) return fail3("identity");
    if (call("ski_connectionStatus") !== 0) return fail3("source");
  }
  function failure(error, fallback = "source") {
    lastFailure = error instanceof ActronikaEffectError ? error.code : fallback;
  }
  function close() {
    if (lastCloseResult) return lastCloseResult;
    closed = true;
    closing = true;
    signal.removeEventListener("abort", lifetimeAbort);
    lastCloseResult = Object.freeze({ ...scope, forced: true, effects: Object.freeze([...closeEffects]), physicalStopConfirmed: false });
    for (const e of [...active.values()]) if (!e.stopping) e.stop("close");
    closing = false;
    lastCloseResult = Object.freeze({ ...scope, forced: operations > 0 || uncertain || closeEffects.some((e) => e.forced), effects: Object.freeze([...closeEffects]), physicalStopConfirmed: false });
    if (!lastCloseResult.forced) release();
    return lastCloseResult;
  }
  function completeOperation() {
    operations--;
    if (!operations && closed && !closing) {
      lastCloseResult = void 0;
      close();
    }
  }
  function lifetimeAbort() {
    lastFailure = "aborted";
    close();
  }
  signal.addEventListener("abort", lifetimeAbort, { once: true });
  if (signal.aborted) lifetimeAbort();
  function play(input) {
    const r = fields2(input, ["patternId", "properties", "signal"]);
    if (!ints(r.patternId, 1)) return fail3("input");
    const p = properties(r.properties, max);
    assertHapticsSignal(r.signal, () => new ActronikaEffectError("input"));
    const requestSignal = r.signal;
    if (closed) return fail3("closed");
    if (signal.aborted || requestSignal?.aborted) return fail3("aborted");
    if (operations || active.size >= maxEffects) return fail3("busy");
    claim();
    operations++;
    try {
      let stop2 = function(reason) {
        if (receipt) return receipt;
        if (stopping) return fail3("busy");
        stopping = true;
        operations++;
        try {
          clearTimeout(timer);
          requestSignal?.removeEventListener("abort", abort);
          let stopStatus = null, state = null;
          try {
            identity();
            const status = call("ski_stopEffect", effectId, 0);
            if (!ints(status)) return fail3("source");
            stopStatus = status;
            const reported = call("ski_effectState", effectId);
            if (!ints(reported)) return fail3("source");
            state = reported;
          } catch (error) {
            failure(error);
          }
          const forced = stopStatus !== 0 || state !== -1;
          if (forced) {
            uncertain = true;
            lastFailure ??= "sdk";
          }
          receipt = Object.freeze({ ...scope, patternId, effectId, reason, requestedFadeSeconds: 0, status: forced ? "unconfirmed" : "sdk-reported-stopped", forced, physicalStopConfirmed: false, native: Object.freeze({ stopStatus, state }), raw: Object.freeze({ properties: p }) });
          if (active.get(effectId) === pending) active.delete(effectId);
          if (closed) closeEffects.push(receipt);
          resolve(receipt);
          if (forced && !closing) close();
          return receipt;
        } finally {
          stopping = false;
          completeOperation();
        }
      };
      var stop = stop2;
      try {
        identity();
      } catch (error) {
        failure(error);
        uncertain = active.size > 0;
        close();
        throw new ActronikaEffectError(lastFailure);
      }
      if (closed) return fail3("closed");
      let id;
      try {
        id = call("ski_playEffect", r.patternId, p);
      } catch (error) {
        failure(error);
        uncertain = true;
        close();
        throw new ActronikaEffectError(lastFailure);
      }
      if (ints(id) && id < 0) {
        lastFailure = "sdk";
        throw new ActronikaEffectError("sdk", id);
      }
      if (!ints(id, 1) || active.has(id)) {
        lastFailure = "ownership";
        uncertain = true;
        close();
        return fail3("ownership");
      }
      const effectId = id, patternId = r.patternId;
      let receipt, timer, stopping = false;
      let resolve;
      const done = new Promise((r2) => {
        resolve = r2;
      });
      const abort = () => stop2("aborted");
      const pending = { stop: stop2, get stopping() {
        return stopping;
      } };
      active.set(effectId, pending);
      requestSignal?.addEventListener("abort", abort, { once: true });
      if (closed || signal.aborted || requestSignal?.aborted) stop2(signal.aborted || requestSignal?.aborted ? "aborted" : "source");
      else timer = setTimeout(() => stop2("deadline"), Math.ceil(Math.max(p.maxDuration, Math.fround(p.maxDuration)) * 1e3));
      return Object.freeze({ ...scope, patternId, effectId, properties: p, done, stop: () => stop2("manual") });
    } finally {
      completeOperation();
    }
  }
  function releaseAfterNativeClose(input) {
    if (!closed || operations || active.size) return fail3("ownership");
    const r = copy(input);
    if (!r || Object.entries(scope).some(([k, v]) => r[k] !== v) || r.forced !== false || ["callbacksDrained", "disconnected", "sdkReleased", "ownedLogCallbackReleased"].some((k) => r[k] !== true)) return fail3("ownership");
    release();
  }
  return Object.freeze({ api: sdk, connection, get closed() {
    return closed;
  }, get activeEffects() {
    return active.size;
  }, get lastFailure() {
    return lastFailure;
  }, get lastCloseResult() {
    return lastCloseResult;
  }, play, close, releaseAfterNativeClose });
}
export {
  ActronikaDeviceError,
  ActronikaEffectError,
  ActronikaRecordError,
  actronikaDevice,
  actronikaSdkEnums,
  actronikaSdkErrors,
  actronikaSdkSchema,
  actronikaSdkVersion,
  createActronikaEffectController,
  decodeActronikaRecord
};
