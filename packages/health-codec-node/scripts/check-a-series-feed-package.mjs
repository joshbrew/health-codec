import { runInstalledPackageProof } from "./installed-package-proof.mjs";
import { writeFile } from "node:fs/promises";
const report = await runInstalledPackageProof({
  name: "a-series-feed",
  files: [
    ["mindray-a-series-installed.mjs", "proof.mjs"],
    ["../../health-codec/tests/fixtures/a-series.mjs", "fixtures/a-series.mjs"],
  ],
  testRoot: new URL("../tests/", import.meta.url),
});
// The fixture is copied separately by the shared helper's testRoot-relative source path.
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
