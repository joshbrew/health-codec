import {
  MovesenseError,
  movesenseBytes,
  movesenseInteger,
} from "./protocol.js";

export interface MovesenseHeatshrinkOptions {
  /** Firmware's exact Heatshrink window exponent (4..15). This is not guessed from the device name. */
  readonly windowBits: number;
  /** Firmware's exact lookahead exponent (3..windowBits-1). */
  readonly lookaheadBits: number;
  /** Mandatory decompressed size bound; maximum 256 MiB. No allocation at this size up front. */
  readonly maxOutputBytes: number;
  /** Optional independently known uncompressed size. A mismatch throws; compressed transport size is not this value. */
  readonly expectedOutputBytes?: number;
  /** Default 16 MiB, maximum 256 MiB compressed input. */
  readonly maxInputBytes?: number;
  readonly signal?: AbortSignal;
}
/**
 * Independent Heatshrink bitstream decoder for a host-selected Movesense log compression contract.
 * MSB-first tags/literals/backreferences, zero-initialized history and overlapping copies follow Heatshrink.
 * No container/header removal or parameter detection. Returns owned bytes and requires SBEM0103/0112 output.
 * No checksum/end marker exists: zero byte-padding is accepted, and a truncation exactly on a token boundary
 * can be undetectable without an independently known output length. This is not a file-integrity certificate.
 * Synchronous bounded work; use a worker for large logs. Original compressed input is never changed.
 */
export function decodeMovesenseHeatshrink(
  input: Uint8Array,
  options: MovesenseHeatshrinkOptions,
): Uint8Array {
  const windowBits = movesenseInteger(options.windowBits, 4, 15);
  const lookaheadBits = movesenseInteger(
    options.lookaheadBits,
    3,
    windowBits - 1,
  );
  const limit = movesenseInteger(options.maxOutputBytes, 8, 256 * 1024 ** 2);
  movesenseBytes(
    input,
    movesenseInteger(
      options.maxInputBytes ?? 16 * 1024 ** 2,
      1,
      256 * 1024 ** 2,
    ),
  );
  const expected = options.expectedOutputBytes;
  if (expected !== undefined) movesenseInteger(expected, 8, limit);
  const history = new Uint8Array(2 ** windowBits),
    mask = history.length - 1;
  let output = new Uint8Array(Math.min(4096, limit)),
    length = 0,
    bit = 0;
  const bits = (n: number) => {
    let value = 0;
    for (let i = 0; i < n; i++, bit++)
      value = value * 2 + ((input[bit >> 3] >> (7 - (bit & 7))) & 1);
    return value;
  };
  const emit = (value: number) => {
    if (length >= limit || (expected !== undefined && length >= expected))
      throw new MovesenseError("capacity");
    if (length === output.length) {
      const next = new Uint8Array(Math.min(limit, output.length * 2));
      next.set(output);
      output = next;
    }
    output[length] = value;
    history[length & mask] = value;
    length++;
  };
  const total = input.length * 8;
  while (bit < total) {
    if (options.signal?.aborted) throw new MovesenseError("aborted");
    const remaining = total - bit;
    if (remaining <= 7) {
      if (bits(remaining) !== 0) throw new MovesenseError("format");
      break;
    }
    const literal = bits(1),
      countBits = literal ? 8 : windowBits + lookaheadBits;
    if (total - bit < countBits) throw new MovesenseError("format");
    if (literal) emit(bits(8));
    else {
      const distance = bits(windowBits) + 1,
        count = bits(lookaheadBits) + 1;
      if (
        count > limit - length ||
        (expected !== undefined && count > expected - length)
      )
        throw new MovesenseError("capacity");
      for (let i = 0; i < count; i++) emit(history[(length - distance) & mask]);
    }
  }
  if (expected !== undefined && expected !== length)
    throw new MovesenseError("integrity");
  const magic = new TextDecoder().decode(output.subarray(0, 8));
  if (magic !== "SBEM0103" && magic !== "SBEM0112")
    throw new MovesenseError("unsupported");
  return output.slice(0, length);
}
