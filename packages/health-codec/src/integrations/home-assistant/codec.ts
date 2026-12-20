import { HomeAssistantError } from "./types.js";
import type {
  HomeAssistantContext,
  HomeAssistantEntity,
  HomeAssistantEntityEvent,
  HomeAssistantFrame,
  HomeAssistantValue,
  HomeAssistantObservation,
} from "./types.js";
import type { Json } from "../../cloud/types.js";
export function object(v: unknown): Record<string, unknown> {
  if (
    !v ||
    typeof v !== "object" ||
    Array.isArray(v) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    throw new HomeAssistantError("protocol");
  return v as Record<string, unknown>;
}
export function text(v: unknown, max = 512): string {
  if (
    typeof v !== "string" ||
    !v.trim().length ||
    v.length > max ||
    /[\x00-\x1f\x7f]/.test(v)
  )
    throw new HomeAssistantError("input");
  return v;
}
export function integer(v: unknown, min: number, max: number): number {
  if (!Number.isSafeInteger(v) || (v as number) < min || (v as number) > max)
    throw new HomeAssistantError("input");
  return v as number;
}
export function entityId(v: unknown): string {
  const s = text(v, 255);
  if (!/^[a-z0-9_]+\.[a-z0-9_]+$/.test(s))
    throw new HomeAssistantError("input");
  return s;
}
export function fields(
  v: unknown,
  keys: readonly string[],
): Record<string, unknown> {
  const o = object(v),
    out: Record<string, unknown> = Object.create(null);
  for (const k of Reflect.ownKeys(o)) {
    const d = Object.getOwnPropertyDescriptor(o, k)!;
    if (
      typeof k !== "string" ||
      !keys.includes(k) ||
      !d.enumerable ||
      !("value" in d)
    )
      throw new HomeAssistantError("input");
    out[k] = d.value;
  }
  return out;
}
export function parseFrame(input: unknown, maximum: number) {
  if (typeof input !== "string") throw new HomeAssistantError("protocol");
  if (
    input.length > maximum ||
    new TextEncoder().encode(input).length > maximum
  )
    throw new HomeAssistantError("capacity");
  let message: unknown;
  try {
    message = JSON.parse(input);
  } catch {
    throw new HomeAssistantError("protocol");
  }
  let nodes = 0;
  const visit = (v: unknown, depth: number) => {
    if (++nodes > 16384 || depth > 24) throw new HomeAssistantError("capacity");
    if (typeof v === "number" && !Number.isFinite(v))
      throw new HomeAssistantError("protocol");
    if (v && typeof v === "object")
      for (const x of Object.values(v)) visit(x, depth + 1);
  };
  visit(message, 0);
  return {
    message: object(message),
    retainedBytes: input.length * 4 + nodes * 128 + 1024,
  };
}
/** Conservative accounting,including object slots/keys and nested values accumulated across wire diffs. */
export function cacheSize(value: unknown, limit: number): number {
  let bytes = 0;
  const visit = (v: unknown) => {
    bytes += 128 + (typeof v === "string" ? v.length * 2 : 0);
    if (bytes > limit) throw new HomeAssistantError("capacity");
    if (v && typeof v === "object")
      for (const [k, x] of Object.entries(v)) {
        bytes += k.length * 2;
        visit(x);
      }
  };
  visit(value);
  return bytes;
}
function seconds(v: unknown): number {
  if (
    typeof v !== "number" ||
    !Number.isFinite(v) ||
    v < 0 ||
    v > 8640000000000
  )
    throw new HomeAssistantError("protocol");
  return v;
}
function context(
  v: unknown,
  previous?: HomeAssistantContext,
): HomeAssistantContext {
  if (typeof v === "string")
    return {
      id: text(v),
      parent_id: previous?.parent_id ?? null,
      user_id: previous?.user_id ?? null,
    };
  const c = object(v),
    id = Object.hasOwn(c, "id") ? c.id : previous?.id;
  if (typeof id !== "string") throw new HomeAssistantError("protocol");
  for (const k of ["parent_id", "user_id"])
    if (Object.hasOwn(c, k) && c[k] !== null && typeof c[k] !== "string")
      throw new HomeAssistantError("protocol");
  return {
    id: text(id),
    parent_id: Object.hasOwn(c, "parent_id")
      ? (c.parent_id as string | null)
      : (previous?.parent_id ?? null),
    user_id: Object.hasOwn(c, "user_id")
      ? (c.user_id as string | null)
      : (previous?.user_id ?? null),
  };
}
/** Pinned HA2026.10.0 compressed additions/diffs;native context/attribute deletion and lc=>lu semantics. */
export function applyHomeAssistantEntityEvent(
  event: HomeAssistantEntityEvent,
  selected: ReadonlySet<string>,
  previous: ReadonlyMap<string, HomeAssistantEntity>,
) {
  const e = object(event),
    next = new Map(previous),
    changed = new Set<string>();
  if (Object.keys(e).some((k) => !["a", "c", "r"].includes(k)))
    throw new HomeAssistantError("protocol");
  const own = (id: string) => {
    if (!selected.has(id) || changed.has(id))
      throw new HomeAssistantError("protocol");
    changed.add(id);
  };
  if (e.a !== undefined)
    for (const [id, raw] of Object.entries(object(e.a))) {
      own(id);
      const v = object(raw);
      if (typeof v.s !== "string") throw new HomeAssistantError("protocol");
      const lc = seconds(v.lc);
      next.set(
        id,
        Object.freeze({
          entityId: id,
          state: v.s,
          attributes: object(v.a) as Record<string, Json>,
          context: context(v.c),
          lastChangedSeconds: lc,
          lastUpdatedSeconds: v.lu === undefined ? lc : seconds(v.lu),
        }),
      );
    }
  if (e.c !== undefined)
    for (const [id, raw] of Object.entries(object(e.c))) {
      own(id);
      const old = next.get(id);
      if (!old) throw new HomeAssistantError("protocol");
      const d = object(raw),
        plus = d["+"] === undefined ? {} : object(d["+"]),
        minus = d["-"] === undefined ? {} : object(d["-"]);
      if (
        Object.keys(d).some((k) => k !== "+" && k !== "-") ||
        Object.keys(plus).some(
          (k) => !["s", "a", "c", "lc", "lu"].includes(k),
        ) ||
        Object.keys(minus).some((k) => k !== "a")
      )
        throw new HomeAssistantError("protocol");
      const attributes: Record<string, Json> = Object.assign(
        Object.create(null),
        old.attributes,
      );
      if (plus.a !== undefined) Object.assign(attributes, object(plus.a));
      if (minus.a !== undefined) {
        if (!Array.isArray(minus.a) || minus.a.length > 4096)
          throw new HomeAssistantError("protocol");
        for (const k of minus.a) {
          if (typeof k !== "string") throw new HomeAssistantError("protocol");
          delete attributes[k];
        }
      }
      if (plus.s !== undefined && typeof plus.s !== "string")
        throw new HomeAssistantError("protocol");
      const lc =
          plus.lc === undefined ? old.lastChangedSeconds : seconds(plus.lc),
        lu =
          plus.lu === undefined
            ? plus.lc === undefined
              ? old.lastUpdatedSeconds
              : lc
            : seconds(plus.lu);
      next.set(
        id,
        Object.freeze({
          entityId: id,
          state: plus.s === undefined ? old.state : (plus.s as string),
          attributes,
          context:
            plus.c === undefined ? old.context : context(plus.c, old.context),
          lastChangedSeconds: lc,
          lastUpdatedSeconds: lu,
        }),
      );
    }
  if (e.r !== undefined) {
    if (!Array.isArray(e.r) || e.r.length > selected.size)
      throw new HomeAssistantError("protocol");
    for (const id of e.r) {
      if (typeof id !== "string") throw new HomeAssistantError("protocol");
      own(id);
      next.delete(id);
    }
  }
  return { next, changed };
}
export function homeAssistantValue(
  observation: HomeAssistantObservation,
): HomeAssistantValue {
  const s = observation.entity,
    state = s?.state ?? null,
    status =
      observation.status === "present"
        ? state === "unavailable"
          ? "unavailable"
          : state === "unknown"
            ? "unknown"
            : "available"
        : observation.status;
  let value: number | undefined;
  if (
    status === "available" &&
    typeof state === "string" &&
    /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(state)
  ) {
    const n = Number(state);
    if (Number.isFinite(n)) value = n;
  }
  const unit = s?.attributes.unit_of_measurement;
  if (unit !== undefined && typeof unit !== "string")
    throw new HomeAssistantError("protocol");
  return {
    entityId: observation.entityId,
    state,
    status,
    value,
    unit: unit as string | undefined,
    attributes: s?.attributes ?? Object.create(null),
    lastChangedSeconds: s?.lastChangedSeconds,
    lastUpdatedSeconds: s?.lastUpdatedSeconds,
  };
}
