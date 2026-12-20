import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "./installed-package-proof.mjs";
const report = await runInstalledPackageProof({
  name: "hl7-latin1",
  files: [
    ["hl7-latin1-installed.mjs", "proof.mjs"],
    ["hl7-latin1-proof.mjs", "hl7-latin1-proof.mjs"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
