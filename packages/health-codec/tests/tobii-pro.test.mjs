import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import {
  tobiiProSourceDevice,
  snapshotTobiiProBatch,
  snapshotTobiiProValue,
  validateTobiiProMetadata,
  TobiiProError,
} from "../dist/local/tobii-pro.js";
import { tobiiProSubscriptions } from "../dist/local/tobii-pro.js";
import { readFileSync } from "node:fs";
import { source, gaze, metadata, batch } from "./fixtures/tobii-pro.mjs";
const error = (code) => (e) => e.code === code;
test("SDK2.1 subscription names match the independent pinned wheel surface and wrong-role names reject", () => {
  const facts = JSON.parse(
    readFileSync(
      new URL("./fixtures/tobii-pro-sdk-surface.json", import.meta.url),
      "utf8",
    ),
  );
  assert.deepEqual(
    Object.values(tobiiProSubscriptions).flat().sort(),
    Object.values(facts.subscriptionConstants).sort(),
  );
  const r = batch();
  r.records[0].subscription = "eyetracker_eye_images";
  assert.throws(
    () => snapshotTobiiProBatch(r, "gaze", source),
    error("format"),
  );
});
test("snapshots reject sparse/accessor/extra-key arrays without executing getters or accepting incomplete coordinates", () => {
  const sparse = Array(2);
  let called = false;
  const accessor = [1, 2];
  Object.defineProperty(accessor, "0", {
    get() {
      called = true;
      return 1;
    },
    enumerable: true,
  });
  const extra = [1, 2];
  extra.note = "lost";
  for (const value of [sparse, accessor, extra])
    assert.throws(() => snapshotTobiiProValue(value), error("format"));
  assert.equal(called, false);
  const r = batch();
  r.records[0].data.left_gaze_point_on_display_area = Array(2);
  assert.throws(
    () => snapshotTobiiProBatch(r, "gaze", source),
    error("format"),
  );
});
test("public byte/record budgets and reported queue limits cannot silently become unbounded", () => {
  assert.throws(() => snapshotTobiiProValue({}, Infinity), error("input"));
  assert.throws(
    () => snapshotTobiiProBatch(batch(), "gaze", source, 65),
    error("input"),
  );
  assert.throws(
    () =>
      validateTobiiProMetadata(
        { ...metadata(), maxBufferedRecords: 8193 },
        "FIX",
        "tet-tcp://fixture",
        ["gaze"],
      ),
    error("format"),
  );
});
test("gaze snapshots preserve both eyes,raw fields,NaN,negative zero,out-of-display coordinates and exact signed64 clocks", () => {
  const native = batch(),
    r = snapshotTobiiProBatch(native, "gaze", source);
  native.records[0].data.left_gaze_point_on_display_area[0] = 123;
  assert(Object.is(r.records[0].data.left_gaze_point_on_display_area[0], -0));
  assert(Number.isNaN(r.records[0].data.right_pupil_diameter));
  assert.equal(r.records[0].data.device_time_stamp, 9223372036854775807n);
  assert.equal(r.records[0].data.right_gaze_point_on_display_area[1], Infinity);
  assert.equal(r.clock.epoch, null);
  assert.equal(r.clock.unit, "us");
  assert.deepEqual(r.records[0].data.unknown_native_field.untouched, [
    1,
    "raw",
  ]);
});
test("shape validation rejects truncated coordinates,missing fields,invalid validity and unsafe clocks without silent repair", () => {
  for (const change of [
    (d) => {
      d.left_gaze_point_on_display_area = [1];
    },
    (d) => {
      delete d.right_pupil_diameter;
    },
    (d) => {
      d.left_pupil_validity = 2;
    },
    (d) => {
      d.device_time_stamp = 2 ** 63;
    },
    (d) => {
      d.system_time_stamp = 1.5;
    },
  ]) {
    const d = gaze();
    change(d);
    assert.throws(
      () => snapshotTobiiProBatch(batch(d), "gaze", source),
      error("format"),
    );
  }
});
test("every auxiliary dictionary retains native units,unknowns,original bytes and timestamp absence", () => {
  const examples = {
    eyeOpenness: {
      device_time_stamp: 1,
      system_time_stamp: 2,
      left_eye_openness_value: 3,
      right_eye_openness_value: NaN,
      left_eye_validity: 1,
      right_eye_validity: 0,
    },
    externalSignal: {
      device_time_stamp: 1,
      system_time_stamp: 2,
      value: 255,
      change_type: "native-change",
    },
    timeSynchronization: {
      device_time_stamp: 2,
      system_request_time_stamp: 1,
      system_response_time_stamp: 3,
    },
    userPosition: {
      left_user_position: [0.1, 0.2, 0.3],
      right_user_position: [0.4, 0.5, 0.6],
      left_user_position_validity: true,
      right_user_position_validity: false,
    },
    eyeImages: {
      device_time_stamp: 1,
      system_time_stamp: 2,
      camera_id: 0,
      top: 1,
      left: 2,
      region_id: 3,
      image_type: "eye_image_type_cropped",
      image_data: Uint8Array.of(71, 73, 70),
    },
    notifications: { system_time_stamp: 2, warnings: "raw" },
    streamErrors: {
      system_time_stamp: 2,
      source: "raw-source",
      error: "raw-error",
      message: "raw-message",
    },
  };
  for (const [stream, data] of Object.entries(examples)) {
    const r = snapshotTobiiProBatch(batch(data, stream), stream, source);
    assert.equal(r.records[0].stream, stream);
    assert.deepEqual(r.records[0].data, snapshotTobiiProValue(data));
    if (stream === "userPosition")
      assert.equal(r.records[0].data.system_time_stamp, undefined);
  }
});
test("lossless snapshots bound raw bytes,nodes,depth and cycles;reject classes/accessors/shared buffers", () => {
  assert.throws(
    () => snapshotTobiiProValue(new Uint8Array(100), 20),
    error("capacity"),
  );
  let deep = {};
  for (let i = 0; i < 18; i++) deep = { deep };
  assert.throws(() => snapshotTobiiProValue(deep), error("capacity"));
  const cyc = {};
  cyc.loop = cyc;
  assert.throws(() => snapshotTobiiProValue(cyc), error("format"));
  for (const value of [
    new Date(),
    {
      get x() {
        throw Error("must not execute");
      },
    },
    new Uint8Array(new SharedArrayBuffer(5)),
  ])
    assert.throws(() => snapshotTobiiProValue(value), error("format"));
});
test("exact metadata ownership and stream selection reject mismatched serial,address,package and queue contract", () => {
  assert.equal(
    validateTobiiProMetadata(metadata(), "FIX", "tet-tcp://fixture", ["gaze"])
      .model,
    "synthetic",
  );
  for (const more of [
    { serial_number: "OTHER" },
    { address: "tet-tcp://other" },
    { packageVersion: "1.0" },
    { streams: ["eyeImages"] },
    { queuePolicy: "drop-oldest" },
  ])
    assert.throws(() =>
      validateTobiiProMetadata(
        { ...metadata(), ...more },
        "FIX",
        "tet-tcp://fixture",
        ["gaze"],
      ),
    );
});
test("foreign owner,mixed streams,out-of-order sequences and oversize batches fail before projection", () => {
  for (const mutate of [
    (r) => (r.source = { ...source, targetUserId: "other" }),
    (r) => (r.stream = "eyeImages"),
    (r) => r.records.push({ ...r.records[0] }),
    (r) => (r.records[0].sequence = -1),
  ]) {
    const r = batch();
    mutate(r);
    assert.throws(
      () => snapshotTobiiProBatch(r, "gaze", source),
      error("format"),
    );
  }
  assert.throws(
    () =>
      snapshotTobiiProBatch(
        {
          ...batch(),
          records: Array.from({ length: 65 }, (_, sequence) => ({
            ...batch().records[0],
            sequence,
          })),
        },
        "gaze",
        source,
      ),
    error("format"),
  );
});
function device(streams = ["gaze"], more = {}) {
  let sequence = 0,
    closed = false;
  const native = {
    source,
    get closed() {
      return closed;
    },
    metadata: () => metadata(streams),
    read: async (stream) => batch(gaze(), stream, ++sequence),
    close: async () => {
      closed = true;
      return { forced: false, subscriptionsStopped: true };
    },
    ...more,
  };
  return {
    native,
    d: createHealthApi({
      eyes: tobiiProSourceDevice({
        source,
        serial: "FIX",
        address: "tet-tcp://fixture",
        streams,
        connect: () => native,
      }),
    }).device("eyes"),
  };
}
test("common gaze/pupil getters share fresh samples and preserve all raw peer-eye data;profile does not drain gaze", async () => {
  const { d, native } = device();
  await d.start({});
  const p = await d.getProfile();
  assert.equal(p.status, "ok");
  assert.equal(p.data.profile.serial_number, "FIX");
  const g = await d.getGaze(),
    u = await d.getPupil();
  assert.equal(g.data.gaze.records[0].sequence, 1);
  assert.equal(u.raw.records[0].sequence, 2);
  assert.equal(u.data.pupil.unit, "mm");
  assert(Number.isNaN(u.data.pupil.records[0].right));
  assert.equal(u.raw.records[0].data.left_gaze_point_on_display_area[1], 1.5);
  assert.equal(d.api.connection(), native);
  assert.equal(d.specific, undefined);
  assert.notEqual((await d.getHeartRate()).status, "ok");
  await d.disconnect();
  assert(native.closed);
});
test("registration pins streams/identity/source and remote setup cannot replace selection", async () => {
  const streams = ["gaze"],
    opts = {
      source,
      serial: "FIX",
      address: "tet-tcp://fixture",
      streams,
      connect: device().native,
    };
  const n = device().native;
  opts.connect = () => n;
  const definition = tobiiProSourceDevice(opts);
  streams.push("eyeImages");
  opts.serial = "OTHER";
  const d = createHealthApi({ eyes: definition }).device("eyes");
  await assert.rejects(d.start({ serial: "OTHER" }));
  await d.start({});
  assert.equal((await d.getGaze()).status, "ok");
  await d.disconnect();
});
test("native sequence replay faults common acquisition and acknowledges cleanup", async () => {
  const { d, native } = device(["gaze"], { read: async () => batch() });
  await d.start({});
  assert.equal((await d.getGaze()).status, "ok");
  assert.notEqual((await d.getGaze()).status, "ok");
  await d.disconnect();
  assert(native.closed);
});
test("overlapping native/common demand is rejected instead of hidden buffering", async () => {
  let release;
  const pending = new Promise((r) => {
    release = r;
  });
  const { d } = device(["gaze"], {
    read: async () => {
      await pending;
      return batch();
    },
  });
  await d.start({});
  const a = d.getGaze(),
    b = await d.getPupil();
  assert.notEqual(b.status, "ok");
  release();
  await a;
  await d.disconnect();
});
test("auxiliary common events drain selected queues fairly with native clock/source and no synthetic position timestamp", async () => {
  const samples = {
    userPosition: {
      left_user_position: [0, 0, 0],
      right_user_position: [1, 1, 1],
      left_user_position_validity: true,
      right_user_position_validity: false,
    },
    externalSignal: {
      device_time_stamp: 1,
      system_time_stamp: 2,
      value: 8,
      change_type: "raw",
    },
  };
  let seq = 0;
  const { d } = device(["userPosition", "externalSignal"], {
    read: async (s) => batch(samples[s], s, ++seq),
  });
  await d.start({});
  const a = await d.getEvents(),
    b = await d.getEvents();
  assert.equal(a.data.events.stream, "userPosition");
  assert.equal(a.data.events.records[0].data.system_time_stamp, undefined);
  assert.equal(b.data.events.stream, "externalSignal");
  assert.equal(b.data.events.records[0].data.value, 8);
  await d.disconnect();
});
test("foreign native connection source fails ownership validation before common readiness", async () => {
  const { d, native } = device(["gaze"], {
    source: { ...source, targetUserId: "other" },
  });
  await assert.rejects(d.start({}));
  assert(native.closed);
});
