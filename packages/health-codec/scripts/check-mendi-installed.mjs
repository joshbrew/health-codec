import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
const proof = await runInstalledPackageProof({
  name: "mendi",
  packages: ["health-codec"],
  testRoot: new URL("../tests/", import.meta.url),
  files: [["mendi-proof.mjs", "proof.mjs"]],
});
if (process.argv[2])
  await writeFile(
    process.argv[2],
    JSON.stringify(proof, null, 2) + "\n",
    "utf8",
  );
console.log(JSON.stringify(proof));
