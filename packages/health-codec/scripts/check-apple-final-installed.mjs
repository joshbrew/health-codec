import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
process.env.HEALTH_CODEC_TYPESCRIPT_PATH = fileURLToPath(
  new URL("../node_modules/typescript/bin/tsc", import.meta.url),
);
const files = [
  ["apple-final-installed.mjs", "proof.mjs"],
  ["apple-final-proof.mjs", "apple-final-proof.mjs"],
  ["../../health-codec-node/tests/apple-final-types.ts", "consumer.ts"],
  ...[
    "apple-haptics",
    "apple-uikit",
    "apple-watchkit",
    "apple-appkit",
    "apple-gamecontroller",
  ].map((n) => [n + "-fixture.mjs", n + "-fixture.mjs"]),
];
const r = await runInstalledPackageProof({
  name: "apple-final",
  packages: ["health-codec"],
  testRoot: new URL("../tests/", import.meta.url),
  files,
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(r, null, 2) + "\n");
console.log(JSON.stringify(r));
