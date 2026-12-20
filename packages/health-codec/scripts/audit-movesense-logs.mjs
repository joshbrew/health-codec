// Development-only comparison against a separately obtained, pinned vendor test corpus and reference JSONL.
// The vendor converter uses eval for modifiers: run it ONLY against its own trusted public fixtures.
import { readFile, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { readMovesenseLog } from "../dist/local/movesense.js";

const [referencePath, expectedPath, reportPath] = process.argv.slice(2);
if (!referencePath || !expectedPath)
  throw Error(
    "Usage: node scripts/audit-movesense-logs.mjs <sbem-tools-reference> <reference-jsonl-directory> [report.json]",
  );
const reference = resolve(referencePath),
  expected = resolve(expectedPath);
const commit = execFileSync("git", ["-C", reference, "rev-parse", "HEAD"], {
  encoding: "utf8",
  windowsHide: true,
}).trim();
assert.equal(commit, "0dad8d899debeabff7ebeac88ee47ebefacda6a9");
const fixture = JSON.parse(
  await readFile(
    new URL("../tests/fixtures/movesense-logs.json", import.meta.url),
    "utf8",
  ),
);
const leaves = (value) =>
  value !== null && typeof value === "object"
    ? Object.values(value).flatMap(leaves)
    : [value];
const report = {
  referenceCommit: commit,
  files: [],
  records: 0,
  values: 0,
  physicalDevice: false,
};
for (const f of fixture.files) {
  const bytes = await readFile(join(reference, "tests", f.file));
  assert.equal(
    createHash("sha256").update(bytes).digest("hex"),
    f.sourceSha256,
    f.file + " source hash",
  );
  const options = f.descriptorsHex
    ? {
        descriptors: await readFile(join(reference, "tests", "test2_desc.bin")),
      }
    : {};
  const rows = (
    await readFile(
      join(expected, "movesense-expected-" + f.file + ".jsonl"),
      "utf8",
    )
  )
    .trim()
    .split(/\r?\n/)
    .map(JSON.parse);
  let records = 0,
    values = 0;
  for (const entry of readMovesenseLog(bytes, options)) {
    if (entry.kind !== "data") continue;
    assert.equal(entry.data.status, "decoded", f.file);
    const actual = entry.data.fields
      .filter(
        (f) => f.kind === "value" && !f.descriptor.path?.startsWith("+Samples"),
      )
      .map((f) => {
        assert.notEqual(
          f.validity,
          "unsupported-conversion",
          f.descriptor.path,
        );
        if (typeof f.value === "bigint") {
          assert.ok(
            f.value >= BigInt(Number.MIN_SAFE_INTEGER) &&
              f.value <= BigInt(Number.MAX_SAFE_INTEGER),
            "Reference JSON numeric comparison cannot validate unsafe64-bit values",
          );
          return Number(f.value);
        }
        return f.value;
      });
    assert.deepEqual(
      actual,
      leaves(rows[records]),
      `${f.file} record ${records}`,
    );
    values += actual.length;
    records++;
  }
  assert.equal(records, rows.length, f.file + " record count");
  report.files.push({ file: f.file, sha256: f.sourceSha256, records, values });
  report.records += records;
  report.values += values;
}
if (reportPath)
  await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
