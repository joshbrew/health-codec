import { source, crc } from "./viatom.mjs";
import { bs1Frame, bs1Bodies } from "./viatom-bs1.mjs";
export function bs1Directory(
  names = ["20261030.dat", "REC0000000000001"],
  suffix = Uint8Array.of(165),
) {
  const out = new Uint8Array(1 + 16 * names.length + suffix.length);
  out[0] = names.length;
  names.forEach((name, i) =>
    out.set(
      typeof name === "string" ? new TextEncoder().encode(name) : name,
      1 + 16 * i,
    ),
  );
  out.set(suffix, 1 + 16 * names.length);
  return out;
}
/** Synthetic source FileContent; deliberately arbitrary bytes with no invented sensor interpretation. */
export const bs1StoredBytes = () =>
  Uint8Array.from({ length: 67 }, (_, i) => (i * 113 + 17) & 255);
export function bs1RecordPeer({
  bytes = bs1StoredBytes(),
  directory = bs1Directory(),
  chunkBytes = 11,
  overrides = {},
  hold,
  closeForced = false,
  closeHang = false,
} = {}) {
  const state = {
    receive: undefined,
    calls: [],
    writes: [],
    offsets: [],
    closeCalls: 0,
    held: undefined,
  };
  let closed = false,
    pending = new Uint8Array();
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
    async write(b) {
      state.writes.push(b.slice());
      pending = Uint8Array.from([...pending, ...b]);
      if (pending.length < 7) return;
      const size = 8 + pending[5] + 256 * pending[6];
      if (pending.length < size) return;
      if (
        pending.length !== size ||
        pending[0] !== 165 ||
        (pending[1] ^ pending[2]) !== 255 ||
        crc(pending.slice(0, -1)) !== pending.at(-1)
      )
        throw Error("Invalid request");
      const request = pending;
      pending = new Uint8Array();
      state.calls.push(request);
      const command = request[1],
        body = request.slice(7, -1);
      let payload;
      if (command === 241) {
        if (body.length) throw Error("Directory body must be empty");
        payload = directory.slice();
      } else if (command === 242) {
        if (body.length !== 20 || body.slice(16).some(Boolean))
          throw Error("Exact name+zero offset required");
        payload = new Uint8Array(6);
        new DataView(payload.buffer).setUint32(0, bytes.length, true);
        payload.set([165, 166], 4);
      } else if (command === 243) {
        if (body.length !== 4) throw Error("Offset body");
        const offset = new DataView(body.buffer, body.byteOffset, 4).getUint32(
          0,
          true,
        );
        state.offsets.push(offset);
        payload = bytes.slice(offset, offset + chunkBytes);
      } else if (command === 244) {
        if (body.length) throw Error("END body");
        payload = Uint8Array.of(167);
      } else if (Object.hasOwn(bs1Bodies(), command))
        payload = bs1Bodies()[command];
      else throw Error("No mutation commands");
      const override = overrides[command],
        response =
          typeof override === "function"
            ? override({ request, body, payload, state })
            : override;
      const raw = bs1Frame(
          command,
          response?.payload ?? payload,
          response?.packageType ?? 1,
          77,
        ),
        emit = () => {
          state.receive(raw.slice(0, 5));
          state.receive(raw.slice(5));
        };
      if (hold === command) state.held = emit;
      else emit();
    },
    async close() {
      state.closeCalls++;
      if (closeHang) return new Promise(() => {});
      closed = true;
      return { forced: closeForced };
    },
  };
  return {
    state,
    link,
    emitRaw: (b) => state.receive(b),
    options: {
      profile: "bbsm-bs1-sdk139-plaintext-readonly",
      source: { ...source, connectionId: "bs1-record-fixture" },
      expectedDeviceId: "selected",
      openLink: () => link,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
  };
}
