import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
console.log(
  JSON.stringify(
    await runInstalledPackageProof({
      name: "artinis",
      packages: ["health-codec"],
      testRoot: new URL("../tests/", import.meta.url),
      files: [
        ["artinis-proof.mjs", "proof.mjs"],
        ["fixtures/artinis.mjs", "artinis.mjs"],
      ],
    }),
  ),
);
