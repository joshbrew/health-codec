import { runInstalledPackageProof } from "../../health-codec-node/scripts/installed-package-proof.mjs";
console.log(
  JSON.stringify(
    await runInstalledPackageProof({
      name: "moxy",
      packages: ["health-codec"],
      testRoot: new URL("../tests/", import.meta.url),
      files: [["moxy-proof.mjs", "proof.mjs"]],
    }),
  ),
);
