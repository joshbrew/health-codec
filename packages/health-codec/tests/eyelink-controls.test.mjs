import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  eyeLinkConfiguration,
  eyeLinkGrants,
  snapshotEyeLinkControl,
} from "../dist/local/eyelink.js";
test("finite config has exact stable commands and cannot accept extra/sparse/duplicate/injected fields", () => {
  assert.deepEqual(
    eyeLinkConfiguration({ pupilDiameter: false, calibrationType: "HV13" }),
    ["pupil_size_diameter = NO", "calibration_type = HV13"],
  );
  for (const v of [
    {},
    { sampleRate: 1000 },
    { screenPixelCoords: [0, 0, 0, 10] },
    { linkSampleData: ["GAZE", "GAZE"] },
    { linkEventFilter: ["MESSAGE\n"] },
    { linkEventData: Array(2) },
    { calibrationType: "HV7" },
  ])
    assert.throws(
      () => eyeLinkConfiguration(v),
      (e) => e.code === "input",
    );
  let called = false;
  const v = {};
  Object.defineProperty(v, "pupilDiameter", {
    enumerable: true,
    get() {
      called = true;
      return true;
    },
  });
  assert.throws(() => eyeLinkConfiguration(v));
  assert.equal(called, false);
});
test("grants are canonical bounded immutable selections without hidden properties or aliases", () => {
  const r = eyeLinkGrants(["files", "calibration"]);
  assert.ok(Object.isFrozen(r));
  for (const v of [["files", "files"], ["all"], Array(1)])
    assert.throws(
      () => eyeLinkGrants(v),
      (e) => e.code === "input",
    );
});
test("control results preserve raw calibration/native mode/int64 and reject fabricated success or malformed payloads", () => {
  assert.equal(snapshotEyeLinkControl("message", { result: 1 }).result, 1);
  assert.deepEqual(
    snapshotEyeLinkControl("calibrate", {
      result: 27,
      message: "native abort",
    }),
    { result: 27, message: "native abort" },
  );
  const v = {
    recordingActive: false,
    modeFlags: 1,
    trackerTime: 9223372036854775807n,
    trackerVersionCode: 4,
    modeData: null,
    calibration: { result: -1, message: "native" },
  };
  assert.equal(
    snapshotEyeLinkControl("status", v).trackerTime,
    9223372036854775807n,
  );
  for (const [m, invalid] of [
    ["calibrate", { success: true }],
    ["startRecording", { result: 1 }],
    ["status", { ...v, modeData: [1, 2] }],
    [
      "transferDataFile",
      {
        remoteName: "X.EDF",
        localPath: "/x",
        bytes: 1,
        nativeBytes: 2,
        sha256: "a".repeat(64),
      },
    ],
  ])
    assert.throws(
      () => snapshotEyeLinkControl(m, invalid),
      (e) => e.code === "format",
    );
});
test("controls match pinned public native and Python wrapper surfaces,including setup's zero-argument native call", () => {
  const f = JSON.parse(
    readFileSync(
      new URL("./fixtures/eyelink-sdk-surface.json", import.meta.url),
    ),
  );
  assert.equal(Object.keys(f.nativeMethods).length, 23);
  assert.deepEqual(f.moduleFunctions.openGraphicsEx.arguments, [
    "eyeCustomDisplay",
  ]);
  assert.equal(f.moduleFunctions.closeGraphics.required, 0);
  assert.deepEqual(f.nativeSetupCallArgumentCounts, [0]);
  assert.deepEqual(f.classes.EyeLinkListener.methods.sendMessage.arguments, [
    "message_text",
    "offset",
  ]);
  assert.equal(f.classes.EyeLinkListener.methods.sendMessage.required, 1);
  assert.equal(f.rawOpticsAudit.toggle, "enablePCRSample");
});
