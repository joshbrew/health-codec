export const source = {
  targetUserId: "fixture-owner",
  connectionId: "synthetic",
  deviceId: "selected-mvn",
  transport: "udp",
};
export function fakeDatagrams() {
  const queued = [];
  let closed = false,
    pending,
    closes = 0;
  return {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    get closes() {
      return closes;
    },
    push(bytes, more = {}) {
      const d = {
        bytes,
        receivedTimeMs: 1700000000000,
        peer: { address: "127.0.0.1", port: 9763 },
        ...more,
      };
      if (pending) {
        const p = pending;
        pending = undefined;
        p.resolve(d);
      } else queued.push(d);
    },
    async read() {
      if (closed) throw Error("closed");
      if (queued.length) return queued.shift();
      if (pending) throw Error("busy");
      return new Promise((resolve, reject) => (pending = { resolve, reject }));
    },
    async close() {
      closes++;
      closed = true;
      pending?.reject(Error("closed"));
      pending = undefined;
      queued.length = 0;
      return { forced: false };
    },
  };
}
export const options = (port, extra = {}) => ({
  profile: "mvn2019-cpp68",
  characterId: 7,
  source,
  openDatagrams: () => port,
  timeoutMs: 100,
  closeTimeoutMs: 20,
  ...extra,
});
export function editHeader(
  bytes,
  { characterId, sampleCounter, timeCodeMs, datagramCounter } = {},
) {
  const b = new Uint8Array(bytes),
    v = new DataView(b.buffer);
  if (characterId !== undefined) b[16] = characterId;
  if (sampleCounter !== undefined) v.setUint32(6, sampleCounter);
  if (timeCodeMs !== undefined) v.setUint32(12, timeCodeMs);
  if (datagramCounter !== undefined) b[10] = datagramCounter;
  return b;
}
