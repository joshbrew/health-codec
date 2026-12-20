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

// src/integrations/android-haptics/actuator-port.ts
import { AndroidVibratorError as E5 } from "./android-haptics-error.js";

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
function captureAdvancedEffect(v, sdk, full, finite, depth, capture2, spend) {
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
      const envelope = capture2(e.envelope, true, depth + 1);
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
        effect: capture2(e.effect, true, depth + 1)
      });
    }
    throw new E2("input");
  });
  const initial = Object.hasOwn(h, "initialEffect") ? { initialEffect: capture2(h.initialEffect, true, depth + 1) } : {};
  let repeat = {};
  if (Object.hasOwn(h, "repeat")) {
    if (finite) throw new E2("input");
    const r = vibratorFields(h.repeat, ["startTimeMs", "effect", "cycleDurationMs"]);
    repeat = {
      repeat: Object.freeze({
        startTimeMs: integer(r.startTimeMs),
        effect: capture2(r.effect, true, depth + 1),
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
function effectEntries(e) {
  if (e.kind === "waveform") return e.timingsMs.length;
  if (e.kind === "composition") return e.primitives.length;
  if (e.kind === "basic-envelope" || e.kind === "waveform-envelope")
    return 1 + e.points.length;
  if (e.kind === "repeating")
    return effectEntries(e.effect) + (e.preamble ? effectEntries(e.preamble) : 0);
  if (e.kind === "timeline")
    return 1 + (e.initialEffect ? effectEntries(e.initialEffect) : 0) + (e.repeat ? effectEntries(e.repeat.effect) : 0) + e.elements.reduce(
      (sum, v) => sum + (v.kind === "preset" ? 1 : effectEntries(v.kind === "envelope" ? v.envelope : v.effect)),
      0
    );
  return 1;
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

// src/integrations/android-haptics/manager-request.ts
import {
  AndroidVibratorError as E4
} from "./android-haptics-error.js";
function managerTarget(v, openedIds) {
  if (v === "default") return v;
  if (!vibratorInteger(v, 0, 2147483647)) throw new E4("input");
  if (openedIds && !openedIds.includes(v)) throw new E4("unavailable");
  return v;
}
function managerPlay(input, sdk, openedIds, sdkFull) {
  const r = vibratorFields(input, ["combination", "attributes"]), h = vibratorFields(r.combination, ["kind", "effect", "effects"]);
  let combination;
  if (h.kind === "all") {
    vibratorFields(r.combination, ["kind", "effect"]);
    combination = Object.freeze({
      kind: "all",
      effect: vibratorPlay({ effect: h.effect }, sdk, sdkFull).effect
    });
  } else if (h.kind === "parallel") {
    vibratorFields(r.combination, ["kind", "effects"]);
    const ids = /* @__PURE__ */ new Set();
    let cost = 0;
    const effects = vibratorArray(h.effects, 64, (v) => {
      const row = vibratorFields(v, ["vibratorId", "effect"]), id = managerTarget(row.vibratorId, openedIds);
      if (id === "default" || ids.has(id)) throw new E4("input");
      ids.add(id);
      const effect = vibratorPlay({ effect: row.effect }, sdk, sdkFull).effect;
      cost += effectEntries(effect);
      if (cost > 8192) throw new E4("input");
      return Object.freeze({ vibratorId: id, effect });
    });
    if (!effects.length) throw new E4("input");
    combination = Object.freeze({ kind: "parallel", effects });
  } else throw new E4("input");
  if (openedIds && !openedIds.length) throw new E4("unavailable");
  if (!Object.hasOwn(r, "attributes")) return Object.freeze({ combination });
  const attributes = vibratorAttributes(r.attributes, sdk, 31);
  if (attributes.kind !== "vibration") throw new E4("input");
  return Object.freeze({ combination, attributes });
}

// src/integrations/android-haptics/actuator-port.ts
import {
  createHapticsMessagePortHost,
  installHapticsBootstrap,
  waitForHapticsHost
} from "./haptics-port.js";
var fields = (v, keys) => hapticsFields(v, keys, () => new E5("input"));
var session = (r) => {
  if (typeof r.session !== "string" || !r.session.length || r.session.length > 256)
    throw new E5("input");
  return r.session;
};
function capture(protocol, method, input) {
  const manager = protocol === "vibrator-manager";
  if (method === "open") {
    fields(input, []);
    return {};
  }
  if (["stop", "snapshot", "close"].includes(method)) {
    const r = fields(input, ["session"]);
    return { session: session(r) };
  }
  if (method === "play") {
    const r = fields(
      input,
      manager ? ["session", "combination", "attributes", "expiresAtMs"] : ["session", "effect", "attributes", "expiresAtMs"]
    );
    if (!vibratorInteger(r.expiresAtMs)) throw new E5("input");
    const attrs = Object.hasOwn(r, "attributes") ? { attributes: r.attributes } : {};
    const play = manager ? managerPlay(
      { combination: r.combination, ...attrs },
      37,
      void 0,
      3700002
    ) : vibratorPlay({ effect: r.effect, ...attrs }, 37, 3700002);
    return { session: session(r), ...play, expiresAtMs: r.expiresAtMs };
  }
  const target = manager ? ["vibratorId"] : [];
  if (method === "targetProfile" && manager) {
    const r = fields(input, ["session", ...target]);
    return { session: session(r), vibratorId: managerTarget(r.vibratorId) };
  }
  if (method === "frequencyProfile") {
    const r = fields(input, [
      "session",
      ...target,
      "frequenciesHz",
      "minimumOutputAccelerationsGs"
    ]), { session: _, vibratorId, ...query } = r;
    return {
      session: session(r),
      ...manager ? { vibratorId: managerTarget(vibratorId) } : {},
      ...frequencyRequest(query)
    };
  }
  if ([
    "effectSupport",
    "primitiveSupport",
    "primitiveDurations",
    "presetSupport"
  ].includes(method)) {
    const r = fields(input, ["session", ...target, "ids"]);
    return {
      session: session(r),
      ...manager ? { vibratorId: managerTarget(r.vibratorId) } : {},
      ids: method === "presetSupport" ? presetIds(r.ids) : vibratorIds(r.ids, method !== "effectSupport")
    };
  }
  throw new E5("input");
}
var specs = /* @__PURE__ */ new Map();
function spec(protocol) {
  if (protocol !== "vibrator" && protocol !== "vibrator-manager")
    throw new E5("input");
  let s = specs.get(protocol);
  if (!s) {
    s = Object.freeze({
      protocol,
      channel: "health-codec.android-" + protocol,
      armName: "__healthCodecAndroidActuatorBootstrap",
      maxUnits: 1048576,
      maxValues: 131072,
      maxDepth: 64,
      nativeFloats: true,
      capture: (method, r) => capture(protocol, method, r),
      error: E5
    });
    specs.set(protocol, s);
  }
  return s;
}
function createAndroidActuatorPortHost(port, token, options) {
  fields(options, ["protocol"]);
  return createHapticsMessagePortHost(
    port,
    token,
    spec(options.protocol)
  );
}
function installAndroidActuatorBootstrap(window, options) {
  const r = fields(options, [
    "protocol",
    "onHost",
    "onError",
    "signal",
    "transferTimeoutMs"
  ]), { protocol, ...callbacks } = r;
  return installHapticsBootstrap(
    window,
    callbacks,
    spec(protocol)
  );
}
function waitForAndroidActuatorHost(window, options) {
  const r = fields(options, ["protocol", "signal", "timeoutMs"]), { protocol, ...wait } = r;
  return waitForHapticsHost(window, wait, spec(protocol));
}
export {
  createAndroidActuatorPortHost,
  installAndroidActuatorBootstrap,
  waitForAndroidActuatorHost
};
