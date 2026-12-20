import { runInstalledPackageProof } from "./installed-package-proof.mjs";
import { pythonPath } from "../tests/plux-test-runtime.mjs";
process.env.HEALTH_CODEC_PYTHON_PATH = pythonPath;
console.log(
  JSON.stringify(
    await runInstalledPackageProof({
      name: "bertec-controls",
      files: [
        ["bertec-controls-installed-proof.mjs", "proof.mjs"],
        ["bertec_fixture.py", "bertec_fixture.py"],
        [
          "../../health-codec/tests/fixtures/bertec-reference.json",
          "bertec-reference.json",
        ],
      ],
    }),
  ),
);
