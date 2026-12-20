import test from "node:test";
import assert from "node:assert/strict";
import { connectMoxy } from "../dist/local/moxy.js";
import { Port, source, frame } from "./fixtures/moxy-port.mjs";
const options = (p, extra = {}) => ({
  source,
  openPort: () => p,
  channels: [{ channel: 1, profile: 1 }],
  ...extra,
});
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
test("full1MiB chunk,52428frames and partial suffix preserve bounded reads and completing clock", async () => {
  const bytes = new Uint8Array(1048576),
    f = frame();
  for (let n = 0; n < bytes.length; n++) bytes[n] = f[n % 20];
  const p = new Port(bytes, f.slice(16)),
    c = await connectMoxy(options(p, { maxChunkBytes: 1048576 }));
  p.queue[1].receivedTimeMs = 654;
  for (let n = 0; n < 52428; n++) {
    const r = await c.read();
    assert.equal(r.receivedPacketIndex, n);
    assert.equal(r.packet.muscleOxygen.thb.raw, 901);
    assert.equal(p.reads, 1);
    if (n === 0) bytes.fill(0);
  }
  const last = await c.read();
  assert.equal(last.receivedPacketIndex, 52428);
  assert.equal(last.receivedTimeMs, 654);
  assert.deepEqual(last.packet.raw, f);
  assert.equal(p.reads, 2);
  assert.equal(c.stats().pendingBytes, 0);
  assert.equal(c.stats().consumedBytes, 1048580);
  assert.equal((await c.close()).forced, false);
  const over = new Port(new Uint8Array(1048577)),
    x = await connectMoxy(options(over, { maxChunkBytes: 1048576 }));
  await assert.rejects(x.read(), (e) => e.code === "capacity");
  assert.equal(x.stats().consumedBytes, 0);
  assert.equal(over.closed, true);
});
test("unsettled native readiness forces bounded cleanup and never releases quarantine late", async () => {
  const p = new Port();
  let ready;
  p.ready = new Promise((resolve) => {
    ready = resolve;
  });
  await assert.rejects(
    connectMoxy(options(p, { timeoutMs: 10, closeTimeoutMs: 10 })),
    (e) => e.code === "deadline",
  );
  assert.equal(p.closed, true);
  assert.equal(p.reads, 0);
  assert.equal(p.closes, 1);
  ready();
  await tick();
  p.closed = false;
  p.ready = Promise.resolve();
  await assert.rejects(connectMoxy(options(p)), (e) => e.code === "ownership");
  assert.equal(p.closes, 1);
});
test("late native read cannot emit after deadline or lift forced-close quarantine", async () => {
  const p = new Port();
  let late;
  p.read = () => {
    p.reads++;
    return new Promise((resolve) => {
      late = resolve;
    });
  };
  p.close = async () => {
    p.closed = true;
    p.closes++;
    return { forced: false };
  };
  const c = await connectMoxy(
    options(p, { timeoutMs: 10, closeTimeoutMs: 10 }),
  );
  await assert.rejects(c.read(), (e) => e.code === "deadline");
  const close = await c.close();
  assert.equal(close.forced, true);
  assert.equal(close.portClosed, true);
  late({ bytes: frame(), receivedTimeMs: 999 });
  await tick();
  assert.equal(c.stats().acceptedFrames, 0);
  assert.equal(c.stats().consumedBytes, 0);
  p.closed = false;
  await assert.rejects(connectMoxy(options(p)), (e) => e.code === "ownership");
  assert.equal(p.closes, 1);
});
