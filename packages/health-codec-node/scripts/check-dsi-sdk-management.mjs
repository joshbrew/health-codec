import assert from "node:assert/strict";
import { isAbsolute } from "node:path";
import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "./installed-package-proof.mjs";
const pythonPath = process.env.HEALTH_CODEC_DSI_PYTHON;
assert.ok(
  pythonPath && isAbsolute(pythonPath),
  "Set HEALTH_CODEC_DSI_PYTHON to existing absolute Python3.11+. No runtime is downloaded.",
);
const names = [
  "dsi-sdk-management-http-proof.mjs",
  "dsi-sdk-management-server-fixture.mjs",
  "dsi_sdk_management_fixture.py",
  "dsi_sdk_management_fake.py",
  "dsi_sdk_acquisition_fake.py",
  "dsi_sdk_fake.py",
  "plux-test-runtime.mjs",
];
const report = await runInstalledPackageProof({
  name: "dsi-sdk-management",
  pythonPath,
  files: [
    ["dsi-sdk-management-proof.mjs", "proof.mjs"],
    ...names.map((n) => [n, n]),
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
