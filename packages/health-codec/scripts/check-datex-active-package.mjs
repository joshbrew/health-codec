import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
const report = await runInstalledPackageProof({
  name: "datex-active",
  packages: ["health-codec"],
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    ["datex-active-proof.mjs", "proof.mjs"],
    ["datex-active-browser-proof.mjs", "datex-active-browser-proof.mjs"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
