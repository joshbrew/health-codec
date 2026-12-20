import { source } from "./viatom.mjs";
export function ad5Record(
  hr1 = 123,
  hr2 = 234,
  command = 0,
  serial = new TextEncoder().encode("SYNTH001"),
  tail = Uint8Array.of(16, 32, 64, 128),
) {
  const b = new Uint8Array(17);
  b.set([255, 252, command]);
  b.set(serial, 3);
  b.set([hr1, hr2], 11);
  b.set(tail, 13);
  return b;
}
/** Synthetic source-layout peer;not a physical capture or manufacturer runtime. */
export function ad5Peer() {
  const state = {
    receive: undefined,
    closeCalls: 0,
    writes: [],
    onWrite: undefined,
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
      state.writes.push(bytes.slice());
      await state.onWrite?.(bytes);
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
    emit: (...a) => state.receive(ad5Record(...a)),
    options: {
      profile: "vtm-ad5-sdk139",
      source,
      expectedDeviceId: "selected",
      openLink: () => link,
      controlDelayMs: 0,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
  };
}
