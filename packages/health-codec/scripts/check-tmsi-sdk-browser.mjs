import assert from "node:assert/strict";
import { resolve } from "node:path";
import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
const tools = process.env.HEALTH_CODEC_TMSI_SDK_TOOLS;
assert.ok(
  tools,
  "Set HEALTH_CODEC_TMSI_SDK_TOOLS to the existing Playwright tools directory. No automatic install.",
);
const report = await runInstalledPackageProof({
  name: "tmsi-sdk",
  packages: ["health-codec"],
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    ["tmsi-sdk-browser-proof.mjs", "proof.mjs"],
    ["fixtures/tmsi-sdk.mjs", "fixture.mjs"],
  ],
  proofArgs: [resolve(tools)],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
