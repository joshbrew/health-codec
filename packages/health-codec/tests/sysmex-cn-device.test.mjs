import test from "node:test";
import assert from "node:assert/strict";
import {
  connectSysmexCn,
  sysmexCnDevice,
  sysmexCnResultViews,
  sysmexCnComments,
} from "../dist/clinical/sysmex-cn.js";
import { createHealthApi, consumeHealthStream } from "../dist/api/index.js";
import { encodeAstmFrame } from "../dist/clinical/astm.js";
import { openSerialBytePort } from "../dist/local/serial-port.js";
import { AstmTestPort, tick } from "./fixtures/astm-port.mjs";
import {
  cnFeedCapture,
  cnFeedApplication,
  cnFeedFrames,
  cnFeedSource,
} from "./fixtures/cn-feed.mjs";
const options = (p, more = {}) => ({
  model: "CN-6500",
  source: cnFeedSource,
  mode: "passive-tap",
  openPort: () => p,
  timeoutMs: 1000,
  closeTimeoutMs: 20,
  ...more,
});
const common = (o) => createHealthApi({ lab: sysmexCnDevice(o) }).device("lab");
test("native CN feed retains exact port/raw frame/report/source identity with no passive writes", async () => {
  const p = new AstmTestPort(cnFeedCapture),
    c = await connectSysmexCn(options(p)),
    b = await c.read();
  assert.equal(c.api.port(), p);
  assert.equal(b.message.model, "CN-6500");
  assert.equal(b.message.original, b.rawMessage);
  assert.deepEqual(b.rawMessage.raw, cnFeedApplication);
  assert.equal(b.frames.length, cnFeedFrames.length);
  assert.equal(b.source.targetUserId, "synthetic-owner");
  assert.equal(p.writes.length, 0);
  assert.equal(sysmexCnComments(b.message).length, 4);
  assert.equal(sysmexCnResultViews(b.message).length, 5);
  assert.equal((await c.close()).forced, false);
  assert.equal(c.stats().application.capacityBytes, 0);
});
test("common getter and awaited stream share one cursor and do not prefetch or duplicate reports", async () => {
  const p = new AstmTestPort(Uint8Array.of(...cnFeedCapture, ...cnFeedCapture)),
    lab = common(options(p));
  await lab.start({});
  const first = await lab.getEvents();
  assert.equal(first.data.events, first.raw.message);
  assert.equal(lab.api.connection().api.port(), p);
  assert.equal(lab.api.stats().delivered, 1);
  await consumeHealthStream(lab.stream("events"), async (reading) => {
    assert.equal(reading.data.events.model, "CN-6500");
    assert.equal(lab.api.stats().delivered, 2);
    await tick();
    assert.equal(lab.api.stats().delivered, 2);
    return false;
  });
  assert.equal(p.reads, 1);
  await lab.disconnect();
  assert.equal(lab.api.lastCloseResult.forced, false);
});
test("receiver never ACKs a frame until host acceptance finishes", async () => {
  const p = new AstmTestPort(Uint8Array.of(5)),
    pending = [],
    c = await connectSysmexCn(
      options(p, {
        mode: "receiver",
        acceptFrame: () => new Promise((r) => pending.push(r)),
      }),
    );
  const read = c.read();
  await tick();
  assert.deepEqual(
    p.writes.map((b) => b[0]),
    [6],
  );
  p.push(cnFeedFrames[0]);
  await tick();
  assert.equal(pending.length, 1);
  assert.equal(p.writes.length, 1);
  pending.shift()(true);
  await tick();
  assert.equal(p.writes.length, 2);
  const rejected = assert.rejects(read);
  await c.close();
  await rejected;
});
test("ETB record segmentation and byte-fragmented input use canonical parser limits", async () => {
  const cut = 17,
    frames = [
      encodeAstmFrame(
        1,
        cnFeedApplication.subarray(0, cut),
        "intermediate",
        64000,
      ),
      encodeAstmFrame(2, cnFeedApplication.subarray(cut), "final", 64000),
    ],
    bytes = Uint8Array.of(5, ...frames[0], ...frames[1], 4),
    p = new AstmTestPort(...Array.from(bytes, (b) => Uint8Array.of(b))),
    c = await connectSysmexCn(options(p));
  assert.deepEqual((await c.read()).rawMessage.raw, cnFeedApplication);
  await c.close();
  assert.equal(c.stats().transport.wire.capacityBytes, 0);
});
test("mismatched CN model closes acquired source and invalid configuration opens nothing", async () => {
  const p = new AstmTestPort(cnFeedCapture),
    c = await connectSysmexCn(options(p, { model: "CN-3000" }));
  await assert.rejects(c.read(), (e) => e.code === "format");
  assert.equal(p.closed, true);
  let opens = 0;
  for (const extra of [
    { model: undefined },
    { model: "auto" },
    { source: { ...cnFeedSource, transport: "http" } },
    { maxFrameTextBytes: 63994 },
  ])
    assert.throws(() =>
      sysmexCnDevice({
        ...options(null),
        openPort: () => {
          opens++;
        },
        ...extra,
      }),
    );
  let invoked = 0;
  const accessor = Object.defineProperty(options(null), "model", {
    get() {
      invoked++;
      return "CN-6500";
    },
  });
  assert.throws(() => sysmexCnDevice(accessor));
  assert.equal(invoked, 0);
  assert.equal(opens, 0);
});
test("factory snapshots model/source and common setup cannot retarget;pre-aborted setup opens nothing", async () => {
  const p = new AstmTestPort(cnFeedCapture),
    input = options(p),
    lab = common(input);
  input.model = "CN-3000";
  input.source = { ...cnFeedSource, targetUserId: "other" };
  await assert.rejects(lab.start({ model: "CN-3000" }));
  await lab.start({});
  assert.equal((await lab.getEvents()).data.events.model, "CN-6500");
  await lab.disconnect();
  let opens = 0;
  const aborted = new AbortController();
  aborted.abort();
  const stopped = common({
    ...options(null),
    openPort: () => {
      opens++;
    },
  });
  await assert.rejects(stopped.start({ signal: aborted.signal }));
  assert.equal(opens, 0);
});
test("read lifetime cancellation closes idle native source without background reads", async () => {
  const p = new AstmTestPort(),
    lifetime = new AbortController(),
    c = await connectSysmexCn(options(p, { signal: lifetime.signal }));
  await tick();
  assert.equal(p.reads, 0);
  const read = c.read();
  lifetime.abort();
  await assert.rejects(read, (e) => e.code === "aborted");
  assert.equal((await c.close()).forced, false);
  assert.equal(p.closed, true);
});
test("authorized Web Serial uses explicit UART and passive common path with no source writes", async () => {
  let uart,
    writes = 0;
  const native = {
    readable: null,
    writable: null,
    async open(o) {
      uart = o;
      this.readable = new ReadableStream({
        start: (c) => c.enqueue(cnFeedCapture),
      });
      this.writable = new WritableStream({
        write() {
          writes++;
        },
      });
    },
    async close() {
      this.readable = null;
      this.writable = null;
    },
  };
  const lab = common({
    ...options(null),
    openPort: (signal) =>
      openSerialBytePort(native, {
        baudRate: 9600,
        dataBits: 8,
        stopBits: 1,
        parity: "none",
        flowControl: "none",
        signal,
      }),
  });
  await lab.start({});
  assert.equal((await lab.getEvents()).status, "ok");
  await lab.disconnect();
  assert.equal(uart.baudRate, 9600);
  assert.equal(writes, 0);
  assert.equal(native.readable, null);
  assert.equal(lab.api.lastCloseResult.forced, false);
});
