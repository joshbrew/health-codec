import test from "node:test";
import assert from "node:assert/strict";
import { connectMoxy, moxyDevice } from "../dist/local/moxy.js";
import { connectNonin } from "../dist/local/nonin.js";
import { createHealthApi } from "../dist/api/index.js";
import { openSerialBytePort } from "../dist/local/serial-port.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
import { Port, source, frame } from "./fixtures/moxy-port.mjs";
const options = (p, extra = {}) => ({
  source,
  openPort: () => p,
  channels: [{ channel: 1, profile: 1 }],
  ...extra,
});
const device = (p, extra = {}) =>
  moxyDevice(1, { source, openPort: () => p, ...extra });
const start = async (p, extra = {}) => {
  const d = createHealthApi({ m: device(p, extra) }).device("m");
  await d.start({});
  return d;
};
const tick = () => new Promise((r) => setTimeout(r, 0));
test("native connection is lazy, preserves all pages, chunk suffix, receipt and local order", async () => {
  const bytes = Uint8Array.from([...frame(2, 2), ...frame()]),
    p = new Port(bytes),
    c = await connectMoxy(options(p));
  assert.equal(p.reads, 0);
  const a = await c.read();
  assert.equal(a.packet.channel, 2);
  assert.equal(a.packet.muscleOxygen, undefined);
  bytes.fill(0);
  const b = await c.read();
  assert.equal(p.reads, 1);
  assert.equal(b.receivedPacketIndex, 1);
  assert.equal(b.receivedTimeMs, 321);
  assert.equal(b.clock, "host-receipt-no-device-clock");
  assert.equal(b.packet.muscleOxygen.thb.raw, 901);
  assert.equal(b.source.targetUserId, source.targetUserId);
  assert.ok(Object.isFrozen(b.source));
  const wire = decodeHealthWire(encodeHealthWire(b));
  assert.ok(wire.packet.page instanceof Uint8Array);
  assert.deepEqual(wire.packet.raw, frame());
  const x = await c.close();
  assert.equal(x.partialBytes, 0);
  assert.equal(x.nativeAcquisitionStopped, false);
  assert.equal(x.forced, false);
});
test("one-byte native fragments retain completing-chunk clock only", async () => {
  const p = new Port(...[...frame()].map((n) => Uint8Array.of(n))),
    c = await connectMoxy(options(p));
  p.queue[19].receivedTimeMs = 999;
  const r = await c.read();
  assert.equal(r.receivedTimeMs, 999);
  assert.equal(p.reads, 20);
  await c.close();
});
test("common getNirs keeps same-packet quantities and skips unrelated channels/pages", async () => {
  const p = new Port(
      Uint8Array.from([...frame(2), ...frame(1, 2), ...frame(), ...frame()]),
    ),
    d = await start(p);
  assert.equal(p.reads, 0);
  const r = await d.getNirs();
  assert.equal(r.status, "ok");
  assert.equal(r.data.nirs.channel, 1);
  assert.equal(r.data.nirs.thb.raw, 901);
  assert.equal(r.data.nirs.smo2.raw, 654);
  assert.equal(r.raw.receivedPacketIndex, 2);
  assert.equal(d.api.stats().ignored, 2);
  assert.equal((await d.getPpg()).status, "unsupported");
  assert.equal((await d.getOxygenSaturation()).status, "unsupported");
  const raw = await d.api.connection().read();
  assert.equal(raw.receivedPacketIndex, 3);
  assert.equal(p.reads, 1);
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.forced, false);
});
test("common iterator return leaves session alive with no polling/prefetch", async () => {
  const p = new Port(Uint8Array.from([...frame(), ...frame()])),
    d = await start(p),
    stream = d.stream("nirs");
  const r = await stream.next();
  assert.equal(r.value.raw.receivedPacketIndex, 0);
  await stream.return();
  await tick();
  assert.equal(p.reads, 1);
  assert.equal(p.closed, false);
  const second = await d.getNirs();
  assert.equal(second.raw.receivedPacketIndex, 1);
  await d.disconnect();
});
test("common empty setup cannot retarget host user, port or channel", async () => {
  let opens = 0;
  const definition = moxyDevice(1, {
    source,
    openPort: () => {
      opens++;
      return new Port(frame());
    },
  });
  const controller = new AbortController();
  await assert.rejects(
    definition.setup(
      { source: { ...source, targetUserId: "other" } },
      { signal: controller.signal },
    ),
    (e) => e.code === "ownership",
  );
  assert.equal(opens, 0);
  const input = { ...source },
    port = new Port(frame()),
    def = moxyDevice(1, { source: input, openPort: () => port });
  input.targetUserId = "other";
  const d = createHealthApi({ m: def }).device("m");
  await d.start({});
  assert.equal(
    (await d.getNirs()).raw.source.targetUserId,
    source.targetUserId,
  );
  await d.disconnect();
});
test("configuration errors and accessors fail before transport I/O", async () => {
  let ran = false;
  const input = {
    source,
    openPort: () => {
      ran = true;
      return new Port();
    },
    channels: [{ channel: 0, profile: 1 }],
  };
  await assert.rejects(connectMoxy(input), (e) => e.code === "input");
  assert.equal(ran, false);
  assert.throws(
    () =>
      moxyDevice(1, {
        get source() {
          ran = true;
          return source;
        },
        openPort: () => new Port(),
      }),
    (e) => e.code === "input",
  );
  assert.equal(ran, false);
  assert.throws(
    () => moxyDevice(0, { source, openPort: () => new Port() }),
    (e) => e.code === "input",
  );
  assert.throws(
    () => moxyDevice(1, { source, openPort: () => new Port(), channels: [] }),
    (e) => e.code === "input",
  );
  for (const extra of [
    { timeoutMs: 0 },
    { closeTimeoutMs: null },
    { maxChunkBytes: 0 },
    { signal: null },
    { source: { ...source, deviceId: "x".repeat(257) } },
  ])
    await assert.rejects(
      connectMoxy({ ...options(new Port()), ...extra }),
      (e) => e.code === "input",
    );
});
test("native channel map/source snapshot survives caller mutation during opening", async () => {
  const p = new Port(frame()),
    s = { ...source },
    rows = [{ channel: 1, profile: 1 }],
    o = options(p, { source: s, channels: rows });
  let release;
  p.ready = new Promise((r) => {
    release = r;
  });
  const opening = connectMoxy(o);
  s.targetUserId = "changed";
  rows[0].profile = 2;
  release();
  const c = await opening,
    r = await c.read();
  assert.equal(r.source.targetUserId, source.targetUserId);
  assert.equal(r.packet.assignment.profile, 1);
  await c.close();
});
test("native/common readers are exclusive and close interrupts pending read", async () => {
  const p = new Port(),
    d = await start(p),
    pending = d.getNirs();
  await tick();
  const conflict = await d.getNirs();
  assert.equal(conflict.status, "source-error");
  assert.equal(conflict.code, "busy");
  await assert.rejects(d.api.connection().read(), (e) => e.code === "busy");
  await d.disconnect();
  const r = await pending;
  assert.notEqual(r.status, "ok");
  assert.equal(p.closed, true);
});
test("malformed strict frame faults and closes owned transport", async () => {
  const p = new Port(Uint8Array.of(0)),
    c = await connectMoxy(options(p));
  await assert.rejects(c.read(), (e) => e.code === "format");
  assert.equal(p.closed, true);
  assert.equal(c.stats().faulted, true);
  assert.equal((await c.close()).forced, false);
});
test("explicit resync remains visible in native/common diagnostics", async () => {
  const p = new Port(Uint8Array.from([0, 0, ...frame()])),
    d = await start(p, { corruption: "resync" }),
    r = await d.getNirs();
  assert.equal(r.status, "ok");
  assert.equal(r.raw.diagnostics.discardedBytes, 2);
  assert.equal(r.raw.diagnostics.framingErrors, 2);
  await d.disconnect();
});
test("whole-read deadline is not reset by arriving tiny fragments", async () => {
  const p = new Port(),
    c = await connectMoxy(options(p, { timeoutMs: 25 }));
  let i = 0;
  const timer = setInterval(
    () => p.push(frame().subarray(i++ % 20, ((i - 1) % 20) + 1)),
    5,
  );
  try {
    await assert.rejects(c.read(), (e) => e.code === "deadline");
    assert.equal(p.closed, true);
    assert.ok(i < 20);
  } finally {
    clearInterval(timer);
  }
});
test("abort closes pending read, repeated close is idempotent", async () => {
  const p = new Port(),
    a = new AbortController(),
    c = await connectMoxy(options(p, { signal: a.signal })),
    pending = c.read();
  await tick();
  a.abort();
  await assert.rejects(pending, (e) => e.code === "aborted");
  const x = c.close(),
    y = c.close();
  assert.equal(x, y);
  await x;
  assert.equal(p.closes, 1);
});
test("late opener after abort closes on arrival without being consumed", async () => {
  const p = new Port(),
    a = new AbortController();
  let release;
  const opening = connectMoxy(
    options(p, {
      signal: a.signal,
      openPort: () =>
        new Promise((r) => {
          release = r;
        }),
    }),
  );
  await tick();
  a.abort();
  await assert.rejects(opening, (e) => e.code === "aborted");
  release(p);
  await tick();
  assert.equal(p.closed, true);
  assert.equal(p.reads, 0);
});
test("forced native close stays quarantined across this and another codec", async () => {
  const p = new Port();
  p.close = async () => ({ forced: true });
  const c = await connectMoxy(options(p, { closeTimeoutMs: 10 }));
  assert.equal((await c.close()).forced, true);
  await assert.rejects(connectMoxy(options(p)), (e) => e.code === "ownership");
  await assert.rejects(
    connectNonin({ source, openPort: () => p, format: 1 }),
    (e) => e.code === "ownership",
  );
});
test("shared native owner prevents simultaneous Moxy and other serial codec reads", async () => {
  const p = new Port(),
    c = await connectMoxy(options(p));
  await assert.rejects(
    connectNonin({ source, openPort: () => p, format: 1 }),
    (e) => e.code === "ownership",
  );
  assert.equal(p.closed, false);
  await c.close();
  assert.equal(p.closed, true);
});
test("close reports both partially decoded and unconsumed suffix bytes", async () => {
  const p = new Port(Uint8Array.from([...frame(), 33, 49, 64])),
    c = await connectMoxy(options(p));
  await c.read();
  assert.equal((await c.close()).partialBytes, 3);
  const q = new Port(Uint8Array.of(33, 49)),
    x = await connectMoxy(options(q)),
    pending = x.read();
  await tick();
  const close = await x.close();
  await assert.rejects(pending);
  assert.equal(close.partialBytes, 2);
});
test("bad receipt, zero/shared/oversized chunks fail closed before decoding", async () => {
  for (const part of [
    { bytes: frame(), receivedTimeMs: NaN },
    { bytes: new Uint8Array(), receivedTimeMs: 1 },
    { bytes: new Uint8Array(new SharedArrayBuffer(20)), receivedTimeMs: 1 },
    { bytes: new Uint8Array(21), receivedTimeMs: 1 },
  ]) {
    const p = new Port();
    p.queue = [part];
    const c = await connectMoxy(options(p, { maxChunkBytes: 20 }));
    await assert.rejects(c.read(), (e) => e.code === "capacity");
    assert.equal(p.closed, true);
    assert.equal(c.stats().consumedBytes, 0);
  }
});
test("Web Serial facade composes without device writes and releases native locks", async () => {
  let controller,
    settings,
    writes = 0;
  const native = {
    readable: null,
    writable: null,
    async open(o) {
      settings = o;
      this.readable = new ReadableStream({
        start(c) {
          controller = c;
        },
      });
      this.writable = new WritableStream({
        write() {
          writes++;
        },
      });
    },
    async close() {
      this.readable = this.writable = null;
    },
  };
  const c = await connectMoxy(
    options(null, {
      openPort: (signal) =>
        openSerialBytePort(native, {
          baudRate: 115200,
          dataBits: 8,
          stopBits: 1,
          parity: "none",
          flowControl: "none",
          signal,
        }),
    }),
  );
  controller.enqueue(frame());
  assert.equal((await c.read()).packet.pageNumber, 1);
  assert.equal(writes, 0);
  assert.equal(settings.baudRate, 115200);
  assert.equal((await c.close()).forced, false);
  assert.equal(native.readable, null);
});
test("unrelated common frames are bounded instead of a hot endless discard loop", async () => {
  const p = new Port(...Array.from({ length: 65 }, () => frame(2))),
    d = await start(p),
    r = await d.getNirs();
  assert.equal(r.status, "source-error");
  assert.equal(r.code, "capacity");
  assert.equal(p.closed, true);
  assert.equal(d.api.stats().ignored, 65);
});
