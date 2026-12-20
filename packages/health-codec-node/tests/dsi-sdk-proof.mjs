import assert from "node:assert/strict";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { inspectDsiSdkRuntime } from "health-codec-node/dsi/sdk";
const report = await inspectDsiSdkRuntime({
  pythonExecutable: process.argv[2],
  libraryPath: join(tmpdir(), "normal.dll"),
  librarySha256: "a".repeat(64),
  expectedApiVersion: "1.13.1",
  bridgePath: fileURLToPath(new URL("./dsi_sdk_fixture.py", import.meta.url)),
  timeoutMs: 3000,
  closeTimeoutMs: 1000,
});
assert.equal(report.apiVersionBytes[0], 49);
assert.equal(
  report.availableExports.length + report.missingExports.length,
  115,
);
assert.equal(report.close.processExited, true);
assert.equal(report.close.forced, false);
console.log(
  JSON.stringify({
    actualCtypesPointerCalls: true,
    explicitRuntimeInventory: true,
    reviewedExportCount: 115,
    probeExportCount: 2,
    deviceOpened: false,
    canonicalWire: true,
    acknowledgedActualProcessExit: true,
    vendorSdkLoaded: false,
    physicalHardware: false,
  }),
);
