import { source } from "./viatom.mjs";
export function bpmFrame(code, payload = new Uint8Array()) {
  const raw = new Uint8Array(6 + payload.length);
  raw.set([2, 64, 221, payload.length + 1, code]);
  raw.set(payload, 5);
  // Independent reference:header40 XOR every remaining content/header byte after byte1,excluding checksum.
  let sum = 0;
  for (const n of raw.subarray(1, -1)) sum ^= n;
  raw[raw.length - 1] = sum;
  return raw;
}
export function bpmInfo() {
  return Uint8Array.of(1, 2, 24, 2, 29, 0xa5);
}
export function bpmRecord({
  uid = 0,
  store = 0x1234,
  sys = 300,
  dia = 200,
  pulse = 80,
  flag = 255,
  year = 24,
} = {}) {
  const b = new Uint8Array(16),
    d = new DataView(b.buffer);
  d.setUint16(0, sys, false);
  d.setUint16(2, dia, false);
  b[4] = flag;
  b[5] = pulse;
  b[6] = uid;
  d.setUint16(7, store, false);
  b.set([year, 2, 29, 23, 59, 0xa5, 0x5a], 9);
  return b;
}
export function bpmHistory() {
  return [
    [0xb1, bpmRecord()],
    [0xb1, bpmRecord({ uid: 1, store: 65535, sys: 311, pulse: 81 })],
    [0xb3, bpmRecord({ store: 0x1235, sys: 301, pulse: 82 })],
    [0xb3, bpmRecord({ uid: 1, store: 65534, sys: 312, pulse: 83 })],
  ];
}
export function bpmPeer({
  fragment = 3,
  respond,
  history = bpmHistory(),
  info = bpmInfo(),
} = {}) {
  const requests = [],
    writes = [],
    pending = [],
    state = { receive: undefined, closeCalls: 0, held: undefined };
  let closed = false;
  const emitRaw = (raw) => {
      for (let at = 0; at < raw.length; at += fragment)
        state.receive(raw.slice(at, at + fragment));
    },
    emit = (code, payload) => emitRaw(bpmFrame(code, payload));
  const link = {
    id: "selected",
    ready: Promise.resolve(),
    maxWriteBytes: 20,
    get closed() {
      return closed;
    },
    async subscribe(receive) {
      state.receive = receive;
    },
    async write(bytes) {
      writes.push([...bytes]);
      pending.push(...bytes);
      if (pending.length < 4) return;
      const n = pending[3] + 5;
      if (pending.length < n) return;
      const raw = Uint8Array.from(pending.splice(0)),
        code = raw[4],
        command = code === 0xab ? 3 : code === 0xb1 ? 23 : 24;
      requests.push({ command, raw });
      const custom = respond?.({ command, raw, emit });
      if (custom?.noReply) return;
      if (custom instanceof Uint8Array) {
        emit(code === 0xb1 ? 0xb1 : code, custom);
        return;
      }
      if (command === 3) emit(0xab, info);
      else if (command === 24) emit(0xb2, Uint8Array.of(2, 0xa5));
      else for (const [code, payload] of history) emit(code, payload);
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
    emitRaw,
    options: {
      profile: "bpm188-sdk139",
      source,
      expectedDeviceId: "selected",
      expectedVersion: [1, 2],
      openLink: () => link,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
  };
}
