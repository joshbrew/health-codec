// src/integrations/apple-haptics/ahap.ts
import { stringifyAppleJson } from "./ahap-json.js";

// src/files/binary.ts
var HealthImportError = class extends Error {
  constructor(code, offset = 0) {
    super(`Health file import failed: ${code} at ${offset}`);
    this.code = code;
    this.offset = offset;
    this.name = "HealthImportError";
  }
  code;
  offset;
};
function utf8Length(text) {
  let length = 0;
  for (const c of text) {
    const n = c.codePointAt(0);
    if (n >= 55296 && n <= 57343) throw new HealthImportError("format");
    length += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
  }
  return length;
}

// src/files/json.ts
function parseBoundedJson(text, maxValues, maxDepth, error, options) {
  let at = 0, count = 0;
  const fail2 = () => {
    throw error("format");
  };
  const ws = () => {
    while (at < text.length && " \r\n	".includes(text[at])) at++;
  };
  const charge = () => {
    if (++count > maxValues) throw error("capacity");
  };
  const string = () => {
    const start = at++;
    let escaped = false;
    while (at < text.length) {
      const c = text[at++];
      if (!escaped && c === '"') {
        try {
          const s = JSON.parse(text.slice(start, at));
          utf8Length(s);
          return s;
        } catch {
          return fail2();
        }
      }
      if (!escaped && c === "\\") escaped = true;
      else escaped = false;
    }
    return fail2();
  };
  const numeric = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;
  const read = (depth) => {
    if (depth > maxDepth) throw error("capacity");
    charge();
    ws();
    const c = text[at];
    if (c === '"') return string();
    if (options?.nonFinite === "number")
      for (const [token, value2] of [
        ["NaN", NaN],
        ["Infinity", Infinity],
        ["-Infinity", -Infinity]
      ]) {
        if (text.startsWith(token, at)) {
          at += token.length;
          return value2;
        }
      }
    if (c === "{" || c === "[") {
      const object = c === "{", result = object ? /* @__PURE__ */ Object.create(null) : [];
      at++;
      ws();
      if (text[at] === (object ? "}" : "]")) {
        at++;
        return Object.freeze(result);
      }
      while (true) {
        if (object) {
          if (text[at] !== '"') return fail2();
          charge();
          const k = string();
          ws();
          if (text[at++] !== ":" || Object.hasOwn(result, k)) return fail2();
          result[k] = read(depth + 1);
        } else result.push(read(depth + 1));
        ws();
        const next = text[at++];
        if (next === (object ? "}" : "]")) return Object.freeze(result);
        if (next !== ",") return fail2();
        ws();
      }
    }
    for (const [token, value2] of [
      ["true", true],
      ["false", false],
      ["null", null]
    ])
      if (text.startsWith(token, at)) {
        at += token.length;
        return value2;
      }
    numeric.lastIndex = at;
    const m = numeric.exec(text);
    if (!m) return fail2();
    at = numeric.lastIndex;
    const n = Number(m[0]);
    if (!Number.isFinite(n) || Number.isInteger(n) && !Number.isSafeInteger(n) && options?.unsafeIntegers !== "number") {
      if (options?.unsafeIntegers === "bigint" && /^-?\d+$/.test(m[0])) {
        if (m[0].length > 4096) throw error("capacity");
        return BigInt(m[0]);
      }
      return fail2();
    }
    const [mantissa, exponent = "0"] = m[0].toLowerCase().split("e"), digits = mantissa.replace("-", "").replace(".", ""), scale = Number(exponent) - (mantissa.split(".")[1]?.length ?? 0);
    if (Number.isInteger(n) && scale < 0) {
      const tail = -scale;
      if (tail > digits.length ? !/^0+$/.test(digits) : !/^0*$/.test(digits.slice(-tail)))
        return fail2();
    }
    return n;
  };
  const value = read(0);
  ws();
  if (at !== text.length) return fail2();
  return value;
}

// src/integrations/apple-haptics/ahap.ts
var AhapError = class extends Error {
  constructor(code) {
    super(`Apple AHAP ${code}`);
    this.code = code;
    this.name = "AhapError";
  }
  code;
};
var fail = (code) => {
  throw new AhapError(code);
};
var defaults = {
  maxBytes: 1048576,
  maxValues: 1e5,
  maxDepth: 32,
  maxEntries: 4096,
  maxControlPoints: 16384,
  maxIssues: 256
};
var ceilings = {
  maxBytes: 16777216,
  maxValues: 2e6,
  maxDepth: 64,
  maxEntries: 1e5,
  maxControlPoints: 1e6,
  maxIssues: 4096
};
function limits(input = {}) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
    return fail("input");
  const result = { ...defaults };
  for (const key of Reflect.ownKeys(input)) {
    if (typeof key !== "string" || !Object.hasOwn(defaults, key))
      return fail("input");
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (!("value" in d) || !d.enumerable) return fail("input");
    const k = key, v = d.value;
    if (!Number.isSafeInteger(v) || v < (k === "maxIssues" ? 0 : 1) || v > ceilings[k])
      return fail("input");
    result[k] = v;
  }
  return result;
}
var eventRanges = Object.freeze({
  HapticIntensity: [0, 1],
  HapticSharpness: [0, 1],
  AttackTime: [0, 1],
  DecayTime: [0, 1],
  ReleaseTime: [0, 1],
  Sustained: [0, 1],
  AudioBrightness: [0, 1],
  AudioPan: [-1, 1],
  AudioPitch: [-1, 1],
  AudioVolume: [0, 1]
});
var dynamicRanges = Object.freeze({
  HapticIntensityControl: [0, 1],
  HapticSharpnessControl: [-1, 1],
  HapticAttackTimeControl: [-1, 1],
  HapticDecayTimeControl: [-1, 1],
  HapticReleaseTimeControl: [-1, 1],
  AudioBrightnessControl: [-1, 1],
  AudioPanControl: [-1, 1],
  AudioPitchControl: [-1, 1],
  AudioVolumeControl: [0, 1],
  AudioAttackTimeControl: [-1, 1],
  AudioDecayTimeControl: [-1, 1],
  AudioReleaseTimeControl: [-1, 1]
});
var dict = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) return fail("format");
  return v;
};
var list = (v) => {
  if (!Array.isArray(v)) return fail("format");
  return v;
};
function inspect(raw, rawText, bounds) {
  const root = dict(raw), entries = list(root.Pattern), issues = [], waveformPaths = [];
  let events = 0, parameters = 0, curves = 0, controlPoints = 0, issuesTruncated = false;
  if (entries.length > bounds.maxEntries) return fail("capacity");
  const issue = (v) => {
    if (issues.length < bounds.maxIssues) issues.push(Object.freeze(v));
    else issuesTruncated = true;
  };
  const field = (o, k, t) => {
    if (Object.hasOwn(o, k) && typeof o[k] !== t) fail("format");
  };
  const time = (o, k, index, required = true) => {
    field(o, k, "number");
    if (!Object.hasOwn(o, k)) {
      if (required) issue({ code: "missing-field", field: k, ...index });
    } else if (o[k] < 0)
      issue({ code: "out-of-range", field: k, ...index });
  };
  const parameter = (o, ranges, index, needsTime) => {
    field(o, "ParameterID", "string");
    field(o, "ParameterValue", "number");
    if (!Object.hasOwn(o, "ParameterID"))
      issue({ code: "missing-field", field: "ParameterID", ...index });
    if (!Object.hasOwn(o, "ParameterValue"))
      issue({ code: "missing-field", field: "ParameterValue", ...index });
    const id = o.ParameterID;
    if (id !== void 0) {
      if (!Object.hasOwn(ranges, id))
        issue({ code: "unknown-parameter-id", field: "ParameterID", ...index });
      else if (typeof o.ParameterValue === "number" && (o.ParameterValue < ranges[id][0] || o.ParameterValue > ranges[id][1] || id === "Sustained" && o.ParameterValue !== 0 && o.ParameterValue !== 1))
        issue({ code: "out-of-range", field: "ParameterValue", ...index });
    }
    if (needsTime) time(o, "Time", index);
  };
  field(root, "Version", "number");
  if (!Object.hasOwn(root, "Version"))
    issue({ code: "missing-field", field: "Version" });
  else if (root.Version <= 0)
    issue({ code: "out-of-range", field: "Version" });
  entries.forEach((value, entryIndex) => {
    const entry = dict(value), keys = ["Event", "Parameter", "ParameterCurve"].filter(
      (k) => Object.hasOwn(entry, k)
    ), index = { entryIndex };
    if (!keys.length) issue({ code: "unknown-entry", ...index });
    if (keys.length > 1) issue({ code: "ambiguous-entry", ...index });
    if (Object.hasOwn(entry, "Event")) {
      events++;
      const e = dict(entry.Event);
      field(e, "EventType", "string");
      time(e, "Time", index);
      time(e, "Duration", index, false);
      if (!Object.hasOwn(e, "EventType"))
        issue({ code: "missing-field", field: "EventType", ...index });
      else if (![
        "HapticTransient",
        "HapticContinuous",
        "AudioContinuous",
        "AudioCustom"
      ].includes(e.EventType))
        issue({ code: "unknown-event-type", field: "EventType", ...index });
      for (const k of [
        "EventWaveformLoopEnabled",
        "EventWaveformUseVolumeEnvelope"
      ])
        field(e, k, "boolean");
      field(e, "EventWaveformPath", "string");
      if (typeof e.EventWaveformPath === "string")
        waveformPaths.push(e.EventWaveformPath);
      if (e.EventType === "AudioCustom" && !Object.hasOwn(e, "EventWaveformPath"))
        issue({ code: "missing-field", field: "EventWaveformPath", ...index });
      if (Object.hasOwn(e, "EventParameters"))
        list(e.EventParameters).forEach(
          (p, parameterIndex) => parameter(dict(p), eventRanges, { ...index, parameterIndex }, false)
        );
    }
    if (Object.hasOwn(entry, "Parameter")) {
      parameters++;
      parameter(dict(entry.Parameter), dynamicRanges, index, true);
    }
    if (Object.hasOwn(entry, "ParameterCurve")) {
      curves++;
      const c = dict(entry.ParameterCurve);
      field(c, "ParameterID", "string");
      time(c, "Time", index);
      if (!Object.hasOwn(c, "ParameterID"))
        issue({ code: "missing-field", field: "ParameterID", ...index });
      else if (!Object.hasOwn(dynamicRanges, c.ParameterID))
        issue({ code: "unknown-parameter-id", field: "ParameterID", ...index });
      if (!Object.hasOwn(c, "ParameterCurveControlPoints"))
        issue({
          code: "missing-field",
          field: "ParameterCurveControlPoints",
          ...index
        });
      else {
        const points = list(c.ParameterCurveControlPoints);
        controlPoints += points.length;
        if (controlPoints > bounds.maxControlPoints) return fail("capacity");
        let previous;
        points.forEach((p, controlPointIndex) => {
          const point = dict(p), ix = { ...index, controlPointIndex };
          time(point, "Time", ix);
          field(point, "ParameterValue", "number");
          if (!Object.hasOwn(point, "ParameterValue"))
            issue({ code: "missing-field", field: "ParameterValue", ...ix });
          const id = c.ParameterID;
          if (Object.hasOwn(dynamicRanges, id) && typeof point.ParameterValue === "number" && (point.ParameterValue < dynamicRanges[id][0] || point.ParameterValue > dynamicRanges[id][1]))
            issue({ code: "out-of-range", field: "ParameterValue", ...ix });
          if (typeof point.Time === "number") {
            if (previous !== void 0 && point.Time < previous)
              issue({ code: "curve-time-order", field: "Time", ...ix });
            previous = point.Time;
          }
        });
      }
    }
  });
  return Object.freeze({
    format: "apple-ahap",
    rawText,
    raw: root,
    summary: Object.freeze({
      entries: entries.length,
      events,
      parameters,
      curves,
      controlPoints,
      waveformPaths: Object.freeze(waveformPaths)
    }),
    issues: Object.freeze(issues),
    issuesTruncated
  });
}
function readAhap(input, options) {
  const bounds = limits(options);
  let text;
  if (typeof input === "string") text = input;
  else if (input instanceof Uint8Array) {
    if (input.byteLength > bounds.maxBytes) return fail("capacity");
    if (typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer)
      return fail("input");
    try {
      text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        input
      );
    } catch {
      return fail("format");
    }
  } else return fail("input");
  if (text.length > bounds.maxBytes) return fail("capacity");
  try {
    if (utf8Length(text) > bounds.maxBytes) return fail("capacity");
  } catch (e) {
    if (e instanceof AhapError) throw e;
    return fail("format");
  }
  return inspect(
    parseBoundedJson(
      text,
      bounds.maxValues,
      bounds.maxDepth,
      (code) => new AhapError(code)
    ),
    text,
    bounds
  );
}
function writeAhap(document, options) {
  const bounds = limits(options);
  const text = stringifyAppleJson(
    document,
    bounds,
    (code) => new AhapError(code)
  );
  readAhap(text, bounds);
  return text;
}
export {
  AhapError,
  readAhap,
  writeAhap
};
