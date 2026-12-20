import { ViatomError } from "./types.js";
import { viatomBound, viatomBytes } from "./codec.js";
/** Internal bounded fixed-size framer. An empty header is an explicit size-only policy (LPM311); other families pin their exact header. No discovery,resync or integrity algorithm is inferred. */
export function createViatomFixedFrameDecoder<F>(
  size: number,
  header: readonly number[],
  map: (raw: Uint8Array) => F,
) {
  viatomBound(size, 1, 65536);
  if (
    header.length > size ||
    header.some((b) => !Number.isInteger(b) || b < 0 || b > 255)
  )
    throw new ViatomError("input");
  const prefix = Uint8Array.from(header),
    scratch = new Uint8Array(size);
  let used = 0,
    frames = 0,
    failed = false,
    ended = false;
  return {
    get bufferedBytes() {
      return used;
    },
    reset() {
      scratch.fill(0);
      used = frames = 0;
      failed = ended = false;
    },
    finish() {
      if (failed || ended) throw new ViatomError("closed");
      if (used) {
        failed = true;
        throw new ViatomError("format");
      }
      ended = true;
      return { frames };
    },
    push(input: Uint8Array): readonly F[] {
      if (failed || ended) throw new ViatomError("closed");
      try {
        const bytes = viatomBytes(input, 0, 65536),
          out: F[] = [];
        for (const b of bytes) {
          if (used < prefix.length && b !== prefix[used])
            throw new ViatomError("format");
          scratch[used++] = b;
          if (used === size) {
            if (out.length === 256) throw new ViatomError("capacity");
            out.push(map(scratch.slice()));
            used = 0;
            frames++;
          }
        }
        return out;
      } catch (e) {
        failed = true;
        throw e;
      }
    },
  };
}
