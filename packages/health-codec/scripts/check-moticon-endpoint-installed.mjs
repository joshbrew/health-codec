import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
console.log(
  JSON.stringify(
    await runInstalledPackageProof({
      name: "moticon-endpoint-core",
      packages: ["health-codec"],
      testRoot: new URL("../tests/", import.meta.url),
      files: [["moticon-endpoint-installed-proof.mjs", "proof.mjs"]],
    }),
  ),
);
