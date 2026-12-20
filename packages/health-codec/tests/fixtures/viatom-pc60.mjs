import { source } from "./viatom.mjs";
// Independent forward CRC polynomial31,reflected input/output. Does not call the package encoder/CRC.
function reverse(n) {
  let r = 0;
  for (let i = 0; i < 8; i++) {
    r = (r << 1) | (n & 1);
    n >>>= 1;
  }
  return r;
}
export function pcCrc(bytes) {
  let r = 0;
  for (const b of bytes) {
    r ^= reverse(b);
    for (let i = 0; i < 8; i++) r = ((r << 1) ^ (r & 128 ? 0x31 : 0)) & 255;
  }
  return reverse(r);
}
export function pcFrame(type, id, payload = new Uint8Array()) {
  const raw = Uint8Array.of(
    170,
    85,
    type,
    payload.length + 2,
    id,
    ...payload,
    0,
  );
  raw[raw.length - 1] = pcCrc(raw.subarray(0, -1));
  return raw;
}
export const pcInfo = (format = "f0") =>
  format === "f0"
    ? Uint8Array.of(0x12, 0xab, 0xf1, 80, 67, 54, 48)
    : Uint8Array.of(0xab, 0x21, 80, 67, 54, 48);
export const pcParameters = (pulse = 511, flags = 6, battery = 192) =>
  Uint8Array.of(98, pulse & 255, pulse >>> 8, 255, flags, battery, 0xa5);
export function pcPeer({
  model = "PC-60FW",
  fragment = 3,
  respond,
  info,
  serial = Uint8Array.of(83, 78, 0, 0),
} = {}) {
  const f0 = ["PC-60FW", "PC-60NW-1"].includes(model),
    body = info ?? pcInfo(f0 ? "f0" : "0f"),
    requests = [],
    writes = [],
    pending = [],
    state = { receive: undefined, closeCalls: 0 };
  let closed = false;
  const emitRaw = (raw) => {
      for (let i = 0; i < raw.length; i += fragment)
        state.receive(raw.slice(i, i + fragment));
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
        id = raw[4] & 127;
      requests.push(raw);
      const custom = respond?.({ type, id, raw, emit, emitRaw });
      if (custom?.noReply) return;
      if (custom instanceof Uint8Array) {
        emit(type, id, custom);
        return;
      }
      if ((type === 240 && id === 1) || (type === 15 && id === 3))
        emit(type, id, body);
      else if (type === 240 && id === 2) emit(type, id, serial);
      else if (type === 240 && id === 65)
        emit(type, id, Uint8Array.of(0x42, 0, 0xff));
      else emit(type, id, Uint8Array.of(0xa5));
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
      profile: "pc60-sdk139",
      model,
      source,
      expectedDeviceId: "selected",
      expectedInfoPayload: body.slice(),
      ...(f0 ? { expectedSerialPayload: serial.slice() } : {}),
      openLink: () => link,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
  };
}
