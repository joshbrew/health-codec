import {
  bidsMetadataShapes,
  bidsEntityNames,
  bidsIndexNames,
  bidsFileExtensions,
} from "./runtime.js";
import { BidsError } from "./types.js";
import type { BidsJsonValue } from "./model.js";
type Shape = {
  type?: string;
  anyOf?: readonly Shape[];
  enum?: readonly unknown[];
  items?: Shape;
  properties?: Record<string, Shape>;
  required?: readonly string[];
  additionalProperties?: Shape | boolean;
  minimum?: number;
  maximum?: number;
  exclusiveMinimum?: number;
  minItems?: number;
  maxItems?: number;
  name?: string;
};
export const bidsVersion = "1.11.2";
export const bidsEntityOrder: readonly string[] =
  Object.freeze(bidsEntityNames);
export const bidsIndexEntities: ReadonlySet<string> = new Set(bidsIndexNames);
export const bidsExtensions: readonly string[] =
  Object.freeze(bidsFileExtensions);
const known = new Map<string, Shape[]>(Object.entries(bidsMetadataShapes));
function matches(value: BidsJsonValue, s: Shape): boolean {
  if (s.anyOf) return s.anyOf.some((x) => matches(value, x));
  if (s.enum && !s.enum.some((x) => Object.is(x, value))) return false;
  if (s.type === "string") return typeof value === "string";
  if (s.type === "boolean") return typeof value === "boolean";
  if (s.type === "number" || s.type === "integer")
    return (
      typeof value === "number" &&
      (s.type !== "integer" || Number.isSafeInteger(value)) &&
      (s.minimum === undefined || value >= s.minimum) &&
      (s.maximum === undefined || value <= s.maximum) &&
      (s.exclusiveMinimum === undefined || value > s.exclusiveMinimum)
    );
  if (s.type === "array")
    return (
      Array.isArray(value) &&
      (s.minItems === undefined || value.length >= s.minItems) &&
      (s.maxItems === undefined || value.length <= s.maxItems) &&
      value.every((x) => matches(x, s.items!))
    );
  if (s.type === "object") {
    if (!isObject(value)) return false;
    if (s.required?.some((k) => !Object.hasOwn(value, k))) return false;
    return Object.entries(value).every(([k, v]) =>
      s.properties && Object.hasOwn(s.properties, k)
        ? matches(v, s.properties[k])
        : typeof s.additionalProperties === "object"
          ? matches(v, s.additionalProperties)
          : s.additionalProperties !== false,
    );
  }
  return false;
}
export function isObject(
  v: unknown,
): v is Readonly<Record<string, BidsJsonValue>> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
export function validateBidsObject(
  value: BidsJsonValue,
  dataset = false,
): readonly string[] {
  if (!isObject(value)) throw new BidsError("schema");
  const unknown: string[] = [];
  for (const [k, v] of Object.entries(value)) {
    const specs = known.get(k);
    if (!specs) unknown.push(k);
    else if (!specs.some((s) => matches(v, s))) throw new BidsError("schema");
  }
  if (dataset) {
    if (
      typeof value.Name !== "string" ||
      !value.Name ||
      typeof value.BIDSVersion !== "string" ||
      !/^\d+\.\d+\.\d+(?:[+-][A-Za-z0-9.-]+)?$/.test(value.BIDSVersion)
    )
      throw new BidsError("schema");
    if (
      value.DatasetType === "derivative" &&
      !Object.hasOwn(value, "GeneratedBy")
    )
      throw new BidsError("schema");
    if (isObject(value.DatasetLinks) && Object.hasOwn(value.DatasetLinks, ""))
      throw new BidsError("schema");
  }
  return Object.freeze(unknown);
}
