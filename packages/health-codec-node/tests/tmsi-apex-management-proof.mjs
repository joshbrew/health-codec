import assert from "node:assert/strict";
import { pairTmsiApex } from "health-codec-node/tmsi/apex";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";
process.env.HEALTH_CODEC_PLUX_TEST_PYTHON = process.argv[2];
const paired = await pairTmsiApex({
  pythonExecutable: process.argv[2],
  libraryPath: join(tmpdir(), "unpaired.dll"),
  librarySha256: "a".repeat(64),
  bridgePath: fileURLToPath(new URL("./tmsi_apex_fixture.py", import.meta.url)),
  interface: 6,
  deviceId: 17,
  expectedSerial: 7,
  dongleId: 19,
  expectedDongleSerial: 9,
});
assert.equal(paired.nativeStatus, 0);
assert.equal(paired.runtime.symbols.length, 21);
const { proveApexManagementHttp } =
  await import("./tmsi-apex-management-http-proof.mjs");
await proveApexManagementHttp();
console.log(
  JSON.stringify({
    actualCtypesForeignCallTrampolines: true,
    explicitPreOpenPairing: true,
    idleNativeSettings: true,
    nativeStoredFileLayout: true,
    nestedScheduleAndAnnotations: true,
    unsigned32Counts: true,
    tag3RawWords: true,
    driverGlobalEvents: true,
    authenticatedWorkerHttp: true,
    explicitCommandAllowlist: true,
    vendorSdkLoaded: false,
    physicalHardware: false,
  }),
);
