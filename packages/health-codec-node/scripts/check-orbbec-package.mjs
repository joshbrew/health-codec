/** Orbbec v1/v2 workflows over the shared real offline tarball-install harness. */
import { runInstalledPackageProof } from "./installed-package-proof.mjs";
import { pythonPath } from "../tests/plux-test-runtime.mjs";
console.log(
  JSON.stringify(
    await runInstalledPackageProof({
      name: "orbbec",
      pythonPath,
      files: [
        ["orbbec-package-proof.mjs", "proof.mjs"],
        ["orbbec_fixture.py", "orbbec_fixture.py"],
        ["orbbec_v1_fixture.py", "orbbec_v1_fixture.py"],
      ],
    }),
    null,
    2,
  ),
);
