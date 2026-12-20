import type { ShimmerValue } from "./types.js";
export class ShimmerError extends Error {
  constructor(
    readonly code:
      | "invalid-output"
      | "identity-changed"
      | "untrusted-schema"
      | "sdk-reused"
      | "capacity"
      | "closed"
      | "aborted"
      | "busy"
      | "source-error",
  ) {
    super(`Shimmer ${code}`);
    this.name = "ShimmerError";
  }
}
export const invalid = (): never => {
  throw new ShimmerError("invalid-output");
};
export const text = (v: unknown): v is string =>
  typeof v === "string" && v.length > 0 && v.length <= 256;
export const integer = (v: unknown, min: number, max: number): v is number =>
  Number.isSafeInteger(v) && (v as number) >= min && (v as number) <= max;
/** Copies only own data properties, without invoking getters, to remove ObjectCluster's class prototype.
 * Counts input nodes before recursion and bytes before allocation; supports documented SDK byte arrays.
 */
export function snapshot(
  value: unknown,
  limit: number,
  allowRootClass = false,
): { value: ShimmerValue; bytes: number } {
  const seen = new Set<object>();
  let bytes = 0,
    nodes = 0;
  const charge = (n: number) => {
    bytes += n;
    if (bytes > limit) throw new ShimmerError("capacity");
  };
  const copy = (v: unknown, depth: number): ShimmerValue => {
    if (++nodes > 16384 || depth > 12) throw new ShimmerError("capacity");
    if (
      v === null ||
      v === undefined ||
      typeof v === "boolean" ||
      typeof v === "number"
    ) {
      charge(8);
      return v;
    }
    if (typeof v === "string") {
      charge(16 + v.length * 2);
      return v;
    }
    if (typeof v !== "object" || seen.has(v)) return invalid();
    if (v instanceof Uint8Array) {
      if (!(v.buffer instanceof ArrayBuffer)) return invalid();
      charge(32 + v.byteLength);
      return new Uint8Array(v);
    }
    if (
      Array.isArray(v) &&
      (v.length > 8192 || Object.keys(v).length !== v.length)
    )
      throw new ShimmerError("capacity");
    if (
      !Array.isArray(v) &&
      !(allowRootClass && depth === 0) &&
      ![Object.prototype, null].includes(Object.getPrototypeOf(v))
    )
      return invalid();
    if (Object.getOwnPropertySymbols(v).length) return invalid();
    seen.add(v);
    charge(32);
    const keys = Object.keys(v);
    if (keys.length > 8192) throw new ShimmerError("capacity");
    const out: Record<string, ShimmerValue> | ShimmerValue[] = Array.isArray(v)
      ? []
      : Object.create(null);
    for (const key of keys) {
      if (key === "__proto__" || key === "constructor" || key === "prototype")
        return invalid();
      charge(16 + key.length * 2);
      const property = Object.getOwnPropertyDescriptor(v, key);
      if (!property || !("value" in property)) return invalid();
      (out as Record<string, ShimmerValue>)[key] = copy(
        property.value,
        depth + 1,
      );
    }
    seen.delete(v);
    return Object.freeze(out);
  };
  return {
    value: copy(value, 0),
    get bytes() {
      return bytes;
    },
  };
}
