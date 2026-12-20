import { source, info, reply } from "./viatom.mjs";
export const pf10Info = () => info("oxy2");
export const pf10Policy = {
  profile: "pf10aw1-sdk139-oxy10-48",
  expectedVersion: 7,
  expectedFileType: 2,
  expectedDeviceModel: 0x9876,
  expectedMagic: 0xfedcba98,
  checksum: "preserve",
};
export function pf10File(
  pairs = [
    [98, 70],
    [0, 255],
    [255, 0],
  ],
  declared = pairs.length,
) {
  const b = new Uint8Array(58 + pairs.length * 2),
    d = new DataView(b.buffer),
    t = b.length - 48;
  b.fill(0xa5);
  b[0] = 7;
  b[1] = 2;
  d.setUint16(8, 0x9876, true);
  pairs.forEach((p, i) => b.set(p, 10 + i * 2));
  d.setUint32(t, 0xffffffff, true);
  d.setUint32(t + 4, 0xfedcba98, true);
  d.setUint32(t + 8, 0xf1234567, true);
  d.setUint32(t + 12, declared, true);
  b[t + 16] = 2;
  b[t + 17] = 255;
  b[t + 18] = 2;
  return b;
}
export const pf10Config = () =>
  Uint8Array.of(
    85,
    240,
    30,
    1,
    2,
    255,
    3,
    1,
    4,
    9,
    10,
    11,
    12,
    13,
    14,
    15,
    16,
    255,
    165,
  );
export const pf10Parameters = (n = 255) =>
  Uint8Array.of(98, n, 255, 0xfe, 0xc0, 165);
export function pf10Peer({
  model = "PF-10AW-1",
  file = pf10File(),
  fragment = 3,
  respond,
  infoBody = pf10Info(),
  forced = false,
} = {}) {
  const requests = [],
    writes = [],
    pending = [],
    state = { receive: undefined, closeCalls: 0 };
  let closed = false;
  const emitRaw = (raw) => {
    for (let i = 0; i < raw.length; i += fragment)
      state.receive(raw.slice(i, i + fragment));
  };
  const emit = (command, body, sequence = 0, status = 1) =>
    emitRaw(reply("pf10aw1", command, sequence, body, status));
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
      writes.push(bytes.slice());
      pending.push(...bytes);
      if (
        pending.length < 7 ||
        pending.length < 8 + pending[5] + (pending[6] << 8)
      )
        return;
      const raw = Uint8Array.from(pending.splice(0)),
        command = raw[1],
        sequence = raw[4];
      requests.push(raw);
      const custom = await respond?.({ command, sequence, raw, emit, emitRaw });
      if (custom?.noReply) return;
      let payload;
      if (custom instanceof Uint8Array) payload = custom;
      else if (custom?.payload) payload = custom.payload;
      else if (command === 225) payload = infoBody;
      else if (command === 228)
        payload = Uint8Array.of(3, 255, 0xff, 0xff, 165);
      else if (command === 0) payload = pf10Config();
      else if (command === 241) {
        payload = new Uint8Array(33);
        payload[0] = 2;
        payload.set(new TextEncoder().encode("rec-1"), 1);
        payload.set(new TextEncoder().encode("ä-file"), 17);
      } else if (command === 242) {
        payload = new Uint8Array(4);
        new DataView(payload.buffer).setUint32(0, file.length, true);
      } else if (command === 243) {
        const at = new DataView(raw.buffer, raw.byteOffset + 7, 4).getUint32(
          0,
          true,
        );
        payload = file.slice(at, at + 7);
      } else payload = Uint8Array.of(165);
      emit(command, payload, custom?.sequence ?? sequence, custom?.status ?? 1);
    },
    async close() {
      state.closeCalls++;
      closed = true;
      return { forced };
    },
  };
  return {
    link,
    requests,
    writes,
    state,
    emit,
    emitRaw,
    file,
    options: {
      profile: "pf10aw1-sdk139",
      model,
      source,
      expectedDeviceId: "selected",
      expectedInfoPayload: infoBody.slice(),
      responseCounter: "echo-request",
      openLink: () => link,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
  };
}
