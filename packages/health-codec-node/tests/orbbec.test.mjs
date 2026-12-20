import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import {
  createOrbbec,
  orbbecDevice,
  findOrbbecDevices,
  inspectOrbbec,
} from "health-codec-node/orbbec";
import { createHealthApi } from "health-codec/api";
import { pythonPath } from "./plux-test-runtime.mjs";
const runtime = {
  sdk: "v2",
  pythonExecutable: pythonPath,
  bridgePath: fileURLToPath(new URL("./orbbec_fixture.py", import.meta.url)),
  timeoutMs: 3000,
  closeTimeoutMs: 1000,
};
const source = {
  targetUserId: "owner",
  deviceId: "camera",
  connectionId: "orbbec",
  transport: "native",
};
export const streams = [
  {
    sensorIndex: 0,
    stream: "depth",
    format: "Y16",
    width: 2,
    height: 2,
    fps: 30,
  },
  {
    sensorIndex: 1,
    stream: "accel",
    format: "ACCEL",
    sampleRate: 1,
    fullScaleRange: 1,
  },
  {
    sensorIndex: 2,
    stream: "gyro",
    format: "GYRO",
    sampleRate: 1,
    fullScaleRange: 1,
  },
];
const options = (mode = "normal", extra = {}) => ({
  ...runtime,
  serial: "FIX-" + mode,
  source,
  streams,
  metadata: [0, 1],
  rawMetadata: true,
  ...extra,
});
const code = (c) => (e) => e.code === c;
test("native capsule snapshot avoids NumPy pixel getter and survives recycled buffer;all clocks,int64,raw metadata,calibration and native IMU data survive", async () => {
  const c = createOrbbec(options());
  try {
    await c.ready;
    const m = c.metadata();
    assert.equal(m.sdkVersion, "2.10.6");
    assert.equal(m.profiles[0].video.intrinsic.fx, 10);
    assert.equal(m.profiles[1].motion.gravity[2], 1);
    assert.equal(m.extrinsics[0].value.translationMm[2], 2);
    const b = await c.read();
    assert.equal(b.records.length, 4);
    assert.equal(b.records[0].kind, "state");
    assert.equal(b.records[0].message, "original\u0000state");
    const f = b.records[1];
    assert.equal(f.strideBytes, null);
    assert.equal(f.depthScaleMm, 0.1);
    assert.deepEqual(
      [...f.bytes],
      [0, 1, 2, 3, 250, 251, 4, 5, 6, 7, 252, 253],
    );
    assert.deepEqual([...f.rawMetadata], [255, 0, 1, 2]);
    assert.equal(f.frameIndex, 9223372036854775809n);
    assert.equal(f.deviceTimestampUs, 9223372036854775810n);
    assert.equal(f.globalTimestampUs, 0);
    assert.equal(f.metadata[0].value, -9223372036854775808n);
    assert.equal(f.metadata[1].value, null);
    const a = b.records[2];
    assert.ok(Object.is(a.xyz[0], -0));
    assert.ok(Number.isNaN(a.xyz[1]));
    assert.equal(a.unit, "sdk-native");
    assert.equal(a.temperatureCelsius, 26.5);
    assert.equal(await c.read(), null);
  } finally {
    const r = await c.close();
    assert.equal(r.forced, false);
    assert.equal(r.exitCode, 0);
    assert.equal(r.callbacksReleased, true);
    assert.equal(r.referencesReleased, true);
    assert.equal(c.stats().receiveBufferBytes, 0);
  }
});
test("finite discovery never opens device;inspection uses exclusive access and retains unsupported native profiles", async () => {
  const d = await findOrbbecDevices(runtime);
  assert.equal(d.devices.length, 1);
  assert.equal(d.close.processExited, true);
  const p = await inspectOrbbec({
    ...runtime,
    serial: "FIX-inspect",
    sensorIndex: 0,
    offset: 1,
    limit: 1,
  });
  assert.equal(p.total, 3);
  assert.equal(p.profiles[0].selection, null);
  assert.equal(p.profiles[0].nativeFormat.name, "10");
  assert.equal(p.close.forced, false);
  const unknown = await inspectOrbbec({
    ...runtime,
    serial: "FIX-inspect",
    sensorIndex: 0,
    offset: 2,
    limit: 1,
  });
  assert.equal(unknown.profiles[0].nativeFormat.id, -1);
  assert.equal(unknown.profiles[0].selection, null);
});
test("wrong capsule,short frame,metadata/frame/aggregate limits,missing device and unsupported exact profile fail closed", async () => {
  for (const [mode, extra, expected] of [
    ["wrong-capsule", {}, "format"],
    ["short", {}, "format"],
    ["metadata-large", {}, "capacity"],
    ["frame-limit", { maxFrameBytes: 1 }, "capacity"],
    ["overflow", { maxBufferedRecords: 1 }, "capacity"],
    ["missing", {}, "ownership"],
    ["wrong-opened", {}, "ownership"],
    ["unsupported", { streams: [{ ...streams[0], width: 3 }] }, "unsupported"],
  ]) {
    const c = createOrbbec(options(mode, extra));
    await assert.rejects(c.ready, code(expected));
    const r = await c.close();
    assert.equal(r.processExited, true);
    assert.equal(r.forced, false);
  }
});
test("partial sensor start and failed native stop retain explicit cleanup results", async () => {
  const a = createOrbbec(options("start-fail"));
  await assert.rejects(a.ready, code("device"));
  assert.equal((await a.close()).forced, false);
  const b = createOrbbec(options("stop-fail"));
  await b.ready;
  const r = await b.close();
  assert.equal(r.forced, true);
  assert.equal(r.sensorsStopped, false);
  assert.equal(r.processExited, true);
});
test("removal closes before stale records are returned;one pending request and serial lease do not permit competing consumers", async () => {
  const a = createOrbbec(options("removed"));
  await a.ready;
  await new Promise((r) => setTimeout(r, 300));
  await assert.rejects(a.read(), code("device"));
  await a.close();
  const b = createOrbbec(options("busy"));
  assert.throws(() => createOrbbec(options("busy")), code("ownership"));
  await b.ready;
  const first = b.read();
  await assert.rejects(b.read(), code("busy"));
  await first;
  assert.equal(b.closed, false);
  await b.close();
  const c = createOrbbec(options("busy"));
  await c.ready;
  await c.close();
});
test("common getter lexicon preserves mixed raw data,borrowed bytes and profile calibration without consuming data", async () => {
  const input = options("common");
  const registration = orbbecDevice(input);
  input.serial = "OTHER";
  const d = createHealthApi({ camera: registration }).device("camera");
  await d.start({});
  try {
    assert.equal(
      (await d.getProfile()).data.profile.device.serial,
      "FIX-common",
    );
    const r = await d.getImaging();
    assert.equal(r.status, "ok");
    assert.equal(r.data.imaging.records[0].bytes, r.raw.records[1].bytes);
    assert.equal(r.raw.records[2].stream, "accel");
    assert.equal(r.raw.source.targetUserId, "owner");
  } finally {
    await d.disconnect();
    assert.equal(d.api.lastCloseResult.forced, false);
  }
});
test("setup remains inert and rejects hidden/getter fields,wrong SDK family and duplicate sensor selections without executing getters", () => {
  let called = false;
  const input = options();
  Object.defineProperty(input, "serial", {
    get() {
      called = true;
      return "OTHER";
    },
    enumerable: true,
  });
  for (const v of [
    input,
    options("bad", { sdk: "v1" }),
    options("bad", { streams: [streams[0], streams[0]] }),
    options("bad", { maxBufferedBytes: Infinity }),
    options("bad", { pythonExecutable: "python" }),
    options("bad", { networkDevices: "yes" }),
  ])
    assert.throws(() => createOrbbec(v), code("input"));
  assert.equal(called, false);
  assert.ok(
    orbbecDevice(
      options("inert", { pythonExecutable: "C:/not-installed/python.exe" }),
    ),
  );
});
test("SDK startup deadline and idle lease settle and release owned helpers", async () => {
  const a = createOrbbec(
    options("hang", { timeoutMs: 300, closeTimeoutMs: 100 }),
  );
  await assert.rejects(a.ready, code("deadline"));
  assert.equal((await a.close()).forced, true);
  const b = createOrbbec(options("idle", { leaseMs: 1000 }));
  await b.ready;
  for (let i = 0; i < 100 && !b.closed; i++)
    await new Promise((r) => setTimeout(r, 20));
  assert.equal(b.closed, true);
  assert.equal((await b.close()).processExited, true);
});
