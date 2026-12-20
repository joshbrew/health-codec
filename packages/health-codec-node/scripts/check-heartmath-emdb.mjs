import { writeFile } from "node:fs/promises";
import { runInstalledPackageProof } from "./installed-package-proof.mjs";
if (!process.env.HEALTH_CODEC_PYTHON_PATH)
  throw Error(
    "Set HEALTH_CODEC_PYTHON_PATH to a host Python with signed64 incremental SQLite support",
  );
const report = await runInstalledPackageProof({
  name: "heartmath-emdb",
  pythonPath: process.env.HEALTH_CODEC_PYTHON_PATH,
  files: [
    ["heartmath-emdb-proof.mjs", "proof.mjs"],
    [
      "../../health-codec/tests/fixtures/heartmath-emdb.mjs",
      "heartmath-emdb-source.mjs",
    ],
    ...[
      "heartmath-emdb-server-fixture.mjs",
      "heartmath-emdb-http-proof.mjs",
      "heartmath-emdb-fixture.mjs",
      "heartmath-emdb-build.py",
    ].map((n) => [n, n]),
  ],
});
if (process.argv[2])
  await writeFile(
    process.argv[2],
    JSON.stringify(report, null, 2) + "\n",
    "utf8",
  );
console.log(JSON.stringify(report, null, 2));
