import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
console.log(
  JSON.stringify(
    await runInstalledPackageProof({
      name: "nirx",
      packages: ["health-codec"],
      testRoot: new URL("../tests/", import.meta.url),
      files: [
        ["nirx-proof.mjs", "proof.mjs"],
        ["fixtures/nirx.mjs", "nirx.mjs"],
      ],
    }),
  ),
);
