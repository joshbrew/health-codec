import { source } from "./viatom.mjs";
import { pcFrame } from "./viatom-pc60.mjs";
export const pc300Name = () =>
  Uint8Array.of(32, 80, 67, 51, 48, 48, 255, 0, 32);
export const pc300Id = () => Uint8Array.of(55, 128);
export const pc300Info = () => Uint8Array.of(0xab, 0xcd, 0xef, 0x23);
export const pc300Oxygen = (pulse = 65535, flags = 255) =>
  Uint8Array.of(98, pulse & 255, pulse >>> 8, 255, flags, 165);
export function pc300Ecg(digit = 1, word = 65535, seq = 255) {
  const b = new Uint8Array(54);
  b[0] = seq;
  for (let i = 0; i < 25; i++) {
    b[1 + i * 2] = word >>> 8;
    b[2 + i * 2] = word & 255;
  }
  b[1] = (b[1] & 127) | (digit << 7);
  b[51] = 165;
  b[52] = 255;
  b[53] = 90;
  return b;
}
/** Synthetic protocol peer,not captured firmware or physical acceptance. */
export function pc300Peer({
  model = "PC_300SNT",
  infoEdition = "ff04",
  info = pc300Info(),
  name = pc300Name(),
  id = pc300Id(),
  respond,
  fragment = 3,
} = {}) {
  const state = { receive: undefined, closeCalls: 0 },
    requests = [],
    writes = [],
    pending = [];
  let closed = false;
  const emitRaw = (raw) => {
      for (let i = 0; i < raw.length; i += fragment)
        state.receive(raw.slice(i, i + fragment));
    },
    emit = (command, parameter, body = new Uint8Array()) =>
      emitRaw(pcFrame(command, parameter, body));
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
        command = raw[2],
        parameter = raw[4];
      requests.push(raw);
      const answer = respond?.({ raw, command, parameter, emit, emitRaw });
      if (answer?.noReply) return;
      if (answer instanceof Uint8Array) {
        emit(command, parameter, answer);
        return;
      }
      emit(
        command,
        parameter,
        command === 255
          ? parameter === 1
            ? name
            : parameter === 16
              ? id
              : info
          : command === 64 && parameter === 3
            ? Uint8Array.of(raw[5] === 16 ? 2 : raw[5])
            : command === 114 && parameter === 3
              ? Uint8Array.of(34)
              : command === 228
                ? Uint8Array.of(255, 165)
                : command === 49
                  ? Uint8Array.of(192, 165)
                  : new Uint8Array(),
      );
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
    requests,
    writes,
    emit,
    emitRaw,
    options: {
      profile: "pc300-sdk139",
      model,
      infoEdition,
      source,
      expectedDeviceId: "selected",
      expectedIdentityPayload: name.slice(),
      expectedNativeIdPayload: id.slice(),
      expectedInfoPayload: info.slice(),
      openLink: () => link,
      timeoutMs: 150,
      closeTimeoutMs: 100,
    },
  };
}
