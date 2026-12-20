import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const root = new URL("../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const astm = await read("evidence/coverage/astm-coverage.json"),
  atellica = await read("evidence/coverage/atellica-coverage.json"),
  cobas = await read("evidence/coverage/cobas-c311-coverage.json"),
  fields = await read("src/integrations/atellica/fields.json"),
  pkg = await read("package.json");
assert.equal(Object.keys(fields.records).length, 13);
assert.equal(
  Object.values(fields.records).reduce((n, r) => n + r.fields.length, 0),
  73,
);
assert.equal(atellica.namedFieldMappings, 73);
assert.equal(
  atellica.sourceAudit.fieldInventorySha256,
  createHash("sha256")
    .update(
      await readFile(new URL("src/integrations/atellica/fields.json", root)),
    )
    .digest("hex"),
);
assert.equal(astm.sourceAudit.reference.actualExecuted, true);
assert.equal(astm.sourceAudit.reference.checksumVectors, 2048);
assert.equal(astm.packaging.runtimeDependencies, 0);
assert.equal(atellica.packaging.implicitDownloads, 0);
assert.equal(atellica.validation.physicalHardware, false);
assert.equal(cobas.namedFieldMappings, 83);
assert.equal(cobas.validation.physicalHardware, false);
assert.equal(cobas.packaging.runtimeDependencies, 0);
assert.equal(cobas.packaging.implicitDownloads, 0);
assert.equal(
  cobas.sourceAudit.fieldInventorySha256,
  createHash("sha256")
    .update(await readFile(new URL(cobas.sourceAudit.fieldInventory, root)))
    .digest("hex"),
);
for (const id of ["astm", "atellica", "cobas-c311"]) {
  assert.ok(pkg.exports["./clinical/" + id]);
  for (const f of ["docs/clinical/" + id.toUpperCase() + ".md", "evidence/coverage/" + id + "-coverage.json"])
    assert.ok(pkg.files.includes(f));
  for (const f of [
    "dist/clinical/" + id + ".js",
    "dist/clinical/" + id + ".d.ts",
    "src/integrations/" + id + "/integration.json",
  ])
    await stat(new URL(f, root));
}
const compiled = await readFile(
  new URL("dist/clinical/atellica.js", root),
  "utf8",
);
assert.ok(compiled.includes('from "./astm.js"'));
assert.ok(!compiled.includes("class AstmError"));
assert.ok(!/from ["'](?:node:|astm|device-decoder|koffi)/.test(compiled));
const cobasCompiled = await readFile(
  new URL("dist/clinical/cobas-c311.js", root),
  "utf8",
);
assert.ok(cobasCompiled.includes('from "./astm.js"'));
assert.ok(!cobasCompiled.includes("class AstmError"));
assert.ok(!/from ["'](?:node:|astm|device-decoder|koffi)/.test(cobasCompiled));
const cobasFields = await read(cobas.sourceAudit.fieldInventory);
assert.equal(Object.keys(cobasFields.records).length, 14);
assert.equal(
  Object.values(cobasFields.records).reduce((n, r) => n + r.fields.length, 0),
  83,
);
const icons = await read("assets/icons/source-manifest.json");
for (const i of icons)
  assert.equal(
    createHash("sha256")
      .update(await readFile(new URL("assets/icons/" + i.file, root)))
      .digest("hex"),
    i.sha256,
  );
console.log(
  JSON.stringify({
    integrations: ["astm", "atellica", "cobas-c311"],
    recordKinds: 13,
    fieldMappings: 73,
    cobasRecordKinds: 14,
    cobasFieldMappings: 83,
    icons: icons.length,
    sharedCanonicalAstmRuntime: true,
    implicitDownloads: 0,
    physicalAcceptance: false,
  }),
);
