import assert from "node:assert/strict";
import { isAbsolute } from "node:path";
import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "./installed-package-proof.mjs";
const pythonPath = process.env.HEALTH_CODEC_TMSI_AUDIT_PYTHON;
assert.ok(
  pythonPath && isAbsolute(pythonPath),
  "Set HEALTH_CODEC_TMSI_AUDIT_PYTHON to existing absolute Python3.11+;nothing is downloaded.",
);
const report = await runInstalledPackageProof({
  name: "tmsi-final-audit",
  pythonPath,
  files: [
    ["tmsi-final-audit-proof.mjs", "proof.mjs"],
    ["tmsi-final-audit-http-proof.mjs", "tmsi-final-audit-http-proof.mjs"],
    ...["saga", "apex"].flatMap((model) => [
      [
        `tmsi-${model}-management-server-fixture.mjs`,
        `tmsi-${model}-management-server-fixture.mjs`,
      ],
      [`tmsi_${model}_fixture.py`, `tmsi_${model}_fixture.py`],
      [`tmsi_${model}_fake.py`, `tmsi_${model}_fake.py`],
    ]),
    ["plux-test-runtime.mjs", "plux-test-runtime.mjs"],
  ],
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
