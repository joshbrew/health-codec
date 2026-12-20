// src/local/ant.ts
var AntFrameError = class extends Error {
  constructor(code) {
    super(`ANT frame: ${code}`);
    this.code = code;
    this.name = "AntFrameError";
  }
  code;
};
function encodeAntFrame(messageId, payload) {
  if (!Number.isInteger(messageId) || messageId < 0 || messageId > 255 || !(payload instanceof Uint8Array) || payload.length > 255 || typeof SharedArrayBuffer !== "undefined" && payload.buffer instanceof SharedArrayBuffer) throw new AntFrameError("input");
  const frame = new Uint8Array(payload.length + 4);
  frame.set([164, payload.length, messageId]);
  frame.set(payload, 3);
  let checksum = 0;
  for (let i = 0; i < frame.length - 1; i++) checksum ^= frame[i];
  frame[frame.length - 1] = checksum;
  return frame;
}
function createAntFrameDecoder() {
  const buffer = new Uint8Array(259);
  let used = 0, expected = 0;
  return {
    get pendingBytes() {
      return used;
    },
    reset() {
      used = expected = 0;
    },
    feed(chunk, onFrame) {
      if (!(chunk instanceof Uint8Array) || typeof onFrame !== "function" || typeof SharedArrayBuffer !== "undefined" && chunk.buffer instanceof SharedArrayBuffer) throw new AntFrameError("input");
      for (const byte of chunk) {
        if (!used && byte !== 164) throw new AntFrameError("sync");
        buffer[used++] = byte;
        if (used === 2) expected = byte + 4;
        if (expected && used === expected) {
          let checksum = 0;
          for (let i = 0; i < used; i++) checksum ^= buffer[i];
          const raw = buffer.slice(0, used);
          used = expected = 0;
          if (checksum) throw new AntFrameError("checksum");
          onFrame({ messageId: raw[2], payload: raw.slice(3, -1), raw });
        }
      }
    },
    finish() {
      if (used) throw new AntFrameError("truncated");
    }
  };
}
export {
  AntFrameError,
  createAntFrameDecoder,
  encodeAntFrame
};
