export const source = {
  targetUserId: "owner",
  connectionId: "byte-session",
  deviceId: "selected-explore",
  transport: "native",
};
export const config = { profile: "explorepy-e0263d7", timestampBytes: 8 };
export function frame(id, body = new Uint8Array(), width = 8, ticks = 100000n) {
  const raw = new Uint8Array(4 + width + body.length + 4),
    v = new DataView(raw.buffer);
  raw[0] = id;
  raw[1] = 255;
  v.setUint16(2, width + body.length + 4, true);
  if (width === 8) v.setBigUint64(4, ticks, true);
  else v.setUint32(4, Number(ticks), true);
  raw.set(body, 4 + width);
  raw.set(
    id === 27 ? [255, 255, 255, 255] : [175, 190, 173, 222],
    raw.length - 4,
  );
  return raw;
}
export const join = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, b) => n + b.length, 0));
  let p = 0;
  for (const b of parts) {
    out.set(b, p);
    p += b.length;
  }
  return out;
};
export function exg(
  id = 151,
  values = [-8388608, -1, 0, 1, 8388607, 2, 3, 4],
  width = 8,
) {
  const layouts = {
      62: [8, 16, false],
      144: [4, 33, false],
      146: [8, 16, false],
      148: [32, 4, false],
      150: [8, 16, false],
      151: [8, 1, true],
      152: [32, 1, true],
      153: [16, 1, true],
      208: [4, 33, false],
      210: [8, 16, false],
    },
    [channels, samples, big] = layouts[id],
    lanes = channels + (big ? 0 : 1),
    body = new Uint8Array(lanes * samples * 3);
  for (let sample = 0; sample < samples; sample++)
    for (let lane = 0; lane < lanes; lane++) {
      let n =
        !big && lane === 0
          ? 0x06aaff
          : values[(sample * channels + lane - (big ? 0 : 1)) % values.length];
      n &= 0xffffff;
      const at = (sample * lanes + lane) * 3;
      body.set(
        big
          ? [n >>> 16, (n >>> 8) & 255, n & 255]
          : [n & 255, (n >>> 8) & 255, n >>> 16],
        at,
      );
    }
  return frame(id, body, width);
}
export function port(parts = [], options = {}) {
  let closed = false,
    reads = 0,
    closes = 0,
    queue = parts.map((bytes) => ({ bytes, receivedTimeMs: 123.5 })),
    waiting = [];
  return {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    get reads() {
      return reads;
    },
    get closes() {
      return closes;
    },
    push(bytes) {
      const item = { bytes, receivedTimeMs: 456.5 };
      const next = waiting.shift();
      if (next) next.resolve(item);
      else queue.push(item);
    },
    async read() {
      reads++;
      if (closed) throw Error("closed");
      if (queue.length) return queue.shift();
      return new Promise((resolve, reject) =>
        waiting.push({ resolve, reject }),
      );
    },
    async close() {
      closes++;
      closed = true;
      for (const w of waiting) w.reject(Error("closed"));
      waiting = [];
      if (options.hangClose) return new Promise(() => {});
      return { forced: !!options.forced };
    },
  };
}
