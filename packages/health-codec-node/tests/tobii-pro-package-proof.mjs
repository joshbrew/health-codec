import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createHealthApi } from "health-codec/api";
import { tobiiProDevice, findTobiiPro } from "health-codec-node/tobii-pro";
const runtime = {
  pythonExecutable: process.argv[2],
  bridgePath: fileURLToPath(new URL("./tobii_pro_fixture.py", import.meta.url)),
};
const found = await findTobiiPro(runtime);
assert.equal(found.devices.length, 3);
assert(found.close.processExited);
const d = createHealthApi({
  eyes: tobiiProDevice({
    ...runtime,
    source: {
      targetUserId: "owner",
      deviceId: "synthetic",
      connectionId: "package",
      transport: "native",
    },
    serial: "PACKAGE",
    address: "tet-tcp://fixture/package",
    controls: ["calibration"],
  }),
}).device("eyes");
await d.start({});
try {
  const r = await d.getGaze();
  assert.equal(r.status, "ok");
  assert.equal(
    r.data.gaze.records[0].data.device_time_stamp,
    9223372036854775807n,
  );
  assert(Number.isNaN(r.data.gaze.records[0].data.right_pupil_diameter));
  const c = d.api.connection();
  await c.calibration.enter("monocular");
  await c.calibration.collect({ x: 0.5, y: 0.5, eye: "selected_eye_right" });
  assert.equal(
    (await c.calibration.computeAndApply()).status,
    "calibration_status_success_right_eye",
  );
} finally {
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.calibrationLeft, true);
  assert.equal(d.api.lastCloseResult.forced, false);
}
console.log(
  JSON.stringify({
    installedPublicImports: "passed",
    discovery: "passed",
    acquisition: "passed",
    calibration: "passed",
    cleanup: "passed",
    vendorSdkExecuted: false,
  }),
);
