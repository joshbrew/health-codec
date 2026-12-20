import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "./installed-package-proof.mjs";
const report = await runInstalledPackageProof({
  name: "obelab-snirf",
  files: [
    ["obelab-snirf-proof.mjs", "proof.mjs"],
    ["../../health-codec/tests/fixtures/snirf.mjs", "snirf-source.mjs"],
  ],
});
if (process.argv[2])
  await writeFile(
    process.argv[2],
    JSON.stringify(report, null, 2) + "\n",
    "utf8",
  );
console.log(JSON.stringify(report, null, 2));
