// src/integrations/web-vibration/client.ts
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

// src/integrations/web-vibration/types.ts
var WebVibrationError = class extends Error {
  constructor(code, cause) {
    super("Web Vibration " + code, { cause });
    this.code = code;
    this.name = "WebVibrationError";
  }
  code;
};

// src/integrations/web-vibration/client.ts
var vibrationFields = (v, keys) => hapticsFields(v, keys, () => new WebVibrationError("input"));
var integer = (v, min, max) => {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new WebVibrationError("input");
  return v;
};
function vibrationOptions(input) {
  const o = vibrationFields(input, [
    "targetUserId",
    "connectionId",
    "environment",
    "maxPatternEntries",
    "maxSegmentMs",
    "maxTotalMs",
    "settleTimeoutMs",
    "maxPendingPatterns"
  ]);
  for (const k of ["targetUserId", "connectionId"])
    if (typeof o[k] !== "string" || !o[k].length || o[k].length > 1024)
      throw new WebVibrationError("input");
  if (o.environment !== void 0) {
    const e = o.environment;
    if (!e || !e.navigator || typeof e.document?.addEventListener !== "function" || typeof e.document.removeEventListener !== "function" || typeof e.events?.addEventListener !== "function" || typeof e.events.removeEventListener !== "function")
      throw new WebVibrationError("input");
  }
  return Object.freeze({
    ...o,
    maxPatternEntries: integer(o.maxPatternEntries ?? 10, 1, 99),
    maxSegmentMs: integer(o.maxSegmentMs ?? 1e4, 0, 1e4),
    maxTotalMs: integer(o.maxTotalMs ?? 1e4, 0, 6e4),
    settleTimeoutMs: integer(o.settleTimeoutMs ?? 1e3, 1, 1e4),
    maxPendingPatterns: integer(o.maxPendingPatterns ?? 4, 1, 64)
  });
}
function environment(e) {
  if (e) return e;
  if (typeof window === "undefined" || typeof navigator === "undefined" || typeof document === "undefined")
    throw new WebVibrationError("unavailable");
  return {
    navigator,
    document,
    events: window
  };
}
function pattern(input, maxEntries, maxSegment, maxTotal) {
  if (typeof input === "number") {
    integer(input, 0, maxSegment);
    if (input > maxTotal) throw new WebVibrationError("input");
    return input;
  }
  if (!Array.isArray(input) || ![Array.prototype, null].includes(Object.getPrototypeOf(input)))
    throw new WebVibrationError("input");
  const length = input.length;
  if (length > maxEntries) throw new WebVibrationError("input");
  for (const key of Reflect.ownKeys(input)) {
    if (key === "length") continue;
    if (typeof key !== "string" || !/^(0|[1-9][0-9]*)$/.test(key) || Number(key) >= length)
      throw new WebVibrationError("input");
  }
  const values = [];
  let total = 0;
  for (let i = 0; i < length; i++) {
    const d = Object.getOwnPropertyDescriptor(input, String(i));
    if (!d || !d.enumerable || !("value" in d)) throw new WebVibrationError("input");
    const n = integer(d.value, 0, maxSegment);
    total += n;
    if (total > maxTotal) throw new WebVibrationError("input");
    values.push(n);
  }
  return Object.freeze(values);
}
function connectWebVibration(input, life) {
  const o = vibrationOptions(input);
  if (life?.aborted) throw new WebVibrationError("aborted");
  const env = environment(o.environment), nav = env.navigator, method = nav.vibrate;
  if (typeof method !== "function") throw new WebVibrationError("unsupported");
  if (env.document.visibilityState !== "visible") throw new WebVibrationError("unavailable");
  const source = Object.freeze({
    transport: "web-vibration",
    targetUserId: o.targetUserId,
    connectionId: o.connectionId
  });
  function result(raw) {
    if (typeof raw !== "boolean") throw new WebVibrationError("native");
    return raw;
  }
  const invoke = (p) => Promise.resolve(result(method.call(nav, p)));
  const owner = ownHaptics({
    actuator: nav,
    maxPending: o.maxPendingPatterns,
    settleMs: o.settleTimeoutMs,
    error: (code, cause) => new WebVibrationError(code, cause),
    result,
    stop: () => invoke(0),
    stopAccepted: (r) => r === true,
    playSettled: () => false,
    cleanup() {
      env.events.removeEventListener("pagehide", ended);
      env.document.removeEventListener("visibilitychange", visibility);
      life?.removeEventListener("abort", ended);
    }
  });
  function current() {
    owner.check();
    if (nav.vibrate !== method) {
      void owner.close();
      throw new WebVibrationError("identity");
    }
    if (env.document.visibilityState !== "visible") {
      void owner.close();
      throw new WebVibrationError("unavailable");
    }
  }
  function ended() {
    void owner.close();
  }
  function visibility() {
    if (env.document.visibilityState !== "visible") ended();
  }
  try {
    env.events.addEventListener("pagehide", ended);
    env.document.addEventListener("visibilitychange", visibility);
    life?.addEventListener("abort", ended, { once: true });
    if (life?.aborted) {
      ended();
      throw new WebVibrationError("aborted");
    }
  } catch (e) {
    ended();
    throw e;
  }
  return Object.freeze({
    source,
    api: Object.freeze({ navigator: nav }),
    get closed() {
      return owner.closed;
    },
    get closeResult() {
      return owner.closeResult;
    },
    profile() {
      current();
      const activation = nav.userActivation?.hasBeenActive;
      return Object.freeze({
        source,
        documentVisibility: env.document.visibilityState,
        capabilities: Object.freeze({
          vibrate: true,
          hardwareAvailable: "unknown",
          amplitudeControl: false,
          completionEvents: false,
          ...typeof activation !== "boolean" ? {} : { stickyActivationObserved: activation }
        }),
        limits: Object.freeze({
          maxPatternEntries: o.maxPatternEntries,
          maxSegmentMs: o.maxSegmentMs,
          maxTotalMs: o.maxTotalMs,
          settleTimeoutMs: o.settleTimeoutMs,
          maxPendingPatterns: o.maxPendingPatterns
        }),
        referenceLimits: Object.freeze({
          w3cPatternEntries: 10,
          chromiumPatternEntries: 99,
          segmentMs: 1e4
        })
      });
    },
    async play(input2, signal) {
      current();
      if (signal?.aborted) throw new WebVibrationError("aborted");
      const r = vibrationFields(input2, ["pattern"]);
      const request = Object.freeze({
        pattern: pattern(
          r.pattern,
          o.maxPatternEntries,
          o.maxSegmentMs,
          o.maxTotalMs
        )
      });
      const total = typeof request.pattern === "number" ? request.pattern : request.pattern.reduce((n, v) => n + v, 0);
      try {
        const raw = await owner.play(
          () => invoke(request.pattern),
          total + o.settleTimeoutMs,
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
        throw e instanceof WebVibrationError ? e : new WebVibrationError("native", e);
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
        throw e instanceof WebVibrationError ? e : new WebVibrationError("native", e);
      }
    },
    close: owner.close,
    stats: owner.stats
  });
}

// src/integrations/web-vibration/device.ts
import { healthReady, healthReading, healthAction } from "../api/index.js";
function webVibrationDevice(input) {
  const options = vibrationOptions(input);
  let active, lastClose;
  const connection = () => {
    if (!active || active.closed) throw new WebVibrationError("closed");
    return active;
  };
  return Object.freeze({
    id: "web-vibration",
    transport: "web-vibration",
    api: Object.freeze({
      connection,
      get lastCloseResult() {
        return lastClose;
      }
    }),
    async setup(input2, context) {
      vibrationFields(input2, []);
      if (active && !active.closed) throw new WebVibrationError("busy");
      try {
        active = connectWebVibration(options, context.signal);
        return healthReady(active);
      } catch (e) {
        if (e instanceof WebVibrationError && ["unavailable", "unsupported"].includes(e.code))
          return healthAction({
            kind: "native-permission",
            description: "Use a visible browser Window that exposes navigator.vibrate,then interact with the page to satisfy its activation rules. Browser/device and user settings can disable vibration;presence or a true receipt does not prove hardware output. Setup does not vibrate,request activation or install a backend."
          });
        throw e;
      }
    },
    async disconnect(context) {
      lastClose = await context.session.close();
      if (active === context.session) active = void 0;
    },
    async getProfile(request, context) {
      vibrationFields(request ?? {}, []);
      if (context.signal.aborted) throw new WebVibrationError("aborted");
      return healthReading(
        context.session.profile(),
        context.session.api.navigator
      );
    },
    commands: Object.freeze({
      play: (request, context) => context.session.play(request, context.signal),
      stop: (request, context) => {
        vibrationFields(request ?? {}, []);
        return context.session.stop(context.signal);
      }
    })
  });
}
export {
  WebVibrationError,
  connectWebVibration,
  webVibrationDevice
};
