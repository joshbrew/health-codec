import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
const result = await runInstalledPackageProof({
  name: "senseglove",
  packages: ["health-codec"],
  typecheck: true,
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    ["senseglove-installed.mjs", "proof.mjs"],
    ["senseglove-proof.mjs", "flow.mjs"],
    ["fixtures/senseglove.mjs", "fixture.mjs"],
    ["../../health-codec-node/tests/senseglove-types.ts", "consumer.ts"],
  ],
});
if (process.env.HEALTH_CODEC_SENSEGLOVE_INSTALLED_EVIDENCE)
  await writeFile(
    process.env.HEALTH_CODEC_SENSEGLOVE_INSTALLED_EVIDENCE,
    JSON.stringify(result, null, 2) + "\n",
  );
console.log(JSON.stringify(result));
