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

// src/integrations/android-haptics/view-client.ts
import { ownCueSession } from "./haptics-cue-session.js";

// src/integrations/android-haptics/view-catalog.ts
var constants = [
  { name: "LONG_PRESS", id: 0, minSdk: 3 },
  { name: "VIRTUAL_KEY", id: 1, minSdk: 5 },
  { name: "KEYBOARD_TAP", id: 3, minSdk: 8 },
  { name: "CLOCK_TICK", id: 4, minSdk: 21 },
  { name: "CONTEXT_CLICK", id: 6, minSdk: 23 },
  { name: "KEYBOARD_PRESS", id: 3, minSdk: 27 },
  { name: "KEYBOARD_RELEASE", id: 7, minSdk: 27 },
  { name: "VIRTUAL_KEY_RELEASE", id: 8, minSdk: 27 },
  { name: "TEXT_HANDLE_MOVE", id: 9, minSdk: 27 },
  { name: "GESTURE_START", id: 12, minSdk: 30 },
  { name: "GESTURE_END", id: 13, minSdk: 30 },
  { name: "CONFIRM", id: 16, minSdk: 30 },
  { name: "REJECT", id: 17, minSdk: 30 },
  { name: "NO_HAPTICS", id: -1, minSdk: 34 },
  { name: "TOGGLE_ON", id: 21, minSdk: 34 },
  { name: "TOGGLE_OFF", id: 22, minSdk: 34 },
  { name: "GESTURE_THRESHOLD_ACTIVATE", id: 23, minSdk: 34 },
  { name: "GESTURE_THRESHOLD_DEACTIVATE", id: 24, minSdk: 34 },
  { name: "DRAG_START", id: 25, minSdk: 34 },
  { name: "SEGMENT_TICK", id: 26, minSdk: 34 },
  { name: "SEGMENT_FREQUENT_TICK", id: 27, minSdk: 34 }
];
var androidViewFeedbackConstants = Object.freeze(
  constants.map((row) => Object.freeze(row))
);

// src/integrations/android-haptics/view-types.ts
var AndroidViewFeedbackError = class extends Error {
  constructor(code, native) {
    super("Android view feedback " + code);
    this.code = code;
    this.native = native;
    this.name = "AndroidViewFeedbackError";
  }
  code;
  native;
};

// src/integrations/android-haptics/view-client.ts
var androidViewFeedbackFields = (v, keys) => hapticsFields(v, keys, () => new AndroidViewFeedbackError("input"));
var state = (v) => !!v && [
  "hostActive",
  "viewAttached",
  "shown",
  "windowVisible",
  "windowFocused",
  "hapticFeedbackEnabled"
].every(
  (k) => typeof v[k] === "boolean"
);
async function connectAndroidViewFeedback(input, signal) {
  const o = androidViewFeedbackFields(input, [
    "bridge",
    "signal",
    "requestTimeoutMs",
    "closeTimeoutMs",
    "clock"
  ]), bridge = input.bridge;
  if (!bridge || typeof bridge.request !== "function") throw new AndroidViewFeedbackError("input");
  if (o.clock !== void 0 && typeof o.clock !== "function")
    throw new AndroidViewFeedbackError("input");
  const clock = input.clock ?? Date.now, time = (n) => typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
  const budget = (v, d) => {
    const n = v ?? d;
    if (!Number.isSafeInteger(n) || Number(n) < 1 || Number(n) > 6e4)
      throw new AndroidViewFeedbackError("input");
    return Number(n);
  };
  const signals = [input.signal, signal, bridge.signal].filter(
    (s) => s !== void 0
  );
  for (const s of signals) assertHapticsSignal(s, () => new AndroidViewFeedbackError("input"));
  const requestMs = budget(o.requestTimeoutMs, 5e3);
  const owner = await ownCueSession({
    target: bridge,
    open: () => bridge.request("open", {}),
    close: (session) => bridge.request("close", { session }),
    requestMs,
    closeMs: budget(o.closeTimeoutMs, 2e3),
    signals,
    error: (code, raw) => raw instanceof AndroidViewFeedbackError ? raw : new AndroidViewFeedbackError(code, raw),
    validOpen: (v) => {
      if (!v || !v.session || typeof v.session !== "string" || !state(v.state) || !v.capabilities || !time(v.nativeTimeMs))
        return false;
      const c = v.capabilities;
      return c.platform === "android" && typeof c.watchDevice === "boolean" && Number.isSafeInteger(c.sdkInt) && c.sdkInt >= 26 && c.physicalOutput === "unknown" && c.physicalStop === false && c.completion === false && c.requiresHostUserAction === true && c.maxPendingRequests === 16 && c.maximumFutureDeadlineMs === 6e4 && Array.isArray(c.constants) && c.constants.length <= androidViewFeedbackConstants.length && new Set(c.constants.map((r) => r?.name)).size === c.constants.length && c.constants.every(
        (r) => !!r && androidViewFeedbackConstants.some(
          (k) => k.name === r.name && k.id === r.id && k.minSdk === r.minSdk && k.minSdk <= c.sdkInt
        )
      ) && androidViewFeedbackConstants.filter((k) => k.minSdk <= c.sdkInt).every((k) => c.constants.some((r) => r.name === k.name));
    },
    validClose: (v, s) => !!v && v.session === s && v.released === true && v.outputStop === "unsupported"
  });
  const constants2 = new Map(
    owner.opened.capabilities.constants.map((r) => [
      r.name,
      Object.freeze({ ...r })
    ])
  );
  const connection = {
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
      const r = androidViewFeedbackFields(request, ["type", "flags"]);
      if (!androidViewFeedbackConstants.some((k) => k.name === r.type) || Object.hasOwn(r, "flags") && (!Number.isInteger(r.flags) || Number(r.flags) < 0 || Number(r.flags) > 3))
        throw new AndroidViewFeedbackError("input");
      const descriptor = constants2.get(r.type);
      if (!descriptor) throw new AndroidViewFeedbackError("unsupported");
      const cue = Object.freeze({
        type: descriptor.name,
        ...Object.hasOwn(r, "flags") ? { flags: r.flags } : {}
      });
      return owner.run(async (session) => {
        const now = clock();
        if (!time(now) || !Number.isSafeInteger(now + requestMs))
          throw new AndroidViewFeedbackError("input");
        const raw = await bridge.request("play", {
          session,
          cue,
          expiresAtMs: now + requestMs
        });
        if (!raw || raw.session !== session || raw.type !== cue.type || raw.id !== descriptor.id || raw.flags !== (cue.flags ?? 0) || raw.method !== "performHapticFeedback" || typeof raw.performed !== "boolean" || raw.userActionAuthorized !== true || !time(raw.nativeTimeMs))
          throw new AndroidViewFeedbackError("protocol");
        return raw;
      }, signal2);
    },
    async snapshot(signal2) {
      return owner.run(async (session) => {
        const raw = await bridge.request("snapshot", { session });
        if (!raw || raw.session !== session || !state(raw.state) || !time(raw.nativeTimeMs) || !time(raw.uptimeMs))
          throw new AndroidViewFeedbackError("protocol");
        return raw;
      }, signal2);
    }
  };
  return Object.freeze(connection);
}

// src/integrations/android-haptics/view-device.ts
import { healthReady, healthReading } from "../api/index.js";
function androidViewFeedbackDevice(options) {
  let active, lastClose, starting = false;
  return Object.freeze({
    id: "android-view-feedback",
    transport: "android-view-feedback",
    api: Object.freeze({
      connection() {
        if (!active || active.closed) throw new AndroidViewFeedbackError("closed");
        return active;
      },
      get lastCloseResult() {
        return lastClose;
      }
    }),
    async setup(r, c) {
      androidViewFeedbackFields(r, []);
      if (starting || active && !active.closed) throw new AndroidViewFeedbackError("busy");
      starting = true;
      try {
        active = await connectAndroidViewFeedback(options, c.signal);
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
      androidViewFeedbackFields(r ?? {}, []);
      if (c.signal.aborted) throw new AndroidViewFeedbackError("aborted");
      return healthReading(c.session.profile(), c.session.api.opened);
    },
    commands: Object.freeze({
      play: (r, c) => c.session.play(r, c.signal),
      snapshot: (r, c) => {
        androidViewFeedbackFields(r ?? {}, []);
        return c.session.snapshot(c.signal);
      }
    })
  });
}

// src/integrations/android-haptics/view-host.ts
var cache = /* @__PURE__ */ new WeakMap();
function createAndroidViewFeedbackBridge(host) {
  if (!host || typeof host.request !== "function") throw new AndroidViewFeedbackError("unavailable");
  const old = cache.get(host);
  if (old) return old;
  const bridge = Object.freeze({
    host,
    signal: host.signal,
    async request(method, request) {
      let raw;
      try {
        raw = await host.request(method, request);
      } catch (e) {
        throw new AndroidViewFeedbackError("native", e);
      }
      if (!raw || typeof raw !== "object" || typeof raw.ok !== "boolean")
        throw new AndroidViewFeedbackError("protocol");
      const r = raw;
      if (!r.ok) throw new AndroidViewFeedbackError("native", r.error);
      return r.value;
    }
  });
  cache.set(host, bridge);
  return bridge;
}

// src/integrations/android-haptics/view-port.ts
import {
  createHapticsMessagePortHost,
  installHapticsBootstrap,
  waitForHapticsHost
} from "./haptics-port.js";
var fields = (v, keys) => hapticsFields(v, keys, () => new AndroidViewFeedbackError("input"));
function text(v, max) {
  if (typeof v !== "string" || !v.length || v.length > max)
    throw new AndroidViewFeedbackError("input");
  return v;
}
function capture(method, value) {
  if (method === "open") {
    fields(value, []);
    return {};
  }
  if (method === "snapshot" || method === "close") {
    const r2 = fields(value, ["session"]);
    return { session: text(r2.session, 256) };
  }
  if (method !== "play") throw new AndroidViewFeedbackError("input");
  const r = fields(value, ["session", "cue", "expiresAtMs"]), cue = fields(r.cue, ["type", "flags"]);
  const type = text(cue.type, 64);
  if (Object.hasOwn(cue, "flags") && (!Number.isInteger(cue.flags) || Number(cue.flags) < 0 || Number(cue.flags) > 3))
    throw new AndroidViewFeedbackError("input");
  if (!Number.isSafeInteger(r.expiresAtMs) || Number(r.expiresAtMs) < 0)
    throw new AndroidViewFeedbackError("input");
  return {
    session: text(r.session, 256),
    cue: { type, ...Object.hasOwn(cue, "flags") ? { flags: cue.flags } : {} },
    expiresAtMs: r.expiresAtMs
  };
}
var spec = Object.freeze({
  protocol: "view-feedback",
  channel: "health-codec.android-view-feedback",
  armName: "__healthCodecAndroidViewBootstrap",
  maxUnits: 8192,
  maxValues: 512,
  maxDepth: 8,
  capture,
  error: AndroidViewFeedbackError
});
function createAndroidViewFeedbackPortHost(port, token) {
  return createHapticsMessagePortHost(
    port,
    token,
    spec
  );
}
function installAndroidViewFeedbackBootstrap(window, options) {
  return installHapticsBootstrap(
    window,
    options,
    spec
  );
}
function waitForAndroidViewFeedbackHost(window, options = {}) {
  return waitForHapticsHost(window, options, spec);
}
export {
  AndroidViewFeedbackError,
  androidViewFeedbackConstants,
  androidViewFeedbackDevice,
  connectAndroidViewFeedback,
  createAndroidViewFeedbackBridge,
  createAndroidViewFeedbackPortHost,
  installAndroidViewFeedbackBootstrap,
  waitForAndroidViewFeedbackHost
};
