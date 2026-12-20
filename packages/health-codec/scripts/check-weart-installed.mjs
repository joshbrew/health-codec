import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
const result = await runInstalledPackageProof({
  name: "weart-protocol",
  packages: ["health-codec"],
  typecheck: true,
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    ["weart-installed.mjs", "proof.mjs"],
    ["weart-proof.mjs", "flow.mjs"],
    ["fixtures/weart.mjs", "fixture.mjs"],
    ["../../health-codec-node/tests/weart-types.ts", "consumer.ts"],
  ],
});
if (process.env.HEALTH_CODEC_WEART_INSTALLED_EVIDENCE)
  await writeFile(
    process.env.HEALTH_CODEC_WEART_INSTALLED_EVIDENCE,
    JSON.stringify(result, null, 2) + "\n",
  );
console.log(JSON.stringify(result));
