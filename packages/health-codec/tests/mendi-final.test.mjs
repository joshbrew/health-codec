import test from "node:test";
import assert from "node:assert/strict";
import {
  connectMendi,
  mendiDevice,
  encodeMendiCommand,
  decodeMendiMessage,
  mendiProtocol,
} from "../dist/local/mendi.js";
import { createHealthApi } from "../dist/api/index.js";
import { mendiGattFixture } from "./fixtures/mendi-gatt.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0)),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const code = (c) => (e) => e?.code === c;
function host(o = {}) {
  const f = mendiGattFixture(),
    state = {
      closed: false,
      reads: 0,
      writes: 0,
      closes: 0,
      receive: undefined,
    };
  const link = {
    id: f.device.id,
    ready: Promise.resolve(),
    maxWriteBytes: 20,
    get closed() {
      return state.closed;
    },
    async read(_service, char) {
      state.reads++;
      if (char.includes("2a26")) return new TextEncoder().encode("fixture-v4");
      if (char.includes("2a27")) return new TextEncoder().encode("fixture-hw");
      return (await o.read?.()) ?? new Uint8Array();
    },
    async subscribe(receive) {
      state.receive = receive;
      await o.subscribe?.();
    },
    async unsubscribe() {
      await o.unsubscribe?.();
    },
    async writeChannel() {
      state.writes++;
    },
    async write() {
      state.writes++;
    },
    async close() {
      state.closes++;
      await o.close?.();
      state.closed = true;
      return { forced: false };
    },
  };
  return {
    state,
    link,
    options: {
      ...f.options,
      timeoutMs: 1000,
      closeTimeoutMs: 15,
      openLink: () => link,
    },
  };
}
test("notification/control lists reject oversized or nonarray inputs before copying or opening", async () => {
  const f = mendiGattFixture();
  for (const patch of [
    { notifications: "frame" },
    { notifications: Array(7).fill("frame") },
    { controls: Array(5).fill("optical") },
    {
      controls: {
        [Symbol.iterator]() {
          throw Error("must not iterate");
        },
      },
    },
  ])
    await assert.rejects(
      connectMendi({ ...f.options, ...patch }),
      code("input"),
    );
  assert.equal(f.state.connects, 0);
});
test("control encoding and optical grants follow descriptor values rather than Proxy get traps", async () => {
  const request = new Proxy(
    { read: true, address: 0, data: 0 },
    {
      get(t, k) {
        return k === "address" ? 1 : k === "read" ? false : Reflect.get(t, k);
      },
    },
  );
  const packet = decodeMendiMessage(
    "sensor",
    encodeMendiCommand("sensor", request),
  );
  assert.equal(packet.value.read, true);
  assert.equal(packet.value.address, 0);
  const f = mendiGattFixture(),
    c = await connectMendi({ ...f.options, controls: ["sensor"] });
  assert.throws(() => c.sensor(request), code("ownership"));
  assert.equal(f.state.writes.length, 0);
  await c.close();
});
test("a reentrant receipt clock cannot deliver a reading after closing the session", async () => {
  let c,
    delivered = 0;
  const f = mendiGattFixture();
  c = await connectMendi({
    ...f.options,
    clock: () => {
      void c.close();
      return 1;
    },
    onReading: () => {
      delivered++;
    },
  });
  await c.start();
  f.emit("frame", [64, 1]);
  assert.equal(delivered, 0);
  assert.equal(c.stats().received, 0);
  await c.close();
});
test("a late injected native read is not decoded or timestamped after cancellation", async () => {
  let release;
  const block = new Promise((r) => (release = r)),
    h = host({ read: () => block });
  let times = 0;
  const c = await connectMendi({
      ...h.options,
      clock: () => {
        times++;
        return 1;
      },
    }),
    reading = c.readMessage("adc"),
    rejected = assert.rejects(reading, code("closed"));
  await tick();
  await c.close();
  release(Uint8Array.of(8, 1));
  await rejected;
  await tick();
  assert.equal(times, 0);
  assert.equal(c.stats().received, 0);
});
test("late subscription completion cannot issue optical enable after close", async () => {
  let release;
  const block = new Promise((r) => (release = r)),
    h = host({ subscribe: () => block }),
    c = await connectMendi({
      ...h.options,
      controls: ["optical"],
      enableOpticalOnStart: true,
    });
  const start = c.start(),
    rejected = assert.rejects(start, code("closed"));
  await tick();
  await c.close();
  release();
  await rejected;
  await tick();
  assert.equal(h.state.writes, 0);
});
test("unsubscribe and native close share one total close budget;late settlement stays quarantined", async () => {
  const h = host({ unsubscribe: () => sleep(40), close: () => sleep(40) }),
    c = await connectMendi({ ...h.options, closeTimeoutMs: 60 });
  await c.start();
  const receipt = await c.close();
  assert.equal(receipt.forced, true);
  assert.equal(receipt.linkClosed, false);
  await assert.rejects(connectMendi(h.options), code("ownership"));
  await sleep(60);
  assert.equal(h.state.closed, true);
  assert.equal(h.state.closes, 1);
});
test("an already closed host link is rejected before revision reads or ownership adoption", async () => {
  const h = host();
  h.state.closed = true;
  await assert.rejects(connectMendi(h.options), code("closed"));
  assert.equal(h.state.reads, 0);
  assert.equal(h.state.closes, 0);
});
test("unknown-only Frame packets remain events rather than fabricated zero common optics", async () => {
  const f = mendiGattFixture(),
    d = createHealthApi({ head: mendiDevice(f.options) }).device("head");
  await d.start({});
  let settled = false;
  const pending = d.getNirs().then((r) => {
    settled = true;
    return r;
  });
  await tick();
  f.emit("frame", [0xa0, 0x06, 1]);
  await tick();
  assert.equal(settled, false);
  f.emit("frame", [64, 7]);
  const r = await pending;
  assert.equal(r.data.nirs.channels.left.ir, 7);
  assert.equal(d.api.bufferStats().ignored, 1);
  await d.disconnect();
});
