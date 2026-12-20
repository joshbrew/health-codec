import { runInstalledPackageProof } from "./installed-package-proof.mjs";
import { writeFile } from "node:fs/promises";
const r = await runInstalledPackageProof({
  name: "interson-gateway",
  files: [
    ["interson-gateway-installed.mjs", "proof.mjs"],
    ["interson-wire-fixture.mjs", "interson-wire-fixture.mjs"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(r, null, 2) + "\n");
console.log(JSON.stringify(r));
