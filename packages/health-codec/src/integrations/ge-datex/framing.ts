import {
  DatexError as E,
  type DatexFrameOptions,
  type DatexFramer,
  type DatexSerialFrame,
} from "./types.js";
import { decodeDatexRecord } from "./codec.js";
import { options, bounded, bytes } from "./validation.js";
/** Incremental bounded serial deframer. Additive checksum,strict7d5d/7d5e escaping; no buffer history. */
export function createDatexDecoder(config: DatexFrameOptions) {
  const c = options(config, ["maxFramesPerPush", "maxChunkBytes"]),
    maxChunk = bounded(c.o.maxChunkBytes ?? 65536, 1, 1048576);
  const buffer = new Uint8Array(c.maxRecordBytes + 1),
    decodeConfig = {
      profile: c.profile,
      maxRecordBytes: c.maxRecordBytes,
      maxSubrecords: c.maxSubrecords,
    };
  let used = 0,
    encoded = 0,
    started = false,
    escaped = false,
    closed = false,
    sum = 0,
    frames = 0,
    serialBytes = 0;
  const clear = () => {
    buffer.fill(0, 0, used);
    used = 0;
    encoded = 0;
    sum = 0;
    escaped = false;
  };
  const close = () => {
    clear();
    closed = true;
  };
  return {
    feed(chunk: Uint8Array, emit: (frame: DatexSerialFrame) => boolean | void) {
      if (closed) throw new E("closed");
      try {
        bytes(chunk);
        if (chunk.length > maxChunk) throw new E("capacity");
        for (let i = 0; i < chunk.length; i++) {
          const byte = chunk[i];
          serialBytes++;
          if (byte === 0x7e) {
            if (escaped) throw new E("format");
            if (started && used) {
              if (used < 41) throw new E("format");
              const checksum = buffer[used - 1];
              if (((sum - checksum) & 255) !== checksum)
                throw new E("checksum");
              const frame: DatexSerialFrame = {
                record: decodeDatexRecord(
                  buffer.subarray(0, used - 1),
                  decodeConfig,
                ),
                checksum,
                encodedByteLength: encoded + 1,
              };
              clear();
              started = true;
              encoded = 1;
              frames++;
              if (emit(frame) === false) return i + 1;
              continue;
            }
            clear();
            started = true;
            encoded = 1;
            continue;
          }
          if (!started) throw new E("format");
          if (++encoded > 2 * (c.maxRecordBytes + 1) + 1)
            throw new E("capacity");
          if (!escaped && byte === 0x7d) {
            escaped = true;
            continue;
          }
          let value = byte;
          if (escaped) {
            if (byte !== 0x5d && byte !== 0x5e) throw new E("format");
            value = byte ^ 0x20;
            escaped = false;
          }
          if (used >= buffer.length) throw new E("capacity");
          buffer[used++] = value;
          sum = (sum + value) & 255;
        }
        return chunk.length;
      } catch (error) {
        close();
        throw error;
      }
    },
    finish() {
      if (closed) throw new E("closed");
      const incomplete = used !== 0 || escaped;
      close();
      if (incomplete) throw new E("format");
    },
    close,
    stats: () => ({
      pendingBytes: used,
      bufferedBytes: used,
      encodedByteLength: encoded,
      frames,
      serialBytes,
      closed,
    }),
  };
}
/** Collect one bounded caller-owned batch over the same demand-driven decoder used by native feeds. */
export function createDatexFramer(config: DatexFrameOptions): DatexFramer {
  const c = options(config, ["maxFramesPerPush", "maxChunkBytes"]),
    maxFrames = bounded(c.o.maxFramesPerPush ?? 64, 1, 256),
    decoder = createDatexDecoder(config);
  return {
    push(chunk) {
      const out: DatexSerialFrame[] = [];
      decoder.feed(chunk, (frame) => {
        if (out.length >= maxFrames) throw new E("capacity");
        out.push(frame);
      });
      return out;
    },
    finish: decoder.finish,
    close: decoder.close,
    stats: () => {
      const { bufferedBytes, encodedByteLength, closed } = decoder.stats();
      return { bufferedBytes, encodedByteLength, closed };
    },
  };
}
