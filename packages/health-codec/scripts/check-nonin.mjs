import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const root = new URL("../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const scope = await read("evidence/coverage/nonin-coverage.json"),
  pkg = await read("package.json"),
  meta = await read("src/integrations/nonin/integration.json");
assert.equal(scope.sourceAudit.manufacturer.revision, "4518-001-10 Rev J");
assert.deepEqual(
  scope.formats.map((f) => f.id),
  [1, 2, 7],
);
assert.equal(scope.packaging.runtimeDependencies, 0);
assert.equal(scope.packaging.implicitDownloads, 0);
assert.equal(scope.nativeTools, ".api.connection()");
assert.equal(scope.validation.physicalHardware, false);
assert.equal(meta.commonHandles[0].name, "noninDevice");
assert.ok(pkg.exports["./local/nonin"]);
for (const f of ["docs/home-health/NONIN.md", "evidence/coverage/nonin-coverage.json"])
  assert.ok(pkg.files.includes(f));
const icons = await read("assets/icons/source-manifest.json");
for (const icon of icons)
  assert.equal(
    createHash("sha256")
      .update(await readFile(new URL("assets/icons/" + icon.file, root)))
      .digest("hex"),
    icon.sha256,
  );
for (const f of [
  "src/local/nonin.ts",
  "dist/local/nonin.js",
  "dist/local/nonin.d.ts",
  "tests/consumer-nonin.ts",
  "tests/fixtures/nonin-reference.py",
  "tests/fixtures/nonin-reference.java",
])
  await stat(new URL(f, root));
const source = await readFile(
  new URL("src/integrations/nonin/codec.ts", root),
  "utf8",
);
assert.ok(
  !/from ['"](?:node:|device-decoder|brainflow|lsl|koffi)/.test(source),
);
console.log(
  JSON.stringify({
    integration: "nonin",
    formats: scope.formats.map((f) => f.id),
    icons: icons.length,
    sourcePins: 3,
    optionalBackends: 0,
    physicalAcceptance: false,
  }),
);
