import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  decodeMvnDatagram as decode,
  connectMvn,
  mvnDevice,
  MvnError,
  mvnWireProfile,
} from "../dist/local/xsens.js";
import { connectEmotiBit, EmotiBitError } from "../dist/local/emotibit.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  fakeDatagrams,
  source,
  options,
  editHeader,
} from "./fixtures/xsens.mjs";
const reference = JSON.parse(
  await readFile(
    new URL("./fixtures/xsens-reference.json", import.meta.url),
    "utf8",
  ),
);
const bytes = (v) => new Uint8Array(Buffer.from(v.bytes, "base64")),
  vector = (type) => reference.vectors.find((v) => v.type === type),
  raw = (type) => bytes(vector(type)),
  opts = { profile: mvnWireProfile },
  code = (c) => (e) => e instanceof MvnError && e.code === c;
test("38 independent Python struct vectors preserve all12 known types and one unknown code", () => {
  for (const v of reference.vectors) {
    const p = decode(bytes(v), opts);
    assert.deepEqual(p.data, v.data);
    assert.equal(p.header.type, v.type);
    assert.equal(p.header.sampleCounter, 0xffffffff);
    assert.equal(p.header.payloadBytes, p.raw.length - 24);
    assert.equal(p.header.lastFragment, true);
    assert.deepEqual(p.header.reserved, [0x42, 0x81]);
  }
});
test("metadata preserves Unicode,duplicate/unknown tags,colons,empty values and malformed lines without merging packets", () => {
  const d = decode(raw("12"), opts).data;
  assert.equal(d.kind, "metadata");
  assert.equal(d.lines[0].value, "Participant 🙂");
  assert.equal(d.lines[2].value, "a:b:c");
  assert.equal(d.lines[3].name, "name");
  assert.equal(d.lines[4].value, "");
  assert.equal(d.lines[5].name, undefined);
  assert.equal(d.lines.at(-1).text, "");
});
test("scale segment and point subsets retain named null pose,all flags and point IDs", () => {
  const [a, b] = reference.vectors
    .filter((v) => v.type === "13")
    .map((v) => decode(bytes(v), opts).data);
  assert.equal(a.segments[0].name, "Pelvis🙂");
  assert.equal(a.points.length, 0);
  assert.equal(b.segments.length, 0);
  assert.equal(b.points[0].flags, 0x80000001);
  assert.equal(b.points[0].pointId, 13);
});
test("68-byte tracker layout is explicit;44-byte older layout cannot be silently reinterpreted", () => {
  const b = raw("23"),
    v = new DataView(b.buffer);
  assert.equal(v.getUint16(22), 68);
  v.setUint16(22, 44);
  assert.throws(() => decode(b.slice(0, 68), opts), code("format"));
  assert.throws(
    () => decode(raw("23"), { profile: "old-44-byte" }),
    code("input"),
  );
});
test("native float values retain signed zero,NaN/infinity and exact raw bits with visible validity", () => {
  const b = raw("21"),
    v = new DataView(b.buffer);
  v.setFloat32(28, -0);
  v.setUint32(32, 0x7fc01234);
  v.setFloat32(36, Infinity);
  const p = decode(b, opts);
  assert.equal(p.data.segments[0].finite, false);
  assert.ok(Object.is(p.data.segments[0].position[0], -0));
  assert.ok(Number.isNaN(p.data.segments[0].position[1]));
  assert.equal(p.data.segments[0].position[2], Infinity);
  assert.equal(new DataView(p.raw.buffer).getUint32(32), 0x7fc01234);
});
test("quaternions remain native real,i,j,k floats without normalization or degree conversion", () => {
  const p = decode(raw("02"), opts);
  assert.deepEqual(
    p.data.segments[0].orientation,
    vector("02").data.segments[0].orientation,
  );
  assert.ok(Math.abs(p.data.segments[0].orientation[0]) > 1);
});
test("raw Buffer views are owned once and parsed records/tuples/header are deeply immutable", () => {
  const big = Buffer.alloc(raw("02").length + 20);
  Buffer.from(raw("02")).copy(big, 10);
  const view = big.subarray(10, big.length - 10),
    p = decode(view, opts);
  view.fill(0);
  assert.equal(String.fromCharCode(...p.raw.slice(0, 4)), "MXTP");
  assert.ok(Object.isFrozen(p.data.segments[0].orientation));
  assert.throws(() => (p.header.timeCodeMs = 0), TypeError);
  assert.throws(() => p.data.segments.push({}), TypeError);
});
test("all truncations,length/count/magic/UTF8/timecode errors reject without guessing or trailing bytes", () => {
  for (const type of [
    "01",
    "02",
    "03",
    "05",
    "12",
    "13",
    "20",
    "21",
    "22",
    "23",
    "24",
    "25",
  ]) {
    const b = raw(type);
    for (let i = 0; i < b.length; i++)
      assert.throws(() => decode(b.slice(0, i), opts), code("format"));
  }
  for (const index of [0, 4, 11, 22]) {
    const b = raw("02");
    b[index] = 255;
    assert.throws(() => decode(b, opts), code("format"));
  }
  const invalid = raw("12");
  invalid[28] = 255;
  assert.throws(() => decode(invalid, opts), code("format"));
  const time = raw("25");
  time[31] = 57;
  assert.throws(() => decode(time, opts), code("format"));
});
test("caller limits bound strings,scale counts,datagrams and shared memory before allocation", () => {
  assert.throws(
    () => decode(raw("12"), { ...opts, maxStringBytes: 3 }),
    code("capacity"),
  );
  const scale = raw("13");
  new DataView(scale.buffer).setUint32(24, 0xffffffff);
  assert.throws(() => decode(scale, opts), code("capacity"));
  assert.throws(
    () => decode(raw("23"), { ...opts, maxDatagramBytes: 32 }),
    code("capacity"),
  );
  for (const maxScaleItems of [0, 1.5, 4097, NaN])
    assert.throws(
      () => decode(raw("13"), { ...opts, maxScaleItems }),
      code("input"),
    );
  assert.throws(
    () => decode(new Uint8Array(new SharedArrayBuffer(64)), opts),
    code("input"),
  );
});
test("unknown wire codes retain whole datagrams,including reserved bytes and unknown payloads", () => {
  const p = decode(raw("Af"), opts);
  assert.equal(p.data.kind, "unknown");
  assert.equal(p.header.type, "Af");
  assert.deepEqual([...p.raw.slice(24)], [...Array(32).keys()]);
});
test("partial/repeated/reordered/reset/wrapped counters and native milliseconds stay explicit", async () => {
  const port = fakeDatagrams(),
    c = await connectMvn(options(port));
  try {
    for (const [sample, time, fragment] of [
      [0xffffffff, 0xffffffff, 0],
      [0xffffffff, 0xffffffff, 0x82],
      [1, 10, 0x80],
      [0, 0, 0x80],
    ]) {
      port.push(
        editHeader(raw("02"), {
          sampleCounter: sample,
          timeCodeMs: time,
          datagramCounter: fragment,
        }),
      );
      const r = await c.read();
      assert.equal(r.packet.header.sampleCounter, sample);
      assert.equal(r.packet.header.timeCodeMs, time);
      assert.equal(r.packet.header.fragmentIndex, fragment & 127);
      assert.equal(r.completeness, "datagram-only");
      assert.equal(r.clock, "mvn-recording-milliseconds-no-utc");
      assert.match(r.clockId, /character-7$/);
    }
  } finally {
    await c.close();
  }
  assert.deepEqual(c.stats(), { datagrams: 4, packets: 4 });
});
test("registration is inert and generic activity preserves full typed pose with selected-character filtering", async () => {
  const port = fakeDatagrams();
  let opens = 0;
  const definition = mvnDevice({
    ...options(port),
    metrics: ["activity"],
    openDatagrams: () => {
      opens++;
      return port;
    },
  });
  assert.equal(opens, 0);
  const d = createHealthApi({ d: definition }).device("d");
  await d.start({});
  port.push(editHeader(raw("02"), { characterId: 8 }));
  port.push(raw("12"));
  port.push(raw("02"));
  const r = await d.getActivity();
  assert.equal(r.status, "ok");
  assert.equal(r.data.activity.kind, "quaternion");
  assert.deepEqual(r.data.activity, vector("02").data);
  assert.equal(r.raw.source.targetUserId, source.targetUserId);
  assert.equal(definition.api.stats().ignored, 2);
  await d.disconnect();
  assert.equal(opens, 1);
});
test("common motion retains sensor-local versus segment-global frames and unknown native units", async () => {
  const p = fakeDatagrams(),
    d = createHealthApi({ d: mvnDevice(options(p)) }).device("d");
  await d.start({});
  for (const [type, getter, key, field, frame] of [
    [
      "21",
      "getAccelerometer",
      "accelerometer",
      "acceleration",
      "segment-global",
    ],
    ["22", "getGyroscope", "gyroscope", "angularVelocity", "segment-global"],
    ["23", "getAccelerometer", "accelerometer", "acceleration", "sensor-local"],
    ["23", "getGyroscope", "gyroscope", "angularVelocity", "sensor-local"],
    ["23", "getMagnetometer", "magnetometer", "magneticField", "sensor-local"],
  ]) {
    p.push(raw(type));
    const r = await d[getter]();
    assert.equal(r.status, "ok");
    const t = r.data[key].readings[0];
    assert.equal(t.frame, frame);
    assert.equal(t.unit, "native-unspecified");
    const expected =
      type === "23"
        ? vector(type).data.trackers[0]
        : vector(type).data.segments[0];
    assert.deepEqual(t.values, expected[field]);
  }
  await d.disconnect();
});
test("native metadata/scale and time-code events use the canonical getters and event batch shape", async () => {
  const p = fakeDatagrams(),
    d = createHealthApi({
      d: mvnDevice({ ...options(p), metrics: ["profile", "events"] }),
    }).device("d");
  await d.start({});
  p.push(raw("12"));
  assert.equal((await d.getProfile()).data.profile.kind, "metadata");
  p.push(raw("25"));
  const r = await d.getEvents();
  assert.equal(r.status, "ok");
  assert.equal(r.data.events.done, false);
  assert.equal(r.data.events.data.events[0].code.value, "12:34:56.789");
  assert.equal(r.data.events.data.events[0].clock.value, 123456);
  assert.equal(r.data.events.raw[0].packet.data.kind, "time-code");
  assert.deepEqual(d.capabilities().read.slice().sort(), ["events", "profile"]);
  await d.disconnect();
});
test("one canonical feed lease prevents EmotiBit and Xsens from borrowing each other's active transport", async () => {
  const p = fakeDatagrams(),
    a = await connectEmotiBit({ source, openDatagrams: () => p });
  await assert.rejects(connectMvn(options(p)), code("ownership"));
  assert.equal(p.closed, false);
  await a.close();
  assert.equal(p.closed, true);
});
test("native reads are exclusive and original bytes/native unknown characters remain accessible", async () => {
  const p = fakeDatagrams(),
    c = await connectMvn(options(p)),
    a = c.read();
  await assert.rejects(c.read(), code("busy"));
  p.push(editHeader(raw("Af"), { characterId: 9 }));
  const r = await a;
  assert.equal(r.packet.header.characterId, 9);
  assert.equal(r.packet.data.kind, "unknown");
  assert.equal(c.closed, false);
  await c.close();
});
test("invalid selectors and nonempty setup cannot claim or substitute a source", async () => {
  let opens = 0;
  const o = options(fakeDatagrams(), {
    openDatagrams: () => {
      opens++;
      return fakeDatagrams();
    },
  });
  for (const changes of [
    { profile: "guess" },
    { characterId: -1 },
    { characterId: 256 },
    { maxStringBytes: 0 },
  ])
    await assert.rejects(connectMvn({ ...o, ...changes }), code("input"));
  assert.equal(opens, 0);
  assert.throws(() => mvnDevice({ ...o, metrics: ["eeg"] }), code("input"));
  const d = createHealthApi({ d: mvnDevice(o) }).device("d");
  await assert.rejects(d.start({ openDatagrams: () => fakeDatagrams() }));
  assert.equal(opens, 0);
});
test("preabort,active cancellation and read deadline close owned transport without retry", async () => {
  let opens = 0;
  const aborted = new AbortController();
  aborted.abort();
  await assert.rejects(
    connectMvn(
      options(fakeDatagrams(), {
        signal: aborted.signal,
        openDatagrams: () => {
          opens++;
        },
      }),
    ),
    code("aborted"),
  );
  assert.equal(opens, 0);
  const a = new AbortController(),
    p = fakeDatagrams(),
    c = await connectMvn(options(p, { signal: a.signal })),
    r = c.read();
  a.abort();
  await assert.rejects(r, code("aborted"));
  assert.equal(p.closed, true);
  assert.equal((await c.close()).nativeAcquisitionStopped, false);
  const q = fakeDatagrams(),
    d = await connectMvn(options(q, { timeoutMs: 5 }));
  await assert.rejects(d.read(), code("deadline"));
  assert.equal(q.closes, 1);
});
test("late opening transport is closed after bounded setup timeout instead of being abandoned", async () => {
  const p = fakeDatagrams();
  let resolve;
  const started = connectMvn(
    options(p, {
      timeoutMs: 5,
      closeTimeoutMs: 5,
      openDatagrams: () => new Promise((r) => (resolve = r)),
    }),
  );
  await assert.rejects(started, code("deadline"));
  resolve(p);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(p.closed, true);
  assert.equal(p.closes, 1);
});
test("unacknowledged transport close is bounded and reports uncertainty without sender-stop claims", async () => {
  const p = fakeDatagrams();
  p.close = () => new Promise(() => {});
  const c = await connectMvn(options(p, { closeTimeoutMs: 5 }));
  assert.deepEqual(await c.close(), {
    forced: true,
    portClosed: false,
    nativeAcquisitionStopped: false,
  });
  assert.equal(c.closed, true);
  await assert.rejects(c.read(), code("closed"));
});
test("malformed transport output fails closed and sanitized error text omits raw payloads", async () => {
  for (const changes of [
    { receivedTimeMs: NaN },
    { peer: { address: "peer", port: 0 } },
    { bytes: new Uint8Array(new SharedArrayBuffer(100)) },
  ]) {
    const p = fakeDatagrams(),
      c = await connectMvn(options(p));
    p.push(raw("02"), changes);
    await assert.rejects(c.read(), code("format"));
    assert.equal(p.closed, true);
  }
  const oversized = fakeDatagrams(),
    limited = await connectMvn(options(oversized, { maxDatagramBytes: 32 }));
  oversized.push(raw("02"));
  await assert.rejects(limited.read(), code("capacity"));
  assert.equal(oversized.closed, true);
  assert.equal(new MvnError("format").message, "MVN format");
});
