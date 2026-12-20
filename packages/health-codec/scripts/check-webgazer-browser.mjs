/** Explicit optional check. No runtime/models/tools are downloaded or installed by this command. */
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
const tools = process.env.HEALTH_CODEC_WEBGAZER_TOOLS,
  assets = process.env.HEALTH_CODEC_WEBGAZER_ASSETS;
assert.ok(
  tools && assets,
  "Provide HEALTH_CODEC_WEBGAZER_TOOLS and HEALTH_CODEC_WEBGAZER_ASSETS for the optional real-model browser check.",
);
const report = await runInstalledPackageProof({
  name: "webgazer",
  packages: ["health-codec"],
  files: [["webgazer-browser-proof.mjs", "proof.mjs"]],
  testRoot: new URL("../tests/", import.meta.url),
  proofArgs: [resolve(tools), resolve(assets)],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
