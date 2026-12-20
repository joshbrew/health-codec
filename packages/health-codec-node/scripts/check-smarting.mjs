import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "./installed-package-proof.mjs";
const report = await runInstalledPackageProof({
  name: "smarting",
  files: [
    ["smarting-proof.mjs", "proof.mjs"],
    ["../../health-codec/tests/fixtures/smarting.mjs", "smarting-source.mjs"],
    ...[
      "smarting-server-fixture.mjs",
      "smarting-http-proof.mjs",
      "smarting-markers-http-proof.mjs",
    ].map((n) => [n, n]),
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
