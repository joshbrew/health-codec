import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
const report = await runInstalledPackageProof({
  name: "mindray-a-series",
  packages: ["health-codec"],
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    ["mindray-a-series-installed.mjs", "proof.mjs"],
    ["mindray-a-series-proof.mjs", "mindray-a-series-proof.mjs"],
    ["fixtures/a-series.mjs", "fixtures/a-series.mjs"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
