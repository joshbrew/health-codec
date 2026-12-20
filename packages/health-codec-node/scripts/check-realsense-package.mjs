/** RealSense workflow over a shared real offline tarball-install harness. */
import { runInstalledPackageProof } from "./installed-package-proof.mjs";
import { pythonPath } from "../tests/plux-test-runtime.mjs";
console.log(
  JSON.stringify(
    await runInstalledPackageProof({
      name: "realsense",
      pythonPath,
      files: [
        ["realsense-package-proof.mjs", "proof.mjs"],
        ["realsense_fixture.py", "realsense_fixture.py"],
      ],
    }),
    null,
    2,
  ),
);
