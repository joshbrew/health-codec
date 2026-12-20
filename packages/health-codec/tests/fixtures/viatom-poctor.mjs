import { source } from "./viatom.mjs";
export const poctorRecord = (
  type = 0,
  result = 123,
  date = [2026, 10, 30, 11, 35],
) =>
  new TextEncoder().encode(
    [type, ...date, result, "reserved", "tail"].join(",") + "\r\n",
  );
/** Synthetic passive byte link,not captured firmware or physical acceptance. */
export function poctorPeer() {
  const state = { receive: undefined, closeCalls: 0, writes: 0 };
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
      throw Error("Poctor is passive");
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
    emit: (...args) => state.receive(poctorRecord(...args)),
    options: {
      profile: "poctor-m3102-sdk139",
      source,
      expectedDeviceId: "selected",
      openLink: () => link,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
  };
}
