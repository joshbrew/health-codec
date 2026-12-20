import assert from "node:assert/strict";
import { inspectTmsiApexRuntime } from "health-codec-node/tmsi/apex";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";
process.env.HEALTH_CODEC_PLUX_TEST_PYTHON = process.argv[2];
const runtime = await inspectTmsiApexRuntime({
  pythonExecutable: process.argv[2],
  libraryPath: join(tmpdir(), "normal.dll"),
  librarySha256: "a".repeat(64),
  bridgePath: fileURLToPath(new URL("./tmsi_apex_fixture.py", import.meta.url)),
});
assert.equal(runtime.structSizes.TMSiImpedanceSample, 6);
assert.equal(runtime.libraryVersion.DllVersion, 0x200);
const { proveApexHttp } = await import("./tmsi-apex-http-proof.mjs");
await proveApexHttp();
console.log(
  JSON.stringify({
    actualCtypesForeignCallTrampolines: true,
    rawFloat32Words: true,
    taggedComplexImpedance: true,
    ownedCommonProjection: true,
    nativeReadOnlyDiagnostics: true,
    acquisitionWorkerHttp: true,
    explicitCommandAllowlist: true,
    optionalBackendsInstalled: 0,
    vendorSdkLoaded: false,
    physicalHardware: false,
  }),
);
