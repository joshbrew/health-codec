import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import {
  intersonOpenIgtLinkDevice,
  connectIntersonOpenIgtLink,
} from "../src/interson.mjs";
import { createHealthApi } from "health-codec/api";
import { intersonWire } from "./interson-wire-fixture.mjs";
async function serve(t, handler) {
  const sockets = new Set(),
    server = createServer((s) => {
      sockets.add(s);
      s.on("error", () => {});
      s.once("close", () => sockets.delete(s));
      handler(s);
    });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(async () => {
    for (const s of sockets) s.destroy();
    await new Promise((r) => server.close(r));
  });
  return {
    host: "127.0.0.1",
    port: server.address().port,
    deviceName: "SelectedRF",
    format: "simpli-array-sdk2-rf",
  };
}
test("actual fragmented receive preserves RF,full native wire/clocks and buffer aliasing without control writes", async (t) => {
  for (const format of ["seemore-sdk1-rf", "simpli-array-sdk2-rf"]) {
    const wire = intersonWire({ format }),
      options = await serve(t, async (s) => {
        s.on("data", () => {
          throw Error("unexpected control write");
        });
        s.write(wire.subarray(0, 31));
        await delay(5);
        s.end(wire.subarray(31));
      }),
      d = createHealthApi({
        scan: intersonOpenIgtLinkDevice({ ...options, format }),
      }).device("scan");
    t.after(() => d.disconnect());
    await d.start({});
    assert.equal(
      (await d.getProfile()).data.profile.lines,
      format === "seemore-sdk1-rf" ? 241 : 127,
    );
    const r = await d.getImaging();
    assert.equal(r.status, "ok");
    assert.equal(r.data.imaging.samples[0], -32768);
    assert.equal(r.data.imaging.samples.at(-1), 32767);
    assert.equal(
      r.raw.native.message.header.timestamp.raw,
      0x12345678ffffffffn,
    );
    assert.deepEqual(r.raw.native.message.raw, wire);
    assert.equal(
      r.raw.native.message.pixelBytes.buffer,
      r.raw.native.message.raw.buffer,
    );
    assert.equal(
      r.raw.native.message.body.buffer,
      r.raw.native.message.raw.buffer,
    );
    assert.ok(r.raw.nativeRetainedBytes < 1048576);
    assert.equal((await d.getImaging()).raw.done, true);
    await d.disconnect();
    assert.equal(d.api.lastCloseResult.forced, false);
  }
});
test("big-endian wire becomes exact callback samples while original source response stays big-endian", async (t) => {
  const wire = intersonWire({ endian: "big" }),
    o = await serve(t, (s) => s.end(wire)),
    d = createHealthApi({ s: intersonOpenIgtLinkDevice(o) }).device("s");
  t.after(() => d.disconnect());
  await d.start({});
  const r = await d.getImaging();
  assert.equal(r.status, "ok");
  assert.equal(r.data.imaging.samples[0], -32768);
  assert.equal(r.raw.native.message.endian, "big");
  assert.deepEqual([...r.data.imaging.raw.slice(0, 2)], [0, 128]);
  assert.deepEqual([...r.raw.native.message.pixelBytes.slice(0, 2)], [128, 0]);
  await d.disconnect();
});
test("unselected images and opaque messages are events rather than silently discarded native output", async (t) => {
  const wire = intersonWire({ event: true }),
    other = intersonWire({ deviceName: "OtherRF" }),
    o = await serve(t, (s) => s.end(Buffer.concat([wire, other]))),
    d = createHealthApi({ s: intersonOpenIgtLinkDevice(o) }).device("s");
  t.after(() => d.disconnect());
  await d.start({});
  for (const expected of ["unknown", "image"]) {
    const r = await d.getEvents();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.kind, "event");
    assert.equal(r.data.events.native.message.kind, expected);
  }
  await d.disconnect();
});
test("selected wrong scalar/subvolume refuses a false signed16 or assembled-frame claim", async (t) => {
  for (const config of [{ scalar: 3 }, { partial: true }]) {
    const o = await serve(t, (s) => s.end(intersonWire(config))),
      d = createHealthApi({ s: intersonOpenIgtLinkDevice(o) }).device("s");
    await d.start({});
    const r = await d.getImaging();
    assert.equal(r.status, "source-error");
    assert.equal(r.code, "format");
    await d.disconnect();
  }
});
test("abort cancels a pending actual socket receive and confirms owned cleanup", async (t) => {
  const o = await serve(t, () => {}),
    d = createHealthApi({ s: intersonOpenIgtLinkDevice(o) }).device("s");
  await d.start({});
  const c = new AbortController(),
    pending = d.getImaging({ signal: c.signal });
  await delay(5);
  c.abort();
  assert.equal((await pending).status, "aborted");
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.forced, false);
});
test("factory setup is inert and remote input cannot retarget host-pinned endpoint", async () => {
  const def = intersonOpenIgtLinkDevice({
      host: "127.0.0.1",
      port: 1,
      deviceName: "RF",
      format: "simpli-array-sdk2-rf",
    }),
    d = createHealthApi({ s: def }).device("s");
  await assert.rejects(d.start({ host: "1.2.3.4" }), { code: "source-error" });
  assert.equal(d.api.lastCloseResult.forced, false);
  let getters = 0;
  assert.throws(
    () =>
      intersonOpenIgtLinkDevice({
        get host() {
          getters++;
          return "127.0.0.1";
        },
        port: 1,
        format: "simpli-array-sdk2-rf",
        deviceName: "RF",
      }),
    { code: "input" },
  );
  assert.equal(getters, 0);
  assert.throws(
    () =>
      intersonOpenIgtLinkDevice({
        host: "hostname",
        port: 1,
        format: "simpli-array-sdk2-rf",
        deviceName: "RF",
      }),
    { code: "input" },
  );
});
test("low-level source exposes concrete protocol/port tools and explicit finite EOF", async (t) => {
  const o = await serve(t, (s) => s.end(intersonWire())),
    source = await connectIntersonOpenIgtLink(o);
  t.after(() => source.close());
  assert.equal(typeof source.api.connection().api.port.read, "function");
  const signal = new AbortController().signal;
  assert.equal((await source.read(signal)).kind, "rf");
  assert.equal((await source.read(signal)).kind, "end");
  assert.equal((await source.close()).forced, false);
});
test("native integrity failures preserve sanitized protocol error codes", async (t) => {
  const wire = intersonWire();
  wire[wire.length - 1] ^= 1;
  const o = await serve(t, (s) => s.end(wire)),
    d = createHealthApi({ s: intersonOpenIgtLinkDevice(o) }).device("s");
  await d.start({});
  const r = await d.getImaging();
  assert.equal(r.status, "source-error");
  assert.equal(r.code, "checksum");
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.forced, false);
});

test("a competing low-level reader rejects busy without closing the pending native owner", async (t) => {
  let remote;
  const o = await serve(t, (s) => {
      remote = s;
    }),
    source = await connectIntersonOpenIgtLink(o);
  t.after(() => source.close());
  const signal = new AbortController().signal,
    pending = source.read(signal);
  await assert.rejects(source.read(signal), { code: "busy" });
  assert.equal(source.api.connection().closed, false);
  remote.end(intersonWire());
  assert.equal((await pending).kind, "rf");
  assert.equal((await source.read(signal)).kind, "end");
  assert.equal((await source.close()).forced, false);
});

test("completed and pre-aborted per-read signals cannot cancel a later independent receive", async (t) => {
  let remote;
  const o = await serve(t, (s) => {
      remote = s;
      s.write(intersonWire());
    }),
    source = await connectIntersonOpenIgtLink(o);
  t.after(() => source.close());
  const first = new AbortController();
  assert.equal((await source.read(first.signal)).kind, "rf");
  const next = source.read(new AbortController().signal);
  first.abort();
  await assert.rejects(source.read(first.signal), { code: "aborted" });
  assert.equal(source.api.connection().closed, false);
  remote.end(intersonWire());
  assert.equal((await next).kind, "rf");
  assert.equal((await source.close()).forced, false);
});
