import { runInstalledPackageProof } from "./installed-package-proof.mjs";
console.log(
  JSON.stringify(
    await runInstalledPackageProof({
      name: "nirx-routes",
      files: [
        ["nirx-installed-proof.mjs", "proof.mjs"],
        ["../../health-codec/tests/fixtures/snirf.mjs", "snirf.mjs"],
        ["../../health-codec/tests/fixtures/nirx.mjs", "nirx.mjs"],
      ],
    }),
  ),
);
