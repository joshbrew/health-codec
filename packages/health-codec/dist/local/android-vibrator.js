// src/integrations/android-haptics/vibrator-client.ts
import { ownCueSession } from "./haptics-cue-session.js";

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

// src/integrations/android-haptics/vibrator-request.ts
import {
  AndroidVibratorError as E3
} from "./android-haptics-error.js";

// src/integrations/android-haptics/vibrator-fields.ts
import { AndroidVibratorError as E } from "./android-haptics-error.js";
var vibratorFields = (v, keys) => hapticsFields(v, keys, () => new E("input"));
var vibratorInteger = (v, min = 0, max = Number.MAX_SAFE_INTEGER) => typeof v === "number" && Number.isSafeInteger(v) && v >= min && v <= max;
var integer = (v, min = 0, max = Number.MAX_SAFE_INTEGER) => {
  if (!vibratorInteger(v, min, max)) throw new E("input");
  return v;
};
function vibratorArray(v, max, item) {
  if (!Array.isArray(v) || v.length > max || Reflect.ownKeys(v).length !== v.length + 1)
    throw new E("input");
  return Object.freeze(
    Array.from({ length: v.length }, (_, i) => {
      const d = Object.getOwnPropertyDescriptor(v, String(i));
      if (!d || !("value" in d) || !d.enumerable) throw new E("input");
      return item(d.value);
    })
  );
}
function vibratorIds(v, primitive) {
  return vibratorArray(v, 64, (x) => {
    const id = integer(x, 0, 8);
    if (!(primitive ? id >= 1 : [0, 1, 2, 5].includes(id)))
      throw new E("input");
    return id;
  });
}

// src/integrations/android-haptics/envelope-request.ts
import {
  AndroidVibratorError as E2
} from "./android-haptics-error.js";
var nativeFloatInput = (v, min = 0, max = 34028234663852886e22) => {
  if (typeof v !== "number" || !Number.isFinite(v) || !Number.isFinite(Math.fround(v)) || v < min || v > max)
    throw new E2("input");
  return v;
};
var positive = (v) => {
  const n = nativeFloatInput(v);
  if (Math.fround(n) <= 0) throw new E2("input");
  return n;
};
function captureAdvancedEffect(v, sdk, full, finite, depth, capture, spend) {
  const h = vibratorFields(v, [
    "kind",
    "initialSharpness",
    "initialFrequencyHz",
    "points",
    "initialEffect",
    "elements",
    "repeat"
  ]);
  if (h.kind === "basic-envelope" || h.kind === "waveform-envelope") {
    if (sdk < 36) throw new E2("unsupported");
    const basic = h.kind === "basic-envelope";
    vibratorFields(v, [
      "kind",
      basic ? "initialSharpness" : "initialFrequencyHz",
      "points"
    ]);
    let total = 0;
    const points = vibratorArray(h.points, 256, (v2) => {
      const p = vibratorFields(
        v2,
        basic ? ["intensity", "sharpness", "durationMs"] : ["amplitude", "frequencyHz", "durationMs"]
      );
      const durationMs = integer(p.durationMs, 1);
      total += durationMs;
      if (!Number.isSafeInteger(total)) throw new E2("input");
      return Object.freeze(
        basic ? {
          intensity: nativeFloatInput(p.intensity, 0, 1),
          sharpness: nativeFloatInput(p.sharpness, 0, 1),
          durationMs
        } : {
          amplitude: nativeFloatInput(p.amplitude, 0, 1),
          frequencyHz: positive(p.frequencyHz),
          durationMs
        }
      );
    });
    if (!points.length || basic && points.at(-1).intensity !== 0)
      throw new E2("input");
    spend(points.length);
    const key = basic ? "initialSharpness" : "initialFrequencyHz";
    return Object.freeze({
      kind: h.kind,
      points,
      ...Object.hasOwn(h, key) ? { [key]: basic ? nativeFloatInput(h[key], 0, 1) : positive(h[key]) } : {}
    });
  }
  if (h.kind !== "timeline") throw new E2("input");
  if ((full ?? 0) < 3700002) throw new E2("unsupported");
  vibratorFields(v, ["kind", "initialEffect", "elements", "repeat"]);
  const elements = vibratorArray(h.elements, 256, (v2) => {
    const e = vibratorFields(v2, [
      "kind",
      "startTimeMs",
      "startTimeShiftMs",
      "id",
      "scale",
      "envelope",
      "effect"
    ]);
    if (e.kind === "preset") {
      vibratorFields(v2, ["kind", "startTimeMs", "id", "scale"]);
      if (![1, 7, 8].includes(e.id)) throw new E2("input");
      spend(1);
      return Object.freeze({
        kind: "preset",
        startTimeMs: integer(e.startTimeMs),
        id: e.id,
        ...Object.hasOwn(e, "scale") ? { scale: nativeFloatInput(e.scale, 0, 1) } : {}
      });
    }
    if (e.kind === "envelope") {
      vibratorFields(v2, ["kind", "startTimeMs", "envelope"]);
      const envelope = capture(e.envelope, true, depth + 1);
      if (envelope.kind !== "basic-envelope" && envelope.kind !== "waveform-envelope")
        throw new E2("input");
      return Object.freeze({
        kind: "envelope",
        startTimeMs: integer(e.startTimeMs),
        envelope
      });
    }
    if (e.kind === "events") {
      vibratorFields(v2, ["kind", "startTimeShiftMs", "effect"]);
      return Object.freeze({
        kind: "events",
        startTimeShiftMs: integer(e.startTimeShiftMs),
        effect: capture(e.effect, true, depth + 1)
      });
    }
    throw new E2("input");
  });
  const initial = Object.hasOwn(h, "initialEffect") ? { initialEffect: capture(h.initialEffect, true, depth + 1) } : {};
  let repeat = {};
  if (Object.hasOwn(h, "repeat")) {
    if (finite) throw new E2("input");
    const r = vibratorFields(h.repeat, ["startTimeMs", "effect", "cycleDurationMs"]);
    repeat = {
      repeat: Object.freeze({
        startTimeMs: integer(r.startTimeMs),
        effect: capture(r.effect, true, depth + 1),
        cycleDurationMs: integer(r.cycleDurationMs, 1)
      })
    };
  }
  if (!elements.length && !Object.hasOwn(h, "initialEffect") && !Object.hasOwn(h, "repeat"))
    throw new E2("input");
  return Object.freeze({
    kind: "timeline",
    elements,
    ...initial,
    ...repeat
  });
}
function frequencyRequest(v) {
  const r = vibratorFields(v, ["frequenciesHz", "minimumOutputAccelerationsGs"]);
  return Object.freeze({
    ...Object.hasOwn(r, "frequenciesHz") ? {
      frequenciesHz: vibratorArray(r.frequenciesHz, 64, (x) => nativeFloatInput(x))
    } : {},
    ...Object.hasOwn(r, "minimumOutputAccelerationsGs") ? {
      minimumOutputAccelerationsGs: vibratorArray(
        r.minimumOutputAccelerationsGs,
        64,
        (x) => nativeFloatInput(x)
      )
    } : {}
  });
}
function presetIds(v) {
  return vibratorArray(v, 64, (x) => {
    if (![1, 7, 8].includes(x)) throw new E2("input");
    return x;
  });
}

// src/integrations/android-haptics/vibrator-request.ts
var has = (r, key) => Object.hasOwn(r, key);
function vibratorPlay(input, sdk, sdkFull) {
  let remaining = 8192;
  const spend = (n) => {
    remaining -= n;
    if (remaining < 0) throw new E3("input");
  };
  const gate = (min) => {
    if (sdk < min) throw new E3("unsupported");
  };
  function effect(v, finite = false, depth = 0) {
    if (depth > 8) throw new E3("input");
    const head = vibratorFields(v, [
      "kind",
      "durationMs",
      "amplitude",
      "timingsMs",
      "amplitudes",
      "repeat",
      "id",
      "primitives",
      "effect",
      "preamble",
      "initialSharpness",
      "initialFrequencyHz",
      "points",
      "initialEffect",
      "elements"
    ]);
    switch (head.kind) {
      case "one-shot": {
        const r2 = vibratorFields(v, ["kind", "durationMs", "amplitude"]), amplitude = integer(r2.amplitude, -1, 255);
        if (amplitude === 0) throw new E3("input");
        spend(1);
        return Object.freeze({
          kind: "one-shot",
          durationMs: integer(r2.durationMs, 1),
          amplitude
        });
      }
      case "waveform": {
        const r2 = vibratorFields(v, [
          "kind",
          "timingsMs",
          "amplitudes",
          "repeat"
        ]), timingsMs = vibratorArray(r2.timingsMs, 4096, (x) => integer(x));
        spend(timingsMs.length);
        if (!timingsMs.length || !timingsMs.some((x) => x > 0) || !Number.isSafeInteger(timingsMs.reduce((a2, b) => a2 + b, 0)))
          throw new E3("input");
        const repeat = has(r2, "repeat") ? integer(r2.repeat, -1, timingsMs.length - 1) : -1;
        if (finite && repeat !== -1 || repeat >= 0 && !timingsMs.slice(repeat).some((x) => x > 0))
          throw new E3("input");
        const amplitudes = has(r2, "amplitudes") ? vibratorArray(r2.amplitudes, 4096, (x) => integer(x, -1, 255)) : void 0;
        if (amplitudes && amplitudes.length !== timingsMs.length)
          throw new E3("input");
        return Object.freeze({
          kind: "waveform",
          timingsMs,
          ...amplitudes ? { amplitudes } : {},
          ...has(r2, "repeat") ? { repeat } : {}
        });
      }
      case "predefined": {
        const r2 = vibratorFields(v, ["kind", "id"]);
        if (![0, 1, 2, 5].includes(r2.id)) throw new E3("input");
        gate(29);
        spend(1);
        return Object.freeze({ kind: "predefined", id: r2.id });
      }
      case "composition": {
        const r2 = vibratorFields(v, ["kind", "primitives"]), primitives = vibratorArray(r2.primitives, 256, (v2) => {
          const p = vibratorFields(v2, [
            "id",
            "scale",
            "delayMs",
            "delayType"
          ]), id = integer(p.id, 1, 8);
          if (has(p, "scale") && (typeof p.scale !== "number" || !Number.isFinite(p.scale) || p.scale < 0 || p.scale > 1))
            throw new E3("input");
          if (has(p, "delayMs")) integer(p.delayMs, 0, 2147483647);
          if (has(p, "delayType")) {
            integer(p.delayType, 0, 1);
            gate(36);
          }
          gate([2, 3, 8].includes(id) ? 31 : 30);
          return Object.freeze({ ...p });
        });
        if (!primitives.length) throw new E3("input");
        spend(primitives.length);
        gate(30);
        return Object.freeze({ kind: "composition", primitives });
      }
      case "repeating": {
        if (finite) throw new E3("input");
        const r2 = vibratorFields(v, ["kind", "effect", "preamble"]);
        gate(36);
        return Object.freeze({
          kind: "repeating",
          effect: effect(r2.effect, true, depth + 1),
          ...has(r2, "preamble") ? { preamble: effect(r2.preamble, true, depth + 1) } : {}
        });
      }
      case "basic-envelope":
      case "waveform-envelope":
      case "timeline":
        spend(1);
        return captureAdvancedEffect(
          v,
          sdk,
          sdkFull,
          finite,
          depth,
          effect,
          spend
        );
      default:
        throw new E3("input");
    }
  }
  const r = vibratorFields(input, ["effect", "attributes"]), e = effect(r.effect);
  if (!has(r, "attributes")) return Object.freeze({ effect: e });
  const a = vibratorAttributes(r.attributes, sdk);
  return Object.freeze({
    effect: e,
    attributes: Object.freeze({ ...a })
  });
}
function vibratorAttributes(input, sdk, minimumSdk = 33) {
  const a = vibratorFields(input, ["kind", "usage", "contentType", "flags"]);
  integer(a.usage, 0, 2147483647);
  if (a.kind === "vibration") {
    vibratorFields(input, ["kind", "usage", "flags"]);
    if (has(a, "flags")) integer(a.flags, 0, 1);
    if (sdk < minimumSdk) throw new E3("unsupported");
  } else if (a.kind === "audio") {
    if (has(a, "contentType")) integer(a.contentType, 0, 4);
    if (has(a, "flags")) integer(a.flags, 0, 2147483647);
  } else throw new E3("input");
  return Object.freeze({
    ...a
  });
}

// src/integrations/android-haptics/vibrator-client.ts
import {
  AndroidVibratorError as E4
} from "./android-haptics-error.js";

// src/integrations/android-haptics/envelope-response.ts
var list = (v, n, check) => Array.isArray(v) && v.length === n && Array.from({ length: n }, (_, i) => {
  const d = Object.getOwnPropertyDescriptor(v, String(i));
  return !!d && "value" in d && check(d.value, i);
}).every(Boolean);
var nativeFloat = (v) => typeof v === "number" ? Number.isFinite(v) && Number.isFinite(Math.fround(v)) : v === "NaN" || v === "Infinity" || v === "-Infinity";
function nativeLong(v) {
  if (typeof v === "number") return Number.isSafeInteger(v);
  if (typeof v !== "string" || v.length > 20 || !/^-(?:[1-9]\d*)$|^(?:0|[1-9]\d*)$/.test(v))
    return false;
  const n = BigInt(v);
  return n >= -9223372036854775808n && n <= 9223372036854775807n && (n > 9007199254740991n || n < -9007199254740991n);
}
var fullSdk = (sdk, full) => sdk < 36 ? full === void 0 : vibratorInteger(full, sdk * 1e5, sdk * 1e5 + 99999);
function frequencyResponse(r, session, request) {
  if (!r || r.session !== session || !vibratorInteger(r.nativeTimeMs) || !nativeFloat(r.resonantFrequencyHz) || !nativeFloat(r.qFactor))
    return false;
  const e = r.envelope;
  if (!e || typeof e.supported !== "boolean" || !vibratorInteger(e.maxSize, 0, 2147483647) || ![
    e.minControlPointDurationMs,
    e.maxControlPointDurationMs,
    e.maxDurationMs
  ].every(
    (v) => nativeLong(v) && (typeof v === "number" ? v >= 0 : !v.startsWith("-"))
  ))
    return false;
  if (r.profile === null) return true;
  const p = r.profile;
  return !!p && [p.minFrequencyHz, p.maxFrequencyHz, p.maxOutputAccelerationGs].every(
    nativeFloat
  ) && Array.isArray(p.frequenciesOutputAcceleration) && p.frequenciesOutputAcceleration.length <= 4096 && list(
    p.frequenciesOutputAcceleration,
    p.frequenciesOutputAcceleration.length,
    (v, i) => {
      const n = v;
      return !!n && vibratorInteger(n.frequencyHz, -2147483648, 2147483647) && nativeFloat(n.maxOutputAccelerationGs) && (i === 0 || n.frequencyHz > p.frequenciesOutputAcceleration[i - 1].frequencyHz);
    }
  ) && list(p.samples, request.frequenciesHz?.length ?? 0, (v, i) => {
    const s = v;
    return !!s && s.frequencyHz === request.frequenciesHz[i] && nativeFloat(s.outputAccelerationGs);
  }) && list(
    p.ranges,
    request.minimumOutputAccelerationsGs?.length ?? 0,
    (v, i) => {
      const t = v;
      return !!t && t.minimumOutputAccelerationGs === request.minimumOutputAccelerationsGs[i] && (t.frequencyRangeHz === null || !!t.frequencyRangeHz && nativeFloat(t.frequencyRangeHz.lower) && nativeFloat(t.frequencyRangeHz.upper));
    }
  );
}
function presetResponse(r, session, ids) {
  return !!r && r.session === session && list(r.presets, ids.length, (v, i) => {
    const p = v;
    if (!p || p.id !== ids[i]) return false;
    if (p.supported === false) return !Object.hasOwn(p, "duration");
    return p.supported === true && !!p.duration && nativeLong(p.duration.seconds) && vibratorInteger(p.duration.nano, 0, 999999999);
  });
}

// src/integrations/android-haptics/vibrator-profile.ts
var validVibratorCapabilities = (c) => !!c && c.platform === "android" && vibratorInteger(c.sdkInt, 26, 2147483647) && fullSdk(c.sdkInt, c.sdkIntFull) && [
  c.watchDevice,
  c.hasVibrator,
  c.hasAmplitudeControl,
  c.vibratePermissionGranted
].every((x) => typeof x === "boolean") && (c.sdkInt < 31 ? !Object.hasOwn(c, "vibratorId") : vibratorInteger(c.vibratorId, -1, 2147483647)) && c.effectSupportQuery === c.sdkInt >= 30 && c.primitiveSupportQuery === c.sdkInt >= 30 && c.individualPrimitiveSupportReliable === c.sdkInt >= 31 && c.primitiveDurationsQuery === c.sdkInt >= 31 && c.vibrationAttributes === c.sdkInt >= 33 && c.relativePrimitiveDelays === c.sdkInt >= 36 && c.repeatingEffects === c.sdkInt >= 36 && c.envelopeEffects === c.sdkInt >= 36 && c.frequencyProfileQuery === c.sdkInt >= 36 && c.timelineEffects === (c.sdkIntFull ?? 0) >= 3700002 && c.presetQueries === (c.sdkIntFull ?? 0) >= 3700002 && (c.sdkInt >= 34 ? nativeFloat(c.resonantFrequencyHz) && nativeFloat(c.qFactor) : !Object.hasOwn(c, "resonantFrequencyHz") && !Object.hasOwn(c, "qFactor")) && c.maxEnvelopeControlPoints === 256 && c.maxEffectDepth === 8 && c.maxEffectEntries === 8192 && c.completion === false && c.physicalOutput === "unknown" && c.maximumFutureDeadlineMs === 6e4 && c.maxWaveformEntries === 4096 && c.maxCompositionPrimitives === 256 && c.maxSupportIds === 64;
var validVibratorOpened = (v) => !!v && typeof v.session === "string" && v.session.length > 0 && vibratorInteger(v.nativeTimeMs) && typeof v.hostActive === "boolean" && validVibratorCapabilities(v.capabilities);
var cancelAck = (v, session) => !!v && v.session === session && v.method === "cancel" && v.cancelRequested === true && vibratorInteger(v.nativeTimeMs);
var dense = (a, length, check) => Array.isArray(a) && a.length === length && Array.from({ length }, (_, i) => {
  const d = Object.getOwnPropertyDescriptor(a, String(i));
  return !!d && "value" in d && check(d.value, i);
}).every(Boolean);
var sameIds = (a, b) => dense(a, b.length, (n, i) => n === b[i]);

// src/integrations/android-haptics/vibrator-client.ts
async function connectAndroidVibrator(input, signal) {
  const o = vibratorFields(input, [
    "bridge",
    "signal",
    "requestTimeoutMs",
    "closeTimeoutMs",
    "clock"
  ]), bridge = input.bridge;
  if (!bridge || typeof bridge.request !== "function" || o.clock !== void 0 && typeof o.clock !== "function")
    throw new E4("input");
  const budget = (v, d) => {
    const n = v ?? d;
    if (!vibratorInteger(n, 1, 6e4)) throw new E4("input");
    return n;
  }, requestMs = budget(o.requestTimeoutMs, 5e3), closeMs = budget(o.closeTimeoutMs, 2e3), clock = input.clock ?? Date.now, signals = [input.signal, signal, bridge.signal].filter(
    (s) => s !== void 0
  );
  for (const s of signals) assertHapticsSignal(s, () => new E4("input"));
  const owner = await ownCueSession({
    target: bridge,
    open: () => bridge.request("open", {}),
    close: (session) => bridge.request("close", { session }),
    validOpen: validVibratorOpened,
    validClose: (v, s) => cancelAck(v, s) && v.released === true,
    requestMs,
    closeMs,
    signals,
    error: (code, raw) => raw instanceof E4 ? raw : new E4(code, raw)
  });
  const sdk = owner.opened.capabilities.sdkInt, sdkFull = owner.opened.capabilities.sdkIntFull;
  function protocol() {
    throw new E4("protocol");
  }
  async function run(fn, signal2) {
    try {
      return await owner.run(fn, signal2);
    } catch (e) {
      if (e instanceof E4 && e.code === "protocol") void owner.close();
      throw e;
    }
  }
  const gate = (min) => {
    if (sdk < min) throw new E4("unsupported");
  };
  return Object.freeze({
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
      const play = vibratorPlay(request, sdk, sdkFull);
      return run(async (session) => {
        const now = clock();
        if (!vibratorInteger(now) || !vibratorInteger(now + requestMs)) throw new E4("input");
        const r = await bridge.request("play", {
          ...play,
          session,
          expiresAtMs: now + requestMs
        });
        if (!r || r.session !== session || r.method !== "vibrate" || r.accepted !== true || r.completion !== "unobserved" || !vibratorInteger(r.nativeTimeMs))
          protocol();
        return r;
      }, signal2);
    },
    async stop(signal2) {
      return run(async (session) => {
        const r = await bridge.request("stop", { session });
        if (!cancelAck(r, session)) protocol();
        return r;
      }, signal2);
    },
    async snapshot(signal2) {
      return run(async (session) => {
        const r = await bridge.request("snapshot", { session });
        if (!validVibratorOpened(r) || r.session !== session || r.capabilities.sdkInt !== sdk || r.capabilities.sdkIntFull !== sdkFull || !vibratorInteger(r.uptimeMs))
          protocol();
        return r;
      }, signal2);
    },
    async getEffectSupport(ids, signal2) {
      const own = vibratorIds(ids, false);
      gate(30);
      return run(async (session) => {
        const r = await bridge.request("effectSupport", { session, ids: own });
        if (!r || r.session !== session || !sameIds(r.ids, own) || !dense(r.support, own.length, (n) => vibratorInteger(n, 0, 2)))
          protocol();
        return r;
      }, signal2);
    },
    async getPrimitiveSupport(ids, signal2) {
      const own = vibratorIds(ids, true);
      gate(30);
      return run(async (session) => {
        const r = await bridge.request("primitiveSupport", {
          session,
          ids: own
        });
        if (!r || r.session !== session || !sameIds(r.ids, own) || !dense(r.supported, own.length, (n) => typeof n === "boolean") || r.individualResultsReliable !== sdk >= 31)
          protocol();
        return r;
      }, signal2);
    },
    async getPrimitiveDurations(ids, signal2) {
      const own = vibratorIds(ids, true);
      gate(31);
      return run(async (session) => {
        const r = await bridge.request("primitiveDurations", {
          session,
          ids: own
        });
        if (!r || r.session !== session || !sameIds(r.ids, own) || !dense(r.durationsMs, own.length, (n) => vibratorInteger(n, 0, 2147483647)))
          protocol();
        return r;
      }, signal2);
    },
    async getFrequencyProfile(request = {}, signal2) {
      const own = frequencyRequest(request);
      gate(36);
      return run(async (session) => {
        const r = await bridge.request("frequencyProfile", { ...own, session });
        if (!frequencyResponse(r, session, own)) protocol();
        return r;
      }, signal2);
    },
    async getPresetSupport(ids, signal2) {
      const own = presetIds(ids);
      if ((sdkFull ?? 0) < 3700002) throw new E4("unsupported");
      return run(async (session) => {
        const r = await bridge.request("presetSupport", { session, ids: own });
        if (!presetResponse(r, session, own)) protocol();
        return r;
      }, signal2);
    }
  });
}

// src/integrations/android-haptics/vibrator-device.ts
import { healthReady, healthReading } from "../api/index.js";
import {
  AndroidVibratorError as E5
} from "./android-haptics-error.js";
function androidVibratorDevice(options) {
  let active, lastClose, starting = false;
  const empty = (r) => vibratorFields(r ?? {}, []);
  return Object.freeze({
    id: "android-vibrator",
    transport: "android-vibrator",
    api: Object.freeze({
      connection() {
        if (!active || active.closed) throw new E5("closed");
        return active;
      },
      get lastCloseResult() {
        return lastClose;
      }
    }),
    async setup(r, c) {
      empty(r);
      if (starting || active && !active.closed) throw new E5("busy");
      starting = true;
      try {
        active = await connectAndroidVibrator(options, c.signal);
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
      empty(r);
      if (c.signal.aborted) throw new E5("aborted");
      return healthReading(c.session.profile(), c.session.api.opened);
    },
    commands: Object.freeze({
      frequencyProfile: (r, c) => c.session.getFrequencyProfile(r, c.signal),
      presetSupport: (r, c) => {
        vibratorFields(r, ["ids"]);
        return c.session.getPresetSupport(r.ids, c.signal);
      },
      play: (r, c) => c.session.play(r, c.signal),
      stop: (r, c) => {
        empty(r);
        return c.session.stop(c.signal);
      },
      snapshot: (r, c) => {
        empty(r);
        return c.session.snapshot(c.signal);
      },
      effectSupport: (r, c) => {
        vibratorFields(r, ["ids"]);
        return c.session.getEffectSupport(r.ids, c.signal);
      },
      primitiveSupport: (r, c) => {
        vibratorFields(r, ["ids"]);
        return c.session.getPrimitiveSupport(r.ids, c.signal);
      },
      primitiveDurations: (r, c) => {
        vibratorFields(r, ["ids"]);
        return c.session.getPrimitiveDurations(r.ids, c.signal);
      }
    })
  });
}

// src/integrations/android-haptics/vibrator-host.ts
import {
  AndroidVibratorError as E6
} from "./android-haptics-error.js";
var cache = /* @__PURE__ */ new WeakMap();
function createAndroidVibratorBridge(host) {
  if (!host || typeof host.request !== "function") throw new E6("unavailable");
  const previous = cache.get(host);
  if (previous) return previous;
  const bridge = Object.freeze({
    host,
    signal: host.signal,
    async request(method, request) {
      let raw;
      try {
        raw = await host.request(method, request);
      } catch (e) {
        throw new E6("native", e);
      }
      if (!raw || typeof raw !== "object") throw new E6("protocol");
      const r = raw;
      if (r.ok === false) throw new E6("native", r.error);
      if (r.ok !== true) throw new E6("protocol");
      return r.value;
    }
  });
  cache.set(host, bridge);
  return bridge;
}

// src/local/android-vibrator.ts
import { AndroidVibratorError } from "./android-haptics-error.js";
export {
  AndroidVibratorError,
  androidVibratorDevice,
  connectAndroidVibrator,
  createAndroidVibratorBridge
};
