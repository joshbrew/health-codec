/** Explicit opt-in test only. Models/tools must already exist;this command never installs them. */
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
const tools = process.env.HEALTH_CODEC_MEDIAPIPE_TOOLS,
  assets = process.env.HEALTH_CODEC_MEDIAPIPE_ASSETS;
assert.ok(
  tools && assets,
  "Provide HEALTH_CODEC_MEDIAPIPE_TOOLS and HEALTH_CODEC_MEDIAPIPE_ASSETS for this optional real-browser test.",
);
const report = await runInstalledPackageProof({
  name: "mediapipe",
  packages: ["health-codec"],
  files: [["mediapipe-browser-proof.mjs", "proof.mjs"]],
  testRoot: new URL("../tests/", import.meta.url),
  proofArgs: [resolve(tools), resolve(assets)],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
