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

// src/integrations/apple-haptics/appkit-client.ts
import { ownCueSession } from "./haptics-cue-session.js";

// src/integrations/apple-haptics/appkit-types.ts
var AppKitFeedbackError = class extends Error {
  constructor(code, native) {
    super(`AppKit feedback ${code}`);
    this.code = code;
    this.native = native;
    this.name = "AppKitFeedbackError";
  }
  code;
  native;
};

// src/integrations/apple-haptics/appkit-client.ts
var patterns = ["generic", "alignment", "levelChange"];
var times = ["default", "now", "drawCompleted"];
var appKitFeedbackFields = (v, keys) => hapticsFields(v, keys, () => new AppKitFeedbackError("input"));
var state = (v) => !!v && typeof v.applicationActive === "boolean" && typeof v.viewAttached === "boolean";
async function connectAppKitFeedback(input, signal) {
  const o = appKitFeedbackFields(input, [
    "bridge",
    "signal",
    "requestTimeoutMs",
    "closeTimeoutMs"
  ]), bridge = input.bridge;
  if (!bridge || typeof bridge.request !== "function") throw new AppKitFeedbackError("input");
  const budget = (v, d) => {
    const n = v ?? d;
    if (!Number.isSafeInteger(n) || Number(n) < 1 || Number(n) > 6e4)
      throw new AppKitFeedbackError("input");
    return Number(n);
  };
  const signals = [input.signal, signal].filter(
    (s) => s !== void 0
  );
  for (const s of signals) assertHapticsSignal(s, () => new AppKitFeedbackError("input"));
  const owner = await ownCueSession({
    target: bridge,
    open: () => bridge.request("open", {}),
    close: (session) => bridge.request("close", { session }),
    requestMs: budget(o.requestTimeoutMs, 5e3),
    closeMs: budget(o.closeTimeoutMs, 2e3),
    signals,
    error: (code, raw) => raw instanceof AppKitFeedbackError ? raw : new AppKitFeedbackError(code, raw),
    validOpen: (v) => !!v && typeof v.session === "string" && !!v.session && state(v.state) && !!v.capabilities && v.capabilities.platform === "macos" && v.capabilities.physicalOutput === "unknown" && v.capabilities.physicalStop === false && v.capabilities.completion === false && v.capabilities.requiresHostUserAction === true && v.capabilities.nativeAlignmentFilter === true && Array.isArray(v.capabilities.patterns) && v.capabilities.patterns.length === 3 && patterns.every((p) => v.capabilities.patterns.includes(p)) && Array.isArray(v.capabilities.performanceTimes) && v.capabilities.performanceTimes.length === 3 && times.every((t) => v.capabilities.performanceTimes.includes(t)),
    validClose: (v, s) => !!v && v.session === s && v.released === true && v.outputStop === "unsupported" && typeof v.releasedAlignmentFilter === "boolean"
  });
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
      const r = appKitFeedbackFields(request, ["pattern", "performanceTime"]);
      if (!patterns.includes(r.pattern) || !times.includes(r.performanceTime))
        throw new AppKitFeedbackError("input");
      const cue = Object.freeze({
        pattern: r.pattern,
        performanceTime: r.performanceTime
      });
      return owner.run(async (session) => {
        const raw = await bridge.request("play", { session, cue });
        if (!raw || raw.session !== session || raw.pattern !== cue.pattern || raw.performanceTime !== cue.performanceTime || raw.method !== "perform" || raw.accepted !== true || raw.userActionAuthorized !== true)
          throw new AppKitFeedbackError("protocol");
        return raw;
      }, signal2);
    },
    async snapshot(signal2) {
      return owner.run(async (session) => {
        const raw = await bridge.request("snapshot", { session });
        if (!raw || raw.session !== session || !state(raw.state) || typeof raw.alignmentFilterAllocated !== "boolean")
          throw new AppKitFeedbackError("protocol");
        return raw;
      }, signal2);
    }
  };
  return Object.freeze(c);
}

// src/integrations/apple-haptics/appkit-device.ts
import { healthReady, healthReading } from "../api/index.js";
function appKitFeedbackDevice(options) {
  let active, lastClose, starting = false;
  return Object.freeze({
    id: "apple-appkit-feedback",
    transport: "apple-appkit",
    api: Object.freeze({
      connection() {
        if (!active || active.closed) throw new AppKitFeedbackError("closed");
        return active;
      },
      get lastCloseResult() {
        return lastClose;
      }
    }),
    async setup(r, c) {
      appKitFeedbackFields(r, []);
      if (starting || active && !active.closed) throw new AppKitFeedbackError("busy");
      starting = true;
      try {
        active = await connectAppKitFeedback(options, c.signal);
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
      appKitFeedbackFields(r ?? {}, []);
      if (c.signal.aborted) throw new AppKitFeedbackError("aborted");
      return healthReading(c.session.profile(), c.session.api.opened);
    },
    commands: Object.freeze({
      play: (r, c) => c.session.play(r, c.signal),
      snapshot: (r, c) => {
        appKitFeedbackFields(r ?? {}, []);
        return c.session.snapshot(c.signal);
      }
    })
  });
}

// src/integrations/apple-haptics/appkit-webkit.ts
var cache = /* @__PURE__ */ new WeakMap();
function createWebKitAppKitFeedbackBridge(host) {
  const handler = host?.webkit?.messageHandlers?.healthCodecAppKitFeedback;
  if (!handler || typeof handler.postMessage !== "function")
    throw new AppKitFeedbackError("unavailable");
  const existing = cache.get(handler);
  if (existing) return existing;
  const bridge = Object.freeze({
    async request(method, request) {
      let raw;
      try {
        raw = await handler.postMessage({ method, request });
      } catch (e) {
        throw new AppKitFeedbackError("native", e);
      }
      if (!raw || typeof raw !== "object" || typeof raw.ok !== "boolean")
        throw new AppKitFeedbackError("protocol");
      const r = raw;
      if (!r.ok) throw new AppKitFeedbackError("native", r.error);
      return r.value;
    }
  });
  cache.set(handler, bridge);
  return bridge;
}
export {
  AppKitFeedbackError,
  appKitFeedbackDevice,
  connectAppKitFeedback,
  createWebKitAppKitFeedbackBridge
};
