import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { runInstalledPackageProof } from "./installed-package-proof.mjs";
process.env.HEALTH_CODEC_TYPESCRIPT_PATH = fileURLToPath(
  new URL(
    "../../health-codec/node_modules/typescript/bin/tsc",
    import.meta.url,
  ),
);
const proof = await runInstalledPackageProof({
  name: "esphome-device",
  files: [
    ["esphome-device-installed.mjs", "proof.mjs"],
    ["esphome-device-proof.mjs", "esphome-device-proof.mjs"],
    ["esphome-selected-fixture.mjs", "esphome-selected-fixture.mjs"],
    ["esphome-test-peer.mjs", "esphome-test-peer.mjs"],
    ["esphome-peer.py", "esphome-peer.py"],
    ["esphome-device-types.ts", "consumer.ts"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
