import { source } from "./viatom.mjs";
import { pcFrame } from "./viatom-pc60.mjs";
export const pc68Info = () =>
  Uint8Array.of(0xab, 0xf1, 0x92, 80, 67, 54, 56, 0, 255);
export const pc68Serial = () => Uint8Array.of(80, 67, 54, 56, 83, 78, 0, 255);
export const pc68Parameters = (pulse = 65535, flags = 14, voltage = 255) =>
  Uint8Array.of(98, pulse & 255, pulse >>> 8, 255, flags, voltage, 165);
export const pc68Calendar = (year = 2024) =>
  Uint8Array.of(year >>> 8, year & 255, 2, 29, 23, 59, 58);
export const pc68Config = () => Uint8Array.of(1, 85, 25, 100, 255, 1, 165);
export const pc68Heartbeat = () => Uint8Array.of(5, 14, 255, 255, 165);
export function pc68Directory(count = 2) {
  return [
    [10, Uint8Array.of(255, 255, count >>> 8, count & 255)],
    ...Array.from({ length: count }, (_, index) => [
      10,
      Uint8Array.of(index >>> 8, index & 255, ...pc68Calendar(), 165),
    ]),
  ];
}
export function pc68File(
  bytes = Uint8Array.of(98, 77, 0, 255, 100, 65),
  chunk = 3,
) {
  const samples = bytes.length / 2,
    header = Uint8Array.of(
      0xa5,
      0x5a,
      (samples >>> 24) & 255,
      (samples >>> 16) & 255,
      (samples >>> 8) & 255,
      samples & 255,
    );
  return [
    [10, header],
    ...Array.from({ length: Math.ceil(bytes.length / chunk) }, (_, i) => [
      11,
      bytes.slice(i * chunk, (i + 1) * chunk),
    ]),
  ];
}
export function pc68Peer({
  fragment = 3,
  respond,
  info = pc68Info(),
  serial = pc68Serial(),
  directory = pc68Directory(),
  file = pc68File(),
} = {}) {
  const requests = [],
    writes = [],
    pending = [],
    state = { receive: undefined, closeCalls: 0 };
  let closed = false;
  const emitRaw = (bytes) => {
      for (let i = 0; i < bytes.length; i += fragment)
        state.receive(bytes.slice(i, i + fragment));
    },
    emit = (type, id, payload) => emitRaw(pcFrame(type, id, payload));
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
      if (pending.length < 4 || pending.length < pending[3] + 4) return;
      const raw = Uint8Array.from(pending.splice(0)),
        type = raw[2],
        id = raw[4] & 127,
        index = (raw[5] << 8) | raw[6];
      requests.push(raw);
      const custom = respond?.({ type, id, index, raw, emit, emitRaw });
      if (custom?.noReply) return;
      if (custom instanceof Uint8Array) {
        emit(type, id, custom);
        return;
      }
      if (type === 240) emit(type, id, id === 1 ? info : serial);
      else if (id === 10)
        for (const [code, body] of index === 65535 ? directory : file)
          emit(15, code, body);
      else
        emit(
          type,
          id,
          id === 12
            ? pc68Config()
            : id === 6
              ? pc68Calendar()
              : id === 0
                ? pc68Heartbeat()
                : Uint8Array.of(165),
        );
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
      profile: "pc68-sdk139",
      model: "PC-68B",
      source,
      expectedDeviceId: "selected",
      expectedInfoPayload: info.slice(),
      expectedSerialPayload: serial.slice(),
      openLink: () => link,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
  };
}
