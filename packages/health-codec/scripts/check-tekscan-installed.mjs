import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
console.log(
  JSON.stringify(
    await runInstalledPackageProof({
      name: "tekscan-movie",
      packages: ["health-codec"],
      testRoot: new URL("../tests/", import.meta.url),
      files: [
        ["tekscan-installed-proof.mjs", "proof.mjs"],
        ["fixtures/tekscan.mjs", "tekscan.mjs"],
      ],
    }),
  ),
);
