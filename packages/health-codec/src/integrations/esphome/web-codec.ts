import { EsphomeWebError as E } from "./web-types.js";
import { esphomeWebSchemas } from "./web-schema.js";
import type { EsphomeWebEntities, EsphomeWebEntity } from "./web-types.js";
export function object(v: unknown): Record<string, unknown> {
  if (
    !v ||
    typeof v !== "object" ||
    Array.isArray(v) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    throw new E("protocol");
  return v as Record<string, unknown>;
}
export function text(v: unknown, max = 2048): string {
  if (
    typeof v !== "string" ||
    !v.trim() ||
    v.length > max ||
    /[\x00-\x1f\x7f]/.test(v)
  )
    throw new E("input");
  return v;
}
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
export function integer(v: unknown, min: number, max: number) {
  if (!Number.isSafeInteger(v) || (v as number) < min || (v as number) > max)
    throw new E("input");
  return v as number;
}
export function esphomeWebEntityId(spec: EsphomeWebEntity) {
  return [
    spec.domain,
    ...(spec.device === undefined ? [] : [spec.device]),
    spec.name,
  ].join("/");
}
export function selectors<E extends EsphomeWebEntities>(input: E): Readonly<E> {
  const raw = object(input),
    keys = Object.keys(raw);
  if (!keys.length || keys.length > 256) throw new E("input");
  const map = fields(raw, keys),
    out: Record<string, EsphomeWebEntity> = Object.create(null);
  for (const [key, v] of Object.entries(map)) {
    if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/.test(key)) throw new E("input");
    const s = fields(v, ["domain", "name", "device"]);
    if (
      typeof s.domain !== "string" ||
      !Object.hasOwn(esphomeWebSchemas, s.domain)
    )
      throw new E("input");
    for (const k of ["name", "device"])
      if (k === "name" || s[k] !== undefined) {
        const t = text(s[k], 120);
        if (
          t === "." ||
          t === ".." ||
          /[\/\\]/.test(t) ||
          new TextEncoder().encode(t).length > 120
        )
          throw new E("input");
      }
    out[key] = Object.freeze({ ...s }) as unknown as EsphomeWebEntity;
  }
  return Object.freeze(out) as Readonly<E>;
}
export function baseUrl(input: string, allow = false) {
  let u: URL;
  try {
    u = new URL(text(input));
  } catch {
    throw new E("input");
  }
  if (
    !["http:", "https:"].includes(u.protocol) ||
    u.username ||
    u.password ||
    u.search ||
    u.hash
  )
    throw new E("input");
  const h = u.hostname,
    local =
      h === "localhost" ||
      h.endsWith(".local") ||
      h === "[::1]" ||
      /^127\./.test(h) ||
      /^10\./.test(h) ||
      /^192\.168\./.test(h) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
      /^\[f[cd][\da-f:]+\]$/i.test(h);
  if (u.protocol === "http:" && (!allow || !local)) throw new E("input");
  return u.href.replace(/\/$/, "");
}
export function parse(text: string) {
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    throw new E("protocol");
  }
  let nodes = 0;
  const visit = (v: unknown, d: number) => {
    if (++nodes > 16384 || d > 24) throw new E("capacity");
    if (typeof v === "number" && !Number.isFinite(v)) throw new E("protocol");
    if (v && typeof v === "object")
      for (const x of Object.values(v)) visit(x, d + 1);
  };
  visit(v, 0);
  return {
    value: object(v),
    retainedBytes: text.length * 4 + nodes * 128 + 1024,
  };
}
export function validateEsphomeWebState(
  value: unknown,
  spec: EsphomeWebEntity,
) {
  const v = object(value),
    require = (x: boolean) => {
      if (!x) throw new E("protocol");
    };
  require(v.id === esphomeWebEntityId(spec));
  for (const [k, expected] of Object.entries({
    domain: spec.domain,
    name: spec.name,
    device: spec.device,
  }))
    if (Object.hasOwn(v, k)) require(v[k] === expected);
  for (const [k, t] of Object.entries({
    name: "string",
    device: "string",
    icon: "string",
    entity_category: "number",
    is_disabled_by_default: "boolean",
    sorting_weight: "number",
    sorting_group: "string",
    ...esphomeWebSchemas[spec.domain],
  })) {
    const optional =
      t.endsWith("?") ||
      [
        "name",
        "device",
        "icon",
        "entity_category",
        "is_disabled_by_default",
        "sorting_weight",
        "sorting_group",
      ].includes(k);
    if (!Object.hasOwn(v, k)) {
      require(optional);
      continue;
    }
    const type = t.replace(/\?$/, ""),
      x = v[k];
    if (type === "number|null") require(x === null || typeof x === "number");
    else if (type === "string[]")
      require(Array.isArray(x) && x.every((v) => typeof v === "string"));
    else if (type === "color") {
      const c = object(x);
      for (const k of ["r", "g", "b", "c", "w"])
        if (c[k] !== undefined)
          require(
            typeof c[k] === "number" &&
              Number.isInteger(c[k]) &&
              (c[k] as number) >= 0 &&
              (c[k] as number) <= 255,
          );
    } else require(typeof x === type);
  }
  return v;
}
