import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "./installed-package-proof.mjs";
const report = await runInstalledPackageProof({
  name: "neuroelectrics-nedf",
  files: [
    ["neuroelectrics-nedf-proof.mjs", "proof.mjs"],
    [
      "../../health-codec/tests/fixtures/neuroelectrics-nedf.mjs",
      "neuroelectrics-nedf-source.mjs",
    ],
    ...[
      "neuroelectrics-nedf-server-fixture.mjs",
      "neuroelectrics-nedf-http-proof.mjs",
    ].map((n) => [n, n]),
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
