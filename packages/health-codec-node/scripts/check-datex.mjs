import { runInstalledPackageProof } from "./installed-package-proof.mjs";
import { writeFile } from "node:fs/promises";
const report = await runInstalledPackageProof({
  name: "datex-common",
  files: [
    ["datex-proof.mjs", "proof.mjs"],
    ...["datex-http-proof.mjs", "datex-server-fixture.mjs"].map((n) => [n, n]),
    [
      "../../health-codec/tests/fixtures/datex-feed.mjs",
      "datex-feed-fixture.mjs",
    ],
    ["../../health-codec/tests/fixtures/datex.mjs", "datex.mjs"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
