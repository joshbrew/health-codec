import test from "node:test";
import assert from "node:assert/strict";
import {
  decodeMovisens,
  encodeMovisens,
  openMovisens,
  createMovisens,
  movisensDevice,
  movisensCharacteristics,
} from "../dist/local/movisens.js";
import { createHealthApi } from "../dist/api/index.js";
import { createCapacitorBluetooth } from "../dist/local/capacitor.js";
import {
  Link,
  Device,
  Characteristic,
  options,
  source,
  uuid,
  raw,
  buffered,
} from "./fixtures/movisens.mjs";
const code = (expected) => (e) => {
  assert.equal(e.code, expected);
  assert.equal(e.message, `Movisens: ${expected}`);
  return true;
};
test("native signed/scaled fields,boolean wire bytes,bigints and byte offsets survive exactly", () => {
  const d = decodeMovisens(
    "movementAcceleration",
    Uint8Array.of(0, 128),
    "docs-1.15",
  );
  assert.equal(d.samples[0].native.movementAcceleration, -32768);
  assert.equal(d.samples[0].data.movementAcceleration, -128);
  assert.equal(d.samples[0].timeMs, null);
  const b = decodeMovisens("hrvIsValid", Uint8Array.of(255), "docs-1.15");
  assert.equal(b.samples[0].native.hrvIsValid, 255);
  assert.equal(b.samples[0].data.hrvIsValid, true);
  assert.equal(
    decodeMovisens("currentTimeMs", raw.currentTimeMs, "docs-1.15").samples[0]
      .data.time,
    9223372036854775807n,
  );
  const input = Uint8Array.of(99, 72, 0, 88),
    out = decodeMovisens(
      "hrMean",
      new DataView(input.buffer, 1, 2),
      "docs-1.15",
    );
  input.fill(0);
  assert.deepEqual([...out.raw], [72, 0]);
  assert.equal(out.samples[0].data.hrMean, 72);
});
test("buffered packets use exact counts and native UTC/period;zero rows and partial/trailing data are explicit", () => {
  const d = decodeMovisens(
    "skinTemperatureBuffered",
    buffered([100, -200]),
    "docs-1.15",
  );
  assert.equal(d.timestamp0Seconds, 16909060);
  assert.equal(d.samples[0].data.temperature, 1);
  assert.equal(d.samples[1].data.temperature, -2);
  assert.equal(d.samples[1].timeMs, 16909120000);
  assert.equal(d.periodSeconds, 60);
  assert.equal(
    decodeMovisens(
      "skinTemperature1sBuffered",
      buffered([100, 200]),
      "docs-1.15",
    ).samples[1].timeMs,
    16909061000,
  );
  assert.equal(
    decodeMovisens("hrMeanBuffered", buffered([]), "docs-1.15").samples.length,
    0,
  );
  for (const b of [
    buffered().slice(0, -1),
    new Uint8Array([...buffered(), 0]),
    Uint8Array.of(1, 2, 3, 4),
  ])
    assert.throws(
      () => decodeMovisens("hrMeanBuffered", b, "docs-1.15"),
      code("format"),
    );
});
test("wire profile differences never auto-detect from payload length;opaque timezone remains unexpanded", () => {
  const light = Uint8Array.of(52, 18, 255, 255, 255, 255, 1, 0, 0, 0),
    r = decodeMovisens("light", light, "gattlib-5");
  assert.equal(r.packetCounter, 4660);
  assert.equal(r.samples[0].data.clear, 4294967295);
  assert.throws(
    () => decodeMovisens("light", light, "docs-1.15"),
    code("format"),
  );
  assert.throws(
    () => decodeMovisens("respiratoryMovement", new Uint8Array(8), "docs-1.15"),
    code("unsupported"),
  );
  assert.deepEqual(
    decodeMovisens(
      "respiratoryMovement",
      Uint8Array.of(1, 0, 255, 255, 0, 128, 255, 127),
      "gattlib-5",
    ).samples[0].native,
    { values0: 1, values1: -1, values2: -32768, values3: 32767 },
  );
  const z = decodeMovisens("timeZoneId", Uint8Array.of(65, 0, 0), "docs-1.15");
  assert.deepEqual([...z.samples[0].data.bytes], [65, 0, 0]);
  assert.equal(Object.keys(movisensCharacteristics).length, 78);
});
test("native writes are strict and do not narrow epoch milliseconds or invent command outcomes", () => {
  assert.deepEqual(
    [...encodeMovisens("currentTimeMs", { time: -1n }, "docs-1.15")],
    Array(8).fill(255),
  );
  assert.deepEqual(
    [...encodeMovisens("startMeasurement", { duration: 3600 }, "docs-1.15")],
    [16, 14, 0, 0],
  );
  assert.deepEqual(
    [
      ...encodeMovisens(
        "measurementEnabled",
        { measurementEnabled: true },
        "docs-1.15",
      ),
    ],
    [1],
  );
  for (const [key, value] of [
    ["startMeasurement", { duration: 1.2 }],
    ["measurementEnabled", { measurementEnabled: 1 }],
    ["currentTimeMs", { time: 3 }],
    ["ageFloat", { age: Infinity }],
    ["startMeasurement", { duration: 3, extra: 1 }],
  ])
    assert.throws(() => encodeMovisens(key, value, "docs-1.15"), code("input"));
  assert.throws(
    () =>
      encodeMovisens(
        "measurementEnabled",
        { measurementEnabled: true },
        "gattlib-5",
      ),
    code("unsupported"),
  );
});
test("native connection attaches passively;fixed subscriptions own one bounded queue and close exactly once", async () => {
  const l = new Link(),
    c = await openMovisens(options(l, { subscriptions: ["hrMean", "rmssd"] }));
  assert.deepEqual(
    l.calls.map((c) => c[0]),
    ["subscribe", "subscribe"],
  );
  assert(!("write" in c));
  l.emit("hrMean", raw.hrMean);
  assert.equal(c.stats().queuedReadings, 1);
  const r = await c.pull();
  assert.equal(r.key, "hrMean");
  assert.equal(r.decoded.samples[0].data.hrMean, 72);
  assert.equal(r.source.targetUserId, "fixture-owner");
  assert.equal(await c.pull(), null);
  await c.close();
  await c.close();
  assert.equal(l.closeCalls, 1);
  assert(!l.calls.some((c) => c[0] === "write"));
});
test("native read/write tools retain raw receipts and sensor result stays uncorrelated", async () => {
  const l = new Link();
  l.values = { [uuid("commandResult")]: Uint8Array.of(5) };
  const c = await openMovisens(options(l, { allowWrites: true }));
  try {
    const receipt = await c.write("startMeasurement", { duration: 60 });
    assert.equal(receipt.transportAccepted, true);
    assert.equal(receipt.sensorOutcome, "not-confirmed");
    assert.equal(
      (await c.read("commandResult")).decoded.samples[0].data.error,
      5,
    );
    assert.equal(c.stats().reads, 1);
  } finally {
    await c.close();
  }
});
test("buffer history requires explicit declaration;duplicates and backwards blocks remain with high-water diagnostics", async () => {
  const l = new Link();
  assert.throws(
    () => createMovisens(options(l, { subscriptions: ["hrMeanBuffered"] })),
    code("input"),
  );
  const c = await openMovisens(
    options(l, {
      subscriptions: ["hrMeanBuffered"],
      bufferedHistory: "resume-same-set",
    }),
  );
  try {
    for (const time of [100, 280, 160, 400])
      l.emit("hrMeanBuffered", buffered([70, 71], time));
    const got = [];
    for (let i = 0; i < 4; i++) got.push((await c.pull()).continuity);
    assert.deepEqual(got, [
      { kind: "first" },
      { kind: "gap", expectedSeconds: 220, deltaSeconds: 60 },
      { kind: "overlap", expectedSeconds: 400, deltaSeconds: -240 },
      { kind: "contiguous", expectedSeconds: 400, deltaSeconds: 0 },
    ]);
    assert.equal(l.calls[0][2], "indicate");
  } finally {
    await c.close();
  }
});
test("common mappings expose typed familiar getters and keep clockless markers raw in canonical events", async () => {
  const l = new Link(),
    map = { heartRate: "hrMean", events: "tapMarker" },
    o = options(l),
    b = createHealthApi({ b: movisensDevice(map, o) }).device("b");
  map.heartRate = "invalid";
  o.source = { ...source, targetUserId: "forged" };
  await b.start({ expectedDeviceId: "forged" });
  try {
    l.emit("hrMean", raw.hrMean);
    const r = await b.getHeartRate();
    assert.equal(r.status, "ok");
    assert.equal(r.data.heartRate.samples[0].data.hrMean, 72);
    assert.equal(r.raw.source.targetUserId, "fixture-owner");
    l.emit("tapMarker", raw.tapMarker);
    const e = await b.getEvents();
    assert.deepEqual(e.data.events.data.events, []);
    assert.equal(
      e.data.events.raw[0].decoded.samples[0].data.tapMarker,
      16909060,
    );
    assert.equal(b.api.connection().subscriptions.length, 2);
  } finally {
    await b.disconnect();
  }
});
test("queue overload and malformed notifications close source rather than silently dropping or repairing", async () => {
  for (const mode of ["capacity", "format"]) {
    const l = new Link(),
      c = await openMovisens(
        options(l, { subscriptions: ["hrMean"], maxQueuedReadings: 1 }),
      );
    l.emit("hrMean", mode === "format" ? Uint8Array.of(1) : raw.hrMean);
    if (mode === "capacity") l.emit("hrMean", raw.hrMean);
    await assert.rejects(c.pull(), code(mode));
    assert(c.closed);
    assert.equal(c.stats().failure, mode);
    await c.close();
    assert.equal(l.closeCalls, 1);
  }
});
test("SDK5 plaintext data requires host-authenticated link;direct newer or mismatched IDs fail closed", async () => {
  for (const extra of [
    { protocol: "gattlib-5" },
    { expectedDeviceId: "wrong" },
  ]) {
    const l = new Link();
    await assert.rejects(openMovisens(options(l, extra)), code("security"));
    assert.equal(l.closeCalls, 1);
  }
  const l = new Link();
  l.security = "host-authenticated";
  const c = await openMovisens(options(l, { protocol: "gattlib-5" }));
  await c.close();
  const d = new Device();
  await assert.rejects(
    openMovisens({
      protocol: "gattlib-5",
      device: d,
      security: "unprotected",
      source,
      subscriptions: [],
      expectedDeviceId: d.id,
    }),
    code("security"),
  );
  assert.equal(d.disconnects, 0);
});
test("busy does not dispatch another operation;failed writes report unknown outcome with sanitized errors", async () => {
  const l = new Link();
  let release;
  l.read = () => new Promise((r) => (release = r));
  const c = await openMovisens(options(l, { allowWrites: true }));
  const r = c.read("hrMean");
  await assert.rejects(c.read("hrMean"), code("busy"));
  release(raw.hrMean);
  await r;
  l.write = async () => {
    throw Error("private peer text");
  };
  await assert.rejects(c.write("startMeasurement", { duration: 3 }), (e) => {
    code("transport")(e);
    assert.equal(e.outcome, "unknown");
    return true;
  });
  await c.close();
});
test("setup deadline releases a late-open input once and cancellation does not reopen it", async () => {
  let release;
  const l = new Link(),
    c = createMovisens(
      options(l, {
        openLink: () => new Promise((r) => (release = r)),
        timeoutMs: 15,
        closeTimeoutMs: 5,
      }),
    );
  await assert.rejects(c.ready, code("deadline"));
  assert.equal((await c.close()).forced, true);
  release(l);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(l.closeCalls, 1);
  assert(c.closed);
});
test("signal cancellation and pre-abort are bounded and never auto-write or restart acquisition", async () => {
  let opens = 0;
  const l = new Link();
  await assert.rejects(
    openMovisens(
      options(l, {
        signal: AbortSignal.abort(),
        openLink: () => {
          opens++;
          return l;
        },
      }),
    ),
    code("aborted"),
  );
  assert.equal(opens, 0);
  const a = new AbortController(),
    c = await openMovisens(options(l, { signal: a.signal }));
  a.abort();
  await c.close();
  assert(c.closed);
  assert.equal(l.closeCalls, 1);
});
test("structural GATT uses actual notifications;close disconnects without clearing selected buffered CCCDs", async () => {
  const d = new Device(),
    h = new Characteristic(),
    t = new Characteristic();
  t.properties = { notify: false, indicate: true };
  d.chars.set(uuid("hrMean"), h);
  d.chars.set(uuid("skinTemperatureBuffered"), t);
  const c = await openMovisens({
    protocol: "docs-1.15",
    device: d,
    security: "unprotected",
    source,
    expectedDeviceId: d.id,
    subscriptions: ["hrMean", "skinTemperatureBuffered"],
    bufferedHistory: "resume-same-set",
  });
  h.emit(raw.hrMean);
  t.emit(buffered());
  assert.equal((await c.pull()).key, "hrMean");
  assert.equal((await c.pull()).method, "indication");
  await c.close();
  assert(!d.gatt.connected);
  assert.equal(t.stops, 0);
  assert.equal(h.writes.length, 0);
});
test("existing Capacitor adapter shares the same route without importing a phone backend", async () => {
  const callbacks = new Map(),
    calls = [];
  const native = {
    initialize: async () => {},
    isEnabled: async () => true,
    requestDevice: async () => ({
      deviceId: "selected-device",
      name: "synthetic",
    }),
    connect: async () => {},
    disconnect: async () => {
      calls.push("disconnect");
    },
    read: async () => new DataView(raw.hrMean.buffer),
    write: async () => {
      calls.push("write");
    },
    writeWithoutResponse: async () => {},
    startNotifications: async (_id, _s, u, f) => {
      callbacks.set(u, f);
    },
    stopNotifications: async () => {
      calls.push("stop");
    },
  };
  const bluetooth = createCapacitorBluetooth(native);
  await bluetooth.initialize();
  const device = await bluetooth.requestDevice({
    filters: [{ services: [movisensCharacteristics.hrMean.service] }],
  });
  const c = await openMovisens({
    protocol: "docs-1.15",
    device,
    security: "unprotected",
    source,
    expectedDeviceId: device.id,
    subscriptions: ["hrMean"],
  });
  callbacks.get(uuid("hrMean"))(new DataView(raw.hrMean.buffer));
  assert.equal((await c.pull()).decoded.samples[0].data.hrMean, 72);
  await c.close();
  await bluetooth.close();
  assert(calls.includes("disconnect"));
  assert(!calls.includes("write"));
});
test("ownership rejects an already connected GATT without disconnecting somebody else", async () => {
  const d = new Device();
  d.gatt.connected = true;
  await assert.rejects(
    openMovisens({
      protocol: "docs-1.15",
      device: d,
      security: "unprotected",
      source,
      expectedDeviceId: d.id,
      subscriptions: [],
    }),
    code("ownership"),
  );
  assert.equal(d.disconnects, 0);
});
test("invalid mappings,permissions and unsafe numeric writes reject before sensor access", () => {
  const l = new Link();
  for (const mapping of [
    {},
    { eeg: "hrMean" },
    { heartRate: "rmssd" },
    { heartRate: ["hrMean", "hrMean"] },
  ])
    assert.throws(() => movisensDevice(mapping, options(l)), code("input"));
  for (const extra of [
    { subscriptions: ["commandResult", "commandResult"] },
    { subscriptions: ["startMeasurement"] },
    { maxQueuedReadings: 0 },
  ])
    assert.throws(() => createMovisens(options(l, extra)), code("input"));
  assert.equal(l.calls.length, 0);
});
test("event-driven next has one waiter,no polling and close rejects an idle reader", async () => {
  const l = new Link(),
    c = await openMovisens(options(l, { subscriptions: ["hrMean"] }));
  const next = c.next();
  await assert.rejects(c.next(), code("busy"));
  await assert.rejects(c.pull(), code("busy"));
  assert.equal(l.calls.length, 1);
  l.emit("hrMean", raw.hrMean);
  assert.equal((await next).decoded.samples[0].data.hrMean, 72);
  const idle = c.next(),
    rejected = assert.rejects(idle, code("closed"));
  await c.close();
  await rejected;
});
test("every registered fixed layout rejects trailing bytes and buffered row boundaries are exact", () => {
  const widths = {
    u8: 1,
    i8: 1,
    bool: 1,
    u16: 2,
    i16: 2,
    u32: 4,
    i32: 4,
    f32: 4,
    i64: 8,
  };
  for (const [key, s] of Object.entries(movisensCharacteristics)) {
    const protocol = s.docsOnly ? "docs-1.15" : "gattlib-5";
    if (s.fields[0].wire === "bytes") continue;
    const width = s.fields.reduce((n, f) => n + widths[f.wire], 0),
      buffered = "periodSeconds" in s,
      counter = protocol === "gattlib-5" && ["light", "lightRgb"].includes(key),
      length = buffered ? 5 + 2 * width : width + (counter ? 2 : 0),
      packet = new Uint8Array(length);
    if (buffered) packet[4] = 2;
    const r = decodeMovisens(key, packet, protocol);
    assert.equal(r.samples.length, buffered ? 2 : 1, key);
    assert.throws(
      () => decodeMovisens(key, new Uint8Array(length + 1), protocol),
      code("format"),
    );
  }
});
test("native read deadline returns promptly and retains ownership until late I/O settles", async () => {
  const l = new Link();
  let release;
  l.read = () => new Promise((r) => (release = r));
  const c = await openMovisens(
    options(l, { timeoutMs: 15, closeTimeoutMs: 5 }),
  );
  await assert.rejects(c.read("hrMean"), code("deadline"));
  assert(c.closed);
  assert.equal((await c.close()).forced, true);
  release(raw.hrMean);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(l.closeCalls, 1);
});

test("a host close that leaves its link open cannot release session ownership", async () => {
  const l = new Link();
  l.close = () => {
    l.closeCalls++;
    return { forced: false };
  };
  const c = await openMovisens(options(l));
  assert.equal((await c.close()).forced, true);
  await assert.rejects(openMovisens(options(l)), code("ownership"));
  assert.equal(l.closeCalls, 1);
});
