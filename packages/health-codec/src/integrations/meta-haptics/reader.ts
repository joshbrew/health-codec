import { parseBoundedJson, type JsonValue } from "../../files/json.js";
import { hapticsFields } from "../../local/haptics-request.js";
import type {
  MetaHapticClip,
  MetaHapticFile,
  MetaHapticsAcf,
  MetaHapticsAcfFile,
} from "./types.js";

export class MetaHapticsError extends Error {
  constructor(
    readonly code: "format" | "capacity" | "unsupported" | "input" | "closed",
  ) {
    super("Meta haptics: " + code);
    this.name = "MetaHapticsError";
  }
}
const error = () => new MetaHapticsError("format");
export const fields = (v: unknown, keys: readonly string[]) =>
  hapticsFields(v, keys, error);
const clips = new WeakSet<object>(),
  acfs = new WeakSet<object>();
const maxValues = 1048576,
  maxText = 4194304,
  maxPoints = 131072;
export function scalar(v: unknown, min: number, max: number): number {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
    throw error();
  return v;
}
/** Snapshot JSON own-data without invoking getters, iterators, toJSON or inherited fields. */
function snapshot(value: unknown): JsonValue {
  let count = 0;
  const take = (v: unknown, depth: number): JsonValue => {
    if (++count > maxValues || depth > 16)
      throw new MetaHapticsError("capacity");
    if (v === null || typeof v === "boolean") return v;
    if (typeof v === "number")
      return scalar(v, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER);
    if (typeof v === "string") {
      if ((count += v.length) > maxValues)
        throw new MetaHapticsError("capacity");
      for (let i = 0; i < v.length; i++) {
        const c = v.charCodeAt(i);
        if (c >= 0xd800 && c <= 0xdbff) {
          const next = v.charCodeAt(++i);
          if (!(next >= 0xdc00 && next <= 0xdfff)) throw error();
        } else if (c >= 0xdc00 && c <= 0xdfff) throw error();
      }
      return v;
    }
    if (!v || typeof v !== "object") throw error();
    if (Array.isArray(v)) {
      const length = Object.getOwnPropertyDescriptor(v, "length")?.value;
      if (
        !Number.isSafeInteger(length) ||
        length > maxValues ||
        Reflect.ownKeys(v).length !== length + 1
      )
        throw error();
      const out: JsonValue[] = [];
      for (let i = 0; i < length; i++) {
        const d = Object.getOwnPropertyDescriptor(v, String(i));
        if (!d || !d.enumerable || !("value" in d)) throw error();
        out.push(take(d.value, depth + 1));
      }
      return Object.freeze(out);
    }
    if (![Object.prototype, null].includes(Object.getPrototypeOf(v)))
      throw error();
    const out: Record<string, JsonValue> = Object.create(null);
    for (const key of Reflect.ownKeys(v)) {
      const d = Object.getOwnPropertyDescriptor(v, key)!;
      if (typeof key !== "string" || !d.enumerable || !("value" in d))
        throw error();
      take(key, depth + 1);
      out[key] = take(d.value, depth + 1);
    }
    return Object.freeze(out);
  };
  return take(value, 0);
}
function input(v: unknown): { value: JsonValue; rawText: string | null } {
  if (typeof v === "string") {
    if (v.length > maxText) throw new MetaHapticsError("capacity");
    return {
      value: snapshot(
        parseBoundedJson(v, maxValues, 16, (c) => new MetaHapticsError(c)),
      ),
      rawText: v,
    };
  }
  return { value: snapshot(v), rawText: null };
}
/** Read .haptic 1.0.0 from strict JSON or an own-data tree. Bounded to 1 hour/131072 points.
 * Duplicate envelope times are retained; unknown metadata survives; unknown signal semantics reject.
 * Frequency may be empty/absent per the prose specification. No SDK, file/network I/O or output occurs. */
export function readMetaHaptic(v: string | MetaHapticFile): MetaHapticClip {
  const { value, rawText } = input(v),
    root = fields(value, ["version", "metadata", "signals"]);
  const version = fields(root.version, ["major", "minor", "patch"]);
  if (version.major !== 1 || version.minor !== 0 || version.patch !== 0)
    throw new MetaHapticsError("unsupported");
  const metadata = root.metadata;
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata))
    throw error();
  for (const key of ["author", "editor", "source", "project", "description"])
    if (
      Object.hasOwn(metadata, key) &&
      typeof (metadata as Record<string, unknown>)[key] !== "string"
    )
      throw error();
  if (Object.hasOwn(metadata, "tags")) {
    const tags = (metadata as Record<string, unknown>).tags;
    if (!Array.isArray(tags) || tags.some((t) => typeof t !== "string"))
      throw error();
  }
  const signals = fields(root.signals, ["continuous"]),
    continuous = fields(signals.continuous, ["envelopes"]);
  const env = fields(continuous.envelopes, ["amplitude", "frequency"]);
  if (!Array.isArray(env.amplitude) || env.amplitude.length < 2) throw error();
  if (env.frequency !== undefined && !Array.isArray(env.frequency))
    throw error();
  const freq = (env.frequency ?? []) as unknown[];
  if (env.amplitude.length + freq.length > maxPoints)
    throw new MetaHapticsError("capacity");
  let previous = -1,
    emphasisCount = 0;
  for (const point of env.amplitude) {
    const p = fields(point, ["time", "amplitude", "emphasis"]),
      t = scalar(p.time, 0, 3600),
      a = scalar(p.amplitude, 0, 1);
    if (t < previous) throw error();
    previous = t;
    if (p.emphasis !== undefined) {
      const e = fields(p.emphasis, ["amplitude", "frequency"]);
      scalar(e.amplitude, a, 1);
      scalar(e.frequency, 0, 1);
      emphasisCount++;
    }
  }
  const first = env.amplitude[0].time as number;
  if (previous <= first) throw error();
  const duration = previous;
  previous = -1;
  for (const point of freq) {
    const p = fields(point, ["time", "frequency"]),
      t = scalar(p.time, 0, duration);
    scalar(p.frequency, 0, 1);
    if (t < previous) throw error();
    previous = t;
  }
  const clip = Object.freeze({
    file: value as unknown as MetaHapticFile,
    rawText,
    durationSeconds: duration,
    emphasisCount,
  });
  clips.add(clip);
  return clip;
}
/** Read native ACF settings from strict JSON or an own-data tree. Upstream ACF examples are JSON5;
 * parse them explicitly with your chosen JSON5 reader before passing the tree. Never evaluates code.
 * C source semantics take precedence over contradictory prose: ducking is gain and fade is percent. */
export function readMetaHapticsAcf(
  v: string | MetaHapticsAcfFile,
): MetaHapticsAcf {
  const { value, rawText } = input(v),
    root = fields(value, ["metadata", "continuous", "emphasis"]);
  if (
    !root.metadata ||
    typeof root.metadata !== "object" ||
    Array.isArray(root.metadata)
  )
    throw error();
  const c = fields(root.continuous, [
    "gain",
    "emphasis_ducking",
    "frequency_min",
    "frequency_max",
  ]);
  scalar(c.gain, 0, 1);
  scalar(c.emphasis_ducking, 0, 1);
  scalar(c.frequency_max, scalar(c.frequency_min, 0, 24000), 24000);
  const e = fields(root.emphasis, [
    "gain",
    "fade_out_percent",
    "frequency_min",
    "frequency_max",
  ]);
  scalar(e.gain, 0, 1);
  scalar(e.fade_out_percent, 0, 100);
  let previous = 0;
  for (const name of ["frequency_min", "frequency_max"]) {
    const p = fields(e[name], ["output_frequency", "duration_ms", "shape"]);
    previous = scalar(p.output_frequency, previous, 24000);
    scalar(p.duration_ms, 0, 60000);
    if (!["saw", "sine", "square", "triangle"].includes(p.shape as string))
      throw error();
  }
  const acf = Object.freeze({
    file: value as unknown as MetaHapticsAcfFile,
    rawText,
  });
  acfs.add(acf);
  return acf;
}
export function assertAsset(clip: unknown, acf: unknown): void {
  if (
    !clip ||
    typeof clip !== "object" ||
    !clips.has(clip) ||
    !acf ||
    typeof acf !== "object" ||
    !acfs.has(acf)
  )
    throw new MetaHapticsError("input");
}
