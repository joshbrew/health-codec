import { MoxyError } from "health-codec/local/moxy";
export const source = {
  targetUserId: "synthetic-user",
  connectionId: "moxy-test",
  deviceId: "configured-converter",
  transport: "serial",
};
export const frame = (channel = 1, page = 1) =>
  Uint8Array.of(
    33,
    48 + channel,
    64 + page,
    64,
    66,
    64,
    67,
    64,
    68,
    64,
    69,
    72,
    67,
    79,
    78,
    75,
    67,
    74,
    13,
    10,
  );
export class Port {
  ready = Promise.resolve();
  closed = false;
  reads = 0;
  closes = 0;
  queue = [];
  pending;
  constructor(...parts) {
    this.queue = parts.map((bytes) => ({ bytes, receivedTimeMs: 321 }));
  }
  read() {
    this.reads++;
    if (this.closed) return Promise.reject(new MoxyError("closed"));
    if (this.queue.length) return Promise.resolve(this.queue.shift());
    return new Promise((resolve, reject) => {
      this.pending = { resolve, reject };
    });
  }
  push(bytes, receivedTimeMs = 321) {
    const part = { bytes, receivedTimeMs };
    if (this.pending) {
      const p = this.pending;
      this.pending = undefined;
      p.resolve(part);
    } else this.queue.push(part);
  }
  async close() {
    this.closes++;
    this.closed = true;
    this.pending?.reject(new MoxyError("closed"));
    this.pending = undefined;
    return { forced: false };
  }
}
