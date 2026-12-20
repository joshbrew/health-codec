import { runInstalledPackageProof } from "./installed-package-proof.mjs";
import { writeFile } from "node:fs/promises";
const report = await runInstalledPackageProof({
  name: "intellivue-common",
  files: [
    ["intellivue-proof.mjs", "proof.mjs"],
    ...["intellivue-server-fixture.mjs", "intellivue-http-proof.mjs"].map(
      (n) => [n, n],
    ),
    ["../../health-codec/tests/fixtures/intellivue.mjs", "intellivue.mjs"],
    [
      "../../health-codec/tests/fixtures/intellivue-feed.mjs",
      "intellivue-feed-fixture.mjs",
    ],
    [
      "../../health-codec/tests/fixtures/intellivue-metadata.mjs",
      "intellivue-metadata-fixture.mjs",
    ],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
