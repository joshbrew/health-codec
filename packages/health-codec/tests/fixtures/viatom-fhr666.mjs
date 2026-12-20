import { source } from "./viatom.mjs";
/** Independent source-layout writer for tests only;no production native request writer exists. */
export function fhr666Frame(
  command,
  payload = new Uint8Array(),
  {
    declaredLength = payload.length + 3,
    flags = 0,
    trailer = Uint8Array.of(0x12, 0x34),
  } = {},
) {
  const size = 4 + declaredLength + (declaredLength === 15 ? 1 : 0);
  if (size !== payload.length + 7)
    throw Error("Source length15 requires an extra physical byte");
  const raw = new Uint8Array(size);
  raw.set([
    165,
    90,
    ((declaredLength >>> 8) & 15) | (flags & 240),
    declaredLength & 255,
    command,
  ]);
  raw.set(payload, 5);
  raw.set(trailer, size - 2);
  return raw;
}
export function fhr666Info(
  hr = 123,
  volume = 6,
  strength = 2,
  battery = 6,
  name = new TextEncoder().encode("FHR6"),
) {
  const raw = Uint8Array.of(
    99,
    ...name,
    165,
    90,
    hr,
    volume,
    strength,
    battery,
    0xde,
    0xad,
  );
  return fhr666Frame(4, raw, { declaredLength: 15, flags: 160 });
}
export function fhr666Peer() {
  const state = { receive: undefined, writes: 0, closeCalls: 0 };
  let closed = false;
  const link = {
    id: "selected",
    ready: Promise.resolve(),
    maxWriteBytes: 20,
    get closed() {
      return closed;
    },
    async subscribe(fn) {
      state.receive = fn;
    },
    async write() {
      state.writes++;
      throw Error("FHR666 is passive");
    },
    async close() {
      closed = true;
      state.closeCalls++;
      return { forced: false };
    },
  };
  return {
    link,
    state,
    emitRaw: (b) => state.receive(b),
    emitInfo: (...args) => state.receive(fhr666Info(...args)),
    emitAudio: (b) => state.receive(fhr666Frame(10, b)),
    options: {
      profile: "fhr666-sdk139",
      source: { ...source, connectionId: "fhr666-fixture" },
      expectedDeviceId: "selected",
      openLink: () => link,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
  };
}
