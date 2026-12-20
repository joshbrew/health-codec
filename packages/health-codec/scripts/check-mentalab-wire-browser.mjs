import assert from "node:assert/strict";
import { resolve } from "node:path";
import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
const tools = process.env.HEALTH_CODEC_MENTALAB_WIRE_TOOLS;
assert.ok(
  tools,
  "Provide HEALTH_CODEC_MENTALAB_WIRE_TOOLS for the optional installed-core browser check. No tools are installed automatically.",
);
const report = await runInstalledPackageProof({
  name: "mentalab-wire",
  packages: ["health-codec"],
  files: [["mentalab-wire-browser-proof.mjs", "proof.mjs"]],
  testRoot: new URL("../tests/", import.meta.url),
  proofArgs: [resolve(tools)],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
