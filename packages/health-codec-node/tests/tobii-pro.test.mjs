import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createTobiiPro, tobiiProDevice } from "../src/tobii-pro.mjs";
import { createHealthApi } from "health-codec/api";
import { pythonPath } from "./plux-test-runtime.mjs";
const source = {
  transport: "native",
  targetUserId: "owner",
  deviceId: "eyes",
  connectionId: "tobii-session",
};
const options = (mode = "normal", more = {}) => ({
  source,
  pythonExecutable: pythonPath,
  address: "tet-tcp://fixture/" + mode,
  serial: "FIX-" + mode,
  bridgePath: fileURLToPath(new URL("./tobii_pro_fixture.py", import.meta.url)),
  timeoutMs: 2000,
  closeTimeoutMs: 1000,
  ...more,
});
const code = (c) => (e) => e.code === c;
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
test("actual isolated Python/native callbacks preserve signed64,nonfinite,raw shapes and acknowledged unsubscription", async () => {
  const c = createTobiiPro(options());
  try {
    await c.ready;
    assert.equal(c.metadata().sdkVersion, "2.1.0.3");
    const r = await c.read("gaze"),
      d = r.records[0].data;
    assert.equal(d.device_time_stamp, 9223372036854775807n);
    assert(Object.is(d.left_gaze_point_on_display_area[0], -0));
    assert(Number.isNaN(d.right_pupil_diameter));
    assert.equal(d.right_gaze_point_on_display_area[1], Infinity);
    assert.equal(r.source.targetUserId, "owner");
    assert.equal(await c.read("gaze"), null);
  } finally {
    const r = await c.close();
    assert.equal(r.forced, false);
    assert.equal(r.subscriptionsStopped, true);
    assert.equal(r.processExited, true);
    assert.equal(c.stats().stderrBytes, 0);
  }
});
test("all requested callback families drain independently including original GIF bytes and timestamp-free position guide", async () => {
  const streams = [
    "gaze",
    "eyeOpenness",
    "externalSignal",
    "timeSynchronization",
    "userPosition",
    "eyeImages",
    "notifications",
    "streamErrors",
  ];
  const c = createTobiiPro(options("all", { streams }));
  try {
    await c.ready;
    for (const s of streams) {
      const r = await c.read(s);
      if (s === "streamErrors") {
        assert.equal(r, null);
        continue;
      }
      assert.equal(r.stream, s);
      if (s === "eyeImages")
        assert.deepEqual(
          r.records[0].data.image_data,
          Uint8Array.of(71, 73, 70, 56, 57, 97, 0, 255),
        );
      if (s === "userPosition")
        assert.equal(r.records[0].data.system_time_stamp, undefined);
      if (s === "notifications")
        assert.equal(r.records[0].data.warnings, "fixture-warning");
    }
  } finally {
    assert.equal((await c.close()).forced, false);
  }
});
test("wrong serial,unsupported requested capability,partial subscribe failure and callback overflow fail startup with cleanup", async () => {
  for (const mode of [
    "wrong-serial",
    "unsupported",
    "subscribe-fail",
    "overflow",
  ]) {
    const c = createTobiiPro(options(mode, { maxBufferedRecords: 2 }));
    try {
      await assert.rejects(c.ready);
      assert.equal(c.closed, true);
    } finally {
      assert.equal((await c.close()).processExited, true);
    }
  }
});
test("SDK stream errors,disconnects and SDK overflow fail acquisition with original native diagnostic retained after common teardown", async () => {
  for (const mode of ["fault", "disconnect", "sdk-overflow"]) {
    const c = createTobiiPro(options(mode));
    try {
      await c.ready;
      await assert.rejects(c.read("gaze"), code("device"));
      assert.equal(c.lastFailure.nativeRecord.data.system_time_stamp, 123);
      assert.equal(
        c.lastFailure.nativeRecord.subscription,
        mode === "fault"
          ? "eyetracker_stream_errors"
          : mode === "disconnect"
            ? "eyetracker_notification_connection_lost"
            : "eyetracker_notification_stream_buffer_overflow",
      );
    } finally {
      const r = await c.close();
      assert(r.failure.nativeRecord);
      assert.equal(r.subscriptionsStopped, true);
    }
  }
});
test("serial lease rejects a second helper and releases only when the first process exits", async () => {
  const c = createTobiiPro(options("lease"));
  await c.ready;
  assert.throws(() => createTobiiPro(options("lease")), code("ownership"));
  await c.close();
  const d = createTobiiPro(options("lease"));
  try {
    await d.ready;
  } finally {
    await d.close();
  }
});
test("abort and operation deadlines terminate only the helper;forced close remains visible", async () => {
  const controller = new AbortController(),
    c = createTobiiPro(
      options("read-hang", { signal: controller.signal, closeTimeoutMs: 20 }),
    );
  await c.ready;
  const pending = c.read("gaze");
  await delay(50);
  controller.abort();
  await assert.rejects(pending, code("aborted"));
  const r = await c.close();
  assert(r.forced);
  for (let i = 0; i < 20 && !c.stats().processExited; i++) await delay(10);
  assert(c.stats().processExited);
  const d = createTobiiPro(
    options("hang", { timeoutMs: 50, closeTimeoutMs: 20 }),
  );
  await assert.rejects(d.ready, code("deadline"));
  assert((await d.close()).forced);
});
test("idle request lease expires without prefetch,leaving no unused native acquisition process", async () => {
  const c = createTobiiPro(options("idle", { leaseMs: 1000 }));
  await c.ready;
  for (let i = 0; i < 30 && !c.closed; i++) await delay(100);
  assert(c.closed);
  assert(c.stats().processExited);
  await c.close();
});
test("unacknowledged native unsubscription is a forced result rather than a clean-close claim", async () => {
  const c = createTobiiPro(options("close-fail"));
  await c.ready;
  const r = await c.close();
  assert(r.forced);
  assert.equal(r.subscriptionsStopped, false);
  assert(r.processExited);
});
test("common handles use pinned source/serial/runtime and expose native metadata and close receipt", async () => {
  const opts = options("common"),
    definition = tobiiProDevice(opts);
  opts.serial = "OTHER";
  const d = createHealthApi({ eyes: definition }).device("eyes");
  await d.start({});
  assert.equal((await d.getProfile()).data.profile.serial_number, "FIX-common");
  const r = await d.getPupil();
  assert.equal(r.status, "ok");
  assert.equal(r.data.pupil.unit, "mm");
  assert(Number.isNaN(r.data.pupil.records[0].right));
  assert.equal(
    d.api.connection().metadata().address,
    "tet-tcp://fixture/common",
  );
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.subscriptionsStopped, true);
});
test("strict invalid options and pre-abort are inert;import does not load an SDK/runtime", () => {
  for (const more of [
    { streams: [] },
    { streams: ["gaze", "gaze"] },
    { streams: ["imu"] },
    { pythonExecutable: "relative" },
    { address: "http://elsewhere" },
    { serial: "" },
    { maxBufferedRecords: 0 },
    { maxBufferedBytes: 1 },
    { batchRecords: 65 },
    { unknown: true },
    { signal: undefined },
  ])
    assert.throws(
      () => createTobiiPro(options("invalid", more)),
      code("input"),
    );
  const ac = new AbortController();
  ac.abort();
  assert.throws(
    () => createTobiiPro(options("preabort", { signal: ac.signal })),
    code("aborted"),
  );
});
