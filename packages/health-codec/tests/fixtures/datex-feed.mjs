import { record, serial, join, waveform, options } from "./datex.mjs";
export { record, serial, join, waveform, options };
export const source = {
  targetUserId: "owner",
  connectionId: "connection",
  deviceId: "monitor",
  transport: "datex-authorized-serial",
};
export function physiology(classId = 0, { seed = 7, time = 0x87654321 } = {}) {
  const b = new Uint8Array(278),
    v = new DataView(b.buffer);
  v.setUint32(0, time, true);
  for (let i = 0; i < 270; i++) b[4 + i] = (i * 37 + seed) & 255;
  if (classId === 0) v.setInt16(10, 72, true);
  b[274] = 0xc3;
  b[275] = 0x7d;
  v.setUint16(276, 0xa05b | (classId << 8), true);
  return b;
}
export function physiologicalRecord(classes = [0], type = 1) {
  return record(
    classes.map((id, i) => ({
      type,
      bytes: physiology(id, { time: 0x87654321 + i }),
    })),
    { mainType: 0 },
  );
}
export function bytePort(chunks = []) {
  let queue = chunks.slice(),
    pending,
    closed = false,
    reads = 0,
    active = 0,
    maxReaders = 0,
    closes = 0;
  const port = {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    async read() {
      if (closed) throw Error("closed");
      reads++;
      active++;
      maxReaders = Math.max(active, maxReaders);
      try {
        const value = queue.length
          ? queue.shift()
          : await new Promise(
              (resolve, reject) => (pending = { resolve, reject }),
            );
        if (value instanceof Error) throw value;
        return value instanceof Uint8Array
          ? { bytes: value, receivedTimeMs: 12345 }
          : value;
      } finally {
        active--;
        pending = undefined;
      }
    },
    async close() {
      closes++;
      closed = true;
      pending?.reject(Error("closed"));
      return { forced: false };
    },
  };
  return {
    port,
    reopen(){closed=false;},
    push(value) {
      if (pending)
        pending.resolve(
          value instanceof Uint8Array
            ? { bytes: value, receivedTimeMs: 12345 }
            : value,
        );
      else queue.push(value);
    },
    stats: () => ({ reads, maxReaders, closes, queued: queue.length }),
  };
}
export const feedOptions = {
  ...options,
  mode: "passive-authorized-serial",
  source,
  timeoutMs: 1000,
  closeTimeoutMs: 100,
};
