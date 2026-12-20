import { source, crc } from "./viatom.mjs";
export function ventilatorFrame(
  command,
  payload = new Uint8Array(),
  packageType = 1,
  counter = 77,
) {
  const b = new Uint8Array(payload.length + 8);
  b.set([
    165,
    command,
    command ^ 255,
    packageType,
    counter,
    payload.length & 255,
    payload.length >>> 8,
  ]);
  b.set(payload, 7);
  b[b.length - 1] = crc(b.slice(0, -1));
  return b;
}
export function ventilatorParameters(
  words = [123, 234, 345, 500, 60, 10, 12, 25, 2000, 98, 75, 76],
) {
  const b = new Uint8Array(24),
    d = new DataView(b.buffer);
  words.forEach((w, i) => d.setUint16(i * 2, w, true));
  return b;
}
export function ventilatorEvent() {
  const b = new Uint8Array(9),
    d = new DataView(b.buffer);
  d.setUint32(0, 4294967295, true);
  b.set([255, 4, 52, 18, 165], 4);
  return b;
}
export function ventilatorRealtime() {
  const b = new Uint8Array(57),
    d = new DataView(b.buffer);
  b.set(ventilatorParameters());
  b.fill(165, 24, 40);
  d.setUint16(40, 2, true);
  d.setUint16(42, 2, true);
  d.setInt16(44, -32768, true);
  d.setInt16(46, -123, true);
  d.setInt16(48, 32767, true);
  d.setInt16(50, 123, true);
  d.setUint16(52, 65535, true);
  d.setUint16(54, 0, true);
  b[56] = 165;
  return b;
}
/** Synthetic explicit plaintext protocol fixture;not real firmware or encrypted-session acceptance. */
export function ventilatorPeer({
  hold = false,
  errorType,
  short = false,
  responses,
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
      if (
        !(responses
          ? Object.hasOwn(responses, b[1])
          : [53, 54].includes(b[1])) ||
        b.length !== 8
      )
        throw Error("Only finite readonly telemetry queries supported");
      const payload = short
          ? new Uint8Array()
          : responses
            ? responses[b[1]].slice()
            : b[1] === 54
              ? ventilatorParameters()
              : Uint8Array.of(4, 255, 3, 2),
        raw = ventilatorFrame(b[1], payload, errorType ?? 1),
        emit = () => {
          state.receive(raw.slice(0, 5));
          state.receive(raw.slice(5));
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
    options: {
      profile: "ventilator-sdk139-plaintext-readonly",
      model: "R20",
      source: { ...source, connectionId: "ventilator-fixture" },
      expectedDeviceId: "selected",
      openLink: () => link,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
  };
}
