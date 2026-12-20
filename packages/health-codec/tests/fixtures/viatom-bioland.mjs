import { source } from "./viatom.mjs";
export const biolandClock = {
  year: 2024,
  month: 2,
  day: 29,
  hour: 23,
  minute: 59,
  second: 58,
};
export const biolandInfo = () =>
  Uint8Array.of(255, 6, 100, 2, 255, 32, 65, 0, 255, 32);
export const biolandGlucose = (
  n = 707,
  date = [24, 2, 29, 23, 59],
  reserved = 165,
) => Uint8Array.of(...date, reserved, n & 255, n >>> 8, 90);
/** Independent source checksum expressed as unsigned total plus2. */
export const biolandFrame = (command, payload = new Uint8Array()) => {
  const a = Uint8Array.of(85, payload.length + 4, command, ...payload, 0);
  a[a.length - 1] = ([...a].reduce((n, b) => n + b, 0) + 2) % 256;
  return a;
};
/** Synthetic protocol peer,not captured firmware/physical acceptance. */
export function biolandPeer({
  fragment = 3,
  respond,
  info = biolandInfo(),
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
    emit = (id, body) => emitRaw(biolandFrame(id, body));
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
      if (pending.length < 2 || pending.length < pending[1]) return;
      const raw = Uint8Array.from(pending.splice(0)),
        command = raw[2];
      requests.push(raw);
      const q = { raw, command, emit, emitRaw },
        answer = respond?.(q);
      if (answer?.noReply) return;
      if (answer instanceof Uint8Array) {
        emit(command, answer);
        return;
      }
      if (command === 0) emit(0, info);
      else if (command === 3) emit(3, biolandGlucose());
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
      profile: "bioland-bgm-sdk139",
      source,
      expectedDeviceId: "selected",
      openLink: () => link,
      timeoutMs: 150,
      closeTimeoutMs: 100,
    },
  };
}
