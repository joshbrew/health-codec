import { ViatomError } from "./types.js";
import { viatomBound } from "./codec.js";
/** Internal finite cursor over an already-owned even body. No whole-recording arrays or per-record objects. */
export function createViatomBytePairCursor(body: Uint8Array) {
  if (body.length % 2) throw new ViatomError("format");
  let bytes: Uint8Array | undefined = body,
    position = 0;
  const count = body.length / 2;
  return {
    read(records: number) {
      if (!bytes) throw new ViatomError("closed");
      viatomBound(records, 1, 16384);
      const start = position,
        size = Math.min(records, count - position),
        raw = bytes.slice(position * 2, (position + size) * 2),
        oxygenSaturation = new Uint8Array(size),
        pulseRate = new Uint8Array(size);
      for (let i = 0; i < size; i++) {
        oxygenSaturation[i] = raw[i * 2];
        pulseRate[i] = raw[i * 2 + 1];
      }
      position += size;
      return {
        start,
        count: size,
        done: position === count,
        oxygenSaturation,
        pulseRate,
        raw,
      };
    },
    close() {
      bytes = undefined;
    },
  };
}
