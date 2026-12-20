import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
process.env.HEALTH_CODEC_TYPESCRIPT_PATH = fileURLToPath(
  new URL("../node_modules/typescript/bin/tsc", import.meta.url),
);
const r = await runInstalledPackageProof({
  name: "android-actuator-port",
  packages: ["health-codec"],
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    ["android-actuator-port-installed.mjs", "proof.mjs"],
    ...[
      "android-actuator-port-proof",
      "android-actuator-port-fixture",
      "android-envelope-fixture",
      "android-manager-fixture",
      "android-vibrator-fixture",
    ].map((n) => [n + ".mjs", n + ".mjs"]),
    [
      "../../health-codec-node/tests/android-actuator-port-types.ts",
      "consumer.ts",
    ],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(r, null, 2) + "\n");
console.log(JSON.stringify(r));
