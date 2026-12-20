import test from "node:test";
import assert from "node:assert/strict";
import {
  decodeGoDirectPacket,
  decodeGoDirectReply,
  encodeGoDirectCommand,
  createGoDirectDecoder,
  goDirectCommands,
  goDirectMask,
  goDirectChannels,
  openGoDirect,
  createGoDirect,
  goDirectDevice,
  requestGoDirectBluetoothDevice,
  requestGoDirectHidDevice,
} from "../dist/local/vernier.js";
import { createHealthApi } from "../dist/api/index.js";
import { createCapacitorBluetooth } from "../dist/local/capacitor.js";
import {
  reference,
  Link,
  Device,
  HidDevice,
  source,
  options,
  response,
} from "./fixtures/vernier.mjs";
const code = (expected) => (e) => {
  assert.equal(e.code, expected);
  assert.equal(e.message, `Go Direct: ${expected}`);
  return true;
};
const packet = (type = 6) =>
  Uint8Array.from(reference.measurements.find((v) => v.type === type).raw);
test("all ten native commands match independent Python request/checksum vectors", () => {
  for (const [key, expected] of Object.entries(reference.requests)) {
    const args =
      key === "startMeasurements"
        ? { channels: [0, 31] }
        : key === "setPeriod"
          ? { periodUs: 0x12345678 }
          : key === "getSensorInfo"
            ? { channel: 31 }
            : {};
    assert.deepEqual(
      encodeGoDirectCommand(key, args, 254),
      Uint8Array.from(expected),
      key,
    );
  }
  assert.equal(goDirectMask([0, 31]), 0x80000001);
  assert.deepEqual(goDirectChannels(0x80000001), [0, 31]);
});
test("six native measurement forms retain exact signed/IEEE arrays and wide channel31", () => {
  for (const vector of reference.measurements) {
    const r = decodeGoDirectPacket(Uint8Array.from(vector.raw));
    assert.equal(r.kind, "measurements");
    assert.deepEqual(
      r.channels.map((c) => c.channel),
      vector.channels,
    );
    assert.deepEqual(
      r.channels.map((c) => Array.from(c.values)),
      vector.values,
    );
    for (const c of r.channels)
      assert(
        c.values instanceof
          ([9, 11].includes(vector.type) ? Int32Array : Float32Array),
      );
    assert.deepEqual(r.clock, { kind: "unspecified" });
    assert.deepEqual(r.raw, Uint8Array.from(vector.raw));
    assert.equal(r.rowCount, 3);
  }
});
test("every fragment split and concatenated frames use one bounded native stream decoder", () => {
  const input = packet(7);
  for (let split = 0; split <= input.length; split++) {
    const d = createGoDirectDecoder(),
      out = [];
    d.feed(input.subarray(0, split), (r) => out.push(r));
    d.feed(input.subarray(split), (r) => out.push(r));
    d.finish();
    assert.equal(out.length, 1);
    assert.deepEqual(out[0].raw, input);
    assert.equal(d.pendingBytes, 0);
  }
  const d = createGoDirectDecoder(),
    out = [];
  d.feed(Uint8Array.of(...packet(), ...packet(9)), (r) => out.push(r));
  assert.equal(out.length, 2);
});
test("metadata preserves every declared field and full uint64 period beyond safe integers", () => {
  const get = (key) =>
    decodeGoDirectReply(
      key,
      decodeGoDirectPacket(Uint8Array.from(reference.replies[key])),
    );
  const s = get("getSensorInfo");
  assert.equal(s.data.channel, 31);
  assert.equal(s.data.maxPeriodUs, BigInt(reference.maxPeriodUs));
  assert.equal(s.data.name, "Force α");
  assert.equal(s.data.sensorId, 0xfedcba98);
  assert.equal(s.data.mutualExclusionMask, 2);
  assert.equal(s.data.minValue, -123.5);
  assert.equal(s.data.granularityUs, 1000);
  const st = get("getStatus");
  assert.equal(st.data.secondary.minor, 4);
  assert.equal(st.data.secondary.build, 0x789a);
  assert.equal(st.data.chargingState, 2);
  const i = get("getInfo");
  assert.equal(i.data.manufacturerId, 0x1234);
  assert.deepEqual(i.data.manufactured, { year: 2025, month: 12, day: 31 });
  assert.equal(i.data.nonvolatileBytes, 0x76543210);
  assert.deepEqual(i.data.bleAddressBytes, Uint8Array.of(6, 5, 4, 3, 2, 1));
});
test("native timing/loss/unknown notices remain visible raw with no invented clock", () => {
  for (const [type, name] of [
    [12, "start-time"],
    [13, "dropped"],
    [14, "period"],
    [255, "unknown"],
  ]) {
    const raw = Uint8Array.of(0x20, 8, 1, 2, type, 3, 4, 5),
      r = decodeGoDirectPacket(raw);
    assert.equal(r.name, name);
    assert.deepEqual(r.payload, Uint8Array.of(3, 4, 5));
    assert.deepEqual(r.raw, raw);
  }
});
test("malformed lengths,row layouts,trailing fragments and foreign buffers reject explicitly", () => {
  for (const bytes of [
    new Uint8Array(),
    Uint8Array.of(0x20, 4, 0, 0),
    packet().subarray(0, packet().length - 1),
  ])
    assert.throws(() => decodeGoDirectPacket(bytes), code("format"));
  const raw = packet();
  raw[7]++;
  assert.throws(() => decodeGoDirectPacket(raw), code("format"));
  const d = createGoDirectDecoder();
  d.feed(Uint8Array.of(0x20), () => {});
  assert.throws(() => d.finish(), code("format"));
  if (typeof SharedArrayBuffer !== "undefined")
    assert.throws(
      () => decodeGoDirectPacket(new Uint8Array(new SharedArrayBuffer(8))),
      code("input"),
    );
});
test("requests reject unsafe fields,duplicate channels,invalid periods and silent truncation", () => {
  for (const [key, args] of [
    ["setPeriod", { periodUs: 1.5 }],
    ["setPeriod", { periodUs: 2 ** 32 }],
    ["startMeasurements", { channels: [31, 31] }],
    ["getSensorInfo", { channel: 32 }],
    ["getStatus", { unexpected: 1 }],
    ["getSensorInfo", {}],
  ])
    assert.throws(() => encodeGoDirectCommand(key, args, 1), code("input"));
});
test("full discovery is event-driven and passive without explicit acquisition", async () => {
  const l = new Link(),
    c = await openGoDirect(options(l));
  assert.deepEqual(
    l.calls.map((x) => x[4]),
    [26, 16, 85, 81, 86, 80, 80],
  );
  assert.deepEqual(
    c.metadata().sensors.map((s) => s.data.channel),
    [0, 31],
  );
  assert(!c.stats().collecting);
  assert(l.chunks.every((x) => x.length <= 20));
  assert(l.chunks.length > l.calls.length);
  const m = c.metadata();
  m.sensors[0].data.name = "mutated";
  m.info.frame.raw.fill(0);
  assert.equal(c.metadata().sensors[0].data.name, "Force α");
  assert.notEqual(c.metadata().info.frame.raw[0], 0);
  await c.close();
  assert.equal(l.closeCalls, 1);
  assert(!l.calls.some((c) => c[4] === 24));
});
test("one queued waiter wakes on an exact native packet and close rejects idle reads", async () => {
  const l = new Link(),
    c = await openGoDirect(options(l));
  const next = c.next();
  await assert.rejects(c.next(), code("busy"));
  l.emit(packet(7));
  assert.equal((await next).packet.channels[1].channel, 31);
  const pending = c.next(),
    rejected = assert.rejects(pending, code("closed"));
  await c.close();
  await rejected;
});
test("common channel mappings start once and expose native arrays,units and clockless canonical notices", async () => {
  const l = new Link();
  l.afterStart = (x) => {
    x.emit(packet(7));
    x.emit(Uint8Array.of(0x20, 6, 0, 0, 13, 77));
  };
  const b = createHealthApi({
    b: goDirectDevice(
      { activity: [0, 31], events: true },
      { ...options(l), periodUs: 10000 },
    ),
  }).device("b");
  await b.start({ source: { targetUserId: "forged" }, periodUs: 1 });
  const r = await b.getActivity();
  assert.equal(r.status, "ok");
  assert.equal(r.data.activity.channels[1].sensor.unit, "N");
  assert(r.data.activity.channels[1].values instanceof Float32Array);
  assert.equal(r.raw.source.targetUserId, "fixture-owner");
  assert.equal(r.data.activity.requestedPeriodUs, 10000);
  const e = await b.getEvents();
  assert.equal(e.status, "ok");
  assert.deepEqual(e.data.events.data.events, []);
  assert.equal(e.data.events.raw[0].packet.name, "dropped");
  await b.disconnect();
  assert.equal(b.api.lastCloseResult.acquisitionOutcome, "stopped");
  assert.equal(l.calls.filter((c) => c[4] === 24).length, 1);
});
test("explicit acquisition never clamps periods or silently disables conflicting channels", async () => {
  for (const selection of [
    { channels: [2], periodUs: 10000 },
    { channels: [0], periodUs: 1 },
  ]) {
    const l = new Link(),
      c = await openGoDirect(options(l));
    await assert.rejects(
      c.start(selection),
      code(selection.channels[0] === 2 ? "unsupported" : "input"),
    );
    assert(!l.calls.some((c) => c[4] === 24));
    await c.close();
  }
});
test("unmatched command counters remain native logs and cannot resolve another request", async () => {
  const l = new Link(),
    c = await openGoDirect(options(l));
  l.silent.add(16);
  const read = c.command("getStatus", {});
  await new Promise((r) => setTimeout(r, 0));
  const last = l.calls.at(-1),
    counter = last[2];
  l.emit(
    response(16, (counter - 1) & 255, reference.replies.getStatus.slice(6)),
  );
  assert.equal((await c.next()).packet.counter, (counter - 1) & 255);
  l.emit(response(16, counter, reference.replies.getStatus.slice(6)));
  assert.equal((await read).data.batteryPercent, 91);
  assert.equal(c.stats().unsolicitedResponses, 1);
  await c.close();
});
test("commands are single-flight and counter wraps cleanly without a write polling timer", async () => {
  const l = new Link(),
    c = await openGoDirect(options(l));
  for (let i = 0; i < 260; i++) await c.command("getStatus", {});
  assert(l.calls.some((p) => p[2] === 255));
  assert(l.calls.some((p) => p[2] === 0));
  l.silent.add(16);
  const p = c.command("getStatus", {});
  await assert.rejects(c.command("getStatus", {}), code("busy"));
  const rejected = assert.rejects(p, code("closed"));
  await c.close();
  await rejected;
});
test("queue overload and malformed notifications close owned resources with visible failure", async () => {
  for (const malformed of [false, true]) {
    const l = new Link(),
      c = await openGoDirect(options(l, { maxQueuedPackets: 1 }));
    if (malformed) l.emit(Uint8Array.of(0x20, 4));
    else {
      l.emit(packet());
      l.emit(packet());
    }
    assert(c.closed);
    assert.equal((await c.close()).failure, malformed ? "format" : "capacity");
    assert.equal(l.closeCalls, 1);
  }
});
test("setup deadline fences and closes a late-open link exactly once", async () => {
  const l = new Link();
  let finish;
  const c = createGoDirect(
    options(l, {
      openLink: () => new Promise((r) => (finish = r)),
      timeoutMs: 15,
      closeTimeoutMs: 5,
    }),
  );
  await assert.rejects(c.ready, code("deadline"));
  assert.equal((await c.close()).forced, true);
  finish(l);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(l.closeCalls, 1);
  assert.equal(l.calls.length, 0);
});
test("a dispatched start timeout has unknown outcome and no automatic retry", async () => {
  const l = new Link(),
    c = await openGoDirect(options(l, { timeoutMs: 25 }));
  l.silent.add(24);
  await assert.rejects(c.start({ channels: [0], periodUs: 10000 }), (e) => {
    assert.equal(e.code, "deadline");
    assert.equal(e.outcome, "unknown");
    return true;
  });
  assert.equal((await c.close()).acquisitionOutcome, "unknown");
  assert.equal(l.calls.filter((p) => p[4] === 24).length, 1);
});
test("pre-abort opens nothing and cancellation settles a waiting read", async () => {
  const l = new Link(),
    a = new AbortController();
  a.abort();
  const c = createGoDirect(options(l, { signal: a.signal }));
  await assert.rejects(c.ready, code("aborted"));
  await c.close();
  assert.equal(l.calls.length, 0);
  assert.equal(l.closeCalls, 0);
  const b = new AbortController(),
    l2 = new Link(),
    c2 = await openGoDirect(options(l2, { signal: b.signal })),
    p = c2.next();
  const reject = assert.rejects(p, code("aborted"));
  b.abort();
  await reject;
  await c2.close();
  assert.equal(l2.closeCalls, 1);
});
test("a host close that leaves the link open retains ownership", async () => {
  const l = new Link();
  l.close = () => {
    l.closeCalls++;
    return { forced: false };
  };
  const c = await openGoDirect(options(l));
  assert.equal((await c.close()).forced, true);
  await assert.rejects(openGoDirect(options(l)), code("ownership"));
  assert.equal(l.closeCalls, 1);
});
test("selected Web Bluetooth uses notification bytes and chunks the init command", async () => {
  const d = new Device(),
    c = await openGoDirect({ source, device: d, expectedDeviceId: d.id });
  assert.equal(d.response.starts, 1);
  d.link.emit(packet());
  assert.equal((await c.next()).packet.rowCount, 3);
  await c.close();
  assert(!d.gatt.connected);
  assert.equal(d.response.stops, 0);
  assert(d.link.chunks.every((x) => x.length <= 20));
});
test("existing Capacitor BLE adapter carries the same independent protocol", async () => {
  const l = new Link();
  let receive;
  const native = {
    initialize: async () => {},
    isEnabled: async () => true,
    requestDevice: async () => ({ deviceId: "selected", name: "GDX fixture" }),
    connect: async () => {},
    disconnect: async () => {},
    read: async () => new DataView(new ArrayBuffer(0)),
    write: async (_d, _s, _u, b) =>
      l.write(new Uint8Array(b.buffer, b.byteOffset, b.byteLength)),
    writeWithoutResponse: async (_d, _s, _u, b) =>
      l.write(new Uint8Array(b.buffer, b.byteOffset, b.byteLength)),
    startNotifications: async (_d, _s, _u, cb) => {
      receive = cb;
    },
    stopNotifications: async () => {},
  };
  await l.subscribe((bytes) =>
    receive(new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)),
  );
  const bluetooth = createCapacitorBluetooth(native);
  await bluetooth.initialize();
  const d = await requestGoDirectBluetoothDevice(bluetooth);
  const c = await openGoDirect({ source, device: d, expectedDeviceId: d.id });
  l.emit(packet());
  assert.equal((await c.next()).packet.rowCount, 3);
  await c.close();
  await bluetooth.close();
});
test("WebHID strips only declared report lengths and keeps report ID/padding separate", async () => {
  const d = new HidDevice(),
    c = await openGoDirect({
      source,
      expectedDeviceId: "hid-selection",
      hid: { device: d, reportId: 0, inputReportId: 0 },
    });
  assert(d.opened);
  assert(
    d.reports.every(
      (r) => r.id === 0 && r.bytes.length === 64 && r.bytes[0] <= 63,
    ),
  );
  d.link.emit(packet(9));
  assert((await c.next()).packet.channels[0].values instanceof Int32Array);
  await c.close();
  assert(!d.opened);
});
test("foreign HID IDs and already connected BLE fail without taking somebody else over", async () => {
  const d = new Device();
  d.gatt.connected = true;
  await assert.rejects(
    openGoDirect({ source, device: d, expectedDeviceId: d.id }),
    code("ownership"),
  );
  assert.equal(d.disconnects, 0);
  const h = new HidDevice();
  h.vendorId = 1;
  await assert.rejects(
    openGoDirect({
      source,
      expectedDeviceId: "hid",
      hid: { device: h, reportId: 0, inputReportId: 0 },
    }),
    code("input"),
  );
  assert(!h.opened);
});
test("mutual exclusions are checked symmetrically without disabling a requested channel", async () => {
  const l = new Link();
  l.rewritePayload = (cmd, payload, req) => {
    if (cmd === 80 && req[5] === 31) {
      payload = [...payload];
      payload[144] = 1;
    }
    return payload;
  };
  const c = await openGoDirect(options(l));
  await assert.rejects(
    c.start({ channels: [0, 31], periodUs: 10000 }),
    code("input"),
  );
  assert(!l.calls.some((x) => x[4] === 24));
  await c.close();
});
test("close reports an unacknowledged stop separately from confirmed transport cleanup", async () => {
  const l = new Link(),
    c = await openGoDirect(options(l, { closeTimeoutMs: 40 }));
  await c.start({ channels: [0], periodUs: 10000 });
  l.silent.add(25);
  const r = await c.close();
  assert.equal(r.acquisitionOutcome, "unknown");
  assert.equal(r.forced, false);
  assert.equal(l.closeCalls, 1);
  assert.equal(l.calls.filter((p) => p[4] === 25).length, 1);
});
test("explicit stop and metadata-only commands keep accurate acquisition outcomes", async () => {
  const l = new Link(),
    c = await openGoDirect(options(l));
  await c.command("getStatus", {});
  assert.equal((await c.close()).acquisitionOutcome, "not-started");
  const l2 = new Link(),
    c2 = await openGoDirect(options(l2));
  await c2.start({ channels: [0], periodUs: 10000 });
  await c2.command("stopMeasurements", {});
  assert.equal((await c2.close()).acquisitionOutcome, "stopped");
  assert.equal(l2.calls.filter((p) => p[4] === 25).length, 1);
});
test("partial frames remain visible on close and do not trigger an unsafe stop into a broken stream", async () => {
  const l = new Link(),
    c = await openGoDirect(options(l));
  await c.start({ channels: [0], periodUs: 10000 });
  const partial = packet().slice(0, 7);
  l.emit(partial);
  assert.equal(c.stats().pendingFrameBytes, 7);
  const r = await c.close();
  assert.deepEqual(r.partialFrame, partial);
  assert.equal(r.acquisitionOutcome, "unknown");
  assert.equal(l.calls.filter((p) => p[4] === 25).length, 0);
  assert.equal(l.closeCalls, 1);
});
test("late native writes keep ownership fenced until actual I/O completion", async () => {
  const l = new Link(),
    c = await openGoDirect(options(l, { timeoutMs: 15, closeTimeoutMs: 5 }));
  let settle;
  l.write = () => new Promise((r) => (settle = r));
  const p = c.command("getStatus", {});
  await assert.rejects(p, code("deadline"));
  assert.equal((await c.close()).forced, true);
  await assert.rejects(openGoDirect(options(l)), code("ownership"));
  settle();
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(l.closeCalls, 1);
});
test("malformed HID report lengths fail before protocol decoding", async () => {
  const d = new HidDevice(),
    c = await openGoDirect({
      source,
      expectedDeviceId: "hid",
      hid: { device: d, reportId: 0, inputReportId: 0 },
    });
  const e = new Event("inputreport");
  e.data = new DataView(Uint8Array.of(64, 0).buffer);
  e.reportId = 0;
  d.dispatchEvent(e);
  await new Promise((r) => setTimeout(r, 0));
  assert(c.closed);
  assert.equal((await c.close()).failure, "format");
  assert(!d.opened);
});
test("setup acquisition timeout also reports an unknown native start outcome", async () => {
  const l = new Link();
  l.silent.add(24);
  const c = createGoDirect(
    options(l, {
      timeoutMs: 25,
      acquisition: { channels: [0], periodUs: 10000 },
    }),
  );
  await assert.rejects(c.ready, (e) => {
    assert.equal(e.code, "deadline");
    assert.equal(e.outcome, "unknown");
    return true;
  });
  assert.equal((await c.close()).acquisitionOutcome, "unknown");
  assert.equal(l.calls.filter((p) => p[4] === 24).length, 1);
});
test("user-gesture chooser filters are explicit and HID selection is unambiguous", async () => {
  let selected;
  const d = new Device();
  assert.equal(
    await requestGoDirectBluetoothDevice({
      requestDevice: async (o) => {
        selected = o;
        return d;
      },
    }),
    d,
  );
  assert.equal(selected.filters[0].namePrefix, "GDX");
  const h = new HidDevice();
  assert.equal(
    await requestGoDirectHidDevice({
      requestDevice: async (o) => {
        selected = o;
        return [h];
      },
    }),
    h,
  );
  assert.deepEqual(selected.filters, [{ vendorId: 0x08f7, productId: 0x0010 }]);
  await assert.rejects(
    requestGoDirectHidDevice({ requestDevice: async () => [] }),
    code("input"),
  );
});
