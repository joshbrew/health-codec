import { IntellivueError as E } from "./types.js";
export function fields(input: unknown, keys: readonly string[]) {
  if (
    !input ||
    typeof input !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(input))
  )
    throw new E("input");
  const out: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key)!;
    if (
      typeof key !== "string" ||
      !keys.includes(key) ||
      !d.enumerable ||
      !("value" in d)
    )
      throw new E("input");
    if (d.value !== undefined) out[key] = d.value;
  }
  return out;
}
export function integer(n: unknown, min: number, max: number): number {
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new E("input");
  return n;
}
export class Cursor {
  at: number;
  readonly end: number;
  constructor(
    readonly bytes: Uint8Array,
    start: number,
    end: number,
    readonly budget: { remaining: number },
  ) {
    this.at = start;
    this.end = end;
  }
  take(n: number) {
    if (!Number.isSafeInteger(n) || n < 0 || n > this.end - this.at)
      throw new E("format");
    const a = this.at;
    this.at += n;
    return this.bytes.subarray(a, this.at);
  }
  u8() {
    return this.take(1)[0];
  }
  u16() {
    const b = this.take(2);
    return b[0] * 256 + b[1];
  }
  u32() {
    const b = this.take(4);
    return b[0] * 16777216 + b[1] * 65536 + b[2] * 256 + b[3];
  }
  child(n: number) {
    const start = this.at;
    this.take(n);
    return new Cursor(this.bytes, start, start + n, this.budget);
  }
  done() {
    if (this.at !== this.end) throw new E("format");
  }
  list<T>(minimum: number, parse: (c: Cursor) => T): readonly T[] {
    const count = this.u16(),
      length = this.u16(),
      c = this.child(length);
    if (count > Math.floor(length / minimum)) throw new E("format");
    if (count > this.budget.remaining) throw new E("capacity");
    this.budget.remaining -= count;
    const values: T[] = [];
    for (let i = 0; i < count; i++) values.push(parse(c));
    c.done();
    return Object.freeze(values);
  }
}
export const absolute = (c: Cursor) => {
  const rawBcd = c.take(8);
  return Object.freeze({ rawBcd, invalid: rawBcd.every((v) => v === 255) });
};
export const object = (c: Cursor) =>
  Object.freeze({ objectClass: c.u16(), contextId: c.u16(), handle: c.u16() });
