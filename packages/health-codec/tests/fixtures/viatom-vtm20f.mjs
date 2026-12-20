import { source } from "./viatom.mjs";
export function vtm20fFrame(
  command,
  payload = new Uint8Array(),
  trailer = 165,
) {
  const raw = new Uint8Array(payload.length + 4);
  raw.set([254, raw.length, command]);
  raw.set(payload, 3);
  raw[raw.length - 1] = trailer;
  return raw;
}
export function vtm20fParameters(
  pulse = 65535,
  spo2 = 98,
  pi = 12345,
  sequence = 255,
) {
  return vtm20fFrame(
    85,
    Uint8Array.of(
      pulse >>> 8,
      pulse & 255,
      spo2,
      pi >>> 8,
      pi & 255,
      sequence,
      165,
    ),
  );
}
export function vtm20fWave(wave = 255, flags = 255, bar = 255, sequence = 255) {
  return vtm20fFrame(86, Uint8Array.of(wave, flags, bar, sequence, 165));
}
/** Synthetic manufacturer-layout source,not a capture or physical acceptance. */
export function vtm20fPeer() {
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
      throw Error("VTM20F is passive");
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
    emitParameters: (...args) => state.receive(vtm20fParameters(...args)),
    emitWave: (...args) => state.receive(vtm20fWave(...args)),
    options: {
      profile: "vtm20f-sdk139",
      source: { ...source, connectionId: "vtm20f-fixture" },
      expectedDeviceId: "selected",
      openLink: () => link,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
  };
}
