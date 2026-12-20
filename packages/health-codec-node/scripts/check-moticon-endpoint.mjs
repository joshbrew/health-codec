import { runInstalledPackageProof } from "./installed-package-proof.mjs";
import { writeFile } from "node:fs/promises";
const report = await runInstalledPackageProof({
  name: "moticon-endpoint-step2",
  files: [
    ["moticon-endpoint-proof.mjs", "proof.mjs"],
    ...[
      "moticon-endpoint-fixture.mjs",
      "moticon-endpoint-server-fixture.mjs",
      "moticon-endpoint-http-proof.mjs",
      "moticon-endpoint-shutdown-proof.mjs",
    ].map((n) => [n, n]),
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
