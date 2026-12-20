import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  decodeNatNetDatagram as decode,
  connectNatNet,
  natNetDevice,
  NatNetError,
} from "../dist/local/optitrack.js";
import { connectEmotiBit } from "../dist/local/emotibit.js";
import { createHealthApi } from "../dist/api/index.js";
import { fakeDatagrams, source, options } from "./fixtures/optitrack.mjs";
const ref = JSON.parse(
    await readFile(
      new URL("./fixtures/optitrack-reference.json", import.meta.url),
      "utf8",
    ),
  ),
  opts = { profile: "natnet-4.2" },
  raw = (name) =>
    new Uint8Array(
      Buffer.from(ref.vectors.find((v) => v.name === name).bytes, "base64"),
    ),
  code = (c) => (e) => e instanceof NatNetError && e.code === c;
function sections(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let at = 8;
  const out = [];
  for (let i = 0; i < 8; i++) {
    const count = view.getInt32(at, true),
      size = view.getInt32(at + 4, true);
    out.push({ at, count, size, start: at + 8 });
    at += 8 + size;
  }
  return out;
}
test("independent Python struct vectors cover eight frame sections,seven model types,server/log/response/unknown packets", () => {
  for (const v of ref.vectors) {
    const p = decode(new Uint8Array(Buffer.from(v.bytes, "base64")), opts);
    assert.equal(p.data.kind, v.kind);
    assert.equal(p.payloadBytes, p.raw.length - 4);
  }
  assert.equal(ref.vectors.length, 18);
});
test("full native frame retains marker sets,other markers,bodies,skeletons,trained assets and analog batches", () => {
  const d = decode(raw("full-frame"), opts).data;
  assert.equal(d.markerSets[0].name, "Set🙂");
  assert.deepEqual(d.markerSets[0].positions, [
    [1, 2, 3],
    [4, 5, 6],
  ]);
  assert.deepEqual(d.otherMarkers, [[7, 8, 9]]);
  assert.equal(d.rigidBodies[0].id, 7);
  assert.equal(d.skeletons[0].rigidBodies[0].id, 0x00080001);
  assert.equal(d.assets[0].id, 9);
  assert.equal(d.assets[0].markers[0].id, 11);
  assert.deepEqual([...d.forcePlates[0].channels[0].samples], [501.25, 502.5]);
  assert.equal(d.forcePlates[0].channels[1].samples.length, 0);
  assert.deepEqual(
    d.devices[0].channels.map((c) => [...c.samples]),
    [[1.5, 2.5, 3.5], [4.5]],
  );
});
test("native signed IDs,parameters,quaternion xyzw and residuals remain unconverted", () => {
  const d = decode(raw("full-frame"), opts).data;
  assert.equal(d.frameNumber, -2147483648);
  assert.deepEqual(d.rigidBodies[0].orientation, [0.125, -0.25, 0.5, 0.75]);
  assert.equal(d.rigidBodies[0].params, -32767);
  assert.equal(d.rigidBodies[0].trackingValid, true);
  assert.ok(d.labeledMarkers[0].residual < 0.001);
  assert.equal(d.labeledMarkers[0].params, -32765);
});
test("timestamps preserve exact unsigned64 ticks,unsigned32 precision words and original double time", () => {
  const d = decode(raw("full-frame"), opts).data;
  assert.equal(d.timestamp, 12.125);
  assert.equal(d.cameraMidExposureTicks, 0xffffffffffffffffn);
  assert.equal(d.cameraDataReceivedTicks, 0x8000000000000001n);
  assert.equal(d.transmitTicks, 0x123456789abcdef0n);
  assert.equal(d.precisionSeconds, 0xffffffff);
  assert.equal(d.precisionFraction, 0x80000001);
  assert.equal(d.timecode, 0xfedcba98);
  assert.equal(d.timecodeSubframe, 0xffffffff);
});
test("all model descriptions preserve4.2 rotational offsets,UTF8 bytes,marker labels/calibration and unknown bodies", () => {
  const p = decode(raw("all-models"), opts),
    d = p.data.descriptions;
  assert.deepEqual(
    d.map((x) => x.kind),
    [
      "marker-set",
      "rigid-body",
      "skeleton",
      "force-plate",
      "device",
      "camera",
      "asset",
      "unknown",
    ],
  );
  assert.equal(d[1].body.name, "Body🙂");
  assert.deepEqual(d[1].body.orientationOffset, [0.125, -0.25, 0.5, 0.75]);
  assert.equal(d[1].body.markers[0].name, "Marker🙂");
  assert.equal(d[1].body.markers[1].requiredLabel, -1);
  assert.equal(d[3].calibration.length, 12);
  assert.equal(d[3].calibration[11][11], 143 / 16);
  assert.equal(d[3].channelDataType, 1);
  assert.deepEqual(d[4].channelNames, ["Ch1", "Ch2"]);
  assert.equal(d[6].markers[0].params, -32768);
  assert.equal(d[7].raw.at(-1), 255);
  assert.strictEqual(d[7].raw.buffer, p.raw.buffer);
});
test("server-info types packed clock/connection metadata,retains future bytes,and logs/responses preserve Unicode", () => {
  const s = decode(raw("server-info"), opts).data;
  assert.equal(s.application, "Motive-SYNTHETIC");
  assert.deepEqual(s.natNetVersion, [4, 2, 0, 0]);
  assert.equal(s.connection.highResClockFrequency, 0xffffffffffffffffn);
  assert.equal(s.connection.dataPort, 1511);
  assert.deepEqual(s.connection.multicastAddress, [239, 255, 42, 99]);
  assert.equal(s.connection.isMulticast, true);
  assert.equal(new TextDecoder().decode(s.extra), "opaque-future");
  assert.throws(
    () => decode(raw("server-info"), { ...opts, maxStringBytes: 2 }),
    code("capacity"),
  );
  const b = raw("server-info");
  b[278] = 2;
  assert.throws(() => decode(b, opts), code("format"));
  assert.equal(decode(raw("response-code"), opts).data.value, -42);
  assert.equal(decode(raw("response-text"), opts).data.text, "Accepted 🙂");
  assert.equal(decode(raw("message"), opts).data.text, "Synthetic log 🙂");
});
test("one owned Buffer snapshot isolates input mutations and parsed containers are deeply frozen", () => {
  const b = Buffer.from(raw("full-frame")),
    p = decode(b, opts);
  b.fill(0);
  assert.equal(p.raw[0], 7);
  assert.ok(Object.isFrozen(p.data.rigidBodies));
  assert.ok(Object.isFrozen(p.data.rigidBodies[0].orientation));
  assert.throws(() => (p.data.frameNumber = 0), TypeError);
});
test("nonfinite analog/body values,signed zero and original NaN payload bits survive with finite masks", () => {
  const b = raw("full-frame"),
    parts = sections(b),
    v = new DataView(b.buffer);
  v.setUint32(parts[7].start + 12, 0x7fc01234, true);
  v.setFloat32(parts[7].start + 16, -0, true);
  v.setFloat32(parts[7].start + 20, Infinity, true);
  v.setFloat32(parts[2].start + 4, NaN, true);
  const p = decode(b, opts),
    c = p.data.devices[0].channels[0];
  assert.ok(Number.isNaN(c.samples[0]));
  assert.ok(Object.is(c.samples[1], -0));
  assert.equal(c.samples[2], Infinity);
  assert.deepEqual([...c.finite], [0, 1, 0]);
  assert.equal(p.data.rigidBodies[0].finite, false);
  assert.equal(
    new DataView(p.raw.buffer).getUint32(parts[7].start + 12, true),
    0x7fc01234,
  );
});
test("every packet truncation and incorrect header/section/description length rejects before unsafe delivery", () => {
  for (const name of ["full-frame", "all-models", "server-info"]) {
    const b = raw(name);
    for (let n = 0; n < b.length; n++)
      assert.throws(() => decode(b.slice(0, n), opts), code("format"));
  }
  for (const index of [2, sections(raw("full-frame"))[0].at + 4]) {
    const b = raw("full-frame");
    b[index] ^= 1;
    assert.throws(() => decode(b, opts), code("format"));
  }
  const d = raw("all-models");
  new DataView(d.buffer).setInt32(12, 1, true);
  assert.throws(() => decode(d, opts), code("format"));
});
test("negative/huge counts,aggregate item/string/byte budgets and shared memory are bounded", () => {
  const b = raw("full-frame");
  new DataView(b.buffer).setInt32(8, -1, true);
  assert.throws(() => decode(b, opts), code("format"));
  assert.throws(
    () => decode(raw("full-frame"), { ...opts, maxItems: 2 }),
    code("capacity"),
  );
  assert.throws(
    () => decode(raw("all-models"), { ...opts, maxStringBytes: 2 }),
    code("capacity"),
  );
  assert.throws(
    () => decode(raw("full-frame"), { ...opts, maxDatagramBytes: 32 }),
    code("capacity"),
  );
  assert.throws(
    () => decode(new Uint8Array(new SharedArrayBuffer(100)), opts),
    code("input"),
  );
});
test("native version-change packet remains opaque and a connected source closes with explicit raw diagnostics", async () => {
  const b = raw("version-change"),
    packet = decode(b, opts);
  assert.equal(packet.data.kind, "bitstream-change");
  const p = fakeDatagrams(),
    c = await connectNatNet(options(p));
  p.push(b);
  await assert.rejects(c.read(), (e) => code("version")(e) && e.raw[0] === 7);
  assert.equal(p.closed, true);
});
test("normal receiver has no prefetch and native tools retain model/log/unknown packets in order", async () => {
  const p = fakeDatagrams(),
    c = await connectNatNet(options(p));
  for (const name of ["all-models", "message", "unknown"]) {
    p.push(raw(name));
    const r = await c.read();
    assert.equal(r.source.targetUserId, source.targetUserId);
    assert.equal(r.clock, "natnet-native-timestamp-no-utc");
    assert.equal(r.receivedDatagramIndex, c.stats().datagrams - 1);
  }
  assert.equal(c.stats().datagrams, 3);
  await c.close();
});
test("registration is inert and only explicit sensor/profile getters appear", async () => {
  const p = fakeDatagrams();
  let opens = 0;
  const definition = natNetDevice({
    ...options(p),
    openDatagrams: () => {
      opens++;
      return p;
    },
    channels: { emg: [{ kind: "device", id: 3, channel: 0 }] },
  });
  assert.equal(opens, 0);
  const d = createHealthApi({ d: definition }).device("d");
  await d.start({});
  assert.deepEqual(d.capabilities().read.slice().sort(), [
    "activity",
    "emg",
    "events",
  ]);
  p.push(raw("full-frame"));
  const r = await d.getEmg();
  assert.equal(r.status, "ok");
  assert.deepEqual([...r.data.emg.channels[0].samples], [1.5, 2.5, 3.5]);
  assert.equal(r.data.emg.channels[0].unit, "native-unspecified");
  await d.disconnect();
  assert.equal(opens, 1);
});
test("activity and canonical frame events retain all original source clocks and metadata", async () => {
  const p = fakeDatagrams(),
    d = createHealthApi({ d: natNetDevice(options(p)) }).device("d");
  await d.start({});
  p.push(raw("full-frame"));
  const a = await d.getActivity();
  assert.equal(a.status, "ok");
  assert.equal(a.data.activity.assets[0].rigidBodies[0].id, 10);
  p.push(raw("full-frame"));
  const e = await d.getEvents();
  assert.equal(e.status, "ok");
  assert.equal(e.data.events.data.events[0].clock.value, -2147483648);
  assert.equal(e.data.events.data.events[0].clock.unit, "frame");
  assert.equal(e.data.events.done, false);
  assert.equal(e.data.events.raw[0].packet.data.timestamp, 12.125);
  await d.disconnect();
});
test("profile getter is explicit and returns complete native model definitions without a cache or join", async () => {
  const p = fakeDatagrams(),
    d = createHealthApi({
      d: natNetDevice({ ...options(p), metrics: ["profile"] }),
    }).device("d");
  await d.start({});
  p.push(raw("all-models"));
  const r = await d.getProfile();
  assert.equal(r.status, "ok");
  assert.equal(r.data.profile.length, 8);
  assert.equal(r.raw.packet.data.kind, "model-definitions");
  await d.disconnect();
});
test("exact sensor ID/channel selectors preserve unequal and empty analog batches without remapping", async () => {
  const p = fakeDatagrams(),
    d = createHealthApi({
      d: natNetDevice({
        ...options(p),
        channels: {
          emg: [
            { kind: "device", id: 3, channel: 1 },
            { kind: "force-plate", id: 31, channel: 1 },
          ],
        },
      }),
    }).device("d");
  await d.start({});
  p.push(raw("full-frame"));
  const r = await d.getEmg();
  assert.equal(r.status, "ok");
  assert.deepEqual(
    r.data.emg.channels.map((c) => [...c.samples]),
    [[], [4.5]],
  );
  await d.disconnect();
});
test("binding snapshots,invalid selectors,profile and setup cannot retarget the host", async () => {
  const p = fakeDatagrams(),
    c = { kind: "device", id: 3, channel: 0 },
    definition = natNetDevice({ ...options(p), channels: { emg: [c] } });
  c.id = 99;
  const d = createHealthApi({ d: definition }).device("d");
  await d.start({});
  p.push(raw("full-frame"));
  assert.equal((await d.getEmg()).status, "ok");
  await d.disconnect();
  for (const change of [
    { kind: "guess", id: 3, channel: 0 },
    { kind: "device", id: 3, channel: -1 },
  ])
    assert.throws(
      () => natNetDevice({ ...options(p), channels: { emg: [change] } }),
      code("input"),
    );
  assert.throws(
    () => natNetDevice({ ...options(p), metrics: ["emg"] }),
    code("input"),
  );
  await assert.rejects(
    connectNatNet({ ...options(p), profile: "natnet-4.5" }),
    code("input"),
  );
  const x = createHealthApi({
    x: natNetDevice(options(fakeDatagrams())),
  }).device("x");
  await assert.rejects(x.start({ source: {} }));
});
test("shared physical-feed ownership cannot be stolen by another vendor adapter", async () => {
  const p = fakeDatagrams(),
    owner = await connectEmotiBit(options(p));
  await assert.rejects(connectNatNet(options(p)), code("ownership"));
  assert.equal(p.closed, false);
  await owner.close();
});
test("exclusive reads,preabort,active abort and deadlines close only their owned source", async () => {
  const a = new AbortController();
  a.abort();
  await assert.rejects(
    connectNatNet(options(fakeDatagrams(), { signal: a.signal })),
    code("aborted"),
  );
  const b = new AbortController(),
    p = fakeDatagrams(),
    c = await connectNatNet(options(p, { signal: b.signal })),
    r = c.read();
  await assert.rejects(c.read(), code("busy"));
  b.abort();
  await assert.rejects(r, code("aborted"));
  const q = fakeDatagrams(),
    t = await connectNatNet(options(q, { timeoutMs: 5 }));
  await assert.rejects(t.read(), code("deadline"));
  assert.equal(q.closes, 1);
});
test("unsettled cleanup is bounded and late opening transports are closed after timeout", async () => {
  const p = fakeDatagrams();
  p.close = () => new Promise(() => {});
  const c = await connectNatNet(options(p, { closeTimeoutMs: 5 }));
  assert.equal((await c.close()).forced, true);
  const q = fakeDatagrams();
  let resolve;
  const op = connectNatNet(
    options(q, {
      timeoutMs: 5,
      closeTimeoutMs: 5,
      openDatagrams: () => new Promise((r) => (resolve = r)),
    }),
  );
  await assert.rejects(op, code("deadline"));
  resolve(q);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(q.closed, true);
});
