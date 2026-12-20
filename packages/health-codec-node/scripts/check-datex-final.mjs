import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "./installed-package-proof.mjs";
const report = await runInstalledPackageProof({
  name: "datex-final",
  files: [
    ["datex-final-installed.mjs", "proof.mjs"],
    ...["datex-final-proof.mjs", "datex-active-server-fixture.mjs"].map((n) => [
      n,
      n,
    ]),
    [
      "../../health-codec/tests/fixtures/datex-active.mjs",
      "datex-active-fixture.mjs",
    ],
    ["../../health-codec/tests/fixtures/datex-feed.mjs", "datex-feed.mjs"],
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
