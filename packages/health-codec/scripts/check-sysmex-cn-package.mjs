import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
import { writeFile } from "node:fs/promises";
const report = await runInstalledPackageProof({
  name: "cn-codec",
  packages: process.argv.includes("--node")
    ? ["health-codec", "health-codec-node"]
    : ["health-codec"],
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    [
      process.argv.includes("--node")
        ? "../../health-codec-node/tests/sysmex-cn-installed.mjs"
        : "sysmex-cn-installed.mjs",
      "proof.mjs",
    ],
    ["sysmex-cn-proof.mjs", "cn-proof.mjs"],
  ],
});
const evidencePath = process.argv.slice(2).find((p) => !p.startsWith("--"));
if (evidencePath)
  await writeFile(evidencePath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
