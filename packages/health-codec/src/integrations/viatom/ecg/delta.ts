import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
export interface ViatomDeltaOptions {
  /** Declared predictor lanes;not a rendered/derived lead count. */
  readonly channels: 1 | 4 | 8;
  /** Per push output cap in complete frames,default4096,max65536. No silent eviction. */
  readonly maxFramesPerPush?: number;
  /** Default/hard maximum65536 input bytes per push. */
  readonly maxInputBytes?: number;
}
export interface ViatomDeltaBlock {
  readonly codec: "delta8-mask16-v1";
  readonly channels: 1 | 4 | 8;
  readonly frames: number;
  readonly layout: "sample-interleaved";
  readonly values: Int16Array;
  /** Native0x7fff remains32767 and is marked,never replaced with a zero. */
  readonly invalid: Uint8Array;
  /** Only this input chunk;no implicit compressed or decoded history. */
  readonly raw: Uint8Array;
}
export interface ViatomDeltaDecoder {
  /** Snapshot/consume a chunk. Partial escapes/frames remain bounded internal state,not padded output. */
  push(input: Uint8Array): ViatomDeltaBlock;
  /** Mark end of this compressed stream;reject an incomplete escape/frame. Repeated finish is stable;further push rejects. */
  finish(): Readonly<{ frames: number; inputBytes: number }>;
  /** Discard state explicitly for a new independently framed stream;never call between ordinary chunks. */
  reset(): void;
  stats(): Readonly<{
    frames: number;
    inputBytes: number;
    pending: boolean;
    failed: boolean;
    ended: boolean;
  }>;
}
/** Original bounded decoder for declared Viatom delta8/mask16 predictor grammar.
 * O(input+output),fixed predictor state,no per-byte arrays or native dependency.
 * Multi-lane:80+mask then signed deltas/absolute16 by mask,or a complete group of signed deltas.
 * Single-lane:80=absolute16,7F=positive extended delta,81=negative extended delta.
 */
export function createViatomDeltaDecoder(
  options: ViatomDeltaOptions,
): ViatomDeltaDecoder {
  if (!options || ![1, 4, 8].includes(options.channels))
    throw new ViatomError("input");
  const channels = options.channels,
    maxFrames = viatomBound(options.maxFramesPerPush ?? 4096, 1, 65536),
    maxInput = viatomBound(options.maxInputBytes ?? 65536, 1, 65536),
    predictors = new Int16Array(channels),
    frame = new Int16Array(channels);
  let phase:
      "delta" | "mask" | "masked" | "low" | "high" | "positive" | "negative" =
      "delta",
    lane = 0,
    mask = 0,
    low = 0,
    frames = 0,
    inputBytes = 0,
    failed = false,
    ended = false;
  const pending = () => phase !== "delta" || lane !== 0;
  const signed = (b: number) => (b < 128 ? b : b - 256);
  const word = (n: number) => (n << 16) >> 16;
  return {
    push(input) {
      if (failed || ended) throw new ViatomError("closed");
      let raw: Uint8Array;
      try {
        raw = viatomBytes(input, 0, maxInput);
      } catch (e) {
        failed = true;
        throw e;
      }
      const capacity = Math.min(
          maxFrames,
          Math.ceil(raw.length / channels) + 1,
        ),
        out = new Int16Array(capacity * channels);
      let count = 0;
      const emit = () => {
        if (count >= maxFrames || count >= capacity)
          throw new ViatomError("capacity");
        out.set(frame, count * channels);
        count++;
        frames++;
        lane = 0;
        phase = "delta";
      };
      const accept = (n: number) => {
        predictors[lane] = word(n);
        frame[lane] = predictors[lane];
        lane++;
        if (lane === channels) emit();
        else phase = mask < 0 ? "delta" : "masked";
      };
      try {
        for (const b of raw) {
          inputBytes++;
          if (
            !Number.isSafeInteger(inputBytes) ||
            !Number.isSafeInteger(frames)
          )
            throw new ViatomError("capacity");
          switch (phase) {
            case "mask":
              mask = b;
              phase = "masked";
              break;
            case "low":
              low = b;
              phase = "high";
              break;
            case "high":
              accept(low | (signed(b) << 8));
              break;
            case "positive":
              accept(predictors[0] + 127 + b);
              break;
            case "negative":
              accept(predictors[0] - 127 - b);
              break;
            case "masked":
              if (mask & (1 << lane)) {
                low = b;
                phase = "high";
              } else accept(predictors[lane] + signed(b));
              break;
            case "delta":
              if (channels === 1) {
                mask = -1;
                if (b === 128) phase = "low";
                else if (b === 127) phase = "positive";
                else if (b === 129) phase = "negative";
                else accept(predictors[0] + signed(b));
              } else if (b === 128) {
                if (lane) throw new ViatomError("format");
                phase = "mask";
              } else {
                mask = -1;
                accept(predictors[lane] + signed(b));
              }
              break;
          }
        }
        const values = out.slice(0, count * channels),
          invalid = Uint8Array.from(values, (v) => (v === 32767 ? 1 : 0));
        return {
          codec: "delta8-mask16-v1",
          channels,
          frames: count,
          layout: "sample-interleaved",
          values,
          invalid,
          raw,
        };
      } catch (e) {
        failed = true;
        throw e;
      }
    },
    finish() {
      if (failed) throw new ViatomError("closed");
      if (pending()) {
        failed = true;
        throw new ViatomError("format");
      }
      ended = true;
      return { frames, inputBytes };
    },
    reset() {
      predictors.fill(0);
      frame.fill(0);
      phase = "delta";
      lane = 0;
      mask = 0;
      low = 0;
      frames = 0;
      inputBytes = 0;
      failed = false;
      ended = false;
    },
    stats: () => ({ frames, inputBytes, pending: pending(), failed, ended }),
  };
}
