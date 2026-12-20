import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import {
  webGazerConfig,
  snapshotWebGazerFrame,
  snapshotWebGazerCalibration,
  webGazerDevice,
  createWebGazer,
} from "../dist/local/webgazer.js";
import {
  source,
  options,
  native,
  features,
  fakeSdk,
} from "./fixtures/webgazer.mjs";
const code = (c) => (e) => e.code === c;
const { outputFiles } = await build({
  entryPoints: [
    fileURLToPath(
      new URL("../src/integrations/webgazer/engine.ts", import.meta.url),
    ),
  ],
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
const { webGazerEngine } = await import(
  "data:text/javascript;base64," +
    Buffer.from(outputFiles[0].text).toString("base64")
);
const profile = () => webGazerConfig(options()).profile;
test("inert registration and exact config retain ownership,copy constraints,and choose no runtime or camera implicitly", () => {
  const o = options();
  o.video = { width: { ideal: 640 }, advanced: [{ frameRate: 10 }] };
  const c = webGazerConfig(o);
  o.video.width.ideal = 1;
  assert.equal(c.profile.video.width.ideal, 640);
  assert.deepEqual(c.source, source);
  assert.equal(c.profile.persistence, false);
  assert.equal(c.profile.applyKalmanFilter, false);
  assert.equal(c.profile.observedSdkVersion, null);
  const d = webGazerDevice(options());
  assert.equal(typeof d.getGaze, "function");
  assert.equal(typeof d.getProfile, "function");
  assert.equal(d.getEeg, undefined);
  assert.equal(d.specific, undefined);
  assert.throws(() => createWebGazer(options()), code("unsupported"));
});
test("strict config rejects unknown/hidden/accessor/deep constraints,credentials,schemes and unsupported regressions before I/O", () => {
  for (const extra of [
    { other: true },
    { regression: "threadedRidge" },
    {
      runtime: {
        scriptUrl: "https://user:pass@host/script.js",
        solutionPath: "https://host/models",
      },
    },
    {
      runtime: {
        scriptUrl: "file:///tmp/a.js",
        solutionPath: "https://host/models",
      },
    },
    { timeoutMs: 0 },
    { closeTimeoutMs: 5001 },
    { maxResultBytes: 67108865 },
    { frameUrl: "https://host/frame", bootstrapUrl: "https://host/boot.js" },
    { source: { ...source, transport: "bluetooth" } },
  ])
    assert.throws(() => webGazerConfig({ ...options(), ...extra }));
  let touched = 0;
  const o = options();
  Object.defineProperty(o, "video", {
    enumerable: true,
    get() {
      touched++;
      return {};
    },
  });
  assert.throws(() => webGazerConfig(o), code("format"));
  assert.equal(touched, 0);
  const h = options();
  Object.defineProperty(h, "hidden", { value: true });
  assert.throws(() => webGazerConfig(h), code("format"));
  let deep = {};
  for (let i = 0; i < 10; i++) deep = { x: deep };
  assert.throws(
    () => webGazerConfig({ ...options(), video: deep }),
    code("capacity"),
  );
});
test("raw snapshots preserve native pixels,eye crops,all predictions,source milliseconds and unavailable observations", () => {
  const n = native(),
    s = snapshotWebGazerFrame(n);
  assert.deepEqual(s, n);
  assert.notEqual(
    s.prediction.eyeFeatures.left.patch.data,
    n.prediction.eyeFeatures.left.patch.data,
  );
  assert.equal(Object.is(s.prediction.x, -0), true);
  n.prediction.eyeFeatures.left.patch.data.fill(0);
  assert.equal(s.prediction.eyeFeatures.left.patch.data[1], 32);
  const owned = snapshotWebGazerFrame(s, 8388608, false);
  assert.equal(
    owned.prediction.eyeFeatures.left.patch.data,
    s.prediction.eyeFeatures.left.patch.data,
  );
  assert.equal(snapshotWebGazerFrame(native(false)).prediction, null);
  const nonfinite = native();
  nonfinite.prediction.x = NaN;
  nonfinite.prediction.all[0].y = Infinity;
  nonfinite.trackerPositions[0][2] = -Infinity;
  assert.ok(Number.isNaN(snapshotWebGazerFrame(nonfinite).prediction.x));
  assert.equal(
    snapshotWebGazerFrame(nonfinite).trackerPositions[0][2],
    -Infinity,
  );
});
test("malformed output,capacity,sparse arrays,typed shadows,shared buffers and owned-subview leaks fail without invoking getters", () => {
  const n = native();
  assert.throws(
    () => snapshotWebGazerFrame({ ...n, confidence: 1 }),
    code("format"),
  );
  assert.throws(() =>
    snapshotWebGazerFrame({ ...n, trackerPositions: new Array(2) }),
  );
  const too = native();
  too.trackerPositions = Array.from({ length: 100 }, () => [1, 2, 3]);
  assert.throws(() => snapshotWebGazerFrame(too, 1024), code("capacity"));
  const dim = native();
  dim.prediction.eyeFeatures.left.width = 3;
  assert.throws(() => snapshotWebGazerFrame(dim), code("format"));
  let called = 0;
  const getter = native();
  Object.defineProperty(
    getter.prediction.eyeFeatures.left.patch.data,
    "buffer",
    {
      get() {
        called++;
        return new ArrayBuffer(8);
      },
    },
  );
  assert.throws(() => snapshotWebGazerFrame(getter), code("format"));
  assert.equal(called, 0);
  const sub = native();
  sub.prediction.eyeFeatures.left.patch.data = new Uint8ClampedArray(
    new ArrayBuffer(16),
    4,
    8,
  );
  assert.throws(
    () => snapshotWebGazerFrame(sub, 8388608, false),
    code("format"),
  );
  assert.equal(
    snapshotWebGazerFrame(sub).prediction.eyeFeatures.left.patch.data
      .byteLength,
    8,
  );
  const shared = native();
  shared.prediction.eyeFeatures.left.patch.data = new Uint8ClampedArray(
    new SharedArrayBuffer(8),
  );
  assert.throws(() => snapshotWebGazerFrame(shared), code("format"));
});
test("native calibration log is bounded,typed click-only and copied before transfer;unknown training fields never silently disappear", () => {
  const row = { eyes: features(), screenPos: [320, 240], type: "click" },
    out = snapshotWebGazerCalibration([row]);
  assert.deepEqual(out, [row]);
  assert.notEqual(out[0].eyes.left.patch.data, row.eyes.left.patch.data);
  assert.throws(
    () => snapshotWebGazerCalibration(Array(51).fill(row)),
    code("capacity"),
  );
  assert.throws(
    () => snapshotWebGazerCalibration([{ ...row, type: "move" }]),
    code("format"),
  );
  assert.throws(
    () => snapshotWebGazerCalibration([{ ...row, confidence: 1 }]),
    code("format"),
  );
});
test("engine warms once,disables storage/automatic collection,then performs exactly one native cycle per explicit demand", async () => {
  const f = fakeSdk(),
    e = webGazerEngine(f.sdk, profile(), f.env);
  await e.start();
  assert.equal(f.calls.begin, 1);
  assert.equal(f.calls.resume, 0);
  assert.equal(f.sdk.params.saveDataAcrossSessions, false);
  assert.equal(f.sdk.params.camConstraints.audio, false);
  assert.equal(f.sdk.params.showFaceOverlay, false);
  const r = await e.read();
  assert.equal(r.prediction, null);
  assert.equal(f.calls.resume, 1);
  assert.equal(f.calls.rafCancel, 2);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(f.calls.resume, 1);
  const close = await e.close();
  assert.equal(close.cameraTracksStopped, true);
  assert.equal(close.runtimeEndCalled, true);
  assert.equal(f.calls.end, 1);
  await e.close();
  assert.equal(f.calls.end, 1);
  await assert.rejects(e.read(), code("closed"));
});
test("explicit calibration records while native SDK is active and retains native click counts;reset affects only owned memory", async () => {
  const f = fakeSdk(),
    e = webGazerEngine(f.sdk, profile(), f.env);
  await e.start();
  const r = await e.read({ x: 300, y: 200, eventType: "click" });
  assert.equal(r.calibration.clickRowsBefore, 0);
  assert.equal(r.calibration.clickRowsAfter, 1);
  assert.equal(r.calibration.recordRequested, true);
  assert.equal(f.calls.recordWhilePaused, 0);
  assert.equal((await e.calibration()).length, 1);
  await e.reset();
  assert.equal((await e.calibration()).length, 0);
  await e.close();
});
test("one engine reader owns inference and training log;close immediately stops tracks but acknowledges only settled inference", async () => {
  const f = fakeSdk(),
    e = webGazerEngine(f.sdk, profile(), f.env);
  await e.start();
  f.sdk.delay = true;
  const read = e.read();
  await Promise.resolve();
  await assert.rejects(e.read(), code("busy"));
  await assert.rejects(e.calibration(), code("busy"));
  let settled = false;
  const closing = e.close().then((x) => {
    settled = true;
    return x;
  });
  assert.equal(f.calls.stopTracks, 1);
  await Promise.resolve();
  assert.equal(settled, false);
  f.sdk.release();
  await assert.rejects(read, code("closed"));
  assert.equal((await closing).runtimeEndCalled, true);
});
test("unsupported output,duplicate SDK callbacks,and camera capacity fail through the same owned cleanup", async () => {
  for (const mode of ["shape", "duplicate", "pixels"]) {
    const f = fakeSdk(),
      e = webGazerEngine(f.sdk, profile(), f.env);
    await e.start();
    if (mode === "shape") f.sdk.setPrediction({ x: 1, y: 2, confidence: 0.9 });
    if (mode === "duplicate") f.sdk.duplicate = true;
    if (mode === "pixels") f.env.cameraPixels = () => 16777217;
    await assert.rejects(e.read());
    assert.equal((await e.close()).cameraTracksStopped, true);
    assert.equal(f.calls.end, 1);
  }
});
