import assert from "node:assert/strict";
import { isAbsolute } from "node:path";
import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "./installed-package-proof.mjs";
const pythonPath = process.env.HEALTH_CODEC_TMSI_APEX_PYTHON;
assert.ok(
  pythonPath && isAbsolute(pythonPath),
  "Set HEALTH_CODEC_TMSI_APEX_PYTHON to an existing absolute Python3 path. No runtime is downloaded.",
);
const report = await runInstalledPackageProof({
  name: "tmsi-apex-native",
  pythonPath,
  files: [
    ["tmsi-apex-proof.mjs", "proof.mjs"],
    ["tmsi_apex_fixture.py", "tmsi_apex_fixture.py"],
    ["tmsi_apex_fake.py", "tmsi_apex_fake.py"],
    ["tmsi-apex-server-fixture.mjs", "tmsi-apex-server-fixture.mjs"],
    ["tmsi-apex-http-proof.mjs", "tmsi-apex-http-proof.mjs"],
    ["plux-test-runtime.mjs", "plux-test-runtime.mjs"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
