import { hapticsFields } from "../../local/haptics-request.js";
import { parseBoundedJson } from "../../files/json.js";
import type {
  BhapticsDeviceInfo,
  BhapticsMapping,
  BhapticsJson,
  BhapticsTarget,
} from "./types.js";
export class BhapticsError extends Error {
  constructor(
    readonly code:
      | "input"
      | "busy"
      | "closed"
      | "aborted"
      | "deadline"
      | "native"
      | "protocol"
      | "unsupported"
      | "unavailable",
    readonly native?: unknown,
  ) {
    super("bHaptics: " + code);
    this.name = "BhapticsError";
  }
}
export const fields = (v: unknown, keys: readonly string[]) =>
  hapticsFields(v, keys, () => new BhapticsError("input"));
export const integer = (v: unknown, min: number, max: number) => {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new BhapticsError("input");
  return v;
};
export const number = (v: unknown, min: number, max: number) => {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
    throw new BhapticsError("input");
  return v;
};
export const text = (v: unknown, max = 256) => {
  if (
    typeof v !== "string" ||
    !v.length ||
    v.length > max ||
    /[\x00-\x1f\x7f]/.test(v)
  )
    throw new BhapticsError("input");
  return v;
};
export const positions = Object.freeze([
  "Vest",
  "ForearmL",
  "ForearmR",
  "Head",
  "HandL",
  "HandR",
  "FootL",
  "FootR",
  "GloveL",
  "GloveR",
] as const);
export function targets(v: unknown): Readonly<Record<string, BhapticsTarget>> {
  if (
    !v ||
    typeof v !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    throw new BhapticsError("input");
  const out: Record<string, BhapticsTarget> = Object.create(null);
  const keys = Reflect.ownKeys(v);
  if (keys.length > 128) throw new BhapticsError("input");
  for (const k of keys) {
    if (
      typeof k !== "string" ||
      !/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(k) ||
      ["constructor", "prototype", "__proto__"].includes(k)
    )
      throw new BhapticsError("input");
    const d = Object.getOwnPropertyDescriptor(v, k)!;
    if (!d.enumerable || !("value" in d)) throw new BhapticsError("input");
    const t = fields(d.value, ["position", "deviceIndex", "motorCount"]);
    if (!positions.includes(t.position as (typeof positions)[number]))
      throw new BhapticsError("input");
    out[k] = Object.freeze({
      position: t.position as BhapticsTarget["position"],
      deviceIndex: integer(t.deviceIndex, 0, 2147483647),
      motorCount: integer(t.motorCount, 1, 256),
    });
  }
  return Object.freeze(out);
}
export function array(
  v: unknown,
  min: number,
  max: number,
  limit = 256,
): number[] {
  if (
    !Array.isArray(v) ||
    v.length < 1 ||
    v.length > limit ||
    Reflect.ownKeys(v).length !== v.length + 1
  )
    throw new BhapticsError("input");
  const out: number[] = [];
  for (let i = 0; i < v.length; i++) {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !d.enumerable || !("value" in d))
      throw new BhapticsError("input");
    out.push(number(d.value, min, max));
  }
  return out;
}
function json(raw: unknown): {
  rawText: string;
  data: readonly Record<string, unknown>[];
} {
  if (typeof raw !== "string" || raw.length > 1048576)
    throw new BhapticsError("protocol");
  const v = parseBoundedJson(
    raw,
    100000,
    16,
    () => new BhapticsError("protocol"),
  );
  if (
    !Array.isArray(v) ||
    v.length > 4096 ||
    v.some((r) => !r || typeof r !== "object" || Array.isArray(r))
  )
    throw new BhapticsError("protocol");
  return { rawText: raw, data: v as readonly Record<string, unknown>[] };
}
/** Parse exact raw JSON rather than the public SDK wrapper's catch-and-empty-array fallback. */
export function readBhapticsDevices(
  raw: string,
): BhapticsJson<BhapticsDeviceInfo> {
  const r = json(raw);
  for (const d of r.data) {
    for (const k of ["position", "battery", "vsm"])
      if (typeof d[k] !== "number" || !Number.isFinite(d[k]))
        throw new BhapticsError("protocol");
    for (const k of ["deviceName", "address"])
      if (typeof d[k] !== "string") throw new BhapticsError("protocol");
    for (const k of ["connected", "paired", "audioJackIn"])
      if (typeof d[k] !== "boolean") throw new BhapticsError("protocol");
  }
  return Object.freeze(r) as unknown as BhapticsJson<BhapticsDeviceInfo>;
}
export function readBhapticsMappings(
  raw: string,
): BhapticsJson<BhapticsMapping> {
  const r = json(raw);
  for (const d of r.data)
    if (
      typeof d.eventName !== "string" ||
      typeof d.eventTime !== "number" ||
      !Number.isFinite(d.eventTime)
    )
      throw new BhapticsError("protocol");
  return Object.freeze(r) as unknown as BhapticsJson<BhapticsMapping>;
}
