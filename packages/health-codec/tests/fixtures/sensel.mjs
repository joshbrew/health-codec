export const source = {
  targetUserId: "fixture-owner",
  connectionId: "sensel-session",
  deviceId: "selected-morph",
  transport: "sensel-cdc",
};
export const context = {
  profile: "morph-cdc-v1",
  compression: Uint8Array.of(0, 0, 47, 27, 4, 4),
  shifts: { dims: 8, force: 3, area: 0, angle: 4, time: 0 },
};
const cat = (...arrays) =>
    Uint8Array.from(arrays.flatMap((a) => Array.from(a))),
  v = (n) => (n < 128 ? [n] : [(n & 127) | 128, n >> 7]);
export function payload({
  mask = 15,
  contactMask = 15,
  counter = 1,
  timestamp = 0xffffffff,
  high = false,
} = {}) {
  const h = new Uint8Array(6),
    d = new DataView(h.buffer);
  h[0] = mask;
  h[1] = counter;
  d.setUint32(2, timestamp, true);
  const out = [h];
  if (mask & 4) {
    const b = new Uint8Array(
        10 +
          (contactMask & 1 ? 6 : 0) +
          (contactMask & 2 ? 8 : 0) +
          (contactMask & 4 ? 8 : 0) +
          (contactMask & 8 ? 6 : 0),
      ),
      x = new DataView(b.buffer);
    b[0] = 2;
    b[1] = 1;
    let p = 2;
    const u = (n) => {
        x.setUint16(p, n, true);
        p += 2;
      },
      s = (n) => {
        x.setInt16(p, n, true);
        p += 2;
      };
    [256, 512, 80, 3].forEach(u);
    if (contactMask & 1) {
      s(-32);
      u(768);
      u(256);
    }
    if (contactMask & 2) [-256, 512, -16, -2].forEach(s);
    if (contactMask & 4) [0, 0, 1024, 2048].forEach(u);
    if (contactMask & 8) [20, 30, 96].forEach(u);
    out.push([contactMask, 1], b);
  }
  if (mask & 8) out.push([0, 0x80, 0x34, 0x12, 0xff, 0x7f]);
  const cells = high ? 93 * 53 : 47 * 27;
  if (mask & 1) out.push([3, 1, 13, 0, ...v(cells - 2)]);
  if (mask & 2) out.push([0, 1, 0x82, 1, 3, ...v(cells - 2)]);
  return cat(...out);
}
export function fixture({
  chunks = 7,
  serial = "SM-SYNTHETIC",
  scan = 0,
  badChecksum = false,
  corruptReadback = false,
  mask = 15,
  detail = 1,
  contactMask = 15,
} = {}) {
  const log = [],
    registers = new Map(),
    state = {
      reads: 0,
      frames: 0,
      closed: 0,
      opened: 0,
      badChecksum,
      corruptReadback,
    };
  const le = (n, size) => {
    const a = new Uint8Array(size),
      d = new DataView(a.buffer);
    size === 4
      ? d.setUint32(0, n, true)
      : size === 2
        ? d.setUint16(0, n, true)
        : (a[0] = n);
    return a;
  };
  registers.set(0, new TextEncoder().encode("S3NS31"));
  registers.set(6, Uint8Array.of(1, 0, 16, 78, 0, 1, 3, 0, 1));
  registers.set(15, cat(new TextEncoder().encode(serial), [255, 255]));
  for (const [i, n] of [8, 3, 0, 4, 0].entries())
    registers.set(160 + i, Uint8Array.of(n));
  for (const [a, n, size] of [
    [16, 185, 2],
    [18, 105, 2],
    [20, 230000, 4],
    [24, 130000, 4],
    [64, 16, 1],
    [40, 15, 1],
    [34, 0, 1],
    [35, 0, 1],
    [36, 4, 1],
    [37, scan, 1],
    [75, 1, 1],
  ])
    registers.set(a, le(n, size));
  let controller,
    nativeClosed = false;
  const native = {
    readable: null,
    writable: null,
    async open(options) {
      state.opened++;
      state.options = options;
      nativeClosed = false;
      this.readable = new ReadableStream({
        start(c) {
          controller = c;
        },
        cancel() {},
      });
      this.writable = new WritableStream({
        write: async (request) => {
          const [command, address, size] = request;
          log.push({ command, address, size, raw: Array.from(request) });
          let reply;
          if (command === 1) {
            const b = request.slice(3, 3 + size);
            registers.set(address, b);
            reply = Uint8Array.of(5, address);
          } else {
            state.reads++;
            let b;
            if (address === 38) {
              b = payload({
                mask: registers.get(36)[0],
                contactMask: registers.get(75)[0],
                high: registers.get(35)[0] === 0,
                counter: state.frames++,
              });
            } else if (address === 28)
              b =
                registers.get(35)[0] === 0
                  ? Uint8Array.of(0, 0, 93, 53, 2, 2)
                  : context.compression;
            else b = registers.get(address) ?? new Uint8Array(size);
            if (
              state.corruptReadback &&
              address === 35 &&
              log.some((l) => l.command === 1 && l.address === 35)
            )
              b = Uint8Array.of(2);
            const head =
              size === 0
                ? Uint8Array.of(3, address, 0, b.length & 255, b.length >> 8)
                : Uint8Array.of(1, address, b.length & 255, b.length >> 8);
            reply = cat(head, b, [
              (b.reduce((s, n) => (s + n) & 255, 0) +
                (state.badChecksum ? 1 : 0)) &
                255,
            ]);
          }
          for (let i = 0; i < reply.length; i += chunks)
            controller.enqueue(reply.slice(i, i + chunks));
          state.onRequest?.(command,address);
        },
      });
    },
    async close() {
      if (!nativeClosed) {
        nativeClosed = true;
        state.closed++;
      }
      this.readable = null;
      this.writable = null;
    },
  };
  const options = {
    profile: "morph-cdc-v1",
    source,
    serial,
    detail,
    contentMask: mask,
    contactMask,
    timeoutMs: 500,
    closeTimeoutMs: 500,
  };
  return { native, options, state, log, registers };
}
