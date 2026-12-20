// src/local/airthings/atom.ts
import { AirthingsError as AirthingsError5 } from "../airthings-error.js";

// src/integrations/airthings/atom-device.ts
import { pullDevice } from "../../api/local.js";
import { healthAction } from "../../api/index.js";
import { AirthingsError as AirthingsError4 } from "../airthings-error.js";

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/airthings/atom-client.ts
import { AirthingsError as AirthingsError3 } from "../airthings-error.js";
import { openAirthingsSession } from "../airthings-session.js";

// src/integrations/airthings/atom-codec.ts
import { AirthingsError as AirthingsError2 } from "../airthings-error.js";

// src/integrations/airthings/atom-cbor.ts
import { AirthingsError } from "../airthings-error.js";
function decodeAtomCbor(bytes) {
  if (!(bytes instanceof Uint8Array) || !bytes.length || bytes.length > 8192) throw new AirthingsError("format");
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let at = 0, nodes = 0;
  const fail = () => {
    throw new AirthingsError("format");
  }, take = (n) => {
    if (!Number.isSafeInteger(n) || n < 0 || at + n > bytes.length) fail();
    const start = at;
    at += n;
    return start;
  };
  function argument(ai) {
    if (ai < 24) return ai;
    if (ai === 24) return v.getUint8(take(1));
    if (ai === 25) return v.getUint16(take(2));
    if (ai === 26) return v.getUint32(take(4));
    if (ai === 27) {
      const x = v.getBigUint64(take(8));
      return x <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(x) : x;
    }
    return fail();
  }
  function item(depth) {
    if (depth > 16 || ++nodes > 2048) throw new AirthingsError("capacity");
    const head = v.getUint8(take(1)), major = head >>> 5, ai = head & 31;
    if (major === 7) {
      if (ai === 20) return false;
      if (ai === 21) return true;
      if (ai === 22) return null;
      let x;
      if (ai === 25) {
        const h = v.getUint16(take(2)), e = h >>> 10 & 31, f = h & 1023;
        x = (h & 32768 ? -1 : 1) * (e === 0 ? 2 ** -14 * f / 1024 : e === 31 ? f ? NaN : Infinity : 2 ** (e - 15) * (1 + f / 1024));
      } else if (ai === 26) x = v.getFloat32(take(4));
      else if (ai === 27) x = v.getFloat64(take(8));
      else return fail();
      if (!Number.isFinite(x)) return fail();
      return x;
    }
    const arg = argument(ai);
    if (major === 0) return arg;
    if (major === 1) return typeof arg === "bigint" ? -1n - arg : -1 - arg;
    if (typeof arg !== "number" || arg > 8192) return fail();
    if (major === 2 || major === 3) {
      const start = take(arg), raw = bytes.slice(start, start + arg);
      if (major === 2) return raw;
      try {
        return new TextDecoder("utf-8", { fatal: true }).decode(raw);
      } catch {
        return fail();
      }
    }
    if (major === 4) {
      const out = [];
      for (let i = 0; i < arg; i++) out.push(item(depth + 1));
      return out;
    }
    if (major === 5) {
      const out = /* @__PURE__ */ new Map();
      for (let i = 0; i < arg; i++) {
        const key = item(depth + 1);
        if (typeof key !== "string" && typeof key !== "number" && typeof key !== "bigint") return fail();
        if (out.has(key)) return fail();
        out.set(key, item(depth + 1));
      }
      return out;
    }
    return fail();
  }
  const result = item(0);
  if (at !== bytes.length) fail();
  return result;
}

// src/integrations/airthings/atom-codec.ts
var airthingsAtomModels = Object.freeze(["wave-enhance-eu", "wave-enhance-us", "corentium-home2"]);
var airthingsAtomUuids = Object.freeze({ command: "b42eb73a-ade7-11e4-89d3-123b93f75cba", notify: "b42ebc9e-ade7-11e4-89d3-123b93f75cba" });
function airthingsAtomProfile(model, service) {
  if (!airthingsAtomModels.includes(model) || typeof service !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(service)) throw new AirthingsError2("input");
  return Object.freeze({ model, modelCode: { "wave-enhance-eu": "3210", "wave-enhance-us": "3220", "corentium-home2": "3250" }[model], service: service.toLowerCase(), ...airthingsAtomUuids, referenceMinimumFirmware: model === "corentium-home2" ? "R-SUB-1.3.4-master+0" : "T-SUB-2.6.1-master+0", identity: "native-model-code-not-authenticated", historyImplemented: false, cloudImplemented: false });
}
function encodeAirthingsAtomRequest(path, token) {
  if (!["29999/0/31012", "17/0/31100"].includes(path) || !(token instanceof Uint8Array) || token.length !== 2) throw new AirthingsError2("input");
  const text = new TextEncoder().encode(path);
  return Uint8Array.of(3, 1, ...token, 129, 161, 0, 96 + text.length, ...text);
}
function airthingsAtomAssembler() {
  const objects = /* @__PURE__ */ new Map(), fragments = [];
  let selected, total, bytes = 0, count = 0, complete = false;
  return (input) => {
    if (complete) throw new AirthingsError2("closed");
    if (!(input instanceof Uint8Array) || input.length < 4 || input.length > 8195) throw new AirthingsError2("format");
    if (++count > 256) throw new AirthingsError2("capacity");
    const control = input[0], id = control & 224, first = !!(control & 16), n = input[1] | input[2] << 8;
    if (control & 15) throw new AirthingsError2("version");
    if (n < 1 || n > 128 || !first && n === 1) throw new AirthingsError2("format");
    if (selected !== void 0 && id !== selected) return null;
    if (first) {
      if (total !== void 0 && total !== n) throw new AirthingsError2("format");
      selected = id;
      total = n;
      for (const [k, parts2] of objects) if (k !== id) {
        for (const p of parts2.values()) bytes -= p.length;
        objects.delete(k);
      }
      for (const position2 of objects.get(id)?.keys() ?? []) if (position2 > n) throw new AirthingsError2("format");
    }
    const position = first ? 1 : n;
    if (total !== void 0 && position > total) throw new AirthingsError2("format");
    let parts = objects.get(id);
    if (!parts) {
      parts = /* @__PURE__ */ new Map();
      objects.set(id, parts);
    }
    const payload = input.subarray(3), old = parts.get(position);
    if (old) {
      if (old.length !== payload.length || old.some((v, i) => v !== payload[i])) throw new AirthingsError2("format");
      return null;
    }
    if ((bytes += payload.length) > 8192) throw new AirthingsError2("capacity");
    parts.set(position, payload.slice());
    fragments.push(input.slice());
    if (total === void 0 || parts.size !== total) return null;
    for (const p of parts.keys()) if (p > total) throw new AirthingsError2("format");
    const message = new Uint8Array([...parts.values()].reduce((s, p) => s + p.length, 0));
    let at = 0;
    for (let i = 1; i <= total; i++) {
      const p = parts.get(i);
      if (!p) return null;
      message.set(p, at);
      at += p.length;
    }
    complete = true;
    return { message, fragments };
  };
}
function response(wire, token, path) {
  const b = wire.message;
  if (!(b instanceof Uint8Array) || b.length < 6 || b.length > 8192 || !(token instanceof Uint8Array) || token.length !== 2 || b[0] !== 3 || b[1] !== 69 || b[2] !== token[0] || b[3] !== token[1] || b[4] !== 129 || b[5] !== 162) throw new AirthingsError2("format");
  const root = decodeAtomCbor(b.subarray(4));
  if (!Array.isArray(root) || root.length !== 1 || !(root[0] instanceof Map) || root[0].size !== 2 || root[0].get(0) !== path || !root[0].has(2) || root[0].get(2) === null) throw new AirthingsError2("format");
  return root[0].get(2);
}
function decodeAirthingsAtomConnectivity(wire, token) {
  const n = response(wire, token, "17/0/31100");
  if (typeof n !== "number" || !Number.isSafeInteger(n)) throw new AirthingsError2("format");
  return { rawCode: n, mode: n === 0 ? "not-configured" : n === 1 ? "smartlink" : n === 4 ? "bluetooth" : "unknown", wire };
}
function quantity(map, key, unit, scale, min = 0, max = Number.MAX_VALUE) {
  if (!map.has(key)) return { present: false, value: void 0, unit };
  const raw = map.get(key);
  if (raw === null) return { present: true, raw, value: null, unit, valid: false, reason: "device-null" };
  if (typeof raw !== "number" || !Number.isFinite(raw)) throw new AirthingsError2("format");
  const value = scale(raw), valid = Number.isFinite(value) && value >= min && value <= max;
  return { present: true, raw, value: valid ? value : null, unit, valid, ...valid ? {} : { reason: "range" } };
}
function decodeAirthingsAtomCurrent(model, wire, token) {
  if (!airthingsAtomModels.includes(model)) throw new AirthingsError2("input");
  let data = response(wire, token, "29999/0/31012");
  if (data instanceof Uint8Array) data = decodeAtomCbor(data);
  if (!(data instanceof Map)) throw new AirthingsError2("format");
  const q = (k, u, scale = (n) => n, min = 0, max = Number.MAX_VALUE) => quantity(data, k, u, scale, min, max), base = { model, temperature: q("TMP", "degC", (n) => (n - 27315) / 100, -40, 100), humidity: q("HUM", "%", (n) => n / 100, 0, 100), batteryVoltage: q("BAT", "V", (n) => n / 1e3), nativeTime: data.get("TIM"), raw: { values: data, wire } };
  return model === "corentium-home2" ? { ...base, radon1Day: q("R24", "Bq/m3"), radon7Days: q("R7D", "Bq/m3"), radon30Days: q("R30", "Bq/m3"), radon1Year: q("R1Y", "Bq/m3") } : { ...base, co2: q("CO2", "ppm"), voc: q("VOC", "ppb"), pressure: q("PRS", "hPa", (n) => n / 6400), illuminance: q("LUX", "lux"), noise: q("NOI", "native") };
}

// src/integrations/airthings/atom-client.ts
var keys = /* @__PURE__ */ new Set(["model", "service", "targetUserId", "connectionId", "device", "bluetooth", "signal", "clock", "operationTimeoutMs", "minReadIntervalMs", "expectedSerial", "bluetoothReady"]);
function airthingsAtomOptions(input) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input))) throw new AirthingsError3("input");
  const out = {};
  for (const k of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, k);
    if (typeof k !== "string" || !keys.has(k) || !d.enumerable || !("value" in d)) throw new AirthingsError3("input");
    out[k] = d.value;
  }
  const o = out, p = airthingsAtomProfile(o.model, o.service);
  out.service = p.service;
  for (const [v, min, max] of [[o.operationTimeoutMs ?? 1e4, 1, 6e4], [o.minReadIntervalMs ?? 1e3, 0, 36e5]]) if (!Number.isSafeInteger(v) || v < min || v > max) throw new AirthingsError3("input");
  if (o.bluetoothReady !== void 0 && typeof o.bluetoothReady !== "boolean" || o.clock !== void 0 && typeof o.clock !== "function" || o.signal !== void 0 && !(o.signal instanceof AbortSignal) || o.expectedSerial !== void 0 && (typeof o.expectedSerial !== "string" || !/^\d{10}$/.test(o.expectedSerial) || !o.expectedSerial.startsWith(p.modelCode))) throw new AirthingsError3("input");
  createSource({ targetUserId: o.targetUserId, connectionId: o.connectionId, deviceId: "pending", transport: "bluetooth" });
  return out;
}
async function connectAirthingsAtom(input) {
  const o = airthingsAtomOptions(input), profile = airthingsAtomProfile(o.model, o.service);
  if (o.bluetoothReady === false || !globalThis.crypto?.getRandomValues) throw new AirthingsError3("unsupported");
  const session = await openAirthingsSession(o, { modelCode: profile.modelCode, filterService: profile.service, services: [profile.service], channels: [{ id: "atom", writeWithResponse: true, protocol: { service: profile.service, command: profile.command, response: profile.notify, maxWriteBytes: 32, maxNotifyBytes: 8195 } }] });
  let sequence = 0;
  const request = async (path) => {
    const token = crypto.getRandomValues(new Uint8Array(2));
    return { token, wire: await session.exchange(encodeAirthingsAtomRequest(path, token), airthingsAtomAssembler()) };
  };
  return Object.freeze({
    get closed() {
      return session.closed;
    },
    ready: Promise.resolve(),
    profile,
    source: session.source,
    current: () => session.transaction(async () => {
      await session.pace();
      const { wire, token } = await request("29999/0/31012"), current = decodeAirthingsAtomCurrent(o.model, wire, token);
      session.markRead();
      return { source: session.source, receivedTimeMs: session.clock(), sequence: sequence++, current };
    }),
    connectivity: () => session.transaction(async () => {
      const { wire, token } = await request("17/0/31100");
      return decodeAirthingsAtomConnectivity(wire, token);
    }),
    information: (field) => {
      if (!["model", "serial", "firmware", "hardware", "manufacturer"].includes(field)) return Promise.reject(new AirthingsError3("input"));
      return session.transaction(() => session.information(field));
    },
    close: session.close
  });
}

// src/integrations/airthings/atom-device.ts
function airthingsAtomDevice(model, input) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input))) throw new AirthingsError4("input");
  const fields = {};
  for (const k of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, k);
    if (typeof k !== "string" || k === "model" || k === "signal" || !d.enumerable || !("value" in d)) throw new AirthingsError4("input");
    fields[k] = d.value;
  }
  const options = airthingsAtomOptions({ ...fields, model }), routes = { profile: { readerKey: "profile", read: async (c) => c.profile, select: (r) => r }, temperature: { read: (c) => c.current(), select: (r) => r.current.temperature } };
  if (model !== "corentium-home2") routes.pressure = { read: (c) => c.current(), select: (r) => "pressure" in r.current ? r.current.pressure : void 0 };
  const base = pullDevice({ id: `airthings-${model}`, transport: "bluetooth", routes, connect: (setup, signal) => connectAirthingsAtom({ ...options, ...setup, signal }) });
  return Object.freeze({ ...base, async setup(input2, context) {
    if (!input2 || typeof input2 !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input2))) throw new AirthingsError4("input");
    const setup = {};
    for (const k of Reflect.ownKeys(input2)) {
      const d = Object.getOwnPropertyDescriptor(input2, k);
      if (typeof k !== "string" || !["device", "bluetooth", "bluetoothReady"].includes(k) || !d.enumerable || !("value" in d)) throw new AirthingsError4("input");
      setup[k] = d.value;
    }
    if (options.device && setup.device && options.device !== setup.device || options.bluetooth && setup.bluetooth && options.bluetooth !== setup.bluetooth) throw new AirthingsError4("ownership");
    const ready = setup.bluetoothReady ?? options.bluetoothReady;
    if (ready !== void 0 && typeof ready !== "boolean") throw new AirthingsError4("input");
    if (ready === false) return healthAction({ kind: "bluetooth", description: "Use a supported Wave Enhance or Corentium Home2 in BLE mode,free of another connection. Supply its observed Atom service UUID;SmartLink is a separate route. Clear the false bluetoothReady hint or set true once available." });
    return base.setup(setup, context);
  } });
}
export {
  AirthingsError5 as AirthingsError,
  airthingsAtomAssembler,
  airthingsAtomDevice,
  airthingsAtomModels,
  airthingsAtomProfile,
  airthingsAtomUuids,
  connectAirthingsAtom,
  decodeAirthingsAtomConnectivity,
  decodeAirthingsAtomCurrent,
  encodeAirthingsAtomRequest
};
