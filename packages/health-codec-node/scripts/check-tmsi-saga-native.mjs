import assert from "node:assert/strict";
import { isAbsolute } from "node:path";
import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "./installed-package-proof.mjs";
const pythonPath = process.env.HEALTH_CODEC_TMSI_SAGA_PYTHON;
assert.ok(
  pythonPath && isAbsolute(pythonPath),
  "Set HEALTH_CODEC_TMSI_SAGA_PYTHON to an existing absolute Python3 path. No runtime is downloaded.",
);
const report = await runInstalledPackageProof({
  name: "tmsi-saga-native",
  pythonPath,
  files: [
    ["tmsi-saga-proof.mjs", "proof.mjs"],
    ["tmsi_saga_fixture.py", "tmsi_saga_fixture.py"],
    ["tmsi_saga_fake.py", "tmsi_saga_fake.py"],
    ["tmsi-saga-server-fixture.mjs", "tmsi-saga-server-fixture.mjs"],
    ["plux-test-runtime.mjs", "plux-test-runtime.mjs"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
