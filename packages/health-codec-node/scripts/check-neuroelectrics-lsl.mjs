import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "./installed-package-proof.mjs";
const report = await runInstalledPackageProof({
  name: "neuroelectrics-lsl",
  files: [
    ["neuroelectrics-lsl-proof.mjs", "proof.mjs"],
    [
      "../../health-codec/tests/fixtures/neuroelectrics-lsl.mjs",
      "neuroelectrics-lsl-source.mjs",
    ],
    ...[
      "neuroelectrics-lsl-server-fixture.mjs",
      "neuroelectrics-lsl-http-proof.mjs",
    ].map((n) => [n, n]),
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
