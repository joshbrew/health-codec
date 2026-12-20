import { runInstalledPackageProof } from "./installed-package-proof.mjs";
console.log(
  JSON.stringify(
    await runInstalledPackageProof({
      name: "device-access",
      files: [
        ["device-access-proof.mjs", "proof.mjs"],
        ["../../health-codec/tests/fixtures/reference.edf", "reference.edf"],
        ["device-access-consumer.ts", "consumer.ts"],
      ],
      typecheck: true,
    }),
  ),
);
