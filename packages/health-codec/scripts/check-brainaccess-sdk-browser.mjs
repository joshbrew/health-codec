import assert from "node:assert/strict";
import { resolve } from "node:path";
import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
const tools = process.env.HEALTH_CODEC_BRAINACCESS_SDK_TOOLS;
assert.ok(
  tools,
  "Set HEALTH_CODEC_BRAINACCESS_SDK_TOOLS to the already-installed Playwright tools directory. Nothing is installed automatically.",
);
const report = await runInstalledPackageProof({
  name: "brainaccess-sdk",
  packages: ["health-codec"],
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    ["brainaccess-sdk-browser-proof.mjs", "proof.mjs"],
    ["fixtures/brainaccess-sdk.mjs", "fixture.mjs"],
  ],
  proofArgs: [resolve(tools)],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
