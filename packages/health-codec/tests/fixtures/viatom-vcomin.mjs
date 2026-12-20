import { source } from "./viatom.mjs";
export const vcominRecord = (hr1 = 123, hr2 = 234, command = 0) =>
  Uint8Array.of(85, 170, command, hr1, hr2);
/** Synthetic SDK21 layout,not a capture or physical acceptance. */
export function vcominPeer() {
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
      throw Error("VCOMIN is passive");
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
    emit: (...args) => state.receive(vcominRecord(...args)),
    options: {
      profile: "vcomin-sdk139",
      source: { ...source, connectionId: "vcomin-fixture" },
      expectedDeviceId: "selected",
      openLink: () => link,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
  };
}
