import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "./installed-package-proof.mjs";
const files = [
  "neuroelectrics-tcp-fixture.mjs",
  "neuroelectrics-tcp-server-fixture.mjs",
  "neuroelectrics-tcp-http-proof.mjs",
];
const report = await runInstalledPackageProof({
  name: "neuroelectrics-tcp",
  files: [
    ["neuroelectrics-tcp-proof.mjs", "proof.mjs"],
    ...files.map((n) => [n, n]),
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
