// src/integrations/webxr/client.ts
import { ownHaptics } from "./haptics-owner.js";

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

// src/integrations/webxr/types.ts
var WebXrHapticsError = class extends Error {
  constructor(code, cause) {
    super("WebXR haptics " + code, { cause });
    this.code = code;
    this.name = "WebXrHapticsError";
  }
  code;
};

// src/integrations/webxr/client.ts
var webXrFields = (value, keys) => hapticsFields(value, keys, () => new WebXrHapticsError("input"));
var integer = (n, min, max) => {
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new WebXrHapticsError("input");
  return n;
};
function webXrOptions(kind, input) {
  if (kind !== "pulse" && kind !== "effect") throw new WebXrHapticsError("input");
  const o = webXrFields(input, [
    "session",
    "inputSource",
    "targetUserId",
    "connectionId",
    "maxEffectMs",
    "settleTimeoutMs",
    "maxPendingEffects",
    "windowEvents",
    ...kind === "pulse" ? ["actuatorIndex"] : []
  ]);
  for (const k of ["targetUserId", "connectionId"])
    if (typeof o[k] !== "string" || !o[k].length || o[k].length > 1024)
      throw new WebXrHapticsError("input");
  if (!o.session || typeof o.session.addEventListener !== "function" || typeof o.session.removeEventListener !== "function" || !o.inputSource || typeof o.inputSource !== "object")
    throw new WebXrHapticsError("input");
  if (o.windowEvents !== void 0 && (!o.windowEvents || typeof o.windowEvents.addEventListener !== "function" || typeof o.windowEvents.removeEventListener !== "function"))
    throw new WebXrHapticsError("input");
  if (kind === "pulse") integer(o.actuatorIndex, 0, 65535);
  return Object.freeze({
    ...o,
    maxEffectMs: integer(o.maxEffectMs ?? 5e3, 0, 6e4),
    settleTimeoutMs: integer(o.settleTimeoutMs ?? 1e3, 1, 1e4),
    maxPendingEffects: integer(o.maxPendingEffects ?? 4, 1, 64)
  });
}
function discoverWebXrInputs(session) {
  return Array.from(session.inputSources);
}
function connectWebXrHaptics(kind, input, life) {
  const o = webXrOptions(kind, input);
  if (life?.aborted) throw new WebXrHapticsError("aborted");
  const session = o.session, selected = o.inputSource;
  if (session.visibilityState !== "visible" || !discoverWebXrInputs(session).includes(selected))
    throw new WebXrHapticsError("unavailable");
  const pad = selected.gamepad;
  if (!pad || !pad.connected) throw new WebXrHapticsError("unsupported");
  const events = o.windowEvents ?? (typeof window === "undefined" ? void 0 : window);
  if (!events) throw new WebXrHapticsError("unavailable");
  const index = kind === "pulse" ? o.actuatorIndex : void 0;
  const choose = () => kind === "pulse" ? selected.gamepad?.hapticActuators?.[index] : selected.gamepad?.vibrationActuator;
  const actuator = choose();
  if (!actuator || kind === "pulse" && typeof actuator.pulse !== "function" || kind === "effect" && (typeof actuator.playEffect !== "function" || typeof actuator.reset !== "function"))
    throw new WebXrHapticsError("unsupported");
  const source = Object.freeze({
    transport: "webxr",
    targetUserId: o.targetUserId,
    connectionId: o.connectionId,
    kind,
    ...index === void 0 ? {} : { actuatorIndex: index }
  });
  function result(raw) {
    if (kind === "pulse") {
      if (typeof raw !== "boolean") throw new WebXrHapticsError("native");
    } else if (!["complete", "preempted", "invalid-parameter", "not-supported"].includes(
      raw
    ))
      throw new WebXrHapticsError("native");
    return raw;
  }
  const owner = ownHaptics({
    actuator,
    maxPending: o.maxPendingEffects,
    settleMs: o.settleTimeoutMs,
    error: (code, cause) => new WebXrHapticsError(code, cause),
    result,
    stop: () => kind === "pulse" ? actuator.pulse(0, 0) : actuator.reset(),
    stopAccepted: (r) => kind === "pulse" ? r === true : r === "complete",
    playSettled: (r) => kind === "effect" && (r === "complete" || r === "preempted"),
    cleanup() {
      session.removeEventListener("end", ended);
      session.removeEventListener("inputsourceschange", changed);
      session.removeEventListener("visibilitychange", visibility);
      events.removeEventListener("pagehide", ended);
      life?.removeEventListener("abort", ended);
    }
  });
  function current() {
    owner.check();
    if (!discoverWebXrInputs(session).includes(selected) || selected.gamepad !== pad || !pad.connected || choose() !== actuator) {
      void owner.close();
      throw new WebXrHapticsError("identity");
    }
    if (session.visibilityState !== "visible") {
      void owner.close();
      throw new WebXrHapticsError("unavailable");
    }
  }
  function ended() {
    void owner.close();
  }
  function changed(e) {
    if (Array.from(
      e.removed ?? []
    ).includes(selected)) {
      ended();
      return;
    }
    try {
      current();
    } catch {
      ended();
    }
  }
  function visibility() {
    if (session.visibilityState !== "visible") ended();
  }
  try {
    session.addEventListener("end", ended);
    session.addEventListener("inputsourceschange", changed);
    session.addEventListener("visibilitychange", visibility);
    events.addEventListener("pagehide", ended);
    life?.addEventListener("abort", ended, { once: true });
    if (life?.aborted) {
      ended();
      throw new WebXrHapticsError("aborted");
    }
  } catch (e) {
    ended();
    throw e;
  }
  return Object.freeze({
    source,
    api: Object.freeze({
      session,
      inputSource: selected,
      gamepad: pad,
      actuator
    }),
    get closed() {
      return owner.closed;
    },
    get closeResult() {
      return owner.closeResult;
    },
    profile() {
      current();
      const a = actuator, effects = kind === "effect" && a.effects !== void 0 ? Object.freeze([...a.effects]) : void 0;
      return Object.freeze({
        source,
        sessionVisibility: session.visibilityState,
        input: Object.freeze({
          handedness: selected.handedness,
          targetRayMode: selected.targetRayMode,
          profiles: Object.freeze([...selected.profiles])
        }),
        gamepad: Object.freeze({
          id: pad.id,
          index: pad.index,
          connected: pad.connected,
          mapping: pad.mapping,
          timestamp: pad.timestamp
        }),
        actuator: Object.freeze({
          kind,
          ...a.type === void 0 ? {} : { type: a.type },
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
      if (signal?.aborted) throw new WebXrHapticsError("aborted");
      let request, duration, call;
      if (kind === "pulse") {
        const p = webXrFields(input2, ["value", "duration"]);
        if (typeof p.value !== "number" || !Number.isFinite(p.value) || p.value < 0 || p.value > 1 || typeof p.duration !== "number" || !Number.isFinite(p.duration) || p.duration < 0 || p.duration > o.maxEffectMs)
          throw new WebXrHapticsError("input");
        const r = Object.freeze({ value: p.value, duration: p.duration });
        request = r;
        duration = r.duration;
        call = () => actuator.pulse(
          r.value,
          r.duration
        );
      } else {
        const r = hapticsEffectRequest(
          input2,
          o.maxEffectMs,
          () => new WebXrHapticsError("input")
        );
        if (!actuator.effects?.includes(r.effect))
          throw new WebXrHapticsError("unsupported");
        request = r;
        duration = (r.parameters?.duration ?? 0) + (r.parameters?.startDelay ?? 0);
        call = () => actuator.playEffect(
          r.effect,
          r.parameters
        );
      }
      try {
        const raw = await owner.play(
          call,
          duration + o.settleTimeoutMs,
          signal
        );
        return Object.freeze({
          operation: "play",
          source,
          kind,
          request,
          result: raw,
          raw
        });
      } catch (e) {
        throw e instanceof WebXrHapticsError ? e : new WebXrHapticsError("native", e);
      }
    },
    async stop(signal) {
      try {
        const raw = await owner.stop(signal);
        return Object.freeze({
          operation: "stop",
          source,
          kind,
          result: raw,
          raw
        });
      } catch (e) {
        throw e instanceof WebXrHapticsError ? e : new WebXrHapticsError("native", e);
      }
    },
    close: owner.close,
    stats: owner.stats
  });
}

// src/integrations/webxr/device.ts
import { healthReady, healthReading, healthAction } from "../api/index.js";
function webXrHapticsDevice(kind, input) {
  const options = webXrOptions(kind, input);
  let active, lastClose;
  const connection = () => {
    if (!active || active.closed) throw new WebXrHapticsError("closed");
    return active;
  };
  return Object.freeze({
    id: "webxr-haptics",
    transport: "webxr",
    api: Object.freeze({
      connection,
      discover: () => discoverWebXrInputs(options.session),
      get lastCloseResult() {
        return lastClose;
      }
    }),
    async setup(input2, context) {
      webXrFields(input2, []);
      if (active && !active.closed) throw new WebXrHapticsError("busy");
      try {
        active = connectWebXrHaptics(kind, options, context.signal);
        return healthReady(active);
      } catch (e) {
        if (e instanceof WebXrHapticsError && ["unavailable", "unsupported"].includes(e.code))
          return healthAction({
            kind: "native-permission",
            description: "Create/authorize the XR session in your app,then explicitly select one active session.inputSources object and an exposed native actuator API. Session must be visible. This adapter borrows the session and never starts/ends it. Some browsers,including the pinned Chromium XR implementation,expose no actuator;no haptics fallback is assumed."
          });
        throw e;
      }
    },
    async disconnect(context) {
      lastClose = await context.session.close();
      if (active === context.session) active = void 0;
    },
    async getProfile(request, context) {
      webXrFields(request ?? {}, []);
      if (context.signal.aborted) throw new WebXrHapticsError("aborted");
      return healthReading(
        context.session.profile(),
        context.session.api.inputSource
      );
    },
    commands: Object.freeze({
      play: (request, context) => context.session.play(request, context.signal),
      stop: (request, context) => {
        webXrFields(request ?? {}, []);
        return context.session.stop(context.signal);
      }
    })
  });
}
export {
  WebXrHapticsError,
  connectWebXrHaptics,
  discoverWebXrInputs,
  webXrHapticsDevice
};
