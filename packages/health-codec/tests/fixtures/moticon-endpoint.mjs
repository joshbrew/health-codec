import { BytePortError } from "../../dist/local/ports.js";
export const profile = "opengo-guide-3.4-u16be";
export const source = {
  targetUserId: "owner",
  connectionId: "endpoint-connection",
  deviceId: "selected-app-feed",
  transport: "moticon-endpoint",
};
export function frame(payload) {
  const raw = new Uint8Array(payload.length + 2);
  new DataView(raw.buffer).setUint16(0, payload.length, false);
  raw.set(payload, 2);
  return raw;
}
export function join(...parts) {
  const b = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    b.set(p, at);
    at += p.length;
  }
  return b;
}
export function port(initial = []) {
  let closed = false,
    reads = 0,
    closes = 0,
    waiting;
  const queue = initial.map((bytes, i) => ({ bytes, receivedTimeMs: 100 + i }));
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
    read() {
      reads++;
      if (closed) return Promise.reject(new BytePortError("closed"));
      if (queue.length) return Promise.resolve(queue.shift());
      return new Promise((resolve, reject) => (waiting = { resolve, reject }));
    },
    push(bytes, time = 999) {
      const item = { bytes, receivedTimeMs: time };
      if (waiting) {
        waiting.resolve(item);
        waiting = undefined;
      } else queue.push(item);
    },
    async close() {
      if (!closed) {
        closes++;
        closed = true;
        waiting?.reject(new BytePortError("closed"));
        waiting = undefined;
      }
      return { forced: false };
    },
  };
}
