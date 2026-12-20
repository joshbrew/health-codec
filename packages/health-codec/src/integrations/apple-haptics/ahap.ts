import { stringifyAppleJson } from "./json.js";
import { parseBoundedJson, type JsonValue } from "../../files/json.js";
import { utf8Length } from "../../files/binary.js";
import type {
  AhapDocument,
  AhapInspection,
  AhapIssue,
  AhapLimits,
} from "./types.js";

export class AhapError extends Error {
  constructor(readonly code: "input" | "format" | "capacity") {
    super(`Apple AHAP ${code}`);
    this.name = "AhapError";
  }
}
const fail = (code: "input" | "format" | "capacity"): never => {
  throw new AhapError(code);
};
const defaults = {
  maxBytes: 1048576,
  maxValues: 100000,
  maxDepth: 32,
  maxEntries: 4096,
  maxControlPoints: 16384,
  maxIssues: 256,
} as const;
const ceilings = {
  maxBytes: 16777216,
  maxValues: 2000000,
  maxDepth: 64,
  maxEntries: 100000,
  maxControlPoints: 1000000,
  maxIssues: 4096,
} as const;
type Limits = { -readonly [K in keyof typeof defaults]: number };
function limits(input: AhapLimits = {}): Limits {
  if (
    !input ||
    typeof input !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(input))
  )
    return fail("input");
  const result: Limits = { ...defaults };
  for (const key of Reflect.ownKeys(input)) {
    if (typeof key !== "string" || !Object.hasOwn(defaults, key))
      return fail("input");
    const d = Object.getOwnPropertyDescriptor(input, key)!;
    if (!("value" in d) || !d.enumerable) return fail("input");
    const k = key as keyof Limits,
      v = d.value;
    if (
      !Number.isSafeInteger(v) ||
      v < (k === "maxIssues" ? 0 : 1) ||
      v > ceilings[k]
    )
      return fail("input");
    result[k] = v;
  }
  return result;
}
const eventRanges: Readonly<Record<string, readonly [number, number]>> =
  Object.freeze({
    HapticIntensity: [0, 1],
    HapticSharpness: [0, 1],
    AttackTime: [0, 1],
    DecayTime: [0, 1],
    ReleaseTime: [0, 1],
    Sustained: [0, 1],
    AudioBrightness: [0, 1],
    AudioPan: [-1, 1],
    AudioPitch: [-1, 1],
    AudioVolume: [0, 1],
  });
const dynamicRanges: Readonly<Record<string, readonly [number, number]>> =
  Object.freeze({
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
    AudioReleaseTimeControl: [-1, 1],
  });
type Dict = { readonly [key: string]: JsonValue };
const dict = (v: JsonValue | undefined): Dict => {
  if (!v || typeof v !== "object" || Array.isArray(v)) return fail("format");
  return v as Dict;
};
const list = (v: JsonValue | undefined): readonly JsonValue[] => {
  if (!Array.isArray(v)) return fail("format");
  return v;
};
function inspect(
  raw: JsonValue,
  rawText: string,
  bounds: Limits,
): AhapInspection {
  const root = dict(raw),
    entries = list(root.Pattern),
    issues: AhapIssue[] = [],
    waveformPaths: string[] = [];
  let events = 0,
    parameters = 0,
    curves = 0,
    controlPoints = 0,
    issuesTruncated = false;
  if (entries.length > bounds.maxEntries) return fail("capacity");
  const issue = (v: AhapIssue) => {
    if (issues.length < bounds.maxIssues) issues.push(Object.freeze(v));
    else issuesTruncated = true;
  };
  const field = (o: Dict, k: string, t: "number" | "string" | "boolean") => {
    if (Object.hasOwn(o, k) && typeof o[k] !== t) fail("format");
  };
  const time = (
    o: Dict,
    k: "Time" | "Duration",
    index: Omit<AhapIssue, "code" | "field">,
    required = true,
  ) => {
    field(o, k, "number");
    if (!Object.hasOwn(o, k)) {
      if (required) issue({ code: "missing-field", field: k, ...index });
    } else if ((o[k] as number) < 0)
      issue({ code: "out-of-range", field: k, ...index });
  };
  const parameter = (
    o: Dict,
    ranges: typeof eventRanges,
    index: Omit<AhapIssue, "code" | "field">,
    needsTime: boolean,
  ) => {
    field(o, "ParameterID", "string");
    field(o, "ParameterValue", "number");
    if (!Object.hasOwn(o, "ParameterID"))
      issue({ code: "missing-field", field: "ParameterID", ...index });
    if (!Object.hasOwn(o, "ParameterValue"))
      issue({ code: "missing-field", field: "ParameterValue", ...index });
    const id = o.ParameterID as string | undefined;
    if (id !== undefined) {
      if (!Object.hasOwn(ranges, id))
        issue({ code: "unknown-parameter-id", field: "ParameterID", ...index });
      else if (
        typeof o.ParameterValue === "number" &&
        (o.ParameterValue < ranges[id][0] ||
          o.ParameterValue > ranges[id][1] ||
          (id === "Sustained" &&
            o.ParameterValue !== 0 &&
            o.ParameterValue !== 1))
      )
        issue({ code: "out-of-range", field: "ParameterValue", ...index });
    }
    if (needsTime) time(o, "Time", index);
  };
  field(root, "Version", "number");
  if (!Object.hasOwn(root, "Version"))
    issue({ code: "missing-field", field: "Version" });
  else if ((root.Version as number) <= 0)
    issue({ code: "out-of-range", field: "Version" });
  entries.forEach((value, entryIndex) => {
    const entry = dict(value),
      keys = ["Event", "Parameter", "ParameterCurve"].filter((k) =>
        Object.hasOwn(entry, k),
      ),
      index = { entryIndex };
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
      else if (
        ![
          "HapticTransient",
          "HapticContinuous",
          "AudioContinuous",
          "AudioCustom",
        ].includes(e.EventType as string)
      )
        issue({ code: "unknown-event-type", field: "EventType", ...index });
      for (const k of [
        "EventWaveformLoopEnabled",
        "EventWaveformUseVolumeEnvelope",
      ])
        field(e, k, "boolean");
      field(e, "EventWaveformPath", "string");
      if (typeof e.EventWaveformPath === "string")
        waveformPaths.push(e.EventWaveformPath);
      if (
        e.EventType === "AudioCustom" &&
        !Object.hasOwn(e, "EventWaveformPath")
      )
        issue({ code: "missing-field", field: "EventWaveformPath", ...index });
      if (Object.hasOwn(e, "EventParameters"))
        list(e.EventParameters).forEach((p, parameterIndex) =>
          parameter(dict(p), eventRanges, { ...index, parameterIndex }, false),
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
      else if (!Object.hasOwn(dynamicRanges, c.ParameterID as string))
        issue({ code: "unknown-parameter-id", field: "ParameterID", ...index });
      if (!Object.hasOwn(c, "ParameterCurveControlPoints"))
        issue({
          code: "missing-field",
          field: "ParameterCurveControlPoints",
          ...index,
        });
      else {
        const points = list(c.ParameterCurveControlPoints);
        controlPoints += points.length;
        if (controlPoints > bounds.maxControlPoints) return fail("capacity");
        let previous: number | undefined;
        points.forEach((p, controlPointIndex) => {
          const point = dict(p),
            ix = { ...index, controlPointIndex };
          time(point, "Time", ix);
          field(point, "ParameterValue", "number");
          if (!Object.hasOwn(point, "ParameterValue"))
            issue({ code: "missing-field", field: "ParameterValue", ...ix });
          const id = c.ParameterID as string;
          if (
            Object.hasOwn(dynamicRanges, id) &&
            typeof point.ParameterValue === "number" &&
            (point.ParameterValue < dynamicRanges[id][0] ||
              point.ParameterValue > dynamicRanges[id][1])
          )
            issue({ code: "out-of-range", field: "ParameterValue", ...ix });
          if (typeof point.Time === "number") {
            if (previous !== undefined && point.Time < previous)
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
    raw: root as unknown as AhapDocument,
    summary: Object.freeze({
      entries: entries.length,
      events,
      parameters,
      curves,
      controlPoints,
      waveformPaths: Object.freeze(waveformPaths),
    }),
    issues: Object.freeze(issues),
    issuesTruncated,
  });
}
/** Bounded synchronous inspection of native AHAP JSON; no audio I/O, SDK, worker or output starts. */
export function readAhap(
  input: string | Uint8Array,
  options?: AhapLimits,
): AhapInspection {
  const bounds = limits(options);
  let text: string;
  if (typeof input === "string") text = input;
  else if (input instanceof Uint8Array) {
    if (input.byteLength > bounds.maxBytes) return fail("capacity");
    if (
      typeof SharedArrayBuffer !== "undefined" &&
      input.buffer instanceof SharedArrayBuffer
    )
      return fail("input");
    try {
      text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        input,
      );
    } catch {
      return fail("format");
    }
  } else return fail("input");
  // A code-unit precheck bounds the UTF-8 scan before allocating parsed data.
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
      (code) => new AhapError(code),
    ),
    text,
    bounds,
  );
}
/** Serialize an own-data native AHAP tree. No toJSON/getters, dropped undefined, default filling or clamping.
 * Whitespace/number spellings from a read are retained separately in inspection.rawText.
 * Shape-valid files can still be rejected, clamped or defaulted by a native Apple engine.
 */
export function writeAhap(
  document: AhapDocument,
  options?: AhapLimits,
): string {
  const bounds = limits(options);
  const text = stringifyAppleJson(
    document,
    bounds,
    (code) => new AhapError(code),
  );
  readAhap(text, bounds);
  return text;
}
