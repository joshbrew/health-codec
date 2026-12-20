// src/integrations/airthings/device.ts
import { pullDevice } from "../api/local.js";
import { healthAction } from "../api/index.js";

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/airthings/client.ts
import { openAirthingsSession } from "./airthings-session.js";

// src/integrations/airthings/types.ts
import { AirthingsError } from "./airthings-error.js";

// src/integrations/airthings/codec.ts
var airthingsWaveModels = Object.freeze(["wave-gen1", "wave-mini", "wave-plus", "wave-radon"]);
var sig = (s) => `0000${s}-0000-1000-8000-00805f9b34fb`;
var at = (s) => `b42e${s}-ade7-11e4-89d3-123b93f75cba`;
var airthingsUuids = Object.freeze({ informationService: sig("180a"), model: sig("2a24"), serial: sig("2a25"), firmware: sig("2a26"), hardware: sig("2a27"), manufacturer: sig("2a29"), gen1Service: at("1f6e"), miniService: at("3882"), plusService: at("1c08"), radonService: at("4a8e"), miniData: at("3b98"), plusData: at("2a68"), radonData: at("4dcc") });
var airthingsGen1Characteristics = Object.freeze({ temperature: sig("2a6e"), humidity: sig("2a6f"), radonShortTerm: at("01aa"), radonLongTerm: at("0a4c"), calendar: sig("2a08"), lightMotion: at("1348") });
function airthingsProfile(model, services) {
  if (!airthingsWaveModels.includes(model)) throw new AirthingsError("input");
  let gen1Services;
  if (model === "wave-gen1") {
    if (!services || typeof services !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(services))) throw new AirthingsError("input");
    const selected = {};
    for (const k of Reflect.ownKeys(services)) {
      const d = Object.getOwnPropertyDescriptor(services, k);
      if (typeof k !== "string" || !Object.hasOwn(airthingsGen1Characteristics, k) || !d.enumerable || !("value" in d) || typeof d.value !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(d.value)) throw new AirthingsError("input");
      selected[k] = d.value.toLowerCase();
    }
    if (["temperature", "humidity", "radonShortTerm", "radonLongTerm"].some((k) => !selected[k])) throw new AirthingsError("input");
    gen1Services = Object.freeze(selected);
  } else if (services !== void 0) throw new AirthingsError("input");
  const specs = { "wave-gen1": ["2900", gen1Services?.temperature ?? airthingsUuids.gen1Service, airthingsGen1Characteristics.temperature], "wave-mini": ["2920", airthingsUuids.miniService, airthingsUuids.miniData], "wave-plus": ["2930", airthingsUuids.plusService, airthingsUuids.plusData], "wave-radon": ["2950", airthingsUuids.radonService, airthingsUuids.radonData] };
  return Object.freeze({ model, modelCode: specs[model][0], service: specs[model][1], characteristic: specs[model][2], ...gen1Services ? { gen1Services } : {}, identity: "native-model-code-not-authenticated", historyImplemented: false, atomImplemented: false, cloudImplemented: false });
}
function quantity(raw, value, unit, min, max, missing = false, dependency = false) {
  const reason = dependency ? "missing-humidity" : missing ? "not-available" : value < min || value > max ? "range" : void 0;
  return { raw, value: reason ? null : value, unit, valid: reason === void 0, ...reason ? { reason } : {} };
}
var radon = (raw) => quantity(raw, raw, "Bq/m3", 0, 16383);
var light = (raw, missing = false) => quantity(raw, Math.floor(raw * 100 / 255), "%", 0, 100, missing);
function decodeAirthingsCurrent(model, input) {
  if (!["wave-mini", "wave-plus", "wave-radon"].includes(model)) throw new AirthingsError("input");
  if (!(input instanceof Uint8Array) || input.length !== 20) throw new AirthingsError("format");
  const raw = input.slice(), v = new DataView(raw.buffer), u = (o) => v.getUint16(o, true);
  if (model === "wave-mini") return { model, raw, illuminancePercent: light(raw[0], u(0) === 65535), temperature: quantity(u(2), (u(2) - 27315) / 100, "degC", -40, 100, u(2) === 65535), pressure: quantity(u(4), u(4) / 50, "hPa", 0, 65534 / 50, u(4) === 65535), humidity: quantity(u(6), u(6) / 100, "%", 0, 100), voc: quantity(u(8), u(8), "ppb", 0, 65534) };
  if (raw[0] !== 1) throw new AirthingsError("version");
  const humidity = quantity(raw[1], raw[1] / 2, "%", 0, 100), common = { model, raw, sensorVersion: 1, illuminancePercent: light(raw[2]), humidity, temperature: quantity(u(8), v.getInt16(8, true) / 100, "degC", -40, 100, u(8) === 65535, !humidity.valid), radonShortTerm: radon(u(4)), radonLongTerm: radon(u(6)) };
  return model === "wave-plus" ? { ...common, pressure: quantity(u(10), u(10) / 50, "hPa", 0, 1310), co2: quantity(u(12), u(12), "ppm", 0, 65534), voc: quantity(u(14), u(14), "ppb", 0, 65534) } : common;
}
function decodeAirthingsGen1(field, input) {
  if (!Object.hasOwn(airthingsGen1Characteristics, field)) throw new AirthingsError("input");
  const length = field === "calendar" ? 7 : 2;
  if (!(input instanceof Uint8Array) || input.length !== length) throw new AirthingsError("format");
  const raw = input.slice(), v = new DataView(raw.buffer), word = v.getUint16(0, true);
  let value;
  if (field === "calendar") value = { year: word, month: raw[2], day: raw[3], hour: raw[4], minute: raw[5], second: raw[6] };
  else if (field === "lightMotion") value = { illuminancePercent: light(raw[0]), accelerometerCode: raw[1] };
  else value = field === "temperature" ? quantity(word, v.getInt16(0, true) / 100, "degC", -40, 100) : field === "humidity" ? quantity(word, word / 100, "%", 0, 100) : radon(word);
  return { field, raw, value };
}

// src/integrations/airthings/diagnostics.ts
import { AirthingsError as AirthingsError2 } from "./airthings-error.js";
var dotted = (a, b, c) => a === 0 && b === 0 && c === 0 ? null : `${a}.${b}.${c}`;
var semantic = (word) => word === 4294967295 ? null : dotted(word >>> 24, word >>> 16 & 255, word >>> 8 & 255);
function msp(deviceType, word) {
  if (word === 65535) return null;
  if (deviceType === 2 && [1944, 7832, 968, 1224].includes(word)) return `${2010 + (word & 15)}-${String(word >>> 4 & 15).padStart(2, "0")}-${String(word >>> 8).padStart(2, "0")}`;
  return dotted(word >>> 14, word >>> 8 & 63, word >>> 6 & 3);
}
function decodeAirthingsDiagnostics(model, input) {
  if (!["wave-plus", "wave-radon", "wave-mini"].includes(model)) throw new AirthingsError2("input");
  if (!(input instanceof Uint8Array) || input.length !== (model === "wave-mini" ? 34 : 30) || input[0] !== 109) throw new AirthingsError2("format");
  const raw = input.slice(), v = new DataView(raw.buffer), batteryMillivolts = v.getUint16(26, true);
  return { model, raw, statusByte: raw[1], batteryMillivolts, batteryVolts: batteryMillivolts / 1e3, versions: model === "wave-mini" ? { ble: semantic(v.getUint32(6, true)), sub: semantic(v.getUint32(18, true)) } : { msp: msp(raw[6], v.getUint16(8, true)) } };
}
function decodeAirthingsSubVersion(input) {
  if (!(input instanceof Uint8Array) || input.length < 1 || input.length > 512 || input[0] !== 114) throw new AirthingsError2("format");
  const raw = input.slice();
  if (raw.length !== 6) return { raw, statusByte: raw.length > 1 ? raw[1] : null, version: null, outcome: "unreported" };
  const version = dotted(raw[2], raw[3], raw[4]), unreported = version === null || raw[2] === 255 || raw[3] === 255 || raw.slice(2).every((v, i) => v === [48, 48, 48, 49][i]);
  return { raw, statusByte: raw[1], version: unreported ? null : raw[1] === 0 ? version : null, outcome: unreported ? "unreported" : raw[1] === 0 ? "reported" : "device-error" };
}
function airthingsWaveAssembler(expectedBytes, firstCommand = 109) {
  if (!Number.isInteger(expectedBytes) || expectedBytes < 1 || expectedBytes > 512) throw new AirthingsError2("input");
  let length = 0, count = 0;
  const parts = [];
  return (bytes) => {
    if (++count > 64) throw new AirthingsError2("capacity");
    if (!(bytes instanceof Uint8Array) || !bytes.length || length + bytes.length > expectedBytes) throw new AirthingsError2("format");
    if (!parts.length && bytes[0] !== firstCommand) throw new AirthingsError2("format");
    parts.push(bytes.slice());
    length += bytes.length;
    if (length < expectedBytes) return null;
    const raw = new Uint8Array(length);
    let at2 = 0;
    for (const p of parts) {
      raw.set(p, at2);
      at2 += p.length;
    }
    return raw;
  };
}

// src/integrations/airthings/client.ts
var integer = (v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new AirthingsError("input");
  return v;
};
var keys = /* @__PURE__ */ new Set(["model", "targetUserId", "connectionId", "gen1Services", "expectedSerial", "bluetoothReady", "diagnostics", "device", "bluetooth", "signal", "clock", "operationTimeoutMs", "minReadIntervalMs"]);
function airthingsOptions(input) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input))) throw new AirthingsError("input");
  const out = {};
  for (const k of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, k);
    if (typeof k !== "string" || !keys.has(k) || !d.enumerable || !("value" in d)) throw new AirthingsError("input");
    out[k] = d.value;
  }
  const o = out, profile = airthingsProfile(o.model, o.gen1Services);
  if (profile.gen1Services) out.gen1Services = profile.gen1Services;
  integer(o.operationTimeoutMs ?? 1e4, 1, 6e4);
  integer(o.minReadIntervalMs ?? 1e3, 0, 36e5);
  if (o.bluetoothReady !== void 0 && typeof o.bluetoothReady !== "boolean" || o.diagnostics !== void 0 && (typeof o.diagnostics !== "boolean" || o.model === "wave-gen1") || o.clock !== void 0 && typeof o.clock !== "function" || o.signal !== void 0 && !(o.signal instanceof AbortSignal) || o.expectedSerial !== void 0 && (typeof o.expectedSerial !== "string" || !/^\d{10}$/.test(o.expectedSerial) || !o.expectedSerial.startsWith(profile.modelCode))) throw new AirthingsError("input");
  createSource({ targetUserId: o.targetUserId, connectionId: o.connectionId, deviceId: "pending", transport: "bluetooth" });
  return out;
}
async function connectAirthings(input) {
  const o = airthingsOptions(input), profile = airthingsProfile(o.model, o.gen1Services);
  if (o.bluetoothReady === false) throw new AirthingsError("unsupported");
  const command = o.model === "wave-plus" ? "b42e2d06-ade7-11e4-89d3-123b93f75cba" : o.model === "wave-mini" ? "b42e3ef4-ade7-11e4-89d3-123b93f75cba" : "b42e50d8-ade7-11e4-89d3-123b93f75cba";
  const session = await openAirthingsSession(o, { modelCode: profile.modelCode, filterService: o.model === "wave-gen1" ? airthingsUuids.gen1Service : profile.service, services: [profile.service, ...Object.values(profile.gen1Services ?? {})], channels: [o.diagnostics ? { id: "diagnostics", writeWithResponse: true, protocol: { service: profile.service, command, response: command, maxWriteBytes: 9, maxNotifyBytes: 512 } } : { id: "current", notify: false, protocol: { service: profile.service, command: profile.characteristic, response: profile.characteristic, maxWriteBytes: 1, maxNotifyBytes: 20 } }] });
  let sequence = 0;
  return Object.freeze({
    get closed() {
      return session.closed;
    },
    ready: Promise.resolve(),
    source: session.source,
    profile,
    current: () => session.transaction(async () => {
      await session.pace();
      let current;
      if (o.model === "wave-gen1") {
        const fields = {}, raw = {};
        for (const [field, service] of Object.entries(profile.gen1Services)) {
          const b = await session.read(service, airthingsGen1Characteristics[field], 7), decoded = decodeAirthingsGen1(field, b);
          raw[field] = { receivedTimeMs: session.clock(), raw: decoded.raw };
          fields[field] = decoded.value;
        }
        current = { model: o.model, ...fields, raw };
      } else current = decodeAirthingsCurrent(o.model, await session.read(profile.service, profile.characteristic, 20));
      session.markRead();
      return { source: session.source, receivedTimeMs: session.clock(), sequence: sequence++, current };
    }),
    information: (field) => {
      if (!["model", "serial", "firmware", "hardware", "manufacturer"].includes(field)) return Promise.reject(new AirthingsError("input"));
      return session.transaction(() => session.information(field));
    },
    ...o.model === "wave-gen1" ? {} : { diagnostics: () => {
      if (!o.diagnostics) return Promise.reject(new AirthingsError("unsupported"));
      return session.transaction(async () => decodeAirthingsDiagnostics(o.model, await session.exchange(Uint8Array.of(109), airthingsWaveAssembler(o.model === "wave-mini" ? 34 : 30))));
    } },
    ...!["wave-plus", "wave-radon"].includes(o.model) ? {} : { subChipVersion: () => {
      if (!o.diagnostics) return Promise.reject(new AirthingsError("unsupported"));
      let packets = 0;
      return session.transaction(async () => decodeAirthingsSubVersion(await session.exchange(Uint8Array.of(114, 1, 0, 0, 0, 0, 0, 0, 0), (b) => {
        if (++packets > 64) throw new AirthingsError("capacity");
        return b[0] === 114 ? b : null;
      })));
    } },
    close: session.close
  });
}

// src/integrations/airthings/device.ts
function airthingsDevice(model, input) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input))) throw new AirthingsError("input");
  const fields = {};
  for (const k of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, k);
    if (typeof k !== "string" || k === "model" || k === "signal" || !d.enumerable || !("value" in d)) throw new AirthingsError("input");
    fields[k] = d.value;
  }
  const options = airthingsOptions({ ...fields, model }), routes = { profile: { readerKey: "profile", read: async (c) => c.profile, select: (r) => r }, temperature: { read: (c) => c.current(), select: (r) => r.current.temperature } };
  if (["wave-plus", "wave-mini"].includes(model)) routes.pressure = { read: (c) => c.current(), select: (r) => "pressure" in r.current ? r.current.pressure : void 0 };
  const base = pullDevice({ id: `airthings-${model}`, transport: "bluetooth", routes, connect: (setup, signal) => connectAirthings({ ...options, ...setup, signal }) });
  return Object.freeze({ ...base, async setup(input2, context) {
    if (!input2 || typeof input2 !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input2))) throw new AirthingsError("input");
    const setup = {};
    for (const k of Reflect.ownKeys(input2)) {
      const d = Object.getOwnPropertyDescriptor(input2, k);
      if (typeof k !== "string" || !["device", "bluetooth", "bluetoothReady"].includes(k) || !d.enumerable || !("value" in d)) throw new AirthingsError("input");
      setup[k] = d.value;
    }
    if (options.device && setup.device && options.device !== setup.device || options.bluetooth && setup.bluetooth && options.bluetooth !== setup.bluetooth) throw new AirthingsError("ownership");
    const ready = setup.bluetoothReady ?? options.bluetoothReady;
    if (ready !== void 0 && typeof ready !== "boolean") throw new AirthingsError("input");
    if (ready === false) return healthAction({ kind: "bluetooth", description: "Use a supported Wave model in BLE mode,advertising and free of another phone/Hub connection. SmartLink is a different route;View/Hub/Renew sensor data is not inferred from BLE onboarding. Once available,clear the false bluetoothReady hint or set true,then select the device. Gen1 needs observed characteristic service bindings." });
    return base.setup(setup, context);
  } });
}

// src/integrations/airthings/advertisement.ts
import { AirthingsError as AirthingsError3 } from "./airthings-error.js";
function decodeAirthingsAdvertisement(input) {
  if (!input || input.manufacturerId !== 820) throw new AirthingsError3("input");
  if (!(input.data instanceof Uint8Array) || input.data.length < 4 || input.data.length > 64) throw new AirthingsError3("format");
  const raw = input.data.slice(), v = new DataView(raw.buffer), text = String(v.getUint32(0, true)), serial = text.length === 10 ? text : null, code = serial?.slice(0, 4), models = { "2900": "wave-gen1", "2920": "wave-mini", "2930": "wave-plus", "2950": "wave-radon" }, model = code && models[code] || serial?.startsWith("321") && "wave-enhance-eu" || serial?.startsWith("322") && "wave-enhance-us" || serial?.startsWith("325") && "corentium-home2" || null;
  const flags = raw.length >= 6 && (model === "wave-plus" || model === "wave-radon") && v.getUint16(4, true) !== 23205 ? v.getUint16(4, true) : null, connectivity = flags === null ? null : flags & 4096 ? "smartlink" : "bluetooth", batteryState = flags === null ? null : ["full", "low", "limited", "stopped"][flags >>> 8 & 3];
  return { manufacturerId: 820, raw, model, serial, flags, connectivity, batteryState, shouldPoll: connectivity !== "smartlink" && batteryState !== "stopped", identity: "advertisement-not-authenticated" };
}
export {
  AirthingsError,
  airthingsDevice,
  airthingsGen1Characteristics,
  airthingsProfile,
  airthingsUuids,
  airthingsWaveModels,
  connectAirthings,
  decodeAirthingsAdvertisement,
  decodeAirthingsCurrent,
  decodeAirthingsDiagnostics,
  decodeAirthingsGen1,
  decodeAirthingsSubVersion
};
