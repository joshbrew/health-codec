/** Source-research checks only;does not activate a device,read a database or claim an adapter. */
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
const core = new URL("../", import.meta.url),
  workspace = new URL("../../", core),
  read = async (base, path) =>
    JSON.parse(await readFile(new URL(path, base), "utf8"));
const audit = await read(core, "evidence/audits/heartmath-source-audit.json"),
  pkg = await read(core, "package.json");
assert.equal(audit.adapterImplemented, false);
assert.deepEqual(audit.publicEntries, []);
assert.equal(audit.sources.length, 3);
assert.equal(audit.manufacturerSources.length, 5);
await stat(new URL(audit.guide, core));
assert.ok(pkg.files.includes("evidence/audits/heartmath-source-audit.json"));
assert.ok(pkg.files.includes(audit.guide));
let hashed = 0;
if (process.argv.includes("--sources")) {
  const folder = process.argv[process.argv.indexOf("--sources") + 1];
  assert.ok(folder);
  for (const source of audit.sources) {
    assert.ok(!/[\\/]/.test(source.file));
    const bytes = await readFile(resolve(folder, source.file));
    assert.equal(bytes.length, source.bytes);
    assert.equal(
      createHash("sha256").update(bytes).digest("hex"),
      source.sha256,
    );
    assert.equal(source.executed, false);
    assert.equal(source.packaged, false);
    hashed++;
  }
}
let mirrors = 0;
if (process.argv.includes("--work-state")) {
  const paths = [
      "docs/health-codec-integration-backlog.json",
      "docs/device-coverage-inventory.json",
      "docs/device-api-progress.json",
      "docs/health-codec-typed-unified-progress.json",
    ],
    docs = await Promise.all(paths.map((p) => read(workspace, p))),
    work = docs[0].heartmath_direct_work;
  for (const doc of docs) assert.deepEqual(doc.heartmath_direct_work, work);
  mirrors = docs.length;
  assert.ok(work.sourceRecords >= 3);
}
console.log(
  JSON.stringify({
    sourceRecords: 3,
    hashedSources: hashed,
    workStateMirrors: mirrors,
    historicalSourceRecordOnly: true,
    vendorCodeExecuted: false,
  }),
);
