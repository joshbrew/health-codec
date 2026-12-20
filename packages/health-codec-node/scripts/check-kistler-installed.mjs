import { runInstalledPackageProof } from "./installed-package-proof.mjs";
console.log(
  JSON.stringify(
    await runInstalledPackageProof({
      name: "kistler-routes",
      files: [
        ["kistler-installed-proof.mjs", "proof.mjs"],
        ["../../health-codec/tests/fixtures/kistler.mjs", "kistler.mjs"],
      ],
    }),
  ),
);
