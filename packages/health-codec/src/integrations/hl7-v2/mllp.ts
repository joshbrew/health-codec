import { Hl7V2Error, hl7Bytes, type Hl7V2ErrorCode } from "./codec.js";
export interface MllpFrame {
  readonly raw: Uint8Array;
  /** View into the owned raw frame, excluding0x0b /0x1c0x0d. */ readonly payload: Uint8Array;
}
export type MllpBatch =
  | {
      readonly status: "ok";
      readonly frames: readonly MllpFrame[];
      readonly pendingBytes: number;
    }
  | {
      readonly status: "error";
      readonly frames: readonly MllpFrame[];
      readonly pendingBytes: 0;
      readonly error: Hl7V2ErrorCode;
    };
export interface MllpOptions {
  /** Maximum payload bytes in one frame. Default 1 MiB; inclusive range 1 byte–16 MiB. */
  readonly maxMessageBytes?: number;
  /** Default 64 KiB; inclusive range 1 byte–1 MiB. Split larger host chunks before calling push. */
  readonly maxChunkBytes?: number;
  /** Default 64; inclusive range 1–4096 completed frames per push. Earlier frames survive a later capacity error. */
  readonly maxFramesPerChunk?: number;
}
const bound = (n: number, min: number, max: number) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new Hl7V2Error("input");
  return n;
};
/** Independent strict MLLP byte framer. No socket/listener, timeout/ACK policy, character set or clinical semantics is synthesized. */
export function createMllpDecoder(options: MllpOptions = {}) {
  const max = bound(options.maxMessageBytes ?? 1048576, 1, 16777216),
    chunkMax = bound(options.maxChunkBytes ?? 65536, 1, 1048576),
    frameMax = bound(options.maxFramesPerChunk ?? 64, 1, 4096);
  let buffer = new Uint8Array(Math.min(4096, max)),
    length = 0,
    state: 0 | 1 | 2 = 0,
    failed = false;
  const error = (
    code: Hl7V2ErrorCode,
    frames: readonly MllpFrame[],
  ): MllpBatch => {
    failed = true;
    length = 0;
    state = 0;
    return Object.freeze({
      status: "error",
      error: code,
      frames: Object.freeze(frames),
      pendingBytes: 0,
    });
  };
  return Object.freeze({
    /** Complete frames before a later malformed block are returned even in an error batch. Process/persist them, then handle status/error explicitly; no ACK is ever sent. */
    push(input: Uint8Array): MllpBatch {
      const frames: MllpFrame[] = [];
      if (failed) return error("failed", frames);
      try {
        hl7Bytes(input, chunkMax);
        for (const byte of input) {
          if (state === 0) {
            if (byte !== 0x0b) return error("format", frames);
            state = 1;
            continue;
          }
          if (state === 2) {
            if (byte !== 0x0d) return error("format", frames);
            if (frames.length >= frameMax) return error("capacity", frames);
            const raw = new Uint8Array(length + 3);
            raw[0] = 0x0b;
            raw.set(buffer.subarray(0, length), 1);
            raw[length + 1] = 0x1c;
            raw[length + 2] = 0x0d;
            frames.push(
              Object.freeze({ raw, payload: raw.subarray(1, length + 1) }),
            );
            length = 0;
            state = 0;
            continue;
          }
          if (byte === 0x0b) return error("format", frames);
          if (byte === 0x1c) {
            if (!length) return error("format", frames);
            state = 2;
            continue;
          }
          if (length >= max) return error("capacity", frames);
          if (length === buffer.length) {
            const next = new Uint8Array(
              Math.min(max, Math.max(1, buffer.length * 2)),
            );
            next.set(buffer);
            buffer = next;
          }
          buffer[length++] = byte;
        }
        return Object.freeze({
          status: "ok",
          frames: Object.freeze(frames),
          pendingBytes: length + (state === 0 ? 0 : state === 1 ? 1 : 2),
        });
      } catch (cause) {
        return error(
          cause instanceof Hl7V2Error ? cause.code : "input",
          frames,
        );
      }
    },
    finish(): MllpBatch {
      return failed
        ? error("failed", [])
        : state !== 0
          ? error("truncated", [])
          : Object.freeze({
              status: "ok",
              frames: Object.freeze([]),
              pendingBytes: 0,
            });
    },
    reset() {
      length = 0;
      state = 0;
      failed = false;
    },
    stats() {
      return Object.freeze({
        pendingBytes: length + (state === 0 ? 0 : state === 1 ? 1 : 2),
        capacityBytes: buffer.length,
        failed,
      });
    },
  });
}
/** Explicit framing only. A local write of this frame is not an application ACK or proof of persistence/clinical acceptance. */
export function encodeMllp(
  payload: Uint8Array,
  maxMessageBytes = 1048576,
): Uint8Array {
  const max = bound(maxMessageBytes, 1, 16777216);
  hl7Bytes(payload, max);
  if (!payload.length || payload.some((b) => b === 0x0b || b === 0x1c))
    throw new Hl7V2Error("format");
  const raw = new Uint8Array(payload.length + 3);
  raw[0] = 0x0b;
  raw.set(payload, 1);
  raw[raw.length - 2] = 0x1c;
  raw[raw.length - 1] = 0x0d;
  return raw;
}
