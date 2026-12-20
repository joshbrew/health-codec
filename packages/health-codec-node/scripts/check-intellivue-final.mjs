import { runInstalledPackageProof } from "./installed-package-proof.mjs";
import { writeFile } from "node:fs/promises";
const report = await runInstalledPackageProof({
  name: "intellivue-final",
  files: [
    ["intellivue-final-proof.mjs", "proof.mjs"],
    ...[
      "intellivue-final-http-proof.mjs",
      "intellivue-active-http-proof.mjs",
      "intellivue-active-server-fixture.mjs",
      "intellivue-peer.mjs",
      "server-cleanup-fixture.mjs",
    ].map((n) => [n, n]),
    [
      "../../health-codec/tests/fixtures/intellivue-active.mjs",
      "intellivue-active-fixture.mjs",
    ],
    [
      "../../health-codec/tests/fixtures/intellivue-control.mjs",
      "intellivue-control.mjs",
    ],
    ["../../health-codec/tests/fixtures/intellivue.mjs", "intellivue.mjs"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
