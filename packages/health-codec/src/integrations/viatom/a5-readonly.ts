import { ViatomError } from "./types.js";
import {
  viatomBound,
  viatomBytes,
  viatomCrc8,
  createViatomDecoder,
} from "./codec.js";
export interface ViatomA5ReadonlyFrame<F extends string> {
  readonly family: F;
  readonly command: number;
  readonly packageTypeRaw: number;
  readonly counterRaw: number;
  readonly raw: Uint8Array;
  readonly payload: Uint8Array;
  readonly receivedTimeMs?: number;
}
export function createViatomA5ReadonlyDecoder<const F extends string>(
  family: F,
  maxPayloadBytes = 8192,
) {
  const inner = createViatomDecoder("oxy2", maxPayloadBytes);
  let frames = 0,
    failed = false,
    ended = false;
  return {
    get bufferedBytes() {
      return inner.bufferedBytes;
    },
    reset() {
      inner.reset();
      frames = 0;
      failed = false;
      ended = false;
    },
    finish() {
      if (ended || failed) throw new ViatomError("closed");
      ended = true;
      if (inner.bufferedBytes) throw new ViatomError("format");
      return { frames };
    },
    push(input: Uint8Array): readonly ViatomA5ReadonlyFrame<F>[] {
      if (ended || failed) throw new ViatomError("closed");
      try {
        if (input instanceof Uint8Array && !input.length) {
          viatomBytes(input, 0, 0);
          return [];
        }
        const rows = inner.push(input).map((f) => ({
          family,
          command: f.command!,
          packageTypeRaw: f.status,
          counterRaw: f.sequence,
          raw: f.raw,
          payload: f.payload,
        }));
        frames += rows.length;
        return rows;
      } catch (error) {
        failed = true;
        throw error;
      }
    },
  };
}

/** Independently revalidates native wire bytes; caller-supplied payload views cannot override the frame. */
export function readViatomA5ReadonlyBody<F extends string>(
  frame: ViatomA5ReadonlyFrame<F>,
  family: F,
) {
  if (!frame || frame.family !== family) throw new ViatomError("input");
  viatomBound(frame.command, 0, 255);
  viatomBound(frame.packageTypeRaw, 0, 255);
  viatomBound(frame.counterRaw, 0, 255);
  const wire = viatomBytes(frame.raw, 8, 65543);
  if (
    wire[0] !== 165 ||
    (wire[1] ^ wire[2]) !== 255 ||
    wire[1] !== frame.command ||
    wire[3] !== frame.packageTypeRaw ||
    wire[4] !== frame.counterRaw ||
    wire.length !== 8 + (wire[5] | (wire[6] << 8)) ||
    viatomCrc8(wire.subarray(0, -1)) !== wire.at(-1)
  )
    throw new ViatomError("format");
  return wire.slice(7, -1);
}
