import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHealthApi } from "../dist/api/index.js";
import {
  realSenseSelections,
  validateRealSenseBatch,
  validateRealSenseDescriptor,
  realSenseSourceDevice,
} from "../dist/local/realsense.js";
import {
  source,
  streams,
  descriptor,
  frame,
  batch,
} from "./fixtures/realsense.mjs";
const code = (c) => (e) => e.code === c;
test("pinned binding source facts prove callback APIs,strided native pointer export and notification-property workaround", () => {
  const f = JSON.parse(
    readFileSync(
      new URL("./fixtures/realsense-sdk-surface.json", import.meta.url),
    ),
  );
  assert.equal(Object.keys(f.sourceHashes).length, 14);
  const audit = JSON.parse(
    readFileSync(new URL("../evidence/audits/realsense-audit.json", import.meta.url)),
  );
  assert.equal(audit.pythonDistributions.files.length, 13);
  assert.equal(
    audit.runtimePolicy.unsupportedRuntimeRejectedBeforeContext,
    true,
  );
  assert.equal(audit.runtimePolicy.macosWheelInThisRelease, false);
  assert.ok(
    audit.pythonDistributions.files.every((x) =>
      /^[0-9a-f]{64}$/.test(x.sha256),
    ),
  );

  for (const fact of Object.values(f.recordPlayback)) assert.equal(fact, true);
  for (const name of [
    "get_option",
    "get_option_range",
    "set_option",
    "get_supported_options",
  ])
    assert.ok(
      f.methodNamesByFile["wrappers/python/pyrs_options.cpp"].includes(name),
    );
  assert.equal(f.bufferExport.usesFrameDataPointer, true);
  assert.equal(f.bufferExport.exportsRowStride, true);
  assert.equal(f.notificationBinding.methodIncorrectlyBoundToSeverity, true);
  assert.equal(f.notificationBinding.propertyBoundToSerializedData, true);
  for (const name of [
    "open",
    "close",
    "start",
    "stop",
    "set_notifications_callback",
  ])
    assert.ok(
      f.methodNamesByFile["wrappers/python/pyrs_sensor.cpp"].includes(name),
    );
  for (const name of [
    "get_data",
    "get_data_size",
    "get_timestamp",
    "get_motion_data",
  ])
    assert.ok(
      f.methodNamesByFile["wrappers/python/pyrs_frame.cpp"].includes(name),
    );
});
test("source-clock,native negative metadata,int64,padded bytes and borrowed buffer identity are unchanged", () => {
  const b = batch();
  const out = validateRealSenseBatch(b, source, streams);
  assert.equal(out.records[0].bytes, b.records[0].bytes);
  assert.equal(out.records[0].frameNumber, 9223372036854775809n);
  assert.ok(Object.is(out.records[0].timestamp, -0));
  assert.equal(out.records[0].metadata[0].value, -1);
  assert.equal(out.records[0].stride, 6);
});
test("exact selections reject wildcards,duplicate logical streams,extra keys,sparse arrays and getter fields", () => {
  let called = false;
  const accessor = { ...streams[0] };
  Object.defineProperty(accessor, "fps", {
    get() {
      called = true;
      return 30;
    },
    enumerable: true,
  });
  for (const s of [
    [],
    [streams[0], streams[0]],
    [{ ...streams[0], format: "y8" }],
    [{ ...streams[0], width: undefined }],
    [{ ...streams[0], unknown: 1 }],
    Array(1),
    [accessor],
  ])
    assert.throws(() => realSenseSelections(s));
  assert.equal(called, false);
});
test("ownership,strict row geometry,frame type,byte backing budget and metadata presence cannot be repaired silently", () => {
  for (const mutate of [
    (b) => {
      b.source.targetUserId = "other";
    },
    (b) => {
      b.records[0].stride = 5;
    },
    (b) => {
      b.records[0].kind = "motion";
    },
    (b) => {
      b.records[0].depthUnits = 0;
    },
    (b) => {
      b.records[0].metadata[0].supported = false;
    },
    (b) => {
      b.records[0].bytes = new Uint8Array(3);
    },
    (b) => {
      b.records.push(frame());
    },
  ]) {
    const b = batch();
    mutate(b);
    assert.throws(() => validateRealSenseBatch(b, source, streams));
  }
  const b = batch();
  b.records[0].bytes = new Uint8Array(new ArrayBuffer(65536), 0, 12);
  assert.throws(
    () => validateRealSenseBatch(b, source, streams, 4096),
    code("capacity"),
  );
  let called = false;
  Object.defineProperty(b.records[0].bytes, "buffer", {
    get() {
      called = true;
      return new ArrayBuffer(12);
    },
  });
  assert.throws(() => validateRealSenseBatch(b, source, streams));
  assert.equal(called, false);
});
test("initial descriptor preserves unsupported calibration as null and checks exact source selection/extrinsic matrix shape", () => {
  const d = validateRealSenseDescriptor(descriptor(), "FIX", streams);
  assert.equal(d.acquisition, "injected");
  for (const provenance of [null, "unknown"])
    assert.throws(
      () =>
        validateRealSenseDescriptor(
          { ...descriptor(), acquisition: provenance },
          "FIX",
          streams,
        ),
      code("format"),
    );
  const absent = descriptor();
  delete absent.acquisition;
  assert.throws(
    () => validateRealSenseDescriptor(absent, "FIX", streams),
    code("format"),
  );
  assert.equal(d.profiles[0].videoIntrinsics, null);
  assert.equal(d.extrinsics[0].value, null);
  assert.throws(
    () => validateRealSenseDescriptor(descriptor(), "OTHER", streams),
    code("ownership"),
  );
  const bad = descriptor();
  bad.extrinsics.pop();
  assert.throws(
    () => validateRealSenseDescriptor(bad, "FIX", streams),
    code("format"),
  );
});
test("common raw retains nonmatching records,profiles never drain sensor data,and replay faults close the owned connection", async () => {
  let reads = 0,
    closed = false;
  const c = {
    source,
    closed: false,
    metadata: descriptor,
    read: async () => {
      reads++;
      return batch();
    },
    close() {
      closed = true;
      return { clean: true };
    },
  };
  const d = createHealthApi({
    camera: realSenseSourceDevice({
      source,
      serial: "FIX",
      streams,
      connect: () => c,
    }),
  }).device("camera");
  await d.start({});
  assert.equal(reads, 0);
  assert.equal((await d.getProfile()).status, "ok");
  assert.equal(reads, 0);
  assert.equal((await d.getImaging()).status, "ok");
  assert.notEqual((await d.getImaging()).status, "ok");
  assert.equal(closed, true);
});
