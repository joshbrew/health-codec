import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
import { writeFile } from "node:fs/promises";
const r = await runInstalledPackageProof({
  name: "clarius-sidecar",
  packages: ["health-codec"],
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    ["clarius-sidecar-installed.mjs", "proof.mjs"],
    ["clarius-sidecar-proof.mjs", "clarius-sidecar-proof.mjs"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(r, null, 2) + "\n");
console.log(JSON.stringify(r));
