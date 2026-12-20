import {
  AstmError,
  astmTextBytes,
  encodeAstmFrame,
} from "../../dist/clinical/astm.js";
export const astmSource = {
  targetUserId: "synthetic-lab-owner",
  connectionId: "explicit-feed",
  deviceId: "configured-analyzer",
  transport: "tcp",
};
export class AstmTestPort {
  ready = Promise.resolve();
  closed = false;
  reads = 0;
  closes = 0;
  writes = [];
  queue = [];
  pending;
  onWrite;
  constructor(...chunks) {
    this.queue = chunks;
  }
  push(bytes) {
    const part = { bytes, receivedTimeMs: 123 };
    if (this.pending) {
      const p = this.pending;
      this.pending = undefined;
      p.resolve(part);
    } else this.queue.push(bytes);
  }
  read() {
    this.reads++;
    if (this.closed) return Promise.reject(new AstmError("closed"));
    if (this.queue.length)
      return Promise.resolve({
        bytes: this.queue.shift(),
        receivedTimeMs: 123,
      });
    return new Promise((resolve, reject) => {
      this.pending = { resolve, reject };
    });
  }
  async write(bytes) {
    this.writes.push(bytes.slice());
    await this.onWrite?.(bytes);
  }
  async close() {
    this.closes++;
    this.closed = true;
    this.pending?.reject(new AstmError("closed"));
    this.pending = undefined;
    return { forced: false };
  }
}
export const astmOptions = (port, more = {}) => ({
  source: astmSource,
  mode: "passive-tap",
  openPort: () => port,
  timeoutMs: 1000,
  closeTimeoutMs: 25,
  ...more,
});
export const app = (records) => astmTextBytes("H|\\^&\r" + records + "L|1|N\r");
export const framed = (text) =>
  Uint8Array.of(
    5,
    ...encodeAstmFrame(
      1,
      typeof text === "string" ? astmTextBytes(text) : text,
      "final",
      64000,
    ),
    4,
  );
export const tick = () => new Promise((r) => setTimeout(r, 0));
