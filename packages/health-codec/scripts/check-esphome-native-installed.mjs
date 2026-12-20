import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
process.env.HEALTH_CODEC_TYPESCRIPT_PATH = fileURLToPath(
  new URL("../node_modules/typescript/bin/tsc", import.meta.url),
);
const result = await runInstalledPackageProof({
  name: "esphome-native",
  packages: ["health-codec"],
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    ["esphome-native-installed.mjs", "proof.mjs"],
    ["esphome-native-proof.mjs", "esphome-native-proof.mjs"],
    ["esphome-native-fixture.mjs", "esphome-native-fixture.mjs"],
    ["esphome-native-oracle.json", "esphome-native-oracle.json"],
    ["consumer-esphome-native.ts", "consumer.ts"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result));
