import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
import { writeFile } from "node:fs/promises";
const r = await runInstalledPackageProof({
  name: "clarius-raw",
  packages: ["health-codec"],
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    ["clarius-installed.mjs", "proof.mjs"],
    ["clarius-proof.mjs", "clarius-proof.mjs"],
    ["clarius-fixture.mjs", "clarius-fixture.mjs"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(r, null, 2) + "\n");
console.log(JSON.stringify(r));
