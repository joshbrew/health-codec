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

// src/integrations/apple-haptics/watchkit-client.ts
import { ownCueSession } from "./haptics-cue-session.js";

// src/integrations/apple-haptics/watchkit-types.ts
var WatchKitFeedbackError = class extends Error {
  constructor(code, native) {
    super(`WatchKit feedback ${code}`);
    this.code = code;
    this.native = native;
    this.name = "WatchKitFeedbackError";
  }
  code;
  native;
};

// src/integrations/apple-haptics/watchkit-client.ts
var types = [
  "notification",
  "directionUp",
  "directionDown",
  "success",
  "failure",
  "retry",
  "start",
  "stop",
  "click",
  "navigationGenericManeuver",
  "navigationLeftTurn",
  "navigationRightTurn",
  "underwaterDepthPrompt",
  "underwaterDepthCriticalPrompt"
];
var watchKitFeedbackFields = (v, keys) => hapticsFields(v, keys, () => new WatchKitFeedbackError("input"));
var state = (s) => !!s && ["active", "inactive", "background", "unknown"].includes(
  s.applicationState
) && [
  "backgroundWorkoutAllowed",
  "heartRateCollectionActive",
  "heartRateInterruptionAllowed"
].every(
  (k) => typeof s[k] === "boolean"
);
var time = (v) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
async function connectWatchKitFeedback(input, signal) {
  const o = watchKitFeedbackFields(input, [
    "bridge",
    "signal",
    "requestTimeoutMs",
    "closeTimeoutMs",
    "clock"
  ]), bridge = input.bridge;
  if (!bridge || typeof bridge.request !== "function" || o.clock !== void 0 && typeof o.clock !== "function")
    throw new WatchKitFeedbackError("input");
  const budget = (v, d) => {
    const n = v ?? d;
    if (!Number.isSafeInteger(n) || Number(n) < 1 || Number(n) > 6e4)
      throw new WatchKitFeedbackError("input");
    return Number(n);
  };
  const requestMs = budget(o.requestTimeoutMs, 5e3), signals = [input.signal, signal].filter(
    (s) => s !== void 0
  ), clock = input.clock ?? Date.now;
  for (const s of signals) assertHapticsSignal(s, () => new WatchKitFeedbackError("input"));
  const owner = await ownCueSession({
    target: bridge,
    open: () => bridge.request("open", {}),
    close: (session) => bridge.request("close", { session }),
    requestMs,
    closeMs: budget(o.closeTimeoutMs, 2e3),
    signals,
    error: (code, raw) => raw instanceof WatchKitFeedbackError ? raw : new WatchKitFeedbackError(code, raw),
    validOpen: (v) => !!v && typeof v.session === "string" && !!v.session && time(v.nativeTimeMs) && state(v.state) && !!v.capabilities && v.capabilities.platform === "watchos" && v.capabilities.physicalOutput === "unknown" && v.capabilities.physicalStop === false && v.capabilities.completion === false && ["block-while-collecting", "host-allows-interruption"].includes(
      v.capabilities.heartRatePolicy
    ) && Number.isFinite(v.capabilities.minimumIntervalMs) && v.capabilities.minimumIntervalMs >= 0 && v.capabilities.minimumIntervalMs <= 6e4 && v.capabilities.maximumFutureDeadlineMs === 6e4 && Array.isArray(v.capabilities.cueTypes) && v.capabilities.cueTypes.length > 0 && v.capabilities.cueTypes.length <= types.length && new Set(v.capabilities.cueTypes).size === v.capabilities.cueTypes.length && v.capabilities.cueTypes.every((t) => types.includes(t)),
    validClose: (v, s) => !!v && v.session === s && v.released === true && v.outputStop === "unsupported"
  });
  const supported = new Set(owner.opened.capabilities.cueTypes);
  const c = {
    api: Object.freeze({ bridge, opened: owner.opened }),
    get closed() {
      return owner.closed;
    },
    get closeResult() {
      return owner.closeResult;
    },
    profile: () => owner.opened,
    close: owner.close,
    async play(request, signal2) {
      const r = watchKitFeedbackFields(request, ["type"]);
      if (!types.includes(r.type)) throw new WatchKitFeedbackError("input");
      if (!supported.has(r.type)) throw new WatchKitFeedbackError("unsupported");
      return owner.run(async (session) => {
        const now = clock();
        if (!time(now) || !Number.isSafeInteger(now + requestMs))
          throw new WatchKitFeedbackError("input");
        const raw = await bridge.request("play", {
          session,
          type: r.type,
          expiresAtMs: now + requestMs
        });
        if (!raw || raw.session !== session || raw.type !== r.type || raw.accepted !== true || raw.method !== "play" || !state(raw.state) || !time(raw.nativeTimeMs))
          throw new WatchKitFeedbackError("protocol");
        return raw;
      }, signal2);
    },
    async snapshot(signal2) {
      return owner.run(async (session) => {
        const raw = await bridge.request("snapshot", { session });
        if (!raw || raw.session !== session || !state(raw.state) || !time(raw.nativeTimeMs) || typeof raw.uptimeMs !== "number" || !Number.isFinite(raw.uptimeMs) || raw.uptimeMs < 0 || raw.lastCueUptimeMs !== void 0 && (typeof raw.lastCueUptimeMs !== "number" || !Number.isFinite(raw.lastCueUptimeMs) || raw.lastCueUptimeMs < 0 || raw.lastCueUptimeMs > raw.uptimeMs))
          throw new WatchKitFeedbackError("protocol");
        return raw;
      }, signal2);
    }
  };
  return Object.freeze(c);
}

// src/integrations/apple-haptics/watchkit-device.ts
import { healthReady, healthReading } from "../api/index.js";
function watchKitFeedbackDevice(options) {
  let active, lastClose, starting = false;
  return Object.freeze({
    id: "apple-watchkit-feedback",
    transport: "apple-watchkit",
    api: Object.freeze({
      connection() {
        if (!active || active.closed) throw new WatchKitFeedbackError("closed");
        return active;
      },
      get lastCloseResult() {
        return lastClose;
      }
    }),
    async setup(r, c) {
      watchKitFeedbackFields(r, []);
      if (starting || active && !active.closed) throw new WatchKitFeedbackError("busy");
      starting = true;
      try {
        active = await connectWatchKitFeedback(options, c.signal);
        return healthReady(active);
      } finally {
        starting = false;
      }
    },
    async disconnect(c) {
      lastClose = await c.session.close();
      if (active === c.session) active = void 0;
    },
    async getProfile(r, c) {
      watchKitFeedbackFields(r ?? {}, []);
      if (c.signal.aborted) throw new WatchKitFeedbackError("aborted");
      return healthReading(c.session.profile(), c.session.api.opened);
    },
    commands: Object.freeze({
      play: (r, c) => c.session.play(r, c.signal),
      snapshot: (r, c) => {
        watchKitFeedbackFields(r ?? {}, []);
        return c.session.snapshot(c.signal);
      }
    })
  });
}

// src/integrations/apple-haptics/watchkit-webkit.ts
var cache = /* @__PURE__ */ new WeakMap();
function createWebKitWatchKitFeedbackBridge(host) {
  const handler = host?.webkit?.messageHandlers?.healthCodecWatchKitFeedback;
  if (!handler || typeof handler.postMessage !== "function")
    throw new WatchKitFeedbackError("unavailable");
  const existing = cache.get(handler);
  if (existing) return existing;
  const bridge = Object.freeze({
    async request(method, request) {
      let raw;
      try {
        raw = await handler.postMessage({ method, request });
      } catch (e) {
        throw new WatchKitFeedbackError("native", e);
      }
      if (!raw || typeof raw !== "object" || typeof raw.ok !== "boolean")
        throw new WatchKitFeedbackError("protocol");
      const r = raw;
      if (!r.ok) throw new WatchKitFeedbackError("native", r.error);
      return r.value;
    }
  });
  cache.set(handler, bridge);
  return bridge;
}
export {
  WatchKitFeedbackError,
  connectWatchKitFeedback,
  createWebKitWatchKitFeedbackBridge,
  watchKitFeedbackDevice
};
