/** Explicit offline source audit. Pass the version-pinned public schema.json; no downloads or source execution. */
import fs from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const target = new URL("../src/integrations/bids/schema.json", import.meta.url),
  expected = JSON.parse(fs.readFileSync(target));
const path = process.argv[2];
if (!path) throw Error("Pass the audited BIDS v1.11.2 schema.json path");
const bytes = fs.readFileSync(path),
  source = JSON.parse(bytes);
assert.equal(
  createHash("sha256").update(bytes).digest("hex"),
  expected.sourceSha256,
);
assert.equal(source.bids_version, "1.11.2");
assert.equal(source.schema_version, "2.0.0");
const metadata = structuredClone(source.objects.metadata);
let corrections = 0;
function correct(value) {
  if (!value || typeof value !== "object") return;
  // 1.11.2 compiled schema uses ContainerType/Tag/URI as property keys, while the normative text and examples use Type/Tag/URI.
  if (
    value.properties &&
    Object.keys(value.properties).join(",") ===
      "ContainerType,ContainerTag,ContainerURI"
  ) {
    value.properties = Object.fromEntries(
      Object.entries(value.properties).map(([key, v]) => [
        key.replace("Container", ""),
        v,
      ]),
    );
    corrections++;
  }
  for (const v of Object.values(value))
    if (v && typeof v === "object")
      if (Array.isArray(v)) v.forEach(correct);
      else correct(v);
}
Object.values(metadata).forEach(correct);
const actual = {
  bidsVersion: source.bids_version,
  schemaVersion: source.schema_version,
  sourceCommit: "fbe1af9aa1fa1bb32811d0e5f4be4bee3130bc3b",
  sourceSha256: expected.sourceSha256,
  metadata,
  entities: source.objects.entities,
  entityOrder: source.rules.entities,
  extensions: Object.values(source.objects.extensions)
    .map((x) => x.value)
    .filter((x) => typeof x === "string" && x.startsWith(".")),
  datasetFields: Object.keys(
    source.rules.json.dataset.dataset_description.fields,
  ),
};
if (process.argv.includes("--check")) assert.deepEqual(actual, expected);
else fs.writeFileSync(target, JSON.stringify(actual, null, 2) + "\n");
console.log(
  JSON.stringify({
    bids: source.bids_version,
    definitions: Object.keys(metadata).length,
    normativeContainerCorrections: corrections,
    check: process.argv.includes("--check"),
  }),
);
