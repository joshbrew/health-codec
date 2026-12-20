import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
const report = await runInstalledPackageProof({
  name: "datex",
  packages: ["health-codec"],
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    ["datex-proof.mjs", "proof.mjs"],
    ["fixtures/datex.mjs", "datex-fixture.mjs"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
