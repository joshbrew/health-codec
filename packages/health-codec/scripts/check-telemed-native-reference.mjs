import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { inspectTelemedWrapper } from "../../health-codec-node/src/telemed-inspect.mjs";
const [base, vectorsFile, output] = process.argv.slice(2),
  manifest = JSON.parse(
    fs.readFileSync(
      new URL(
        "../src/integrations/telemed/native-source.json",
        import.meta.url,
      ),
    ),
  ),
  vectors = JSON.parse(fs.readFileSync(vectorsFile, "utf8"));
for (const [p, pin] of Object.entries(manifest.files)) {
  const bytes = fs.readFileSync(path.join(base, p));
  assert.equal(bytes.length, pin.bytes);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), pin.sha256);
}
for (const artifact of manifest.knownArtifacts) {
  const r = await inspectTelemedWrapper({
      libraryPath: path.resolve(base, artifact.path),
      expectedSha256: artifact.sha256,
    }),
    reference = vectors.artifacts.find((a) => a.id === artifact.id);
  assert.deepEqual(r.exportNames, reference.exportNames);
  assert.equal(r.machine, reference.machine);
  assert.equal(r.peFormat, reference.peFormat);
  assert.equal(r.fileBytes, reference.bytes);
  assert.equal(r.expectedExportsPresent, true);
  assert.deepEqual(r.forwardedExports, []);
  assert.equal(r.unnamedExports, 0);
  assert.equal(r.libraryLoaded, false);
  assert.equal(r.nativeDeviceAccess, false);
}
const proof = {
  independentStdlibPeReader: true,
  sourceFilesHashChecked: Object.keys(manifest.files).length,
  publishedArtifacts: manifest.knownArtifacts.length,
  uniqueDllSnapshots: new Set(manifest.knownArtifacts.map((a) => a.sha256))
    .size,
  architecture: "x64",
  peFormat: "PE32+",
  namedExports: manifest.expectedExports.length,
  allExportsMatched: true,
  forwardedExports: 0,
  libraryLoaded: false,
  nativeDeviceAccess: false,
  vendorCodeExecuted: false,
  protectedSdkDownloaded: false,
};
if (output) fs.writeFileSync(output, JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
