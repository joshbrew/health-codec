import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
const result = await runInstalledPackageProof({
  name: "bhaptics",
  packages: ["health-codec"],
  typecheck: true,
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    ["bhaptics-installed.mjs", "proof.mjs"],
    ["bhaptics-proof.mjs", "flow.mjs"],
    ["fixtures/bhaptics.mjs", "fixture.mjs"],
    ["../../health-codec-node/tests/bhaptics-types.ts", "consumer.ts"],
  ],
});
if (process.env.HEALTH_CODEC_BHAPTICS_INSTALLED_EVIDENCE)
  await writeFile(
    process.env.HEALTH_CODEC_BHAPTICS_INSTALLED_EVIDENCE,
    JSON.stringify(result, null, 2) + "\n",
  );
console.log(JSON.stringify(result));
