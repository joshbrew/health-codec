// src/integrations/haply/device.ts
import { pullDevice } from "../api/pull.js";
import { healthReading } from "../api/index.js";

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

// src/integrations/haply/input.ts
import { HaplyError } from "./haply.js";
import { HaplyError as HaplyError2 } from "./haply.js";
var fail = (code) => {
  throw new HaplyError(code);
};
var fields = (v, keys) => hapticsFields(v, keys, () => new HaplyError("input"));
var bound = (v, d, max) => {
  const n = v === void 0 ? d : v;
  return typeof n === "number" && Number.isSafeInteger(n) && n >= 1 && n <= max ? n : fail("input");
};
function limits(input = {}) {
  const o = fields(input, ["maxBytes", "maxValues", "maxDepth", "maxValidationSteps"]);
  return { maxBytes: bound(o.maxBytes, 1048576, 16777216), maxValues: bound(o.maxValues, 65536, 1048576), maxDepth: bound(o.maxDepth, 32, 128), maxValidationSteps: bound(o.maxValidationSteps, 1048576, 16777216) };
}
var prototype = Object.getPrototypeOf(Uint8Array.prototype);
var intrinsic = (key) => Object.getOwnPropertyDescriptor(prototype, key).get;
var tag = intrinsic(Symbol.toStringTag);
var bufferOf = intrinsic("buffer");
var offsetOf = intrinsic("byteOffset");
var sizeOf = intrinsic("byteLength");
var encoder = new TextEncoder();
var decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
function identifier(v) {
  return typeof v === "string" && v.length > 0 && v.length <= 1024 && !/[\x00-\x1f\x7f]/.test(v) ? v : fail("format");
}

// src/integrations/haply/device.ts
import { connectHaply, connectHaplyEvents } from "./haply-connection.js";

// src/integrations/haply/connection-options.ts
import { HaplyError as HaplyError3 } from "./haply.js";
import { haplyProbe } from "./haply.js";
var bad = (code) => {
  throw new HaplyError3(code);
};
var number = (v, d, min, max) => {
  const n = v === void 0 ? d : v;
  return typeof n === "number" && Number.isSafeInteger(n) && n >= min && n <= max ? n : bad("input");
};
function endpoint(input, protocols) {
  if (typeof input !== "string") return bad("input");
  let url;
  try {
    url = new URL(input);
  } catch {
    return bad("input");
  }
  if (!protocols.includes(url.protocol) || !url.hostname || url.username || url.password || url.search || url.hash || url.pathname !== "/") return bad("input");
  return url;
}
var baseKeys = ["url", "expectedServiceVersion", "fetch", "socketFactory", "signal", "timeoutMs", "closeTimeoutMs", "maxVersionBytes", "maxSendBytes", "maxBytes", "maxValues", "maxDepth", "maxValidationSteps", "onObservation"];
function snapshotHaplyOptions(input, mode) {
  const o = fields(input, [...baseKeys, ...mode === "state" ? ["selection", "endpointAccess", "configurationPolicy"] : ["serviceUrl", "serviceWideAccess", "maxQueuedEvents", "maxQueuedEventBytes"]]), url = endpoint(o.url, ["ws:", "wss:"]);
  if (typeof o.expectedServiceVersion !== "string" || !/^3\.5\.(?:0|[1-9]\d*)(?:-[\da-zA-Z.-]+)?(?:\+[\da-zA-Z.-]+)?$/.test(o.expectedServiceVersion)) return bad("input");
  for (const key of ["fetch", "socketFactory", "onObservation"]) if (o[key] !== void 0 && typeof o[key] !== "function") return bad("input");
  assertHapticsSignal(o.signal, () => new HaplyError3("input"));
  const decode = limits(Object.fromEntries(["maxBytes", "maxValues", "maxDepth", "maxValidationSteps"].filter((k) => o[k] !== void 0).map((k) => [k, o[k]])));
  let service, selection;
  if (mode === "state") {
    if (o.endpointAccess !== true || o.configurationPolicy !== void 0 && !["pin", "follow"].includes(o.configurationPolicy)) return bad("input");
    const s = fields(o.selection, ["family", "deviceId"]);
    haplyProbe(s);
    selection = Object.freeze({ family: s.family, deviceId: identifier(s.deviceId) });
    service = new URL(url);
    service.protocol = url.protocol === "wss:" ? "https:" : "http:";
  } else {
    if (o.serviceWideAccess !== true) return bad("input");
    service = endpoint(o.serviceUrl, ["http:", "https:"]);
    if (service.hostname !== url.hostname || service.protocol === "https:" !== (url.protocol === "wss:")) return bad("input");
  }
  return Object.freeze({
    mode,
    url: url.href,
    serviceUrl: service.href,
    versionUrl: new URL("version", service).href,
    expectedServiceVersion: o.expectedServiceVersion,
    fetch: o.fetch,
    socketFactory: o.socketFactory,
    signal: o.signal,
    observer: o.onObservation,
    selection,
    configurationPolicy: o.configurationPolicy ?? "pin",
    decode,
    timeoutMs: number(o.timeoutMs, 1e4, 1, 3e5),
    closeTimeoutMs: number(o.closeTimeoutMs, 2e3, 1, 3e4),
    maxVersionBytes: number(o.maxVersionBytes, 16384, 256, 1048576),
    maxSendBytes: number(o.maxSendBytes, 65536, 128, 1048576),
    maxQueuedEvents: mode === "events" ? number(o.maxQueuedEvents, 32, 1, 4096) : 1,
    maxQueuedEventBytes: mode === "events" ? number(o.maxQueuedEventBytes, 1048576, 32, 33554432) : decode.maxBytes
  });
}

// src/integrations/haply/device.ts
function setup(input) {
  fields(input ?? {}, []);
}
function haplyDevice(options) {
  const c = snapshotHaplyOptions(options, "state"), pinned = { ...options, ...c.decode, url: c.url, selection: c.selection };
  const routes = { activity: { read: (connection) => connection.read(), select: (reading) => reading.device } };
  const base = pullDevice({
    id: "haply",
    transport: "native",
    async connect(input, signal) {
      setup(input);
      const life = c.signal ? AbortSignal.any([signal, c.signal]) : signal;
      return connectHaply({ ...pinned, signal: life });
    },
    routes
  });
  return Object.freeze({
    ...base,
    getProfile(request, context) {
      setup(request);
      return healthReading(context.session.profile(), { inventory: context.session.api.inventory, version: context.session.api.versionRaw });
    },
    /** Complete startup inventory snapshot,not a background refresh or current physical-device scan. */
    getDevices(request, context) {
      setup(request);
      return healthReading(context.session.api.inventory.packet, context.session.api.inventory);
    },
    commands: Object.freeze({ status(request, context) {
      setup(request);
      return context.session.status();
    } })
  });
}
function haplyEventsDevice(options) {
  const c = snapshotHaplyOptions(options, "events"), pinned = { ...options, ...c.decode, url: c.url, serviceUrl: c.serviceUrl };
  const routes = { events: { read: (connection) => connection.read(), select: (event) => event.packet } };
  const base = pullDevice({
    id: "haply-events",
    transport: "native",
    async connect(input, signal) {
      setup(input);
      const life = c.signal ? AbortSignal.any([signal, c.signal]) : signal;
      return connectHaplyEvents({ ...pinned, signal: life });
    },
    routes
  });
  return Object.freeze({
    ...base,
    getProfile(request, context) {
      setup(request);
      return healthReading(context.session.profile(), context.session.api.versionRaw);
    },
    commands: Object.freeze({ status(request, context) {
      setup(request);
      return context.session.status();
    } })
  });
}
export {
  haplyDevice,
  haplyEventsDevice
};
