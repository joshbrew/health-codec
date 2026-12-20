import {
  OpenLifuError as E,
  type OpenLifuLimits,
  type OpenLifuPacket,
} from "./types.js";
function integer(value: unknown, min: number, max: number): number {
  if (
    !Number.isSafeInteger(value) ||
    Number(value) < min ||
    Number(value) > max
  )
    throw new E("input");
  return Number(value);
}
function bytes(value: unknown): asserts value is Uint8Array {
  if (!(value instanceof Uint8Array) || !(value.buffer instanceof ArrayBuffer))
    throw new E("input");
}
function options(value: OpenLifuLimits) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new E("input");
  const copy: Record<string, unknown> = {};
  for (const key of Reflect.ownKeys(value)) {
    if (
      typeof key !== "string" ||
      !["maxPayloadBytes", "maxChunkBytes"].includes(key)
    )
      throw new E("input");
    const d = Object.getOwnPropertyDescriptor(value, key)!;
    if (!("value" in d)) throw new E("input");
    copy[key] = d.value;
  }
  return {
    max: integer(copy.maxPayloadBytes ?? 4096, 0, 4096),
    maxChunk: integer(copy.maxChunkBytes ?? 65536, 1, 1048576),
  };
}
const table = /* @__PURE__ */ (() => {
  const t = new Uint16Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i << 8;
    for (let bit = 0; bit < 8; bit++)
      c = c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1;
    t[i] = c & 65535;
  }
  return t;
})();
/** Native CRC16/CCITT-FALSE:poly1021,seedFFFF,no reflection/final XOR.
 * Covers packet bytes1..8+payload;excludes AA,CRC bytes and DD. */
export function openLifuCrc16(input: Uint8Array): number {
  bytes(input);
  let c = 0xffff;
  for (const b of input) c = ((c << 8) ^ table[((c >>> 8) ^ b) & 255]) & 65535;
  return c;
}
/** Decode exactly one complete native packet,with checked declared length,markers
 * and CRC. Trailing bytes are rejected. Unlike the SDK's permissive slicing,this
 * cannot accept a short payload or CRC followed by an unrelated final DD. */
export function decodeOpenLifuPacket(
  input: Uint8Array,
  limits: OpenLifuLimits = {},
): OpenLifuPacket {
  bytes(input);
  const { max } = options(limits);
  if (input.length > max + 12)
    throw new E("capacity", Uint8Array.from(input.subarray(0, max + 12)));
  if (input.length < 12 || input[0] !== 0xaa)
    throw new E("format", Uint8Array.from(input));
  const length = (input[7] << 8) | input[8];
  if (length > max)
    throw new E("capacity", Uint8Array.from(input.subarray(0, 9)));
  if (input.length !== length + 12 || input.at(-1) !== 0xdd)
    throw new E("format", Uint8Array.from(input));
  const crc = (input[length + 9] << 8) | input[length + 10];
  if (openLifuCrc16(input.subarray(1, 9 + length)) !== crc)
    throw new E("crc", Uint8Array.from(input));
  const raw = Uint8Array.from(input);
  return {
    profile: "openlifu-uart-sdk-85240fce",
    id: (raw[1] << 8) | raw[2],
    packetType: raw[3],
    command: raw[4],
    address: raw[5],
    reserved: raw[6],
    dataLength: length,
    crc,
    raw,
    payload: raw.subarray(9, 9 + length),
  };
}
/** Bounded aligned native stream decoder. Length-driven framing permits AA/DD
 * within payloads. Bad markers,lengths or CRC fail closed with an owned diagnostic
 * prefix;there is no blind resynchronization,implicit discard or background work.
 * Callback false stops at that packet boundary and returns exactly consumed bytes. */
export function createOpenLifuDecoder(limits: OpenLifuLimits = {}) {
  const { max, maxChunk } = options(limits);
  let buffer = new Uint8Array(max + 12),
    used = 0,
    target = 9,
    closed = false,
    busy = false,
    packets = 0,
    wireBytes = 0,
    partialBytes = 0;
  const close = () => {
    if (closed) return;
    partialBytes = used;
    used = 0;
    buffer = new Uint8Array(0);
    closed = true;
  };
  return Object.freeze({
    close,
    stats: () => ({
      packets,
      wireBytes,
      pendingBytes: used,
      partialBytes,
      capacityBytes: buffer.byteLength,
      closed,
    }),
    feed(
      input: Uint8Array,
      emit: (packet: OpenLifuPacket) => boolean | void,
    ): number {
      if (closed) throw new E("closed");
      if (busy) throw new E("busy");
      bytes(input);
      if (input.length > maxChunk) throw new E("capacity");
      if (typeof emit !== "function") throw new E("input");
      busy = true;
      let consumed = 0;
      try {
        while (consumed < input.length && !closed) {
          const take = Math.min(target - used, input.length - consumed);
          buffer.set(input.subarray(consumed, consumed + take), used);
          used += take;
          consumed += take;
          wireBytes += take;
          if (buffer[0] !== 0xaa) throw new E("format", buffer.slice(0, used));
          if (used < target) continue;
          if (target === 9) {
            const length = (buffer[7] << 8) | buffer[8];
            if (length > max) throw new E("capacity", buffer.slice(0, used));
            target = length + 12;
            continue;
          }
          const packet = decodeOpenLifuPacket(buffer.subarray(0, used), {
            maxPayloadBytes: max,
          });
          used = 0;
          target = 9;
          packets++;
          if (emit(packet) === false) break;
        }
        return consumed;
      } catch (error) {
        close();
        throw error;
      } finally {
        busy = false;
      }
    },
  });
}
