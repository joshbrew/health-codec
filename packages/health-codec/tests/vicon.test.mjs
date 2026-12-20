import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  decodeViconOscDatagram as decode,
  connectViconOsc,
  viconOscDevice,
  ViconError,
  viconDeviceAddress,
} from "../dist/local/vicon.js";
import {
  decodeOscDatagram,
  oscNumbers,
  oscFloat32,
  OscError,
} from "../dist/local/osc.js";
import { connectEmotiBit, connectEmotiBitOsc } from "../dist/local/emotibit.js";
import { connectMvn } from "../dist/local/xsens.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  fakeDatagrams,
  source,
  options,
  message,
  bundle,
  frame,
} from "./fixtures/vicon.mjs";
const reference = JSON.parse(
    await readFile(
      new URL("./fixtures/vicon-reference.json", import.meta.url),
      "utf8",
    ),
  ),
  bytes = (v) => new Uint8Array(Buffer.from(v, "base64")),
  raw = () => bytes(reference.mixed),
  opts = { profile: "tracker-4.3-osc" },
  code = (c) => (e) => e instanceof ViconError && e.code === c;
const clean = (r) => {
  const { native, ...v } = r;
  if (v.subject === undefined) delete v.subject;
  if (v.samples) v.samples = [...v.samples];
  if (v.finite instanceof Uint8Array) v.finite = [...v.finite];
  return v;
};
test("independent Python struct vectors cover all six native address families and both explicit long widths", () => {
  for (const v of reference.vectors) {
    const p = decode(bytes(v.bytes), opts);
    assert.equal(p.frame.numberType, v.frame.numberType);
    assert.equal(
      p.frame.frameNumber,
      v.frame.numberType === "h"
        ? BigInt(v.frame.frameNumber)
        : v.frame.frameNumber,
    );
    assert.equal(p.frame.frameRate, v.frame.frameRate);
    assert.deepEqual(p.records.slice(1).map(clean), v.records);
    if (v.frame.timecode)
      assert.deepEqual(Object.values(p.frame.timecode), v.frame.timecode);
    else assert.equal(p.frame.timecode, undefined);
    assert.equal(p.completeness, "datagram-only");
    assert.equal(p.frame.native.bundleTimeTags[0], 0xffffffffffffffffn);
  }
});
test("generic OSC numeric tags preserve signed32,signed64,double,float and exact UInt64 bundle time tags", () => {
  const d = decodeOscDatagram(
      bundle(
        [
          message("/test", "ihdf", [
            -2147483648,
            -9223372036854775808n,
            Math.PI,
            -0,
          ]),
        ],
        0xffffffffffffffffn,
      ),
    ),
    n = oscNumbers(d.messages[0]);
  assert.equal(n[0], -2147483648);
  assert.equal(n[1], -9223372036854775808n);
  assert.equal(n[2], Math.PI);
  assert.ok(Object.is(n[3], -0));
  assert.equal(d.messages[0].bundleTimeTags[0], 0xffffffffffffffffn);
  assert.equal(d.packetCount, 2);
});
test("one owned Buffer snapshot retains native source bytes and immutable parsed containers", () => {
  const a = Buffer.from(raw()),
    p = decode(a, opts);
  a.fill(0);
  assert.equal(p.records[1].kind, "segment");
  assert.equal(p.raw[0], 35);
  assert.ok(Object.isFrozen(p.records));
  assert.ok(Object.isFrozen(p.records[1].rotation));
  assert.throws(() => (p.frame.frameNumber = 0), TypeError);
  assert.strictEqual(p.messages[1].raw.buffer, p.raw.buffer);
});
test("frame metadata keeps exact signed64,timecode flags and original scalar declarations without UTC", () => {
  const p = decode(raw(), opts);
  assert.equal(p.frame.frameNumber, 9223372036854775807n);
  assert.equal(p.frame.timecode.fieldFlag, 6);
  assert.equal(p.frame.timecode.standard, 7);
  assert.equal(p.frame.timecode.subframesPerFrame, 8);
  assert.equal(p.frame.native.typeTags, ",hfiiiiiiiii");
});
test("native matrices,subjects,arbitrary unlabeled IDs and camera centroids are never remapped", () => {
  const p = decode(raw(), opts),
    segment = p.records[1];
  assert.equal(segment.subject, "Subject1");
  assert.deepEqual(segment.rotation, [1, 0, 0, 0, 1, 0, 0, 0, 1]);
  assert.equal(segment.coordinateFrame, "native-global-unmodified");
  const u = decode(
    bytes(reference.vectors.find((v) => v.name === "unlabeled").bytes),
    opts,
  );
  assert.equal(u.records[1].index, "00017");
});
test("nonfinite samples,signed zero and original IEEE32 NaN payload bits remain visible", () => {
  const m = message("/vicon/device/EMG/Analog/Ch1", "ifff", [3, 0, 0, 0]),
    v = new DataView(m.buffer);
  v.setUint32(m.length - 12, 0x7fc01234);
  v.setFloat32(m.length - 8, -0);
  v.setFloat32(m.length - 4, Infinity);
  const p = decode(bundle([frame(), m]), opts),
    d = p.records[1];
  assert.ok(Number.isNaN(d.samples[0]));
  assert.ok(Object.is(d.samples[1], -0));
  assert.equal(d.samples[2], Infinity);
  assert.deepEqual([...d.finite], [0, 1, 0]);
  assert.equal(
    new DataView(
      d.native.argumentPayload.buffer,
      d.native.argumentPayload.byteOffset,
    ).getUint32(4),
    0x7fc01234,
  );
});
test("unknown addresses/tags and future path shapes stay opaque in wire order", () => {
  const p = decode(
    bundle([
      frame(),
      message("/vicon/seg/a/b/c", "i", [1]),
      message("/vicon/future", "d", [Math.PI]),
    ]),
    opts,
  );
  assert.deepEqual(
    p.records.map((r) => r.kind),
    ["frame", "unknown", "unknown"],
  );
  assert.equal(p.records[2].native.typeTags, ",d");
});
test("nested native timetags remain raw without scheduling or fragment reconstruction", () => {
  const p = decode(
    bundle(
      [frame(), bundle([message("/vicon/marker/m", "fff", [1, 2, 3])], 2n)],
      9n,
    ),
    opts,
  );
  assert.deepEqual(p.records[1].native.bundleTimeTags, [9n, 2n]);
  assert.equal(p.completeness, "datagram-only");
});
test("missing/duplicate frame and bare-message inputs reject without reusing an earlier frame", () => {
  for (const b of [
    bundle([]),
    bundle([message("/vicon/marker/m", "fff", [1, 2, 3])]),
    bundle([frame(), frame()]),
    frame(),
  ])
    assert.throws(() => decode(b, opts), code("format"));
});
test("known address arity,wire types and declared sample/centroid counts are exact", () => {
  for (const m of [
    message("/vicon/frame", "ff", [1, 240]),
    message("/vicon/frame", "ifi", [1, 240, 0]),
    message("/vicon/seg/a", "f", [1]),
    message("/vicon/marker/a", "iii", [1, 2, 3]),
    message("/vicon/device/d/o/c", "if", [2, 1]),
    message("/vicon/device/d/o/c", "i", [-1]),
    message("/vicon/2D/c", "iff", [1, 2, 3]),
  ]) {
    const b =
      m[0] === 0
        ? m
        : bundle(
            m === undefined
              ? []
              : [
                  ...(decodeOscDatagram(m).messages[0].address ===
                  "/vicon/frame"
                    ? []
                    : [frame()]),
                  m,
                ],
          );
    assert.throws(() => decode(b, opts), code("format"));
  }
});
test("truncations within messages,padding,wrong bundle sizes and non-ASCII strings fail visibly;complete prefixes remain datagram-only", () => {
  const b = raw(),
    boundaries = new Set(
      decode(b, opts).messages.map((m) => m.offset + m.raw.length),
    );
  for (let i = 0; i < b.length; i++) {
    if (boundaries.has(i))
      assert.equal(decode(b.slice(0, i), opts).completeness, "datagram-only");
    else
      assert.throws(
        () => decode(b.slice(0, i), opts),
        code(i === 0 ? "capacity" : "format"),
      );
  }
  const c = raw();
  new DataView(c.buffer).setInt32(16, -1);
  assert.throws(() => decode(c, opts), code("format"));
  const m = message("/vicon/frame", "if", [1, 240]);
  m[1] = 255;
  assert.throws(() => decode(bundle([m]), opts), code("format"));
});
test("byte,container/depth and numeric-value budgets are independent and bounded", () => {
  assert.throws(
    () => decode(raw(), { ...opts, maxDatagramBytes: 32 }),
    code("capacity"),
  );
  assert.throws(
    () => decode(raw(), { ...opts, maxPacketsPerDatagram: 1 }),
    code("capacity"),
  );
  assert.throws(
    () =>
      decode(bundle([frame(), bundle([bundle([])])]), {
        ...opts,
        maxBundleDepth: 1,
      }),
    code("capacity"),
  );
  const many = message("/vicon/device/d/o/c", "i" + "f".repeat(14), [
    14,
    ...Array(14).fill(1),
  ]);
  assert.throws(
    () => decode(bundle([frame(), many]), { ...opts, maxValuesPerMessage: 12 }),
    code("capacity"),
  );
  assert.throws(
    () => decode(new Uint8Array(new SharedArrayBuffer(64)), opts),
    code("capacity"),
  );
});
test("generic float-only helper retains the fast profile and rejects type/length confusion", () => {
  const m = decodeOscDatagram(message("/a", "fff", [1, -0, Infinity]))
      .messages[0],
    f = oscFloat32(m);
  assert.equal(f.samples[2], Infinity);
  assert.deepEqual([...f.finite], [1, 1, 0]);
  assert.throws(
    () => oscNumbers({ ...m, typeTags: ",s" }),
    (e) => e instanceof OscError && e.code === "format",
  );
  assert.throws(
    () => oscFloat32({ ...m, typeTags: ",f" }),
    (e) => e.code === "format",
  );
});
test("registration is inert and only configured channels appear in familiar getter capabilities", async () => {
  const p = fakeDatagrams();
  let opened = 0;
  const def = viconOscDevice({
    ...options(p),
    openDatagrams: () => {
      opened++;
      return p;
    },
    channels: { emg: [{ device: "EMG", output: "Analog", component: "Ch1" }] },
  });
  assert.equal(opened, 0);
  const d = createHealthApi({ d: def }).device("d");
  await d.start({});
  p.push(raw());
  const r = await d.getEmg();
  assert.equal(r.status, "ok");
  assert.deepEqual([...r.data.emg.channels[0].samples], [1.5, 2.5, 3.5]);
  assert.equal(r.data.emg.channels[0].unit, "native-unspecified");
  assert.deepEqual(d.capabilities().read.slice().sort(), [
    "activity",
    "emg",
    "events",
  ]);
  assert.equal(r.raw.packet.records.length, 5);
  await d.disconnect();
  assert.equal(opened, 1);
});
test("activity and events retain canonical data/raw,frame clocks and independent native channels", async () => {
  const p = fakeDatagrams(),
    d = createHealthApi({ d: viconOscDevice(options(p)) }).device("d");
  await d.start({});
  p.push(raw());
  const a = await d.getActivity();
  assert.equal(a.status, "ok");
  assert.deepEqual(
    a.data.activity.records.map((r) => r.kind),
    ["segment", "marker"],
  );
  p.push(raw());
  const e = await d.getEvents();
  assert.equal(e.status, "ok");
  assert.equal(e.data.events.done, false);
  assert.equal(e.data.events.data.events[0].clock.value, 9223372036854775807n);
  assert.equal(e.data.events.data.events[0].code.value, "9223372036854775807");
  assert.equal(e.raw.clock, "vicon-native-frame-no-utc");
  assert.equal(
    e.data.events.raw[0].packet.frame.frameNumber,
    9223372036854775807n,
  );
  await d.disconnect();
});
test("exact channel bindings preserve duplicates in received data and unequal native sample counts", async () => {
  const p = fakeDatagrams(),
    d = createHealthApi({
      d: viconOscDevice({
        ...options(p),
        channels: {
          emg: [{ device: "EMG", output: "Analog", component: "Ch1" }],
          pressure: [
            { device: "PressurePad", output: "Pressure", component: "P1" },
          ],
        },
      }),
    }).device("d");
  await d.start({});
  p.push(raw());
  const r = await d.getPressure();
  assert.equal(r.status, "ok");
  assert.equal(r.data.pressure.channels.length, 1);
  assert.deepEqual([...r.data.pressure.channels[0].samples], [500.25, 501.75]);
  p.push(
    bundle([
      frame(),
      message("/vicon/device/EMG/Analog/Ch1", "if", [1, 1]),
      message("/vicon/device/EMG/Analog/Ch1", "iff", [2, 2, 3]),
    ]),
  );
  const e = await d.getEmg();
  assert.deepEqual(
    e.data.emg.channels.map((x) => [...x.samples]),
    [[1], [2, 3]],
  );
  await d.disconnect();
});
test("host bindings are snapshotted,validated and never matched as address patterns", async () => {
  const p = fakeDatagrams(),
    channel = { device: "EMG", output: "Analog", component: "Ch1" },
    d = createHealthApi({
      d: viconOscDevice({ ...options(p), channels: { emg: [channel] } }),
    }).device("d");
  channel.component = "other";
  await d.start({});
  p.push(raw());
  assert.equal((await d.getEmg()).status, "ok");
  await d.disconnect();
  for (const c of [
    null,
    { device: "a/b", output: "o", component: "c" },
    { device: "", output: "o", component: "c" },
  ])
    assert.throws(() => viconDeviceAddress(c), code("input"));
  assert.equal(
    viconDeviceAddress({ device: "*", output: "o", component: "c" }),
    "/vicon/device/*/o/c",
  );
  assert.throws(
    () =>
      viconOscDevice({ ...options(p), channels: { emg: [channel, channel] } }),
    code("input"),
  );
});
test("EmotiBit,its OSC route,MVN and Vicon share one physical-feed lease", async () => {
  for (const create of [
    (p) => connectEmotiBit(options(p)),
    (p) => connectEmotiBitOsc(options(p)),
    (p) =>
      connectMvn({ ...options(p), profile: "mvn2019-cpp68", characterId: 0 }),
  ]) {
    const p = fakeDatagrams(),
      owner = await create(p);
    await assert.rejects(connectViconOsc(options(p)), code("ownership"));
    assert.equal(p.closed, false);
    await owner.close();
  }
});
test("exclusive reads,abort and whole-read deadlines close once without implicit retry", async () => {
  const p = fakeDatagrams(),
    abort = new AbortController(),
    c = await connectViconOsc(options(p, { signal: abort.signal })),
    reading = c.read();
  await assert.rejects(c.read(), code("busy"));
  abort.abort();
  await assert.rejects(reading, code("aborted"));
  assert.equal(p.closes, 1);
  const q = fakeDatagrams(),
    timed = await connectViconOsc(options(q, { timeoutMs: 5 }));
  await assert.rejects(timed.read(), code("deadline"));
  assert.equal(q.closes, 1);
});
test("invalid setup/profile/bindings cannot claim a transport or retarget the host", async () => {
  let opens = 0;
  const o = options(fakeDatagrams(), {
    openDatagrams: () => {
      opens++;
      return fakeDatagrams();
    },
  });
  await assert.rejects(
    connectViconOsc({ ...o, profile: "guess" }),
    code("input"),
  );
  assert.throws(
    () => viconOscDevice({ ...o, metrics: ["emg"] }),
    code("input"),
  );
  assert.throws(
    () =>
      viconOscDevice({
        ...o,
        channels: { sleep: [{ device: "x", output: "y", component: "z" }] },
      }),
    code("input"),
  );
  const d = createHealthApi({ d: viconOscDevice(o) }).device("d");
  await assert.rejects(d.start({ channels: {} }));
  assert.equal(opens, 0);
});
test("forced close is bounded and late-opened transports are closed after cancellation", async () => {
  const p = fakeDatagrams();
  p.close = () => new Promise(() => {});
  const c = await connectViconOsc(options(p, { closeTimeoutMs: 5 }));
  assert.equal((await c.close()).forced, true);
  const q = fakeDatagrams();
  let resolve;
  const opening = connectViconOsc(
    options(q, {
      timeoutMs: 5,
      closeTimeoutMs: 5,
      openDatagrams: () => new Promise((r) => (resolve = r)),
    }),
  );
  await assert.rejects(opening, code("deadline"));
  resolve(q);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(q.closed, true);
});
