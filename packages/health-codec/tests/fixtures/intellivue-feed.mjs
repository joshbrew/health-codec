import { packet, options } from "./intellivue.mjs";
export { packet };
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "selected-export",
  deviceId: "monitor",
  transport: "authorized-packets",
};
export const feedOptions = {
  ...options,
  mode: "passive-authorized-packets",
  source,
  timeoutMs: 1000,
};
export function packetPort(initial = []) {
  const queue = initial.map((bytes) => ({
    bytes,
    receivedTimeMs: 123,
    peer: { address: "127.0.0.1", port: 24105 },
  }));
  let closed = false,
    pending,
    reads = 0,
    closes = 0;
  const port = {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    async read() {
      reads++;
      if (closed) throw new Error("closed");
      if (queue.length) return queue.shift();
      return new Promise((resolve, reject) => {
        pending = { resolve, reject };
      });
    },
    async close() {
      closes++;
      closed = true;
      pending?.reject(new Error("closed"));
      pending = undefined;
      queue.length = 0;
      return { forced: false };
    },
  };
  return {
    port,
    reads: () => reads,
    closes: () => closes,
    push(bytes, receivedTimeMs = 123) {
      const d = {
        bytes,
        receivedTimeMs,
        peer: { address: "127.0.0.1", port: 24105 },
      };
      if (pending) {
        const p = pending;
        pending = undefined;
        p.resolve(d);
      } else queue.push(d);
    },
  };
}
