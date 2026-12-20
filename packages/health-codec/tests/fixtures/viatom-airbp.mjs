import { crc, source } from "./viatom.mjs";
export const airBpPins = {
  serial: "SYNTHETIC",
  branch: "SYNTH001",
  firmware: [1, 2, 3, 4],
  deviceType: 0x1234,
};
export function airBpInfo() {
  const b = new Uint8Array(47),
    d = new DataView(b.buffer);
  b[0] = 65;
  b.set([4, 3, 2, 1, 8, 7, 6, 5], 1);
  b.set(new TextEncoder().encode("SYNTHETIC"), 9);
  d.setUint16(20, 0x1234, true);
  b.set([2, 1], 22);
  d.setUint16(24, 2024, true);
  b.set([2, 29, 23, 59, 58], 26);
  d.setUint16(31, 20, true);
  d.setUint16(33, 4096, true);
  b.set(new TextEncoder().encode("SYNTH001"), 35);
  b.set([1, 2, 3, 4], 43);
  return b;
}
export function airBpConfig() {
  const b = new Uint8Array(34),
    d = new DataView(b.buffer);
  d.setUint32(0, 0xffffffff, true);
  d.setUint32(4, 0x80000000, true);
  d.setUint32(8, 12345, true);
  d.setUint16(12, 321, true);
  d.setUint16(14, 255, true);
  d.setUint32(16, 0x89abcdef, true);
  d.setUint32(20, 400, true);
  d.setUint32(24, 500, true);
  b[28] = 254;
  b[29] = 0;
  b.set([0xa5, 1, 2, 3], 30);
  return b;
}
export function airBpResult({
  state = 14,
  year = 2024,
  sys = 65535,
  dia = 255,
  mean = 512,
  pulse = 300,
} = {}) {
  const b = new Uint8Array(20),
    d = new DataView(b.buffer);
  d.setUint16(0, year, true);
  b.set([2, 29, 23, 59, 58, state], 2);
  [sys, dia, mean, pulse].forEach((v, i) => d.setUint16(8 + i * 2, v, true));
  b.set([0xa5, 1, 2, 3], 16);
  return b;
}
export function airBpPressure(n = 12575, second = 65432) {
  const b = new Uint8Array(6),
    d = new DataView(b.buffer);
  d.setUint16(0, n, true);
  d.setUint16(2, second, true);
  b.set([0xa5, 0x5a], 4);
  return b;
}
export function airBpFrame(
  command,
  payload = new Uint8Array(),
  { status = 0, ack = 255 } = {},
) {
  const b = new Uint8Array(9 + payload.length),
    d = new DataView(b.buffer);
  b.set([165, 0, ack, command]);
  d.setUint32(4, payload.length + status * 0x80000000, true);
  b.set(payload, 8);
  b[b.length - 1] = crc(b.slice(0, -1));
  return b;
}
export function airBpPeer({
  fragment = 3,
  respond,
  hold = false,
  info = airBpInfo(),
} = {}) {
  const requests = [],
    writes = [],
    state = { closeCalls: 0, held: undefined, receive: undefined },
    pending = [];
  let closed = false;
  const emit = (command, payload, options) => {
    const b = airBpFrame(command, payload, options);
    for (let i = 0; i < b.length; i += fragment)
      state.receive(b.slice(i, i + fragment));
  };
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
      writes.push([...bytes]);
      pending.push(...bytes);
      if (pending.length < 8) return;
      const d = new DataView(Uint8Array.from(pending).buffer),
        n = d.getUint32(4, true) & 0x7fffffff;
      if (pending.length < n + 9) return;
      const raw = Uint8Array.from(pending.splice(0)),
        command = raw[3];
      requests.push({ command, raw });
      let custom = respond?.({ command, raw });
      if (custom?.noReply) return;
      const payload =
        custom?.payload ??
        (custom instanceof Uint8Array
          ? custom
          : command === 225
            ? info
            : command === 228
              ? Uint8Array.of(3, 255, 0x34, 0x12)
              : airBpConfig());
      const send = () => emit(command, payload, custom);
      if (hold) state.held = send;
      else send();
    },
    async close() {
      state.closeCalls++;
      closed = true;
      return { forced: false };
    },
  };
  return {
    link,
    requests,
    writes,
    state,
    emit,
    options: {
      profile: "airbp-sdk139",
      source,
      expectedDeviceId: "selected",
      expectedInfo: structuredClone(airBpPins),
      openLink: () => link,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
  };
}
