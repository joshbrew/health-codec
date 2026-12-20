import { runInstalledPackageProof } from "./installed-package-proof.mjs";
import { writeFile } from "node:fs/promises";
const [python, library, output] = process.argv.slice(2);
if (!python || !library)
  throw Error(
    "Supply an absolute stdlib Python and separately compiled synthetic native fixture",
  );
const r = await runInstalledPackageProof({
  name: "clarius-native",
  files: [
    ["clarius-installed.mjs", "proof.mjs"],
    ["clarius-proof.mjs", "clarius-proof.mjs"],
  ],
  proofArgs: [python, library],
});
if (output) await writeFile(output, JSON.stringify(r, null, 2) + "\n");
console.log(JSON.stringify(r));
