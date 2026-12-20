import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
console.log(
  JSON.stringify(
    await runInstalledPackageProof({
      name: "kistler-dat",
      packages: ["health-codec"],
      testRoot: new URL("../tests/", import.meta.url),
      files: [
        ["kistler-installed-proof.mjs", "proof.mjs"],
        ["fixtures/kistler.mjs", "kistler.mjs"],
      ],
    }),
  ),
);
