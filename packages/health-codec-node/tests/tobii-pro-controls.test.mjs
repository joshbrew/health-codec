import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  createTobiiPro,
  tobiiProDevice,
  findTobiiPro,
} from "health-codec-node/tobii-pro";
import { createHealthApi } from "health-codec/api";
import { pythonPath } from "./plux-test-runtime.mjs";
const runtime = {
  pythonExecutable: pythonPath,
  bridgePath: fileURLToPath(new URL("./tobii_pro_fixture.py", import.meta.url)),
  timeoutMs: 2500,
  closeTimeoutMs: 1000,
};
const options = (mode = "controls", more = {}) => ({
  ...runtime,
  source: {
    targetUserId: "owner",
    deviceId: "eyes",
    connectionId: "controls-session",
    transport: "native",
  },
  serial: "FIX-" + mode,
  address: "tet-tcp://fixture/" + mode,
  controls: ["configuration", "calibration", "licenses"],
  ...more,
});
const error = (c) => (e) => e.code === c;
const log = (mode) =>
  readFile(join(tmpdir(), "health-codec-tobii-FIX-" + mode + ".log"), "utf8");
const use = async (mode, fn, more = {}) => {
  const c = createTobiiPro(options(mode, more));
  try {
    await c.ready;
    await fn(c);
  } finally {
    await c.close();
  }
};
test("finite discovery keeps SDK order/duplicates and returns only after acknowledged helper exit without selecting or subscribing", async () => {
  const r = await findTobiiPro(runtime);
  assert.equal(r.complete, true);
  assert.deepEqual(
    r.devices.map((d) => d.serial_number),
    ["DISC-A", "DISC-B", "DISC-A"],
  );
  assert.equal(r.close.forced, false);
  assert.equal(r.close.processExited, true);
  assert.equal(r.close.calibrationLeft, true);
  await assert.rejects(
    findTobiiPro({ ...runtime, maxDevices: 1 }),
    error("capacity"),
  );
});
test("discovery rejects invalid options and pre-abort before helper startup", async () => {
  for (const more of [
    { maxDevices: 0 },
    { maxDevices: 257 },
    { pythonExecutable: "relative" },
    { serial: "not-a-selection" },
    { signal: null },
  ])
    await assert.rejects(findTobiiPro({ ...runtime, ...more }), error("input"));
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    findTobiiPro({ ...runtime, signal: controller.signal }),
    error("aborted"),
  );
});
test("read-only SDK tools expose complete frequencies,modes,display properties,calibration bytes and exact system clock", async () => {
  await use(
    "read-tools",
    async (c) => {
      assert.deepEqual(c.metadata().controlPolicy, []);
      assert.equal(await c.getSystemTimeStamp(), 9223372036854775807n);
      assert.deepEqual(await c.getAllGazeOutputFrequencies(), [120, 60, 120]);
      assert.equal(await c.getGazeOutputFrequency(), 120);
      assert.deepEqual(await c.getAllEyeTrackingModes(), [
        "native-default",
        "monocular-right",
      ]);
      assert.equal(await c.getEyeTrackingMode(), "native-default");
      const a = await c.getDisplayArea();
      assert.deepEqual(a.bottom_right, [4, 5, 6]);
      assert.equal(a.width, 500);
      assert.equal(a.height, 300);
      assert.deepEqual(
        await c.retrieveCalibrationData(),
        Uint8Array.of(
          0,
          255,
          99,
          97,
          108,
          105,
          98,
          114,
          97,
          116,
          105,
          111,
          110,
        ),
      );
      await assert.rejects(c.setDeviceName("denied"), error("unsupported"));
      assert.equal(c.closed, false);
    },
    { controls: [] },
  );
});
test("explicit configuration setters preserve host policy and cached SDK descriptors stay clearly separate from live settings", async () => {
  const d = createHealthApi({
    eyes: tobiiProDevice(
      options("configuration", { controls: ["configuration"] }),
    ),
  }).device("eyes");
  await d.start({});
  try {
    const c = d.api.connection();
    await c.setGazeOutputFrequency(60);
    assert.equal(await c.getGazeOutputFrequency(), 60);
    await c.setEyeTrackingMode("monocular-right");
    assert.equal(await c.getEyeTrackingMode(), "monocular-right");
    const area = {
      bottom_left: [10, 20, 30],
      top_left: [40, 50, 60],
      top_right: [70, 80, 90],
    };
    await c.setDisplayArea(area);
    assert.deepEqual((await c.getDisplayArea()).top_right, [70, 80, 90]);
    await c.setDeviceName("new-name");
    assert.equal((await d.getProfile()).data.profile.device_name, "");
    assert.equal(c.refreshMetadata, undefined);
    assert.equal((await d.getProfile()).data.profile.device_name, "");
    await assert.rejects(
      c.applyLicenses([Uint8Array.of(1)]),
      error("unsupported"),
    );
    assert.equal(c.closed, false);
  } finally {
    await d.disconnect();
    assert.equal(d.api.lastCloseResult.calibrationLeft, true);
  }
});
test("binary calibration import snapshots before await and crosses old64KiB pipe boundary unchanged", async () => {
  await use("blob", async (c) => {
    const data = Uint8Array.from({ length: 98304 }, (_, i) => i % 256),
      expected = data.slice();
    const pending = c.applyCalibrationData(data);
    data.fill(0);
    await pending;
    assert.deepEqual(await c.retrieveCalibrationData(), expected);
  });
  await use("empty-calibration", async (c) =>
    assert.equal(await c.retrieveCalibrationData(), null),
  );
});
test("license failures preserve complete public LicenseKey property tree and native reason without caching keys in metadata", async () => {
  await use("licenses", async (c) => {
    const keys = [Uint8Array.of(0, 255, 1), Uint8Array.of(2, 3, 4)];
    const r = await c.applyLicenses(keys);
    assert.equal(r.length, 1);
    assert.deepEqual(r[0].license_key.key_string, Uint8Array.of(2, 3, 4));
    assert.equal(r[0].validation_result, "license_expired");
    assert.equal(c.metadata().license_key, undefined);
    await c.clearAppliedLicenses();
  });
});
test("screen calibration keeps returned failure status,never retries,and preserves both-eye validity/nonfinite sample data", async () => {
  await use("screen", async (c) => {
    await c.calibration.enter("screen");
    assert.equal(
      await c.calibration.collect({ x: 0.1, y: 0.1 }),
      "calibration_status_failure",
    );
    assert.equal(
      await c.calibration.collect({ x: 0.5, y: 0.5 }),
      "calibration_status_success",
    );
    await c.calibration.discard({ x: 0.1, y: 0.1 });
    const r = await c.calibration.computeAndApply();
    assert.equal(r.status, "calibration_status_success");
    assert.equal(r.calibration_points.length, 1);
    assert.deepEqual(
      r.calibration_points[0].position_on_display_area,
      [0.5, 0.5],
    );
    const s = r.calibration_points[0].calibration_samples[0];
    assert(Object.is(s.left_eye.position_on_display_area[0], -0));
    assert(Number.isNaN(s.right_eye.position_on_display_area[0]));
    assert.equal(s.right_eye.position_on_display_area[1], Infinity);
    assert.equal(s.right_eye.validity, "validity_invalid_and_not_used");
    await c.calibration.leave();
  });
  const calls = (await log("screen")).trim().split(/\r?\n/);
  assert.equal(calls.filter((x) => x === "collect").length, 2);
  assert.equal(calls.filter((x) => x === "leave-calibration").length, 1);
});
test("monocular calibration requires explicit eye and retains partial-eye result status", async () => {
  await use("monocular", async (c) => {
    await c.calibration.enter("monocular");
    await assert.rejects(
      c.calibration.collect({ x: 0.5, y: 0.5 }),
      error("input"),
    );
    assert.equal(
      await c.calibration.collect({
        x: 0.5,
        y: 0.5,
        eye: "selected_eye_right",
      }),
      "calibration_status_success_right_eye",
    );
    assert.equal(
      (await c.calibration.computeAndApply()).status,
      "calibration_status_success_right_eye",
    );
    await c.calibration.discard({ x: 0.5, y: 0.5, eye: "selected_eye_right" });
    await c.calibration.leave();
  });
});
test("invalid calibration state and forbidden overlapping writes reject locally while acquisition remains usable", async () => {
  await use("state", async (c) => {
    await assert.rejects(
      c.calibration.collect({ x: 0.5, y: 0.5 }),
      error("input"),
    );
    await c.calibration.enter("screen");
    await assert.rejects(c.calibration.enter("screen"), error("busy"));
    await assert.rejects(c.setGazeOutputFrequency(60), error("busy"));
    await assert.rejects(
      c.applyCalibrationData(Uint8Array.of(1)),
      error("busy"),
    );
    await assert.rejects(
      c.calibration.collect({ x: 0.5, y: 0.5, eye: "selected_eye_both" }),
      error("input"),
    );
    assert.equal((await c.read("gaze")).stream, "gaze");
    await c.calibration.leave();
    await assert.rejects(c.calibration.leave(), error("input"));
  });
});
test("close leaves owned active calibration once before returning a clean native receipt", async () => {
  const c = createTobiiPro(options("active-close"));
  await c.ready;
  await c.calibration.enter("screen");
  const r = await c.close();
  assert.equal(r.calibrationWasActive, true);
  assert.equal(r.calibrationLeft, true);
  assert.equal(r.forced, false);
  assert.equal(r.subscriptionsStopped, true);
  assert.equal(
    (await log("active-close"))
      .split(/\r?\n/)
      .filter((x) => x === "leave-calibration").length,
    1,
  );
});
test("partial enter failure still attempts owned cleanup exactly once and never reports an acknowledged clean close", async () => {
  const c = createTobiiPro(options("enter-fail"));
  await c.ready;
  await assert.rejects(c.calibration.enter("screen"), error("device"));
  const r = await c.close();
  assert.equal(r.forced, true);
  const calls = await log("enter-fail");
  assert.equal(
    calls.split(/\r?\n/).filter((x) => x === "leave-calibration").length,
    1,
  );
});
test("failed explicit leave is not automatically repeated;cleanup uncertainty stays visible", async () => {
  const c = createTobiiPro(options("leave-fail"));
  await c.ready;
  await c.calibration.enter("screen");
  await assert.rejects(c.calibration.leave(), error("device"));
  const r = await c.close();
  assert.equal(r.forced, true);
  assert.equal(r.calibrationLeft, false);
  assert.equal(
    (await log("leave-fail"))
      .split(/\r?\n/)
      .filter((x) => x === "leave-calibration").length,
    1,
  );
});
test("oversized calibration result fails whole operation instead of truncating samples and still attempts cleanup", async () => {
  const c = createTobiiPro(options("huge-calibration"));
  await c.ready;
  await c.calibration.enter("screen");
  await c.calibration.collect({ x: 0.5, y: 0.5 });
  await assert.rejects(c.calibration.computeAndApply(), error("capacity"));
  await c.close();
  assert.equal(
    (await log("huge-calibration"))
      .split(/\r?\n/)
      .filter((x) => x === "leave-calibration").length,
    1,
  );
});
test("identity changes during a native control fail ownership rather than silently updating selection", async () => {
  const c = createTobiiPro(options("identity-change"));
  await c.ready;
  await assert.rejects(c.setDeviceName("changed"), error("ownership"));
  assert.equal(c.closed, true);
  await c.close();
});
test("invalid control bytes,geometry,frequency and policy reject before native changes and do not close the session", async () => {
  await use("invalid-controls", async (c) => {
    for (const f of [
      () => c.setGazeOutputFrequency(NaN),
      () => c.setEyeTrackingMode(""),
      () => c.setDeviceName("bad\0name"),
      () =>
        c.setDisplayArea({
          bottom_left: [0, 0],
          top_left: [1, 2, 3],
          top_right: [4, 5, 6],
        }),
      () => c.applyCalibrationData(new Uint8Array()),
      () => c.applyCalibrationData(new Uint8Array(new SharedArrayBuffer(4))),
      () => c.applyLicenses(Array.from({ length: 17 }, () => Uint8Array.of(1))),
      () => c.applyLicenses([new Uint8Array(1048576), Uint8Array.of(1)]),
    ])
      await assert.rejects(f(), error("input"));
    assert.equal(c.closed, false);
  });
  for (const controls of [
    ["unknown"],
    ["calibration", "calibration"],
    [undefined],
  ])
    assert.throws(
      () => createTobiiPro(options("bad-policy", { controls })),
      error("input"),
    );
});
test("capability gates prevent unsupported calibration entry without native enter attempts", async () => {
  const c = createTobiiPro(
    options("unsupported", { streams: ["notifications"] }),
  );
  await c.ready;
  await assert.rejects(c.calibration.enter("screen"), error("unsupported"));
  await c.close();
  assert.equal((await log("unsupported")).includes("enter-screen"), false);
});
test("control contention rejects new work without queueing,and abort reports forced cleanup for a blocked SDK call", async () => {
  const controller = new AbortController(),
    c = createTobiiPro(
      options("control-hang", {
        signal: controller.signal,
        closeTimeoutMs: 20,
      }),
    );
  await c.ready;
  const pending = c.setDeviceName("deliberate");
  const rejected = assert.rejects(pending, error("aborted"));
  await new Promise((r) => setTimeout(r, 40));
  await assert.rejects(c.getGazeOutputFrequency(), error("busy"));
  await assert.rejects(c.read("gaze"), error("busy"));
  controller.abort();
  await rejected;
  assert.equal((await c.close()).forced, true);
});
test("control grants are snapshotted before setup and malformed returned configuration is not accepted as success", async () => {
  const controls = ["configuration"];
  const c = createTobiiPro(options("grant-snapshot", { controls }));
  controls[0] = "licenses";
  await c.ready;
  try {
    await c.setGazeOutputFrequency(60);
    await assert.rejects(
      c.applyLicenses([Uint8Array.of(1)]),
      error("unsupported"),
    );
    assert.deepEqual(c.metadata().controlPolicy, ["configuration"]);
  } finally {
    await c.close();
  }
  const d = createTobiiPro(options("bad-control-result"));
  await d.ready;
  await assert.rejects(d.getGazeOutputFrequency(), error("format"));
  assert.equal(d.closed, true);
  await d.close();
});
