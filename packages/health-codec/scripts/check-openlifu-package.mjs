import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
import { writeFile } from "node:fs/promises";
const result = await runInstalledPackageProof({
  name: "openlifu-codec",
  packages: ["health-codec"],
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    ["openlifu-installed.mjs", "proof.mjs"],
    ["openlifu-proof.mjs", "openlifu-proof.mjs"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result));
