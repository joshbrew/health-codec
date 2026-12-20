// src/local/haptics-request.ts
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

// src/integrations/apple-haptics/gamecontroller-client.ts
import { connectAppleHaptics } from "./apple-haptics.js";
import {
  AppleHapticsError as E
} from "./apple-haptics.js";
var gameControllerFields = (value, allowed) => hapticsFields(value, allowed, () => new E("input"));
function gameControllerTarget(value) {
  const r = gameControllerFields(value, ["controllerId", "localityId"]);
  if (typeof r.controllerId !== "string" || !r.controllerId.length || r.controllerId.length > 256 || typeof r.localityId !== "string" || !r.localityId.length || r.localityId.length > 512)
    throw new E("input");
  return Object.freeze({
    controllerId: r.controllerId,
    localityId: r.localityId
  });
}
async function discoverGameControllers(bridge) {
  if (!bridge || typeof bridge.request !== "function") throw new E("input");
  const raw = await bridge.request("discover", {});
  if (!Array.isArray(raw) || raw.length > 64 || new Set(raw.map((c) => c?.id)).size !== raw.length || raw.some((c) => !validController(c)))
    throw new E("protocol");
  return raw;
}
function validController(c) {
  return !!c && typeof c.id === "string" && c.id.length > 0 && c.id.length <= 256 && typeof c.productCategory === "string" && Number.isSafeInteger(c.playerIndex) && typeof c.isSnapshot === "boolean" && (c.vendorName === void 0 || typeof c.vendorName === "string") && Array.isArray(c.supportedLocalities) && c.supportedLocalities.length <= 64 && new Set(c.supportedLocalities.map((l) => l?.id)).size === c.supportedLocalities.length && c.supportedLocalities.every(
    (l) => !!l && typeof l.id === "string" && l.id.length > 0 && l.id.length <= 512 && (l.nativeName === void 0 || [
      "default",
      "all",
      "handles",
      "leftHandle",
      "rightHandle",
      "triggers",
      "leftTrigger",
      "rightTrigger"
    ].includes(l.nativeName))
  );
}
async function connectGameControllerHaptics(input, signal) {
  const fields = gameControllerFields(input, [
    "bridge",
    "target",
    "engine",
    "requestTimeoutMs",
    "closeTimeoutMs",
    "signal",
    "onEvent",
    "onCallbackError"
  ]), target = gameControllerTarget(fields.target), bridge = input.bridge;
  if (!bridge || typeof bridge.request !== "function" || typeof bridge.subscribe !== "function" || typeof bridge.subscribeControllers !== "function")
    throw new E("input");
  if (fields.onEvent !== void 0 && typeof fields.onEvent !== "function")
    throw new E("input");
  const onEvent = input.onEvent;
  const bound = {
    async request(method, request) {
      return method === "open" ? bridge.request("open", { ...request, target }) : method === "capabilities" ? bridge.request("capabilities", { target }) : bridge.request(
        method,
        request
      );
    },
    subscribe(callback) {
      return bridge.subscribe((e) => {
        if (e.controllerId === target.controllerId && e.localityId === target.localityId)
          callback(e);
      });
    }
  };
  const { target: _target, bridge: _bridge, ...options } = input;
  const core = await connectAppleHaptics(
    {
      ...options,
      bridge: bound,
      onEvent: (e) => onEvent?.(e)
    },
    signal
  ), caps = core.profile().capabilities;
  if (caps.scope !== "controller-locality" || caps.controllerId !== target.controllerId || caps.localityId !== target.localityId || caps.supportsHaptics !== true || caps.supportsAudio !== "unknown" || caps.physicalOutput !== "unknown" || caps.parameterAttributes !== "unavailable-for-controller" || !validController(caps.controller) || caps.controller.id !== target.controllerId || !Array.isArray(caps.controller.supportedLocalities) || !caps.controller.supportedLocalities.some((l) => l.id === target.localityId)) {
    await core.close();
    throw new E("protocol");
  }
  const c = {
    api: Object.freeze({ bridge, opened: core.api.opened }),
    get closed() {
      return core.closed;
    },
    get closeResult() {
      return core.closeResult;
    },
    profile: core.profile,
    prepare: core.prepare,
    command: core.command,
    play: core.play,
    stop: core.stop,
    close: core.close
  };
  return Object.freeze(c);
}

// src/integrations/apple-haptics/gamecontroller-device.ts
import { healthReady, healthReading } from "../api/index.js";
import {
  AppleHapticsError as E2
} from "./apple-haptics.js";
function gameControllerHapticsDevice(options) {
  let active, lastClose, starting = false;
  return Object.freeze({
    id: "apple-gamecontroller-haptics",
    transport: "apple-gamecontroller",
    api: Object.freeze({
      discover: () => discoverGameControllers(options.bridge),
      connection() {
        if (!active || active.closed) throw new E2("closed");
        return active;
      },
      get lastCloseResult() {
        return lastClose;
      }
    }),
    async setup(r, c) {
      gameControllerFields(r, []);
      if (starting || active && !active.closed) throw new E2("busy");
      starting = true;
      try {
        active = await connectGameControllerHaptics(options, c.signal);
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
      gameControllerFields(r ?? {}, []);
      if (c.signal.aborted) throw new E2("aborted");
      return healthReading(c.session.profile(), c.session.api.opened);
    },
    commands: Object.freeze({
      prepare: (r, c) => c.session.prepare(r, c.signal),
      play: (r, c) => c.session.play(r, c.signal),
      stop: (r, c) => c.session.stop(r, c.signal),
      pause: (r, c) => c.session.command("pause", r, c.signal),
      resume: (r, c) => c.session.command("resume", r, c.signal),
      seek: (r, c) => c.session.command("seek", r, c.signal),
      configure: (r, c) => c.session.command("configure", r, c.signal),
      sendParameters: (r, c) => c.session.command("sendParameters", r, c.signal),
      scheduleCurve: (r, c) => c.session.command("scheduleCurve", r, c.signal),
      releasePlayer: (r, c) => c.session.command("releasePlayer", r, c.signal),
      snapshot: (r, c) => c.session.command("snapshot", r ?? {}, c.signal)
    })
  });
}

// src/integrations/apple-haptics/gamecontroller-webkit.ts
import {
  AppleHapticsError as E3
} from "./apple-haptics.js";
var cache = /* @__PURE__ */ new WeakMap();
function createWebKitGameControllerHapticsBridge(host) {
  const handler = host?.webkit?.messageHandlers?.healthCodecGameControllerHaptics;
  if (!handler || typeof handler.postMessage !== "function" || typeof host.addEventListener !== "function" || typeof host.removeEventListener !== "function")
    throw new E3("unavailable");
  const existing = cache.get(handler);
  if (existing) return existing;
  const bridge = Object.freeze({
    async request(method, request) {
      let raw;
      try {
        raw = await handler.postMessage({ method, request });
      } catch (e) {
        throw new E3("native", e);
      }
      if (!raw || typeof raw !== "object" || typeof raw.ok !== "boolean")
        throw new E3("protocol");
      const reply = raw;
      if (!reply.ok) throw new E3("native", reply.error);
      return reply.value;
    },
    subscribeControllers(callback) {
      const listener = (event) => {
        const d = event.detail;
        if (d && ["controller-connected", "controller-disconnected"].includes(
          d.kind
        ) && d.controller && typeof d.controller.id === "string" && Array.isArray(d.controller.supportedLocalities))
          callback(d);
      };
      host.addEventListener("health-codec-gamecontroller-haptics", listener);
      let detached = false;
      return () => {
        if (!detached) {
          detached = true;
          host.removeEventListener(
            "health-codec-gamecontroller-haptics",
            listener
          );
        }
      };
    },
    subscribe(callback) {
      const listener = (event) => {
        const d = event.detail;
        if (d && typeof d === "object" && ["completed", "stopped", "reset", "closed"].includes(d.kind) && typeof d.session === "string" && Number.isSafeInteger(d.generation) && Number.isSafeInteger(d.sequence) && typeof d.controllerId === "string" && typeof d.localityId === "string")
          callback(d);
      };
      host.addEventListener("health-codec-gamecontroller-haptics", listener);
      let detached = false;
      return () => {
        if (!detached) {
          detached = true;
          host.removeEventListener(
            "health-codec-gamecontroller-haptics",
            listener
          );
        }
      };
    }
  });
  cache.set(handler, bridge);
  return bridge;
}

// src/local/apple-gamecontroller.ts
import { AppleHapticsError } from "./apple-haptics.js";
export {
  AppleHapticsError,
  connectGameControllerHaptics,
  createWebKitGameControllerHapticsBridge,
  discoverGameControllers,
  gameControllerHapticsDevice
};
