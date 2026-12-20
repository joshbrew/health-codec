import test from "node:test";
import assert from "node:assert/strict";
import {
  tobiiProControlPolicy,
  tobiiProControlArgument as argument,
  validateTobiiProControlResult as result,
  validateTobiiProDiscovery,
} from "../dist/local/tobii-pro.js";
const error = (code) => (e) => e.code === code;
test("control policy is a copied closed lexicon without implicit grants", () => {
  const a = ["configuration"],
    p = tobiiProControlPolicy(a);
  a[0] = "licenses";
  assert.deepEqual(p, ["configuration"]);
  assert(Object.isFrozen(p));
  for (const v of [
    ["unknown"],
    ["calibration", "calibration"],
    [undefined],
    null,
  ])
    assert.throws(() => tobiiProControlPolicy(v), error("input"));
});
test("blob and license inputs snapshot binary bytes and enforce aggregate budgets before copying", () => {
  const data = Uint8Array.of(1, 2),
    p = argument("applyCalibrationData", data, null);
  data.fill(0);
  assert.deepEqual(p, Uint8Array.of(1, 2));
  assert.throws(
    () =>
      argument(
        "applyLicenses",
        [new Uint8Array(1048576), Uint8Array.of(1)],
        null,
      ),
    error("input"),
  );
  assert.throws(
    () =>
      argument(
        "applyCalibrationData",
        new Uint8Array(new SharedArrayBuffer(4)),
        null,
      ),
    error("input"),
  );
});
test("calibration inputs require finite normalized targets and mode-specific eye selection with exact own fields", () => {
  assert.equal(
    argument(
      "calibrationCollect",
      { x: 0.5, y: 0.5, eye: "selected_eye_left" },
      "monocular",
    ).eye,
    "selected_eye_left",
  );
  for (const value of [
    { x: NaN, y: 0.5 },
    { x: 1.01, y: 0.5 },
    { x: 0.5, y: 0.5, eye: "selected_eye_both" },
    { x: 0.5, y: 0.5, extra: true },
  ])
    assert.throws(
      () => argument("calibrationCollect", value, "screen"),
      error("input"),
    );
  const hidden = { x: 0.5, y: 0.5 };
  Object.defineProperty(hidden, "extra", { value: 1 });
  assert.throws(
    () => argument("calibrationCollect", hidden, "screen"),
    error("input"),
  );
});
test("display input keeps explicit native corners without derived geometry and rejects missing/nonfinite shapes", () => {
  const a = {
      bottom_left: [1, 2, 3],
      top_left: [4, 5, 6],
      top_right: [7, 8, 9],
    },
    r = argument("setDisplayArea", a, null);
  a.top_right[0] = 99;
  assert.deepEqual(r.top_right, [7, 8, 9]);
  assert.throws(
    () => argument("setDisplayArea", { ...a, bottom_right: [1, 2, 3] }, null),
    error("input"),
  );
  assert.throws(
    () => argument("setDisplayArea", { ...a, top_left: [NaN, 2, 3] }, null),
    error("input"),
  );
});
test("read-only and void result contracts reject mismatched types rather than silently creating acknowledgements", () => {
  assert.equal(result("setDeviceName", null), undefined);
  assert.throws(() => result("setDeviceName", true), error("format"));
  assert.equal(
    result("getSystemTimeStamp", 9223372036854775807n),
    9223372036854775807n,
  );
  assert.throws(() => result("getSystemTimeStamp", 2 ** 63), error("format"));
  assert.deepEqual(
    result("getAllGazeOutputFrequencies", [120, 60, 120]),
    [120, 60, 120],
  );
  assert.throws(
    () => result("getGazeOutputFrequency", Infinity),
    error("format"),
  );
});
test("calibration results retain per-eye raw use flags,unknown numeric values and native failure status", () => {
  const sample = {
    left_eye: {
      position_on_display_area: [-0, 0.5],
      validity: "validity_valid_but_not_used",
    },
    right_eye: {
      position_on_display_area: [NaN, Infinity],
      validity: "validity_invalid_and_not_used",
    },
  };
  const r = result("calibrationCompute", {
    status: "calibration_status_failure",
    calibration_points: [
      { position_on_display_area: [0.5, 0.5], calibration_samples: [sample] },
    ],
  });
  assert.equal(r.status, "calibration_status_failure");
  assert(
    Number.isNaN(
      r.calibration_points[0].calibration_samples[0].right_eye
        .position_on_display_area[0],
    ),
  );
  assert(
    Object.is(
      r.calibration_points[0].calibration_samples[0].left_eye
        .position_on_display_area[0],
      -0,
    ),
  );
  assert.throws(
    () =>
      result("calibrationCompute", {
        status: "made-up",
        calibration_points: [],
      }),
    error("format"),
  );
});
test("result bounds reject entire oversized sample/blob/license output instead of truncating public fields", () => {
  assert.throws(
    () => result("retrieveCalibrationData", new Uint8Array(1048577)),
    error("format"),
  );
  assert.throws(
    () =>
      result("applyLicenses", [
        {
          license_key: { key_string: Uint8Array.of(1) },
          validation_result: 10,
        },
      ]),
    error("format"),
  );
  assert.throws(
    () =>
      result("calibrationCompute", {
        status: "calibration_status_success",
        calibration_points: Array(65).fill({}),
      }),
    error("format"),
  );
});
test("discovery validation preserves duplicates and order,while malformed runtime/identity/capability graphs fail closed", () => {
  const d = {
    address: "tet-tcp://selected",
    serial_number: "S",
    device_name: "",
    model: "fixture",
    firmware_version: "v",
    runtime_version: "r",
    device_capabilities: [],
  };
  const r = {
    packageVersion: "2.1.0",
    sdkVersion: "2.1.0.3",
    pythonVersion: [3, 10, 0],
    devices: [d, d],
  };
  assert.equal(validateTobiiProDiscovery(r).devices.length, 2);
  assert.throws(() => validateTobiiProDiscovery(r, 1), error("format"));
  assert.throws(
    () =>
      validateTobiiProDiscovery({
        ...r,
        devices: [{ ...d, serial_number: "" }],
      }),
    error("format"),
  );
  assert.throws(
    () => validateTobiiProDiscovery({ ...r, packageVersion: "unknown" }),
    error("format"),
  );
});
