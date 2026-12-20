import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const cwd = fileURLToPath(new URL("../", import.meta.url));
const run = (files) => {
  const r = spawnSync(
    process.execPath,
    ["--test", "--test-reporter=tap", ...files.map((f) => "tests/" + f)],
    { cwd, encoding: "utf8", windowsHide: true, timeout: 30000 },
  );
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return Number(r.stdout.match(/# tests (\d+)/)[1]);
};
const fresh = run(["senseglove.test.mjs"]),
  affected = run([
    "bhaptics.test.mjs",
    "haptics-cleanup.test.mjs",
    "openxr-pcm.test.mjs",
  ]),
  result = {
    newFocusedTests: fresh,
    affectedRegressionTests: affected,
    totalPassed: fresh + affected,
  };
if (process.env.HEALTH_CODEC_SENSEGLOVE_TEST_EVIDENCE)
  await writeFile(
    process.env.HEALTH_CODEC_SENSEGLOVE_TEST_EVIDENCE,
    JSON.stringify(result, null, 2) + "\n",
  );
console.log(JSON.stringify(result));
