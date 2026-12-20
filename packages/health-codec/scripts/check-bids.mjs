/** Offline source/implementation/icon provenance; no backend or network. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../", import.meta.url),
  hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const evidence = JSON.parse(
  await readFile(new URL("evidence/coverage/bids-coverage.json", root), "utf8"),
);
for (const item of [
  ...evidence.implementationFiles,
  ...evidence.sourceAudit.bundled,
])
  assert.equal(
    hash(await readFile(new URL(item.path, root))),
    item.sha256,
    item.path,
  );
const schema = JSON.parse(
  await readFile(new URL("src/integrations/bids/schema.json", root), "utf8"),
);
assert.equal(schema.sourceCommit, evidence.sourceAudit.commit);
assert.equal(schema.sourceSha256, evidence.sourceAudit.schemaSha256);
assert.equal(Object.keys(schema.metadata).length, 451);
assert.equal(
  new Set(Object.values(schema.metadata).map((x) => x.name)).size,
  441,
);
assert.equal(Object.keys(schema.entities).length, 35);
for (const icon of JSON.parse(
  await readFile(new URL("assets/icons/source-manifest.json", root), "utf8"),
))
  assert.equal(
    hash(await readFile(new URL("assets/icons/" + icon.file, root))),
    icon.sha256,
    icon.file,
  );
console.log(
  JSON.stringify({
    bids: schema.bidsVersion,
    metadataDefinitions: 451,
    typedFields: 441,
    entities: 35,
    implementationDigests: evidence.implementationFiles.length,
    sourceSnapshots: evidence.sourceAudit.bundled.length,
    runtimeDependencies: 0,
    networkRequests: 0,
  }),
);
