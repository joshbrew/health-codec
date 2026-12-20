import { HomeAssistantRestError as E } from "./rest-types.js";
export const object = (v: unknown): Record<string, unknown> => {
  if (
    !v ||
    typeof v !== "object" ||
    Array.isArray(v) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    throw new E("protocol");
  return v as Record<string, unknown>;
};
export const text = (v: unknown, max = 2048): string => {
  if (
    typeof v !== "string" ||
    !v.trim() ||
    v.length > max ||
    /[\x00-\x1f\x7f]/.test(v)
  )
    throw new E("input");
  return v;
};
export const integer = (v: unknown, min: number, max: number): number => {
  if (!Number.isSafeInteger(v) || (v as number) < min || (v as number) > max)
    throw new E("input");
  return v as number;
};
export function fields(v: unknown, keys: readonly string[]) {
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
      throw new E("input");
    out[k] = d.value;
  }
  return out;
}
export const entityId = (v: unknown) => {
  const s = text(v, 255);
  if (!/^[a-z0-9_]+\.[a-z0-9_]+$/.test(s)) throw new E("input");
  return s;
};
export function selection(
  v: unknown,
  allowed?: ReadonlySet<string>,
): readonly string[] {
  if (!Array.isArray(v) || !v.length || v.length > 256) throw new E("input");
  const ids = v.map(entityId);
  if (
    new Set(ids).size !== ids.length ||
    (allowed && ids.some((id) => !allowed.has(id)))
  )
    throw new E("input");
  return Object.freeze(ids);
}
export function range(start: unknown, end: unknown) {
  const date = (v: unknown) => {
    const s = text(v, 128),
      m =
        /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(?:\.(\d{1,9}))?(Z|[+-](\d\d):(\d\d))$/.exec(
          s,
        );
    if (!m) throw new E("input");
    const year = +m[1],
      month = +m[2],
      days = [
        31,
        year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28,
        31,
        30,
        31,
        30,
        31,
        31,
        30,
        31,
        30,
        31,
      ];
    if (
      month < 1 ||
      month > 12 ||
      +m[3] < 1 ||
      +m[3] > days[month - 1] ||
      +m[4] > 23 ||
      +m[5] > 59 ||
      +m[6] > 59 ||
      +m[9] > 23 ||
      +m[10] > 59
    )
      throw new E("input");
    const whole = s.replace(/\.\d+/, ""),
      ms = Date.parse(whole);
    if (!Number.isFinite(ms)) throw new E("input");
    return {
      s,
      ns: BigInt(ms) * 1000000n + BigInt((m[7] ?? "").padEnd(9, "0")),
    };
  };
  const a = date(start),
    b = date(end);
  if (a.ns >= b.ns || b.ns - a.ns > 31n * 86400n * 1000000000n)
    throw new E("input");
  return { start: a.s, end: b.s };
}
export function json(text: string, empty = false): unknown {
  if (empty && text === "") return null;
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    throw new E("protocol");
  }
  let nodes = 0;
  const visit = (v: unknown, d: number) => {
    if (++nodes > 131072 || d > 24) throw new E("capacity");
    if (typeof v === "number" && !Number.isFinite(v)) throw new E("protocol");
    if (v && typeof v === "object")
      for (const x of Object.values(v)) visit(x, d + 1);
  };
  visit(v, 0);
  return v;
}
export function state(v: unknown, history = false) {
  const s = object(v);
  if (typeof s.state !== "string" || typeof s.last_changed !== "string")
    throw new E("protocol");
  if (!history || s.entity_id !== undefined) {
    entityId(s.entity_id);
    object(s.attributes);
    if (typeof s.last_updated !== "string") throw new E("protocol");
  } else if (
    Object.hasOwn(s, "attributes") ||
    Object.hasOwn(s, "last_updated")
  ) {
    // A compact row cannot silently acquire known full-state fields without its identifying entity.
    throw new E("protocol");
  }
  if (!history) {
    const c = object(s.context);
    if (
      typeof c.id !== "string" ||
      ["parent_id", "user_id"].some(
        (k) => c[k] !== null && typeof c[k] !== "string",
      ) ||
      (s.last_reported !== undefined && typeof s.last_reported !== "string")
    )
      throw new E("protocol");
  }
  return s;
}
export function config(v: unknown) {
  const o = object(v);
  if (
    typeof o.version !== "string" ||
    typeof o.time_zone !== "string" ||
    !Array.isArray(o.components) ||
    o.components.some((s) => typeof s !== "string") ||
    Object.values(object(o.unit_system)).some((s) => typeof s !== "string") ||
    ["state", "location_name"].some(
      (k) => o[k] !== undefined && typeof o[k] !== "string",
    ) ||
    ["latitude", "longitude", "elevation"].some(
      (k) => o[k] !== undefined && typeof o[k] !== "number",
    )
  )
    throw new E("protocol");
  return v;
}
export function services(v: unknown) {
  if (!Array.isArray(v)) throw new E("protocol");
  for (const raw of v) {
    const d = object(raw);
    if (typeof d.domain !== "string") throw new E("protocol");
    for (const raw of Object.values(object(d.services))) {
      const s = object(raw);
      if (
        ["name", "description"].some(
          (k) => s[k] !== undefined && typeof s[k] !== "string",
        )
      )
        throw new E("protocol");
      if (s.fields !== undefined)
        for (const raw of Object.values(object(s.fields))) {
          const f = object(raw);
          if (
            ["name", "description"].some(
              (k) => f[k] !== undefined && typeof f[k] !== "string",
            ) ||
            (f.required !== undefined && typeof f.required !== "boolean")
          )
            throw new E("protocol");
        }
      if (s.response !== undefined) {
        const r = object(s.response);
        if (r.optional !== undefined && typeof r.optional !== "boolean")
          throw new E("protocol");
      }
    }
  }
  return v;
}
