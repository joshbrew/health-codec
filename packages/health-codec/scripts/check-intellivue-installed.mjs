import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
import { writeFile } from "node:fs/promises";
const report = await runInstalledPackageProof({
  name: "intellivue-step1",
  packages: ["health-codec"],
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    ["intellivue-installed-proof.mjs", "proof.mjs"],
    ["fixtures/intellivue.mjs", "intellivue.mjs"],
    ["fixtures/intellivue-metadata.mjs", "intellivue-metadata.mjs"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
