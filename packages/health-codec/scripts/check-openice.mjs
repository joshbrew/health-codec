/** Offline implementation/source/icon provenance. No runtime/backend/network dependency. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../", import.meta.url),
  hash = (b) => createHash("sha256").update(b).digest("hex");
const evidence = JSON.parse(
  await readFile(new URL("evidence/coverage/openice-coverage.json", root), "utf8"),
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
const model = JSON.parse(
  await readFile(
    new URL("src/integrations/openice/schema/types.json", root),
    "utf8",
  ),
);
assert.equal(model.sourceCommit, evidence.sourceAudit.commit);
assert.equal(
  model.sourceSha256,
  hash(
    await readFile(new URL("src/integrations/openice/schema/ice.idl", root)),
  ),
);
assert.equal(Object.keys(model.definitions).length, 39);
assert.equal(Object.keys(model.topics).length, 13);
const core = await readFile(
  new URL("src/integrations/openice/schema/published-types.xml", root),
);
assert.equal(
  hash(core),
  hash(
    await readFile(
      new URL(
        "../health-codec-node/tests/fixtures/openice/upstream-types.xml",
        root,
      ),
    ),
  ),
);
const icons = JSON.parse(
  await readFile(new URL("assets/icons/source-manifest.json", root), "utf8"),
);
for (const icon of icons)
  assert.equal(
    hash(await readFile(new URL("assets/icons/" + icon.file, root))),
    icon.sha256,
    icon.file,
  );
console.log(
  JSON.stringify({
    definitions: 39,
    readTopics: 13,
    sourceDigests: evidence.sourceAudit.bundled.length,
    implementationDigests: evidence.implementationFiles.length,
    icons: icons.length,
    runtimeDependencies: 0,
    networkRequests: 0,
  }),
);
