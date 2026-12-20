import { runInstalledPackageProof } from "./installed-package-proof.mjs";
console.log(
  JSON.stringify(
    await runInstalledPackageProof({
      name: "novel-embd-composition",
      files: [
        ["novel-embd-installed-proof.mjs", "proof.mjs"],
        ["../../health-codec/tests/fixtures/phidgets.mjs", "phidgets.mjs"],
      ],
    }),
  ),
);
