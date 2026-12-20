import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { createBertec, bertecDevice } from "health-codec-node/bertec";
import { createHealthApi } from "health-codec/api";
const o = {
  profile: "bertec-2.57-le-pack8",
  source: {
    targetUserId: "installed-owner",
    connectionId: "bertec-installed",
    deviceId: "plates",
    transport: "native",
  },
  serialNumbers: ["FIX-A", "FIX-B"],
  pythonExecutable: process.env.HEALTH_CODEC_PYTHON_PATH,
  libraryPath: join(process.cwd(), "controls.dll"),
  bridgePath: fileURLToPath(new URL("./bertec_fixture.py", import.meta.url)),
  streamControl: { syncPinMode: 32, auxPinMode: 33 },
  averaging: 5,
  lowpassFiltering: 8,
  timeoutMs: 5000,
  discoveryTimeoutMs: 2000,
  closeTimeoutMs: 1000,
};
assert.ok(o.pythonExecutable);
const plate = createHealthApi({
  plate: bertecDevice(
    { force: [{ serial: "FIX-A", channel: 2, unit: "N" }], profile: true },
    o,
  ),
}).device("plate");
await plate.start({ streamControl: { syncPinMode: 0 }, averaging: 1 });
try {
  const p = await plate.getProfile();
  assert.equal(p.data.profile.control.syncPinMode, 32);
  assert.equal(p.data.profile.settings.averaging, 5);
  assert.equal(
    (await plate.api.connection().command("currentControl", {})).auxPinMode,
    33,
  );
  assert.equal(
    await plate.api
      .connection()
      .command("zeroLevelNoise", { deviceIndex: 0, channelIndex: 5 }),
    -2.5,
  );
  assert.equal(
    (
      await plate.api
        .connection()
        .command("frequencyGenerationLimits", { deviceIndex: 0 })
    ).maximumHz,
    4000,
  );
  const f = await plate.getForce();
  assert.equal(f.status, "ok");
  assert.equal(f.data.force.channels[0].timestamps[0], 0xffffffffffffffffn);
} finally {
  await plate.disconnect();
}
assert.equal(plate.api.lastCloseResult.processExited, true);
const reopened = createBertec(o);
await reopened.ready;
const close = await reopened.close();
assert.equal(close.processExited, true);
assert.equal(close.forced, false);
const entry = import.meta.resolve("health-codec/local/bertec");
const a = JSON.parse(
  await readFile(new URL("../../bertec-controls-audit.json", entry), "utf8"),
);
assert.equal(a.completedSteps, 2);
assert.equal(a.validation.vendorDllExecuted, false);
const final = JSON.parse(
  await readFile(new URL("../../bertec-final-audit.json", entry), "utf8"),
);
assert.equal(final.completedSteps, 3);
assert.equal(final.status, "partial_gated");
console.log(
  JSON.stringify({
    actualOptionalNativeOwner: true,
    hostPinnedControls: true,
    nativeDiagnostics: true,
    exactUInt64: true,
    acknowledgedExitAndReopen: true,
    optionalBackendsInstalled: 0,
    vendorDllExecuted: false,
    physicalHardware: false,
  }),
);
