import { runInstalledPackageProof } from "./installed-package-proof.mjs";
import { writeFile } from "node:fs/promises";
const r = await runInstalledPackageProof({
  name: "telemed-inspect",
  files: [
    ["telemed-inspect-installed.mjs", "proof.mjs"],
    ["telemed-pe-fixture.mjs", "telemed-pe-fixture.mjs"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(r, null, 2) + "\n");
console.log(JSON.stringify(r));
