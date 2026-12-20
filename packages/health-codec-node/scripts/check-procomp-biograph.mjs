import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "./installed-package-proof.mjs";
const report = await runInstalledPackageProof({
  name: "procomp-biograph",
  files: [
    ["procomp-biograph-proof.mjs", "proof.mjs"],
    [
      "../../health-codec/tests/fixtures/biograph.mjs",
      "procomp-biograph-source.mjs",
    ],
    ...[
      "procomp-biograph-server-fixture.mjs",
      "procomp-biograph-http-proof.mjs",
    ].map((n) => [n, n]),
  ],
});
if (process.argv[2])
  await writeFile(
    process.argv[2],
    JSON.stringify(report, null, 2) + "\n",
    "utf8",
  );
console.log(JSON.stringify(report, null, 2));
