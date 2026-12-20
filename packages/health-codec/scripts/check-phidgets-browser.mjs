import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Phidget calibrated force and spatial data in a real module worker",
  resources: {
    "/fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/phidgets.mjs", import.meta.url),
    ),
  },
  proof: async function proof() {
    const { phidgetDevice } = await import("/core/local/phidgets.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      { phidgetFixture } = await import("/fixture.mjs");
    const f = phidgetFixture(),
      d = createHealthApi({
        d: phidgetDevice(
          "VoltageRatioInput",
          {
            force: {
              from: "voltageRatio",
              unit: "N",
              calibration: { zero: 0.001, scale: 1000 },
            },
          },
          f.options,
        ),
      }).device("d");
    await d.start({});
    try {
      f.channel().onVoltageRatioChange(0.003);
      f.channel().onVoltageRatioChange(NaN);
      const r = await d.getForce();
      if (
        r.status !== "ok" ||
        r.data.force.values[0] !== 2 ||
        r.data.force.nativeValues[0] !== 0.003 ||
        r.data.force.finite[1] !== 0 ||
        r.raw.events.length !== 2
      )
        throw Error("calibration/raw");
    } finally {
      await d.disconnect();
    }
    const spatial = phidgetFixture("Spatial"),
      s = createHealthApi({
        s: phidgetDevice(
          "Spatial",
          { accelerometer: true, activity: true },
          spatial.options,
        ),
      }).device("s");
    await s.start({});
    try {
      spatial.channel().onSpatialData([1, 2, 3], [4, 5, 6], [7, 8, 9], 123.25);
      const r = await s.getAccelerometer();
      if (
        r.status !== "ok" ||
        r.data.accelerometer.nativeTimestamps[0] !== 123.25 ||
        r.data.accelerometer.values[2] !== 3 ||
        r.raw.events[0].args[2][2] !== 9
      )
        throw Error("spatial");
      spatial.channel().onAlgorithmData([1, 2, 3, 4], 124);
      const q = await s.getActivity();
      if (q.status !== "ok" || q.data.activity.events[0].args[0][3] !== 4)
        throw Error("native XYZW");
    } finally {
      await s.disconnect();
    }
    return {
      actualModuleWorker: true,
      typedForceCalibration: true,
      nativeSpatialTuples: true,
      nativeQuaternionOrder: "xyzw",
      optionalBackends: 0,
      physicalHardware: false,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.typedForceCalibration, true);
    assert.equal(r.nativeQuaternionOrder, "xyzw");
  },
});
