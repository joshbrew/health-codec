import assert from "node:assert/strict";
import { isAbsolute } from "node:path";
import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "./installed-package-proof.mjs";
const pythonPath = process.env.HEALTH_CODEC_DSI_PYTHON;
assert.ok(
  pythonPath && isAbsolute(pythonPath),
  "Set HEALTH_CODEC_DSI_PYTHON to existing absolute Python3.11+;nothing is downloaded.",
);
const report = await runInstalledPackageProof({
  name: "dsi-sdk",
  pythonPath,
  files: [
    ["dsi-sdk-proof.mjs", "proof.mjs"],
    ["dsi_sdk_fixture.py", "dsi_sdk_fixture.py"],
    ["dsi_sdk_fake.py", "dsi_sdk_fake.py"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
