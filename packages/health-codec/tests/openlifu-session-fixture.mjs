/** Synthetic authorized byte port;independent bitwise CRC and no vendor/device runtime. */
export function packet(
  id,
  command,
  payload = new Uint8Array(),
  type = 0xe3,
  address = 0,
  reserved = 0,
) {
  const b = new Uint8Array(payload.length + 12);
  b.set([
    0xaa,
    id >>> 8,
    id & 255,
    type,
    command,
    address,
    reserved,
    payload.length >>> 8,
    payload.length & 255,
  ]);
  b.set(payload, 9);
  let crc = 65535;
  for (const v of b.subarray(1, 9 + payload.length)) {
    crc ^= v << 8;
    for (let i = 0; i < 8; i++)
      crc = (crc & 32768 ? (crc << 1) ^ 0x1021 : crc << 1) & 65535;
  }
  b[b.length - 3] = crc >>> 8;
  b[b.length - 2] = crc & 255;
  b[b.length - 1] = 0xdd;
  return b;
}
export const source = {
  targetUserId: "test-user",
  connectionId: "openlifu-fixture",
  deviceId: "synthetic-console",
  transport: "serial",
};
export function portFixture(respond) {
  const queue = [],
    writes = [];
  let pending,
    closed = false,
    reads = 0,
    closes = 0;
  const push = (bytes, receivedTimeMs = 1234) => {
    const p = { bytes, receivedTimeMs };
    if (pending) {
      const t = pending;
      pending = undefined;
      t.resolve(p);
    } else queue.push(p);
  };
  const port = {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    writes,
    push,
    get reads() {
      return reads;
    },
    get closes() {
      return closes;
    },
    nativeTool: () => 17,
    async write(bytes) {
      writes.push(Uint8Array.from(bytes));
      await respond?.(bytes, push);
    },
    async read() {
      reads++;
      if (closed) throw Error("closed");
      if (queue.length) return queue.shift();
      return new Promise((resolve, reject) => {
        pending = { resolve, reject };
      });
    },
    async close() {
      closes++;
      closed = true;
      pending?.reject(Error("closed"));
      pending = undefined;
      return { forced: false };
    },
  };
  return port;
}
export function float(value) {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setFloat32(0, value, true);
  return b;
}
