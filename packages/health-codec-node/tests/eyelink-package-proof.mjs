import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createHealthApi } from "health-codec/api";
import { eyeLinkDevice } from "health-codec-node/eyelink";
const localDirectory = fileURLToPath(new URL("./records/", import.meta.url));
await mkdir(localDirectory);
const d = createHealthApi({
  eyes: eyeLinkDevice({
    pythonExecutable: process.argv[2],
    bridgePath: fileURLToPath(new URL("./eyelink_fixture.py", import.meta.url)),
    graphicsModulePath: fileURLToPath(
      new URL("./eyelink_display_fixture.py", import.meta.url),
    ),
    address: "10.99.0.60",
    recording: "manual-link",
    controls: ["configuration", "calibration", "files", "messages"],
    edf: { remoteName: "PACKAGE.EDF", localDirectory },
    source: {
      targetUserId: "owner",
      deviceId: "synthetic",
      connectionId: "package",
      transport: "native",
    },
  }),
}).device("eyes");
await d.start({});
try {
  const c = d.api.connection();
  assert.equal(
    (await c.configure({ pupilDiameter: true })).pupilUnit,
    "diameter-arbitrary",
  );
  assert.equal((await c.calibrate()).result, 0);
  await c.openDataFile();
  await c.startRecording();
  const r = await d.getGaze();
  assert.equal(r.status, "ok");
  assert.equal(r.data.gaze.records[0].data.getTime, 9223372036854775807n);
  assert.ok(Number.isNaN(r.data.gaze.records[0].data.getLeftEye.getPupilSize));
  assert.equal((await c.message("TRIAL_RESULT 0")).result, 0);
  await c.stopRecording();
  await c.closeDataFile();
  assert.match((await c.transferDataFile()).sha256, /^[a-f0-9]{64}$/);
} finally {
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.forced, false);
  assert.equal(d.api.lastCloseResult.edfClosed, true);
  assert.equal(d.api.lastCloseResult.graphicsClosed, true);
}
console.log(
  JSON.stringify({
    installedPublicImports: "passed",
    configuration: "passed",
    calibration: "passed",
    acquisition: "passed",
    edfTransfer: "passed",
    cleanup: "passed",
    vendorSdkExecuted: false,
  }),
);
