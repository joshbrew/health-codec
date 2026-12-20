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
function hapticsEffectRequest(input, maxMs, error) {
  const r = hapticsFields(input, ["effect", "parameters"], error);
  if (r.effect !== "dual-rumble" && r.effect !== "trigger-rumble")
    throw error();
  const p = r.parameters === void 0 ? void 0 : hapticsFields(
    r.parameters,
    [
      "duration",
      "startDelay",
      "strongMagnitude",
      "weakMagnitude",
      ...r.effect === "trigger-rumble" ? ["leftTrigger", "rightTrigger"] : []
    ],
    error
  );
  if (p) {
    for (const k of ["duration", "startDelay"])
      if (p[k] !== void 0 && (typeof p[k] !== "number" || !Number.isSafeInteger(p[k]) || p[k] < 0 || p[k] > maxMs))
        throw error();
    for (const k of [
      "strongMagnitude",
      "weakMagnitude",
      "leftTrigger",
      "rightTrigger"
    ])
      if (p[k] !== void 0 && (typeof p[k] !== "number" || !Number.isFinite(p[k]) || p[k] < 0 || p[k] > 1))
        throw error();
  }
  if ((p?.duration ?? 0) + (p?.startDelay ?? 0) > maxMs)
    throw error();
  return Object.freeze({
    effect: r.effect,
    ...p === void 0 ? {} : { parameters: Object.freeze({ ...p }) }
  });
}

// src/integrations/gamepad/client.ts
import { ownHaptics } from "./haptics-owner.js";

// src/integrations/gamepad/types.ts
var GamepadHapticsError = class extends Error {
  constructor(code, cause) {
    super("Gamepad haptics " + code, { cause });
    this.code = code;
    this.name = "GamepadHapticsError";
  }
  code;
};

// src/integrations/gamepad/client.ts
var slots = /* @__PURE__ */ new WeakMap();
var gamepadFields = (input, keys) => hapticsFields(input, keys, () => new GamepadHapticsError("input"));
var integer = (n, min, max) => {
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new GamepadHapticsError("input");
  return n;
};
function gamepadOptions(input) {
  const o = gamepadFields(input, [
    "index",
    "expectedId",
    "targetUserId",
    "connectionId",
    "environment",
    "maxEffectMs",
    "settleTimeoutMs",
    "maxPendingEffects"
  ]);
  integer(o.index, 0, 65535);
  for (const k of ["targetUserId", "connectionId"])
    if (typeof o[k] !== "string" || !o[k].length || o[k].length > 1024)
      throw new GamepadHapticsError("input");
  if (o.expectedId !== void 0 && (typeof o.expectedId !== "string" || o.expectedId.length > 4096))
    throw new GamepadHapticsError("input");
  if (o.environment !== void 0) {
    const e = o.environment;
    if (!e || typeof e.navigator?.getGamepads !== "function" || typeof e.events?.addEventListener !== "function" || typeof e.events.removeEventListener !== "function" || typeof e.document?.addEventListener !== "function" || typeof e.document.removeEventListener !== "function")
      throw new GamepadHapticsError("input");
  }
  return Object.freeze({
    ...o,
    maxEffectMs: integer(o.maxEffectMs ?? 5e3, 0, 6e4),
    settleTimeoutMs: integer(o.settleTimeoutMs ?? 1e3, 1, 1e4),
    maxPendingEffects: integer(o.maxPendingEffects ?? 4, 1, 64)
  });
}
function environment(e) {
  if (e) return e;
  if (typeof window === "undefined" || typeof navigator === "undefined" || typeof document === "undefined" || typeof navigator.getGamepads !== "function")
    throw new GamepadHapticsError("unavailable");
  return { navigator, events: window, document };
}
function discoverGamepads(e) {
  return environment(e).navigator.getGamepads();
}
function connectGamepadHaptics(input, life) {
  const o = gamepadOptions(input);
  if (life?.aborted) throw new GamepadHapticsError("aborted");
  const env = environment(o.environment), pad = env.navigator.getGamepads()[o.index];
  if (!pad || !pad.connected) throw new GamepadHapticsError("unavailable");
  if (pad.index !== o.index || pad.mapping === "xr-standard" || o.expectedId !== void 0 && pad.id !== o.expectedId)
    throw new GamepadHapticsError("identity");
  if (env.document.visibilityState !== "visible") throw new GamepadHapticsError("unavailable");
  const actuator = pad.vibrationActuator;
  if (!actuator || typeof actuator.playEffect !== "function" || typeof actuator.reset !== "function")
    throw new GamepadHapticsError("unsupported");
  let reserved = slots.get(env.navigator);
  if (!reserved) slots.set(env.navigator, reserved = /* @__PURE__ */ new Set());
  if (reserved.has(o.index)) throw new GamepadHapticsError("busy");
  const source = Object.freeze({
    transport: "browser-gamepad",
    targetUserId: o.targetUserId,
    connectionId: o.connectionId,
    index: pad.index,
    id: pad.id
  });
  const owner = ownHaptics({
    actuator,
    maxPending: o.maxPendingEffects,
    settleMs: o.settleTimeoutMs,
    error: (code, cause) => new GamepadHapticsError(code, cause),
    result,
    stop: () => actuator.reset(),
    stopAccepted: (r) => r === "complete",
    playSettled: (r) => r === "complete" || r === "preempted",
    cleanup() {
      env.events.removeEventListener("gamepaddisconnected", disconnected);
      env.events.removeEventListener("pagehide", aborted);
      env.document.removeEventListener("visibilitychange", visibility);
      life?.removeEventListener("abort", aborted);
    },
    released: () => reserved.delete(o.index)
  });
  reserved.add(o.index);
  const check = owner.check, close = owner.close;
  function current() {
    check();
    const p = env.navigator.getGamepads()[o.index];
    if (!p || !p.connected || p.index !== source.index || p.id !== source.id || p.mapping === "xr-standard" || p.vibrationActuator !== actuator) {
      void close();
      throw new GamepadHapticsError("identity");
    }
    if (env.document.visibilityState !== "visible") {
      void close();
      throw new GamepadHapticsError("unavailable");
    }
    return p;
  }
  function result(r) {
    if (r !== "complete" && r !== "preempted" && r !== "invalid-parameter" && r !== "not-supported")
      throw new GamepadHapticsError("native");
    return r;
  }
  function disconnected(e) {
    if (e.gamepad?.index === o.index) void close();
  }
  function visibility() {
    if (env.document.visibilityState !== "visible") void close();
  }
  function aborted() {
    void close();
  }
  try {
    env.events.addEventListener("gamepaddisconnected", disconnected);
    env.events.addEventListener("pagehide", aborted);
    env.document.addEventListener("visibilitychange", visibility);
    life?.addEventListener("abort", aborted, { once: true });
    if (life?.aborted) {
      void close();
      throw new GamepadHapticsError("aborted");
    }
  } catch (e) {
    void close();
    throw e;
  }
  return Object.freeze({
    source,
    api: Object.freeze({ gamepad: pad, actuator, navigator: env.navigator }),
    get closed() {
      return owner.closed;
    },
    get closeResult() {
      return owner.closeResult;
    },
    profile() {
      const p = current(), effects = actuator.effects === void 0 ? void 0 : Object.freeze([...actuator.effects]);
      return Object.freeze({
        source,
        device: Object.freeze({
          index: p.index,
          id: p.id,
          connected: p.connected,
          mapping: p.mapping,
          timestamp: p.timestamp
        }),
        actuator: Object.freeze({
          ...actuator.type === void 0 ? {} : { type: actuator.type },
          ...effects === void 0 ? {} : { effects },
          supportedEffects: Object.freeze(
            (effects ?? []).filter(
              (e) => e === "dual-rumble" || e === "trigger-rumble"
            )
          )
        }),
        limits: Object.freeze({
          maxEffectMs: o.maxEffectMs,
          settleTimeoutMs: o.settleTimeoutMs,
          maxPendingEffects: o.maxPendingEffects
        })
      });
    },
    async play(input2, signal) {
      current();
      if (signal?.aborted) throw new GamepadHapticsError("aborted");
      const request = hapticsEffectRequest(
        input2,
        o.maxEffectMs,
        () => new GamepadHapticsError("input")
      );
      if (!actuator.effects?.includes(request.effect))
        throw new GamepadHapticsError("unsupported");
      const duration = request.parameters?.duration ?? 0, delay = request.parameters?.startDelay ?? 0;
      try {
        const raw = await owner.play(
          () => actuator.playEffect(request.effect, request.parameters),
          duration + delay + o.settleTimeoutMs,
          signal
        );
        return Object.freeze({
          operation: "play",
          source,
          request,
          result: raw,
          raw
        });
      } catch (e) {
        throw e instanceof GamepadHapticsError ? e : new GamepadHapticsError("native", e);
      }
    },
    async stop(signal) {
      try {
        const raw = await owner.stop(signal);
        return Object.freeze({
          operation: "stop",
          source,
          result: raw,
          raw
        });
      } catch (e) {
        throw e instanceof GamepadHapticsError ? e : new GamepadHapticsError("native", e);
      }
    },
    close,
    stats: owner.stats
  });
}

// src/integrations/gamepad/device.ts
import { healthAction, healthReady, healthReading } from "../api/index.js";
function gamepadHapticsDevice(input) {
  const options = gamepadOptions(input);
  let active, lastClose;
  const connection = () => {
    if (!active || active.closed) throw new GamepadHapticsError("closed");
    return active;
  };
  return Object.freeze({
    id: "gamepad-haptics",
    transport: "browser-gamepad",
    api: Object.freeze({
      connection,
      discover: () => discoverGamepads(options.environment),
      get lastCloseResult() {
        return lastClose;
      }
    }),
    async setup(input2, context) {
      gamepadFields(input2, []);
      if (active && !active.closed) throw new GamepadHapticsError("busy");
      try {
        active = connectGamepadHaptics(options, context.signal);
        return healthReady(active);
      } catch (e) {
        if (e instanceof GamepadHapticsError && ["unavailable", "unsupported"].includes(e.code))
          return healthAction({
            kind: "native-permission",
            description: "Use a visible secure Window,allow the gamepad policy and interact with the selected controller. Inspect api.discover(),select its exact index/optional ID and verify reported actuator effects. Browser/controller support varies;no output is triggered by setup."
          });
        throw e;
      }
    },
    async disconnect(context) {
      lastClose = await context.session.close();
      if (active === context.session) active = void 0;
    },
    async getProfile(_request, context) {
      if (context.signal.aborted) throw new GamepadHapticsError("aborted");
      gamepadFields(_request ?? {}, []);
      return healthReading(
        context.session.profile(),
        context.session.api.gamepad
      );
    },
    commands: Object.freeze({
      play: (request, context) => context.session.play(request, context.signal),
      stop: (_request, context) => {
        gamepadFields(_request ?? {}, []);
        return context.session.stop(context.signal);
      }
    })
  });
}
export {
  GamepadHapticsError,
  connectGamepadHaptics,
  discoverGamepads,
  gamepadHapticsDevice
};
