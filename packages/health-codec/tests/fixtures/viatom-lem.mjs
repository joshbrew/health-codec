import { source } from "./viatom.mjs";
export function lemFrame(
  command,
  payload = new Uint8Array(),
  reserved = Uint8Array.of(18, 52, 86),
  trailer = Uint8Array.of(165, 0),
) {
  const raw = new Uint8Array(payload.length + 9);
  raw.set([85, 170, ...reserved, command, payload.length]);
  raw.set(payload, 7);
  raw.set(trailer, raw.length - 2);
  return raw;
}
export const lemInfo = (
  battery = 100,
  heat = 1,
  mode = 4,
  level = 15,
  time = 2,
) => lemFrame(129, Uint8Array.of(255, battery, heat, mode, level, time, 165));
/** Independent synthetic byte peer, not a hardware capture or SDK runtime. */
export function lemPeer({ hold = false, shortInfo = false } = {}) {
  const state = {
    receive: undefined,
    calls: [],
    closeCalls: 0,
    held: undefined,
  };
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
    async write(bytes) {
      state.calls.push(bytes.slice());
      if (![2, 128].includes(bytes[5])) throw Error("Actuation forbidden");
      const expected =
        bytes[5] === 128 ? "55aa0000008000c7fe" : "55aa0000000201002dfe";
      if (Buffer.from(bytes).toString("hex") !== expected)
        throw Error("Wrong readonly source query bytes");
      const response =
        bytes[5] === 128
          ? shortInfo
            ? lemFrame(129, new Uint8Array(5))
            : lemInfo()
          : lemFrame(2, Uint8Array.of(0, 255));
      const emit = () => {
        state.receive(response.slice(0, 8));
        state.receive(response.slice(8));
      };
      if (hold) state.held = emit;
      else emit();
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
    emitInfo: (...a) => state.receive(lemInfo(...a)),
    options: {
      profile: "lem1-sdk139-readonly",
      source: { ...source, connectionId: "lem-fixture" },
      expectedDeviceId: "selected",
      openLink: () => link,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
  };
}
