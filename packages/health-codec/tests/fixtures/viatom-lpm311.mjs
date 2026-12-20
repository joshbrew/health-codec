import { source } from "./viatom.mjs";
export function lpm311Record({
  date = "20240229123456",
  cholesterol = "000000C8",
  hdl = "00000032",
  triglycerides = "00000064",
  unit = "1",
  user = "abc",
  reserved = [124, 124],
} = {}) {
  const raw = new Uint8Array(44);
  raw.set(new TextEncoder().encode(date), 0);
  raw[14] = reserved[0];
  raw.set(new TextEncoder().encode(cholesterol), 15);
  raw.set(new TextEncoder().encode(hdl), 23);
  raw.set(new TextEncoder().encode(triglycerides), 31);
  raw[39] = reserved[1];
  raw.set(new TextEncoder().encode(unit), 40);
  raw.set(typeof user === "string" ? new TextEncoder().encode(user) : user, 41);
  return raw;
}
/** Synthetic public source layout;not a capture or executed SDK. */
export function lpm311Peer({ reply = true, hold = false } = {}) {
  const state = {
    receive: undefined,
    calls: [],
    closeCalls: 0,
    held: undefined,
  };
  let closed = false;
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
      state.calls.push(b.slice());
      if (Buffer.from(b).toString("hex") !== "636f6e6e656374")
        throw Error("Only source connect request supported");
      if (reply) {
        const emit = () => {
          const raw = lpm311Record();
          state.receive(raw.slice(0, 13));
          state.receive(raw.slice(13));
        };
        if (hold) state.held = emit;
        else emit();
      }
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
    emitRaw: (b) => state.receive(b),
    emit: (o) => state.receive(lpm311Record(o)),
    options: {
      profile: "lpm311-sdk139",
      source: { ...source, connectionId: "lpm311-fixture" },
      expectedDeviceId: "selected",
      openLink: () => link,
      requestDelayMs: 0,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
  };
}
