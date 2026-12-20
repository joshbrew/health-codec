import { source } from "./viatom.mjs";
import { pcFrame } from "./viatom-pc60.mjs";
export const pc100Identity = () =>
  Uint8Array.of(32, 83, 78, 45, 49, 48, 48, 255, 0, 32);
export const pc100Id = () => Uint8Array.of(17, 128);
export const pc100Info = () => Uint8Array.of(0xab, 0xcd, 0x23);
export const pc100Oxygen = (pulse = 65535, flags = 255) =>
  Uint8Array.of(98, pulse & 255, pulse >>> 8, 255, flags, 165);
export const pc100Bp = (word = 65535) =>
  Uint8Array.of(word >>> 8, word & 255, 100, 80, 79, 165);
/** Independent wire fixture,not captured firmware/physical acceptance. */
export function pc100Peer({
  fragment = 3,
  respond,
  info = pc100Info(),
  identity = pc100Identity(),
  id = pc100Id(),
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
            ? identity
            : id
          : command === 81
            ? info
            : command === 69
              ? Uint8Array.of(255, 165)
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
      profile: "pc100-sdk139",
      source,
      expectedDeviceId: "selected",
      expectedIdentityPayload: identity.slice(),
      expectedNativeIdPayload: id.slice(),
      expectedInfoPayload: info.slice(),
      openLink: () => link,
      timeoutMs: 150,
      closeTimeoutMs: 100,
    },
  };
}
