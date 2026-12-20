import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inspectTelemedWrapper } from "health-codec-node/telemed-inspect";
import { telemedPeFixture } from "./telemed-pe-fixture.mjs";
const dir = await mkdtemp(join(tmpdir(), "installed-telemed-inspection-"));
try {
  const path = join(dir, "synthetic.dll");
  await writeFile(path, telemedPeFixture());
  const r = await inspectTelemedWrapper({ libraryPath: path });
  assert.equal(r.architecture, "x64");
  assert.equal(r.exportNames[0], "return_RF_data");
  assert.equal(r.expectedExportsPresent, false);
  assert.equal(r.libraryLoaded, false);
  assert.equal(r.nativeDeviceAccess, false);
  console.log(
    JSON.stringify({
      fileOnlyInspection: true,
      typedOptionalEntry: true,
      peMetadata: true,
      libraryLoaded: false,
      nativeDeviceAccess: false,
      optionalBackendsInstalled: false,
    }),
  );
} finally {
  await rm(dir, { recursive: true, force: true });
}
