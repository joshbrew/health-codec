import assert from "node:assert/strict";
import { isAbsolute } from "node:path";
import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "./installed-package-proof.mjs";
const pythonPath = process.env.HEALTH_CODEC_BRAINACCESS_NATIVE_PYTHON;
assert.ok(
  pythonPath && isAbsolute(pythonPath),
  "Set HEALTH_CODEC_BRAINACCESS_NATIVE_PYTHON to an existing absolute Python3 path. No runtime is downloaded.",
);
const report = await runInstalledPackageProof({
  name: "brainaccess-native",
  pythonPath,
  files: [
    ["brainaccess-native-proof.mjs", "proof.mjs"],
    ["brainaccess_native_fixture.py", "brainaccess_native_fixture.py"],
    ["brainaccess_fake.py", "brainaccess_fake.py"],
    [
      "brainaccess-native-server-fixture.mjs",
      "brainaccess-native-server-fixture.mjs",
    ],
    ["plux-test-runtime.mjs", "plux-test-runtime.mjs"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
