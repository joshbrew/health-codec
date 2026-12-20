import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
process.env.HEALTH_CODEC_TYPESCRIPT_PATH = fileURLToPath(
  new URL("../node_modules/typescript/bin/tsc", import.meta.url),
);
const names = [
  "android-view-port-installed",
  "android-view-port-proof",
  "android-view-port-fixture",
  "android-view-fixture",
];
const r = await runInstalledPackageProof({
  name: "android-view-port",
  packages: ["health-codec"],
  testRoot: new URL("../tests/", import.meta.url),
  files: [
    ...names.map((n) => [
      n + ".mjs",
      n === "android-view-port-installed" ? "proof.mjs" : n + ".mjs",
    ]),
    ["../../health-codec-node/tests/android-view-port-types.ts", "consumer.ts"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(r, null, 2) + "\n");
console.log(JSON.stringify(r));
