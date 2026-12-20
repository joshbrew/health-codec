import { source } from "./viatom.mjs";
import { ventilatorFrame } from "./viatom-ventilator.mjs";
import { ventilatorInfo } from "./viatom-ventilator-metadata.mjs";
// Synthetic source layouts; the shared A5 fixture is framing only, not a ventilator payload.
export const bs1Frame = ventilatorFrame;
export function bs1Realtime() {
  const b = new Uint8Array(22),
    d = new DataView(b.buffer);
  d.setUint32(0, 0xffffffff, true);
  b.set([0x80, 3, 255, 254, 253], 4);
  d.setInt16(9, -123, true);
  b.set([255, 3, 255, 255, 255], 11);
  d.setUint32(16, 0x80000001, true);
  b.set([165, 166], 20);
  return b;
}
export function bs1Config() {
  return Uint8Array.of(
    0xf1,
    0xf2,
    0xf4,
    255,
    255,
    0,
    128,
    1,
    254,
    255,
    255,
    255,
    165,
  );
}
export function bs1Bodies() {
  return {
    0: bs1Config(),
    2: bs1Realtime(),
    225: ventilatorInfo(),
    228: Uint8Array.of(3, 255, 255, 255, 165),
  };
}
export function bs1Peer({
  hold = false,
  packageType = 1,
  responses = bs1Bodies(),
  writeHang = false,
  closeHang = false,
} = {}) {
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
    async write(b) {
      state.calls.push(b.slice());
      if (writeHang) return new Promise(() => {});
      if (b.length !== 8 || !Object.hasOwn(responses, b[1]))
        throw Error("Only four finite readonly queries");
      const raw = bs1Frame(b[1], responses[b[1]], packageType, 77),
        emit = () => {
          state.receive(raw.slice(0, 5));
          state.receive(raw.slice(5));
        };
      if (hold) state.held = emit;
      else emit();
    },
    async close() {
      state.closeCalls++;
      if (closeHang) return new Promise(() => {});
      closed = true;
      return { forced: false };
    },
  };
  return {
    link,
    state,
    emitRaw: (b) => state.receive(b),
    options: {
      profile: "bbsm-bs1-sdk139-plaintext-readonly",
      source: { ...source, connectionId: "bs1-fixture" },
      expectedDeviceId: "selected",
      openLink: () => link,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
  };
}
