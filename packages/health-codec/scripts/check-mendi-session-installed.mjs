import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
const result = await runInstalledPackageProof({
  name: "mendi-session",
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    ["mendi-session-proof.mjs", "proof.mjs"],
    ["fixtures/mendi-gatt.mjs", "mendi-gatt.mjs"],
    [
      "../../health-codec-node/tests/mendi-http-proof.mjs",
      "mendi-http-proof.mjs",
    ],
    [
      "../../health-codec-node/tests/mendi-server-fixture.mjs",
      "mendi-server-fixture.mjs",
    ],
  ],
});
if (process.argv[2])
  await writeFile(
    process.argv[2],
    JSON.stringify(result, null, 2) + "\n",
    "utf8",
  );
console.log(JSON.stringify(result));
