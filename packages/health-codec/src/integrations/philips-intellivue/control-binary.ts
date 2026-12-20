import { IntellivueError as E } from "./types.js";
import { Cursor, integer } from "./binary.js";
export const u16 = (n: number) => Uint8Array.of(n >>> 8, n & 255);
export const u32 = (n: number) =>
  Uint8Array.of(n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255);
export function join(...parts: readonly Uint8Array[]) {
  const length = parts.reduce((n, p) => n + p.length, 0);
  if (length > 65507) throw new E("capacity");
  const out = new Uint8Array(length);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
export const hex = (s: string) =>
  Uint8Array.from(s.split(" ").map((v) => parseInt(v, 16)));
export const li = (n: number) =>
  n <= 254 ? Uint8Array.of(n) : join(Uint8Array.of(255), u16(n));
export const asnLength = (n: number) =>
  n <= 127
    ? Uint8Array.of(n)
    : n <= 255
      ? Uint8Array.of(129, n)
      : join(Uint8Array.of(130), u16(n));
export function readLi(c: Cursor) {
  const n = c.u8();
  if (n < 255) return n;
  const v = c.u16();
  if (v < 255) throw new E("format");
  return v;
}
export function readAsnLength(c: Cursor) {
  const n = c.u8();
  if (n < 128) return n;
  if (n !== 129 && n !== 130) throw new E("format");
  const first = c.u8(),
    value = n === 129 ? first : first * 256 + c.u8();
  if (value < 128 || (n === 130 && first === 0)) throw new E("format");
  return value;
}
export const ava = (id: number, value: Uint8Array) =>
  join(u16(id), u16(value.length), value);
export const attributeList = (...values: readonly Uint8Array[]) =>
  join(
    u16(values.length),
    u16(values.reduce((n, v) => n + v.length, 0)),
    ...values,
  );
export function boundedPacket(input: Uint8Array, max: unknown = 1380) {
  const limit = integer(max, 2, 65507);
  if (
    !(input instanceof Uint8Array) ||
    !(input.buffer instanceof ArrayBuffer) ||
    input.buffer.byteLength > 1048576
  )
    throw new E("input");
  if (input.length > limit) throw new E("capacity");
  return new Uint8Array(input);
}
