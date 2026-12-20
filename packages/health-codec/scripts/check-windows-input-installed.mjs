import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
process.env.HEALTH_CODEC_TYPESCRIPT_PATH = fileURLToPath(
  new URL("../node_modules/typescript/bin/tsc", import.meta.url),
);
const r = await runInstalledPackageProof({
  name: "windows-input-haptics",
  packages: ["health-codec"],
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    ["windows-input-installed.mjs", "proof.mjs"],
    ["windows-input-fixture.mjs", "windows-input-fixture.mjs"],
    ["windows-input-proof.mjs", "windows-input-proof.mjs"],
    ["../../health-codec-node/tests/windows-input-types.ts", "consumer.ts"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(r, null, 2) + "\n");
console.log(JSON.stringify(r));
