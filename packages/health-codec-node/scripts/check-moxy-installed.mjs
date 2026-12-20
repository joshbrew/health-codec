import { runInstalledPackageProof } from "./installed-package-proof.mjs";
console.log(
  JSON.stringify(
    await runInstalledPackageProof({
      name: "moxy-session",
      files: [
        ["moxy-installed-proof.mjs", "proof.mjs"],
        ["moxy-http-proof.mjs", "moxy-http-proof.mjs"],
        ["moxy-server-fixture.mjs", "moxy-server-fixture.mjs"],
      ],
    }),
  ),
);
