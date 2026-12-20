import { runInstalledPackageProof } from "./installed-package-proof.mjs";
console.log(
  JSON.stringify(
    await runInstalledPackageProof({
      name: "tekscan-routes",
      files: [
        ["tekscan-installed-proof.mjs", "proof.mjs"],
        ["../../health-codec/tests/fixtures/tekscan.mjs", "tekscan.mjs"],
      ],
    }),
  ),
);
