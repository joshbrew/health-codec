import { MoxyError } from "./types.js";
import type {
  MoxyChannelAssignment,
  MoxyDecodeOptions,
  MoxyDecoderOptions,
  MoxyConverterDecoder,
  MoxyConverterFrame,
} from "./types.js";

function data(
  value: unknown,
  keys: readonly string[],
): Record<string, unknown> {
  if (
    !value ||
    typeof value !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(value))
  )
    throw new MoxyError("input");
  const out: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string" || !keys.includes(key))
      throw new MoxyError("input");
    const d = Object.getOwnPropertyDescriptor(value, key)!;
    if (!("value" in d)) throw new MoxyError("input");
    out[key] = d.value;
  }
  return out;
}
function assignments(value: unknown): Map<number, MoxyChannelAssignment> {
  const result = new Map<number, MoxyChannelAssignment>();
  if (value === undefined) return result;
  if (!Array.isArray(value) || value.length > 15) throw new MoxyError("input");
  for (let i = 0; i < value.length; i++) {
    const d = Object.getOwnPropertyDescriptor(value, String(i));
    if (!d || !("value" in d)) throw new MoxyError("input");
    const row = data(d.value, ["channel", "profile"]),
      channel = row.channel as number,
      profile = row.profile as number;
    if (
      !Number.isInteger(channel) ||
      channel < 1 ||
      channel > 15 ||
      result.has(channel) ||
      !Number.isInteger(profile) ||
      profile < 0 ||
      profile > 8
    )
      throw new MoxyError("input");
    result.set(
      channel,
      Object.freeze({
        channel,
        profile: profile as MoxyChannelAssignment["profile"],
      }),
    );
  }
  return result;
}
function input(bytes: Uint8Array): void {
  if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer))
    throw new MoxyError("input");
}
function validAt(index: number, byte: number): boolean {
  if (index === 0) return byte === 0x21;
  if (index === 1) return byte >= 0x31 && byte <= 0x3f;
  if (index < 18) return byte >= 0x40 && byte <= 0x4f;
  return byte === (index === 18 ? 13 : 10);
}
function project(
  raw: Uint8Array,
  channels: Map<number, MoxyChannelAssignment>,
): MoxyConverterFrame {
  const page = new Uint8Array(8);
  for (let i = 0; i < 8; i++)
    page[i] = (raw[2 + i * 2]! & 15) | ((raw[3 + i * 2]! & 15) << 4);
  const channel = raw[1]! - 0x30,
    assignment = channels.get(channel);
  const thb = page[4]! | ((page[5]! & 15) << 8),
    smo2 = (page[6]! >> 6) | (page[7]! << 2);
  return {
    protocol: "moxy-ant-serial-rev-a",
    channel,
    pageNumber: page[0]!,
    raw,
    page,
    assignment,
    integrity: "framing-only-no-checksum",
    muscleOxygen:
      assignment?.profile === 1 && page[0] === 1
        ? {
            thb: { raw: thb, value: thb * 0.01, scale: 0.01, unit: null },
            smo2: {
              raw: smo2,
              value: smo2 * 0.1,
              scale: 0.1,
              unit: "%",
              inDocumentedDisplayRange: smo2 <= 1000,
            },
            validity: "not-defined-by-selected-manual",
          }
        : undefined,
  };
}
/** Validate one complete Rev A converter frame. Copies raw bytes and all page
 * bytes; no receiver, port, radio, worker or backend is opened. Other ANT pages
 * remain raw. Throws MoxyError for input/framing errors. */
export function decodeMoxyConverterFrame(
  bytes: Uint8Array,
  options: MoxyDecodeOptions = {},
): MoxyConverterFrame {
  const opts = data(options, ["channels"]),
    channels = assignments(opts.channels);
  input(bytes);
  if (bytes.length !== 20) throw new MoxyError("format");
  for (let i = 0; i < 20; i++)
    if (!validAt(i, bytes[i]!)) throw new MoxyError("format");
  return project(new Uint8Array(bytes), channels);
}
/** Fixed 20-byte partial buffer and at most 15 snapshotted assignments. No retained
 * frames/history. Suitable for a caller-owned module worker or bounded byte-session.
 * Feed arbitrary fragments and use its consumed-prefix return for backpressure. */
export function createMoxyConverterDecoder(
  options: MoxyDecoderOptions = {},
): MoxyConverterDecoder {
  const opts = data(options, ["channels", "corruption", "maxChunkBytes"]),
    channels = assignments(opts.channels);
  const corruption = opts.corruption === undefined ? "strict" : opts.corruption,
    max = opts.maxChunkBytes === undefined ? 65536 : opts.maxChunkBytes;
  if (
    (corruption !== "strict" && corruption !== "resync") ||
    typeof max !== "number" ||
    !Number.isInteger(max) ||
    max < 1 ||
    max > 1048576
  )
    throw new MoxyError("input");
  const buffer = new Uint8Array(20);
  let pending = 0,
    consumed = 0,
    accepted = 0,
    errors = 0,
    discarded = 0,
    faulted = false,
    busy = false;
  function idle(): void {
    if (busy) throw new MoxyError("state");
  }
  function ready(): void {
    idle();
    if (faulted) throw new MoxyError("state");
  }
  return {
    feed(bytes, emit) {
      ready();
      input(bytes);
      if (typeof emit !== "function") throw new MoxyError("input");
      if (bytes.length > max) throw new MoxyError("capacity");
      busy = true;
      try {
        for (let i = 0; i < bytes.length; i++) {
          const byte = bytes[i]!;
          consumed++;
          if (!validAt(pending, byte)) {
            errors++;
            if (corruption === "strict") {
              faulted = true;
              throw new MoxyError("format");
            }
            discarded += pending + 1;
            pending = 0;
            if (byte === 0x21) {
              buffer[pending++] = byte;
              discarded--;
            }
            continue;
          }
          buffer[pending++] = byte;
          if (pending === 20) {
            pending = 0;
            accepted++;
            const result = emit(project(new Uint8Array(buffer), channels));
            if (result === false) return i + 1;
            if (result !== undefined && result !== true)
              throw new MoxyError("input");
          }
        }
        return bytes.length;
      } catch (error) {
        faulted = true;
        throw error;
      } finally {
        busy = false;
      }
    },
    finish() {
      ready();
      if (pending) {
        faulted = true;
        throw new MoxyError("truncated");
      }
    },
    reset() {
      idle();
      buffer.fill(0);
      pending = consumed = accepted = errors = discarded = 0;
      faulted = false;
    },
    stats() {
      return {
        consumedBytes: consumed,
        acceptedFrames: accepted,
        framingErrors: errors,
        discardedBytes: discarded,
        pendingBytes: pending,
        faulted,
      };
    },
  };
}
