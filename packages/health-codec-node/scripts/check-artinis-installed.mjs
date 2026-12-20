import { runInstalledPackageProof } from "./installed-package-proof.mjs";
console.log(
  JSON.stringify(
    await runInstalledPackageProof({
      name: "artinis-routes",
      files: [
        ["artinis-installed-proof.mjs", "proof.mjs"],
        ["../../health-codec/tests/fixtures/snirf.mjs", "snirf.mjs"],
        ["../../health-codec/tests/fixtures/artinis.mjs", "artinis.mjs"],
      ],
    }),
  ),
);
