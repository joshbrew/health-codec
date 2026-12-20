import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
import { writeFile } from "node:fs/promises";
const r = await runInstalledPackageProof({
  name: "circular",
  packages: ["health-codec"],
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    ["circular-installed.mjs", "proof.mjs"],
    ["circular-proof.mjs", "circular-proof.mjs"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(r, null, 2) + "\n");
console.log(JSON.stringify(r));
