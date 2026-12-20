/** Original synthetic protocol source and owned cancellable host. No vendor/runtime imports. */
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "rda-test",
  deviceId: "selected-recorder",
  transport: "tcp",
};
export const cat = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};
export function envelope(type, body = new Uint8Array()) {
  const raw = new Uint8Array(24 + body.length);
  raw.set([
    142, 69, 88, 67, 150, 201, 134, 76, 175, 74, 152, 187, 246, 201, 20, 80,
  ]);
  const v = new DataView(raw.buffer);
  v.setUint32(16, raw.length, true);
  v.setUint32(20, type, true);
  raw.set(body, 24);
  return raw;
}
const text = (s) => (typeof s === "string" ? new TextEncoder().encode(s) : s);
export function start({
  names = ["Cz", "ECG"],
  resolutions = [0.1, 2],
  interval = 2000,
} = {}) {
  const fixed = new Uint8Array(12 + resolutions.length * 8),
    v = new DataView(fixed.buffer);
  v.setUint32(0, names.length, true);
  v.setFloat64(4, interval, true);
  resolutions.forEach((r, i) => v.setFloat64(12 + i * 8, r, true));
  return envelope(
    1,
    cat(fixed, ...names.map((s) => cat(text(s), Uint8Array.of(0)))),
  );
}
export function marker({
  position = 0,
  points = 1,
  channel = -1,
  type = "Stimulus",
  description = "S  1",
  extra = new Uint8Array(),
} = {}) {
  const raw = cat(
      new Uint8Array(16),
      text(type),
      Uint8Array.of(0),
      text(description),
      Uint8Array.of(0),
      extra,
    ),
    v = new DataView(raw.buffer);
  v.setUint32(0, raw.length, true);
  v.setUint32(4, position, true);
  v.setUint32(8, points, true);
  v.setInt32(12, channel, true);
  return raw;
}
export function data({
  format = "float32",
  block = 10,
  samples = [1, 2, 3, 4],
  channels = 2,
  markers = [marker()],
} = {}) {
  const width = format === "int16" ? 2 : 4,
    raw = new Uint8Array(12 + samples.length * width),
    v = new DataView(raw.buffer);
  v.setUint32(0, block, true);
  v.setUint32(4, samples.length / channels, true);
  v.setUint32(8, markers.length, true);
  samples.forEach((s, i) =>
    format === "int16"
      ? v.setInt16(12 + 2 * i, s, true)
      : v.setFloat32(12 + 4 * i, s, true),
  );
  return envelope(format === "int16" ? 2 : 4, cat(raw, ...markers));
}
export const stop = () => envelope(3);
export class RdaTestPort {
  ready = Promise.resolve();
  closed = false;
  reads = 0;
  closeCalls = 0;
  waiting = [];
  constructor(chunks = [], options = {}) {
    this.chunks = [...chunks];
    this.options = options;
  }
  async read() {
    this.reads++;
    if (this.closed) throw Error("closed");
    if (this.options.delay)
      await new Promise((r) => setTimeout(r, this.options.delay));
    if (this.chunks.length)
      return { bytes: this.chunks.shift(), receivedTimeMs: 1234 };
    return new Promise((resolve, reject) =>
      this.waiting.push({ resolve, reject }),
    );
  }
  async close() {
    this.closeCalls++;
    if (this.options.stuckClose) return new Promise(() => {});
    this.closed = true;
    for (const w of this.waiting.splice(0)) w.reject(Error("closed"));
    return { forced: !!this.options.forced };
  }
}
