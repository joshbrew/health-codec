import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  orbbecSelections,
  validateOrbbecDescriptor,
  validateOrbbecBatch,
  orbbecSourceDevice,
} from "../dist/local/orbbec.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  source,
  streams,
  descriptor,
  frame,
  batch,
} from "./fixtures/orbbec.mjs";
const code = (c) => (e) => e.code === c;
test("pinned Orbbec source facts distinguish wrapper/native versions,capsule pointer/NumPy copy and missing stride binding", () => {
  const facts = JSON.parse(
    readFileSync(
      new URL("./fixtures/orbbec-sdk-surface.json", import.meta.url),
    ),
  );
  assert.equal(facts.wrapperVersion, "2.1.3");
  assert.equal(facts.sdkVersion, "2.10.6");
  assert.equal(Object.keys(facts.sourceHashes).length, 23);
  assert.equal(facts.frameCapsuleExposed, true);
  assert.equal(facts.pixelGetterCopiesIntoNumpy, true);
  assert.equal(facts.videoStrideGetterBound, false);
  assert.equal(facts.sensorStartReleasesGil, false);
  assert.equal(facts.sensorStopReleasesGil, true);
  assert.equal(Object.keys(facts.nativeSourceHashes).length, 7);
  assert.equal(facts.controlsAndRecording.boolRangeUsesCur, true);
  assert.equal(facts.controlsAndRecording.recordHasPythonClose, false);
  assert.equal(facts.controlsAndRecording.nativeRecorderQueueFrames, 65535);
  assert.equal(facts.controlsAndRecording.nativeErrorRenameSuffix, "_error");
  assert.equal(facts.controlsAndRecording.playbackNativeNsToMs, 1000000);
  assert.equal(facts.controlsAndRecording.calibrationArraysAreNumpy, true);
  const legacy = JSON.parse(
    readFileSync(
      new URL("./fixtures/orbbec-v1-sdk-surface.json", import.meta.url),
    ),
  );
  assert.equal(legacy.sourceTag, "v1.3.4");
  assert.equal(legacy.expectedNativeSdkVersion, "1.10.16");
  assert.equal(Object.keys(legacy.sourceHashes).length, 19);
  assert.equal(legacy.setupDeclaredVersion, "1.3.1");
  assert.equal(legacy.runtimeWrapperVersion, null);
  assert.equal(legacy.facts.namedFrameCapsule, true);
  for (const name of [
    "wrapperVersionMarkerBound",
    "frameProfileGetterBound",
    "pixelTypeGetterBound",
    "strideGetterBound",
    "deviceAccessModeBound",
    "changeCallbackTokenBound",
    "boolRangeTypeRegistered",
    "distortionModelFieldBound",
    "profileExtrinsicsBound",
    "recordDeviceClassBound",
    "recorderPythonConstructorBound",
  ])
    assert.equal(legacy.facts[name], false, name);
  assert.equal(legacy.facts.openniViaSdkV1Documented, true);
  assert.equal(legacy.facts.irDataSourceGetterBound, true);
  const audit = JSON.parse(
    readFileSync(new URL("../evidence/audits/orbbec-audit.json", import.meta.url)),
  );
  assert.equal(audit.sdkV2AdvertisedModels.length, 27);
  assert.equal(audit.pythonDistribution.files.length, 28);
  assert.equal(audit.runtimePolicy.standardGilRequired, true);
  assert.equal(
    audit.runtimePolicy.macosWheelTagsWithinAdapterAbi["3.14"],
    "macosx_26_0_arm64",
  );
  assert.equal(
    audit.sdkV2AdvertisedModels.find((x) => x.model === "Pulsar SL450")
      .adapterAdmission,
    "outside fixed RGB-D/IMU grammar",
  );
  assert.equal(audit.resourcePolicy.fullHdExample.preservedFrameBytes, 4216320);
  assert.equal(audit.evidence.actualVendorSdkExecuted, false);
});
test("complete SDK buffers,native int64 clocks and unknown row stride are preserved without a common-layer byte copy", () => {
  const f = frame(),
    b = validateOrbbecBatch(batch(f), source, streams);
  assert.equal(b.records[0].bytes, f.bytes);
  assert.equal(b.records[0].strideBytes, null);
  assert.equal(b.records[0].frameIndex, 9223372036854775809n);
  assert.equal(b.records[0].globalTimestampUs, 0);
  const m = validateOrbbecDescriptor(descriptor(), "FIX", streams);
  assert.equal(m.profiles[0].video.intrinsic, null);
  assert.equal(m.extrinsics[0].value, null);
  assert.equal(m.acquisition, "injected");
});
test("strict fingerprints,source/raw buffer budgets,sparse/accessor inputs and fabricated layouts fail before projection", () => {
  assert.throws(
    () => orbbecSelections([streams[0], streams[0]]),
    code("input"),
  );
  assert.throws(
    () => orbbecSelections([{ ...streams[0], anything: true }]),
    code("format"),
  );
  for (const b of [
    batch({ ...frame(), strideBytes: 6 }),
    batch({ ...frame(), bytes: new Uint8Array(1) }),
    batch({ ...frame(), sequence: -1 }),
    batch({ ...frame(), rawMetadata: new Uint8Array(65537) }),
  ])
    assert.throws(() => validateOrbbecBatch(b, source, streams));
  assert.throws(
    () =>
      validateOrbbecBatch(
        batch(),
        { ...source, targetUserId: "other" },
        streams,
      ),
    code("ownership"),
  );
  const f = frame();
  f.bytes = new Uint8Array(new ArrayBuffer(65536), 0, 12);
  assert.throws(
    () => validateOrbbecBatch(batch(f), source, streams, 4096),
    code("capacity"),
  );
  let called = false;
  Object.defineProperty(f.bytes, "buffer", {
    get() {
      called = true;
      return new ArrayBuffer(12);
    },
  });
  assert.throws(() => validateOrbbecBatch(batch(f), source, streams));
  assert.equal(called, false);
});
test("common profile is nondestructive,raw retains original byte identity,and replay of an admitted host sequence closes the source", async () => {
  let closed = false;
  const c = {
    source,
    closed: false,
    metadata: descriptor,
    read: async () => batch(),
    close() {
      closed = true;
    },
  };
  const d = createHealthApi({
    camera: orbbecSourceDevice({
      source,
      serial: "FIX",
      streams,
      connect: () => c,
    }),
  }).device("camera");
  await d.start({});
  assert.equal((await d.getProfile()).data.profile.sdk, "v2");
  const r = await d.getImaging();
  assert.equal(r.data.imaging.records[0].bytes, r.raw.records[0].bytes);
  assert.notEqual((await d.getImaging()).status, "ok");
  assert.equal(closed, true);
  const event = {
    kind: "playback",
    sequence: 0,
    status: { id: 2, name: "PAUSED" },
  };
  assert.throws(() =>
    validateOrbbecBatch(batch({ ...event, timestamp: 1 }), source, streams),
  );
  const playback = createHealthApi({
    file: orbbecSourceDevice({
      source,
      serial: "FIX",
      streams,
      connect: () => ({
        ...c,
        metadata: () => ({ ...descriptor(), acquisition: "playback" }),
        read: async () => batch(event),
      }),
    }),
  }).device("file");
  await playback.start({});
  const events = await playback.getEvents();
  assert.equal(events.status, "ok");
  assert.equal(events.raw.records[0].status.name, "PAUSED");
  assert.equal(
    (await playback.getProfile()).data.profile.acquisition,
    "playback",
  );
  await playback.disconnect();
});
