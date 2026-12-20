import { WeartError } from "./error.js";
import { decodeOwnedWeartMessage } from "./reader.js";
import { hapticsFields } from "../../local/haptics-request.js";
import type {
  WeartDecoderOptions,
  WeartDecoderStats,
  WeartFrame,
} from "./types.js";
/** Incremental '~'-terminated WEART stream. O(bytes),geometric buffer growth,no per-byte allocation.
 * Neither a TCP chunk nor a UTF-8 code point is assumed to coincide with a message boundary.
 * Malformed/truncated/over-capacity streams latch failure; construct a new decoder for a new stream.
 */
export class WeartDecoder {
  readonly #max: number;
  readonly #maxChunk: number;
  readonly #maxFrames: number;
  #buffer: Uint8Array;
  #used = 0;
  #bytes = 0;
  #frames = 0;
  #unknown = 0;
  #empty = 0;
  #finished = false;
  #error: WeartError | undefined;
  constructor(options: WeartDecoderOptions = {}) {
    const o = hapticsFields(
      options,
      ["maxFrameBytes", "maxChunkBytes", "maxFramesPerPush"],
      () => new WeartError("input"),
    );
    const limit = (v: unknown, def: number, max: number) => {
      const n = v ?? def;
      if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > max)
        throw new WeartError("input");
      return n;
    };
    this.#max = limit(o.maxFrameBytes, 1048576, 16777216);
    this.#maxChunk = limit(o.maxChunkBytes, 1048576, 16777216);
    this.#maxFrames = limit(o.maxFramesPerPush, 1024, 16384);
    this.#buffer = new Uint8Array(Math.min(4096, this.#max));
  }
  #append(bytes: Uint8Array) {
    const end = this.#used + bytes.length;
    if (end > this.#max)
      throw new WeartError("capacity", this.#buffer.slice(0, this.#used));
    if (end > this.#buffer.length) {
      const b = new Uint8Array(
        Math.min(this.#max, Math.max(end, this.#buffer.length * 2)),
      );
      b.set(this.#buffer.subarray(0, this.#used));
      this.#buffer = b;
    }
    this.#buffer.set(bytes, this.#used);
    this.#used = end;
  }
  push(bytes: Uint8Array): readonly WeartFrame[] {
    if (this.#error) throw this.#error;
    if (this.#finished) throw new WeartError("closed");
    if (
      !(bytes instanceof Uint8Array) ||
      (typeof SharedArrayBuffer !== "undefined" &&
        bytes.buffer instanceof SharedArrayBuffer)
    )
      throw new WeartError("input");
    try {
      if (
        bytes.length > this.#maxChunk ||
        this.#bytes > Number.MAX_SAFE_INTEGER - bytes.length
      )
        throw new WeartError("capacity");
      this.#bytes += bytes.length;
      const out: WeartFrame[] = [];
      let start = 0;
      for (let i = 0; i < bytes.length; i++)
        if (bytes[i] === 126) {
          this.#append(bytes.subarray(start, i));
          start = i + 1;
          if (!this.#used) {
            this.#empty++;
            continue;
          }
          if (out.length >= this.#maxFrames)
            throw new WeartError("capacity", this.#buffer.slice(0, this.#used));
          const frame = decodeOwnedWeartMessage(
            this.#buffer.slice(0, this.#used),
          );
          this.#used = 0;
          this.#frames++;
          if (!frame.message.known) this.#unknown++;
          out.push(frame);
        }
      this.#append(bytes.subarray(start));
      return Object.freeze(out);
    } catch (e) {
      this.#error = e instanceof WeartError ? e : new WeartError("format");
      throw this.#error;
    }
  }
  finish(): void {
    if (this.#error) throw this.#error;
    if (this.#finished) return;
    this.#finished = true;
    if (this.#used) {
      this.#error = new WeartError(
        "truncated",
        this.#buffer.slice(0, this.#used),
      );
      throw this.#error;
    }
  }
  stats(): WeartDecoderStats {
    return Object.freeze({
      bytes: this.#bytes,
      frames: this.#frames,
      unknownFrames: this.#unknown,
      emptyFrames: this.#empty,
      bufferedBytes: this.#used,
      finished: this.#finished,
      failed: this.#error !== undefined,
    });
  }
}
