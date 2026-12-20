import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHealthApi } from "health-codec/api";
import { phidgetFixture, source } from "./phidgets.mjs";
const nodeEntry = import.meta.resolve("health-codec-node/server"),
  { createDevices } = await import(
    new URL("../examples/loadsol-embd-devices.mjs", nodeEntry)
  );
const f = phidgetFixture("VoltageInput"),
  { embd } = createDevices(
    { source: (id) => ({ ...source, deviceId: id }) },
    { ...f.options, dataIntervalMs: 8, calibration: { zero: 0, scale: 2000 } },
  ),
  d = createHealthApi({ embd: embd.device }).device("embd");
assert.equal(f.state.loads, 0);
await d.start({});
try {
  f.channel().onVoltageChange(1.25);
  const r = await d.getForce();
  assert.equal(r.data.force.values[0], 2500);
  assert.equal(r.data.force.nativeValues[0], 1.25);
  assert.equal(r.raw.events[0].args[0], 1.25);
  assert.equal(d.api.connection().nativeChannel(), f.channel());
} finally {
  await d.disconnect();
}
assert.equal(d.api.lastCloseResult.channelClosed, true);
assert.equal(d.api.lastCloseResult.transportClosed, true);
const audit = JSON.parse(
  await readFile(
    new URL(
      "../../novel-live-audit.json",
      import.meta.resolve("health-codec/local/novel"),
    ),
    "utf8",
  ),
);
assert.equal(audit.selectedCompletedSteps, 3);
assert.equal(audit.directNovelProtocolsImplemented, 0);
console.log(
  JSON.stringify({
    packagedRecipe: true,
    inertSdkLoader: true,
    rawVoltsAndExplicitCalibration: true,
    concreteNativeTools: true,
    acknowledgedCleanup: true,
    optionalBackendsInstalled: 0,
    syntheticSdk: true,
    physicalHardware: false,
  }),
);
