import { runInstalledPackageProof } from "./installed-package-proof.mjs";
import { writeFile } from "node:fs/promises";
const coreOnly = process.argv.includes("--core-only");
const report = await runInstalledPackageProof({
  name: coreOnly ? "cs2500-core" : "cs2500-feed",
  packages: coreOnly ? ["health-codec"] : ["health-codec", "health-codec-node"],
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    [
      coreOnly
        ? "../../health-codec/tests/sysmex-cs2500-installed.mjs"
        : "sysmex-cs2500-installed.mjs",
      "proof.mjs",
    ],
    ["../../health-codec/tests/sysmex-cs2500-proof.mjs", "cs2500-proof.mjs"],
  ],
});
const path = process.argv.slice(2).find((a) => !a.startsWith("--"));
if (path) await writeFile(path, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
