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

// src/integrations/apple-haptics/uikit-client.ts
import { ownCueSession } from "./haptics-cue-session.js";

// src/integrations/apple-haptics/uikit-types.ts
var UIKitFeedbackError = class extends Error {
  constructor(code, native) {
    super(`UIKit feedback ${code}`);
    this.code = code;
    this.native = native;
    this.name = "UIKitFeedbackError";
  }
  code;
  native;
};

// src/integrations/apple-haptics/uikit-client.ts
var uikitFeedbackFields = (v, keys) => hapticsFields(v, keys, () => new UIKitFeedbackError("input"));
var styles = ["light", "medium", "heavy", "soft", "rigid"];
var notifications = ["success", "warning", "error"];
function generator(value) {
  const v = uikitFeedbackFields(value, ["kind", "style"]);
  if (!["impact", "notification", "selection", "canvas"].includes(
    v.kind
  ))
    throw new UIKitFeedbackError("input");
  if (v.kind === "impact") {
    if (!styles.includes(v.style)) throw new UIKitFeedbackError("input");
    return Object.freeze({
      kind: "impact",
      style: v.style
    });
  }
  if (Object.hasOwn(v, "style")) throw new UIKitFeedbackError("input");
  return Object.freeze({ kind: v.kind });
}
function cue(value, caps) {
  const kind = uikitFeedbackFields(value, [
    "kind",
    "style",
    "intensity",
    "at",
    "type",
    "event"
  ]).kind;
  const fields = kind === "impact" ? ["kind", "style", "intensity", "at"] : kind === "notification" ? ["kind", "type", "at"] : kind === "selection" ? ["kind", "at"] : kind === "canvas" ? ["kind", "event", "at"] : [];
  const v = uikitFeedbackFields(value, fields);
  generator(kind === "impact" ? { kind, style: v.style } : { kind });
  if (kind === "impact" && Object.hasOwn(v, "intensity") && (typeof v.intensity !== "number" || !Number.isFinite(v.intensity) || v.intensity < 0 || v.intensity > 1))
    throw new UIKitFeedbackError("input");
  if (kind === "notification" && !notifications.includes(v.type))
    throw new UIKitFeedbackError("input");
  if (kind === "canvas" && !["alignment", "pathCompleted"].includes(v.event))
    throw new UIKitFeedbackError("input");
  let at;
  if (Object.hasOwn(v, "at")) {
    const p = uikitFeedbackFields(v.at, ["x", "y"]);
    if (typeof p.x !== "number" || !Number.isFinite(p.x) || typeof p.y !== "number" || !Number.isFinite(p.y))
      throw new UIKitFeedbackError("input");
    at = Object.freeze({ x: p.x, y: p.y });
  }
  if (kind === "canvas" && !at) throw new UIKitFeedbackError("input");
  if (kind === "canvas" && !caps.canvas || at && !caps.location)
    throw new UIKitFeedbackError("unsupported");
  return Object.freeze({
    ...v,
    ...at ? { at } : {}
  });
}
async function connectUIKitFeedback(input, signal) {
  const o = uikitFeedbackFields(input, [
    "bridge",
    "signal",
    "requestTimeoutMs",
    "closeTimeoutMs"
  ]), bridge = input.bridge;
  if (!bridge || typeof bridge.request !== "function") throw new UIKitFeedbackError("input");
  const budget = (v, d) => {
    const n = v ?? d;
    if (!Number.isSafeInteger(n) || Number(n) < 1 || Number(n) > 6e4)
      throw new UIKitFeedbackError("input");
    return Number(n);
  };
  const signals = [input.signal, signal].filter(
    (s) => s !== void 0
  );
  for (const s of signals) assertHapticsSignal(s, () => new UIKitFeedbackError("input"));
  const owner = await ownCueSession({
    target: bridge,
    open: () => bridge.request("open", {}),
    close: (session) => bridge.request("close", { session }),
    requestMs: budget(o.requestTimeoutMs, 5e3),
    closeMs: budget(o.closeTimeoutMs, 2e3),
    signals,
    error: (code, raw) => raw instanceof UIKitFeedbackError ? raw : new UIKitFeedbackError(code, raw),
    validOpen: (v) => !!v && typeof v.session === "string" && !!v.session && !!v.capabilities && ["ios", "mac-catalyst"].includes(v.capabilities.platform) && ["viewBound", "location", "canvas"].every(
      (k) => typeof v.capabilities[k] === "boolean"
    ) && v.capabilities.physicalOutput === "unknown" && v.capabilities.physicalStop === false && v.capabilities.completion === false && Number.isSafeInteger(v.capabilities.maxGenerators) && v.capabilities.maxGenerators === 8 && Array.isArray(v.capabilities.impactStyles) && styles.every((s) => v.capabilities.impactStyles.includes(s)) && Array.isArray(v.capabilities.notificationTypes) && notifications.every(
      (s) => v.capabilities.notificationTypes.includes(s)
    ),
    validClose: (v, s) => !!v && v.session === s && v.released === true && v.outputStop === "unsupported" && Number.isSafeInteger(v.releasedGenerators) && v.releasedGenerators >= 0 && v.releasedGenerators <= 8
  });
  const caps = Object.freeze({
    ...owner.opened.capabilities,
    impactStyles: Object.freeze([...owner.opened.capabilities.impactStyles]),
    notificationTypes: Object.freeze([
      ...owner.opened.capabilities.notificationTypes
    ])
  });
  function receipt(raw, expected) {
    if (!raw || raw.session !== owner.session || raw.accepted !== true || !expected.includes(raw.method) || !Number.isSafeInteger(raw.generators) || raw.generators < 0 || raw.generators > 8)
      throw new UIKitFeedbackError("protocol");
    return raw;
  }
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
    async prepare(request, s) {
      const g = generator(request);
      if (g.kind === "canvas" && !caps.canvas)
        return Promise.reject(new UIKitFeedbackError("unsupported"));
      return owner.run(
        async (session) => receipt(await bridge.request("prepare", { session, generator: g }), [
          "prepare"
        ]),
        s
      );
    },
    async play(request, s) {
      const c = cue(request, caps), method = c.kind === "impact" ? "impactOccurred" : c.kind === "notification" ? "notificationOccurred" : c.kind === "selection" ? "selectionChanged" : c.event === "alignment" ? "alignmentOccurred" : "pathCompleted";
      return owner.run(
        async (session) => receipt(await bridge.request("play", { session, cue: c }), [method]),
        s
      );
    },
    async release(request, s) {
      const g = generator(request);
      return owner.run(
        async (session) => receipt(await bridge.request("release", { session, generator: g }), [
          "release"
        ]),
        s
      );
    },
    async snapshot(s) {
      return owner.run(async (session) => {
        const raw = await bridge.request("snapshot", { session });
        if (!raw || raw.session !== session || !Number.isSafeInteger(raw.generators) || raw.generators < 0 || raw.generators > 8 || !Array.isArray(raw.generatorKeys) || raw.generatorKeys.length !== raw.generators || raw.generatorKeys.some((k) => typeof k !== "string"))
          throw new UIKitFeedbackError("protocol");
        return raw;
      }, s);
    }
  };
  return Object.freeze(connection);
}

// src/integrations/apple-haptics/uikit-device.ts
import { healthReady, healthReading } from "../api/index.js";
function uikitFeedbackDevice(options) {
  let active, lastClose, starting = false;
  return Object.freeze({
    id: "apple-uikit-feedback",
    transport: "apple-uikit",
    api: Object.freeze({
      connection() {
        if (!active || active.closed) throw new UIKitFeedbackError("closed");
        return active;
      },
      get lastCloseResult() {
        return lastClose;
      }
    }),
    async setup(r, c) {
      uikitFeedbackFields(r, []);
      if (starting || active && !active.closed) throw new UIKitFeedbackError("busy");
      starting = true;
      try {
        active = await connectUIKitFeedback(options, c.signal);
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
      uikitFeedbackFields(r ?? {}, []);
      if (c.signal.aborted) throw new UIKitFeedbackError("aborted");
      return healthReading(c.session.profile(), c.session.api.opened);
    },
    commands: Object.freeze({
      play: (r, c) => c.session.play(r, c.signal),
      prepare: (r, c) => c.session.prepare(r, c.signal),
      release: (r, c) => c.session.release(r, c.signal),
      snapshot: (r, c) => {
        uikitFeedbackFields(r ?? {}, []);
        return c.session.snapshot(c.signal);
      }
    })
  });
}

// src/integrations/apple-haptics/uikit-webkit.ts
var cache = /* @__PURE__ */ new WeakMap();
function createWebKitUIKitFeedbackBridge(host) {
  const handler = host?.webkit?.messageHandlers?.healthCodecUIKitFeedback;
  if (!handler || typeof handler.postMessage !== "function")
    throw new UIKitFeedbackError("unavailable");
  const existing = cache.get(handler);
  if (existing) return existing;
  const bridge = Object.freeze({
    async request(method, request) {
      let raw;
      try {
        raw = await handler.postMessage({ method, request });
      } catch (e) {
        throw new UIKitFeedbackError("native", e);
      }
      if (!raw || typeof raw !== "object" || typeof raw.ok !== "boolean")
        throw new UIKitFeedbackError("protocol");
      const reply = raw;
      if (!reply.ok) throw new UIKitFeedbackError("native", reply.error);
      return reply.value;
    }
  });
  cache.set(handler, bridge);
  return bridge;
}
export {
  UIKitFeedbackError,
  connectUIKitFeedback,
  createWebKitUIKitFeedbackBridge,
  uikitFeedbackDevice
};
