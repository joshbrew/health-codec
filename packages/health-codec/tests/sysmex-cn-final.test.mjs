import test from "node:test";
import assert from "node:assert/strict";
import {
  connectSysmexCn,
  sysmexCnDevice,
  sysmexCnResults,
  sysmexCnComments,
  sysmexCnResultViews,
} from "../dist/clinical/sysmex-cn.js";
import { createHealthApi } from "../dist/api/index.js";
import { encodeAstmFrame, astmTextBytes } from "../dist/clinical/astm.js";
import { AstmTestPort, tick } from "./fixtures/astm-port.mjs";
import {
  cnFeedApplication,
  cnFeedCapture,
  cnFeedFrames,
  cnFeedSource,
} from "./fixtures/cn-feed.mjs";
const options = (p, more = {}) => ({
  model: "CN-6500",
  source: cnFeedSource,
  mode: "passive-tap",
  openPort: () => p,
  timeoutMs: 1000,
  closeTimeoutMs: 10,
  ...more,
});
const capture = (text) => {
  const records = text.split("\r").filter(Boolean);
  return Uint8Array.of(
    5,
    ...records.flatMap((r, i) =>
      Array.from(
        encodeAstmFrame((i + 1) % 8, astmTextBytes(r + "\r"), "final", 63993),
      ),
    ),
    4,
  );
};
test("8193 full CN reports retain source order,nonmonotonic clocks and bounded active buffers across host index wrap", async () => {
  const total = 8193,
    perChunk = 17,
    template = String.fromCharCode(...cnFeedApplication);
  let produced = 0,
    reads = 0,
    closed = false;
  const p = {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    async close() {
      closed = true;
      return { forced: false };
    },
    async read() {
      assert.ok(produced < total, "extra native read");
      reads++;
      const chunks = [];
      for (let i = 0; i < perChunk && produced < total; i++, produced++)
        chunks.push(
          capture(
            template
              .replace("  10.2", String(produced).padStart(6, " "))
              .replace(
                "20261101013000",
                produced % 2 ? "20261101010000" : "20261101015959",
              ),
          ),
        );
      const bytes = new Uint8Array(chunks.reduce((n, b) => n + b.length, 0));
      let at = 0;
      for (const b of chunks) {
        bytes.set(b, at);
        at += b.length;
      }
      return { bytes, receivedTimeMs: 10000 - reads };
    },
  };
  const c = await connectSysmexCn(
    options(p, {
      maxFrameTextBytes: 128,
      maxRecordBytes: 128,
      maxMessageBytes: 4096,
      maxMessageFrames: 16,
      maxNativeFrameBytes: 4096,
    }),
  );
  let firstTime, lastTime, last;
  for (let i = 0; i < total; i++) {
    last = await c.read();
    const r = sysmexCnResults(last.message);
    assert.equal(r.length, 5);
    assert.equal(r[0].native.value.raw, String(i).padStart(6, " "));
    assert.equal(
      r[0].native.completedTime.raw,
      i % 2 ? "20261101010000" : "20261101015959",
    );
    assert.equal(sysmexCnComments(last.message).length, 4);
    assert.equal(sysmexCnResultViews(last.message).length, 5);
    assert.equal(last.frames.length, 12);
    assert.equal(last.frames[7].sequence, 0);
    assert.equal(c.stats().application.pendingRecords, 0);
    assert.equal(c.stats().application.capacityBytes, 128);
    assert.equal(c.stats().transport.wire.capacityBytes, 135);
    firstTime ??= last.receivedTimeMs;
    lastTime = last.receivedTimeMs;
  }
  assert.equal(reads, 482);
  assert.equal(last.wireEventIndex, 114700);
  assert.equal(c.stats().transport.wire.frames, 98316);
  assert.equal(c.stats().application.messages, total);
  assert.ok(lastTime < firstTime);
  const kept = last.rawMessage.raw.slice();
  const receipt = await c.close();
  assert.equal(receipt.forced, false);
  assert.equal(receipt.partialBytes, 1);
  assert.equal(c.stats().transport.wire.capacityBytes, 0);
  assert.equal(c.stats().application.capacityBytes, 0);
  assert.deepEqual(last.rawMessage.raw, kept);
});
test("mutating returned raw frames and application bytes cannot corrupt a neighboring report in one source frame", async () => {
  const frame = encodeAstmFrame(
      1,
      Uint8Array.of(...cnFeedApplication, ...cnFeedApplication),
      "final",
      63993,
    ),
    p = new AstmTestPort(Uint8Array.of(5, ...frame, 4)),
    c = await connectSysmexCn(options(p));
  const first = await c.read();
  first.frames[0].raw.fill(0);
  first.frames[0].text.fill(0);
  first.rawMessage.raw.fill(0);
  const next = await c.read();
  assert.deepEqual(next.rawMessage.raw, cnFeedApplication);
  assert.equal(sysmexCnComments(next.message).length, 4);
  assert.equal(p.reads, 1);
  await c.close();
});
test("late host frame acceptance cannot ACK after deadline and forced receipt stays immutable", async () => {
  let release;
  const gate = new Promise((r) => (release = r)),
    p = new AstmTestPort(Uint8Array.of(5, ...cnFeedFrames[0])),
    c = await connectSysmexCn(
      options(p, { mode: "receiver", timeoutMs: 15, acceptFrame: () => gate }),
    );
  await assert.rejects(c.read(), (e) => e.code === "deadline");
  const receipt = await c.close();
  assert.equal(receipt.forced, true);
  assert.equal(receipt.nativeAcquisitionStopped, false);
  assert.equal(Object.isFrozen(receipt), true);
  assert.deepEqual(
    p.writes.map((b) => b[0]),
    [6],
  );
  release(true);
  await tick();
  await tick();
  assert.deepEqual(
    p.writes.map((b) => b[0]),
    [6],
  );
  assert.equal(await c.close(), receipt);
  assert.equal(receipt.forced, true);
  assert.equal(c.stats().application.capacityBytes, 0);
});
test("inherited or accessor startup cancellation is rejected without silently opening a source", async () => {
  let opens = 0,
    getters = 0;
  const definition = sysmexCnDevice(
      options(null, {
        openPort: () => {
          opens++;
        },
      }),
    ),
    context = { signal: new AbortController().signal, source: {} };
  for (const setup of [
    Object.create({ signal: AbortSignal.abort() }),
    Object.defineProperty({}, "signal", {
      get() {
        getters++;
        return AbortSignal.abort();
      },
    }),
  ])
    await assert.rejects(
      definition.setup(setup, context),
      (e) => e.code === "input",
    );
  assert.equal(opens, 0);
  assert.equal(getters, 0);
  const lab = createHealthApi({
    lab: sysmexCnDevice(options(new AstmTestPort(cnFeedCapture))),
  }).device("lab");
  await assert.rejects(lab.start({ signal: AbortSignal.abort() }));
  await lab.start({});
  assert.equal((await lab.getEvents()).data.events.model, "CN-6500");
  await lab.disconnect();
});
test("selected64000-byte wire ceiling preserves an unknown record while overflow terminates and releases buffers", async () => {
  const header = String.fromCharCode(...cnFeedApplication).split("\r")[0],
    text = header + "\rM|" + "x".repeat(63990) + "\rL|1|N\r",
    p = new AstmTestPort(capture(text)),
    c = await connectSysmexCn(options(p, { maxChunkBytes: 131072 })),
    b = await c.read();
  assert.equal(b.message.records[1].kind, "unknown");
  assert.equal(b.frames[1].raw.length, 64000);
  assert.equal(b.message.records[1].record.raw.length, 63993);
  await c.close();
  assert.equal(b.message.records[1].record.raw.length, 63993);
  const badFrame = encodeAstmFrame(
      1,
      astmTextBytes("M|" + "x".repeat(63991) + "\r"),
      "final",
      64000,
    ),
    q = new AstmTestPort(Uint8Array.of(5, ...badFrame)),
    bad = await connectSysmexCn(options(q, { maxChunkBytes: 131072 }));
  await assert.rejects(bad.read(), (e) => e.code === "capacity");
  assert.equal((await bad.close()).forced, false);
  assert.equal(bad.stats().transport.wire.capacityBytes, 0);
});
