import { runInstalledPackageProof } from "./installed-package-proof.mjs";
console.log(
  JSON.stringify(
    await runInstalledPackageProof({
      name: "amti-routes",
      files: [
        ["amti-installed-proof.mjs", "proof.mjs"],
        ["../../health-codec/tests/fixtures/amti.mjs", "amti.mjs"],
      ],
    }),
  ),
);
