import { gattFixture } from "./viatom.mjs";
export const monitorOptions = {
  profile: "checkme-monitor-a55a43-v1",
  headerByte3: "preserve",
};
export function monitorFrame({
  header = 197,
  ecg = [-32768, -1, 0, 1, 32767],
  ppg = [0, 1, 32767, 32768, 65535],
  heartRate = 65535,
  pulseRate = 65534,
  marker = 255,
} = {}) {
  const b = new Uint8Array(43),
    d = new DataView(b.buffer);
  b.set([165, 90, 43, header]);
  ecg.forEach((n, i) => d.setInt16(4 + 2 * i, n, true));
  d.setUint16(14, heartRate, true);
  d.setUint16(16, 65533, true);
  d.setUint16(18, 65532, true);
  d.setUint16(20, 65531, true);
  b.set([marker, 254, 173], 22);
  ppg.forEach((n, i) => d.setUint16(25 + 2 * i, n, true));
  d.setUint16(35, pulseRate, true);
  b.set([255, 255, marker, 253, 181, 254], 37);
  return b;
}
export function monitorNative({
  initialFrames = 0,
  fragment = 7,
  requestFrames = 0,
  frame = monitorFrame(),
} = {}) {
  let receive,
    closed = false;
  const writes = [],
    state = { closeCalls: 0 };
  const emit = (bytes = frame) => {
    for (let p = 0; p < bytes.length; p += fragment)
      receive(bytes.slice(p, p + fragment));
  };
  const link = {
    id: "selected",
    maxWriteBytes: 20,
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    async subscribe(fn) {
      receive = fn;
      for (let i = 0; i < initialFrames; i++) emit();
    },
    async write(b) {
      writes.push(b.slice());
      if (b.length !== 1 || b[0] !== 1) throw Error("Unexpected monitor write");
      for (let i = 0; i < requestFrames; i++) emit();
    },
    async read() {
      return new Uint8Array();
    },
    async close() {
      state.closeCalls++;
      closed = true;
      return { forced: false };
    },
  };
  return {
    link,
    writes,
    state,
    emit,
    options: {
      ...monitorOptions,
      source: {
        targetUserId: "fixture-owner",
        connectionId: "monitor-session",
        deviceId: "selected",
        transport: "ble",
      },
      expectedDeviceId: "selected",
      startup: "passive",
      openLink: () => link,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
  };
}
export function monitorGatt(protocol, options = {}) {
  const peer = monitorNative(options),
    g = gattFixture("oxy", protocol, {
      peer: { ...peer, options: peer.options },
    }),
    { openLink, ...rest } = peer.options;
  return {
    ...peer,
    device: g.device,
    requested: g.requested,
    options: { ...rest, device: g.device },
  };
}
