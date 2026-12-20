import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
console.log(
  JSON.stringify(
    await runInstalledPackageProof({
      name: "amti-bsf105",
      packages: ["health-codec"],
      testRoot: new URL("../tests/", import.meta.url),
      files: [
        ["amti-installed-proof.mjs", "proof.mjs"],
        ["fixtures/amti.mjs", "amti.mjs"],
      ],
    }),
  ),
);
