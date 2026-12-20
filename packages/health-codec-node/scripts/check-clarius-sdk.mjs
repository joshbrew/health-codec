import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { inspectClariusCast } from "../src/clarius.mjs";
const [pythonExecutable, libraryPath, storeDir, output] = process.argv.slice(2);
if (!pythonExecutable || !libraryPath || !storeDir)
  throw Error(
    "Supply absolute Python, trusted Cast13.1 library and existing temporary security-key directory. No endpoint is used.",
  );
const sha = createHash("sha256")
    .update(await readFile(libraryPath))
    .digest("hex"),
  info = await inspectClariusCast({
    pythonExecutable,
    libraryPath,
    librarySha256: sha,
  });
assert.equal(info.closeResult.forced, false);
assert.equal(info.closeResult.processExited, true);
const test = spawnSync(
  pythonExecutable,
  [
    "-B",
    fileURLToPath(
      new URL("../tests/clarius-sdk-initialize.py", import.meta.url),
    ),
    libraryPath,
    sha,
    storeDir,
  ],
  { windowsHide: true, timeout: 15000, maxBuffer: 1048576, encoding: "utf8" },
);
assert.equal(
  test.status,
  0,
  "Explicit SDK initialization check did not finish cleanly",
);
const initialized = JSON.parse(test.stdout);
assert.equal(initialized.initStatus, 0);
assert.equal(initialized.destroyStatus, 0);
assert.equal(initialized.callbackRoots, 9);
const manifest = JSON.parse(
  await readFile(
    new URL(
      "../../health-codec/src/integrations/clarius/source.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
for (const name of ["cast.h", "cast_cb.h", "cast_def.h"]) {
  const bytes = (
    await readFile(join(dirname(libraryPath), "cast", name), "utf8")
  ).replaceAll("\r\n", "\n");
  assert.equal(
    createHash("sha256").update(bytes).digest("hex"),
    manifest.repositories.cast.files["include/cast/" + name].localSha256,
  );
}
const report = {
  installedHeadersMatchPinnedSource: 3,
  runtime: info.runtime,
  inspectionWithoutConnect: true,
  initialized,
  actualVendorSdk: true,
  physicalProbe: false,
  endpointContacted: false,
};
if (output) await writeFile(output, JSON.stringify(report, null, 2) + "\n");
console.log(
  JSON.stringify({
    actualVendorSdk: true,
    initStatus: 0,
    destroyStatus: 0,
    physicalProbe: false,
    endpointContacted: false,
  }),
);
