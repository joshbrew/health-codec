import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import {
  gazepointRecordFields,
  gazepointCommandIds,
} from "../dist/local/gazepoint.js";
const root = new URL("../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const coverage = await read("evidence/coverage/gazepoint-coverage.json");
assert.deepEqual(coverage.fields, gazepointRecordFields);
assert.deepEqual(coverage.commands, gazepointCommandIds);
assert.equal(coverage.recordFields, 66);
assert.equal(coverage.getIds, 43);
assert.equal(coverage.setIds, 36);
assert.equal(coverage.validation.physicalHardware, false);
const icons = await read("assets/icons/source-manifest.json");
for (const i of icons)
  assert.equal(
    createHash("sha256")
      .update(await readFile(new URL("assets/icons/" + i.file, root)))
      .digest("hex"),
    i.sha256,
  );
const pkg = await read("package.json");
assert.ok(pkg.exports["./local/gazepoint"]);
assert.ok(pkg.files.includes("docs/motion/GAZEPOINT.md"));
assert.ok(pkg.files.includes("evidence/coverage/gazepoint-coverage.json"));
assert.ok(!pkg.dependencies || !Object.keys(pkg.dependencies).length);
console.log(
  JSON.stringify({
    recordFields: 66,
    getIds: 43,
    setIds: 36,
    icons: icons.length,
    runtimeDependencies: 0,
    implicitDownloads: 0,
    physicalAcceptance: false,
  }),
);
