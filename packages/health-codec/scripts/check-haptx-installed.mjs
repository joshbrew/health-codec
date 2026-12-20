import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
const result = await runInstalledPackageProof({
  name: "haptx-contracts",
  packages: ["health-codec"],
  typecheck: true,
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    ["haptx-installed.mjs", "proof.mjs"],
    ["haptx-proof.mjs", "flow.mjs"],
    ["haptx-device-proof.mjs", "device-flow.mjs"],
    ["fixtures/haptx.mjs", "fixture.mjs"],
    ["fixtures/haptx.mjs", "fixtures/haptx.mjs"],
    ["fixtures/haptx-device.mjs", "fixtures/haptx-device.mjs"],
    ["haptx-installed-types.ts", "consumer.ts"],
    ["../../health-codec-node/tests/haptx-types.ts", "codec-consumer.ts"],
    [
      "../../health-codec-node/tests/haptx-device-types.ts",
      "device-consumer.ts",
    ],
  ],
});
if (process.env.HEALTH_CODEC_HAPTX_INSTALLED_EVIDENCE)
  await writeFile(
    process.env.HEALTH_CODEC_HAPTX_INSTALLED_EVIDENCE,
    JSON.stringify(result, null, 2) + "\n",
  );
console.log(JSON.stringify(result));
