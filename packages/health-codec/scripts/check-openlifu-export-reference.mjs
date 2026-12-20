import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { parseOpenLifuExport } from "../dist/files/openlifu.js";
const r = JSON.parse(await readFile(process.argv[2], "utf8")),
  source = await readFile(
    new URL("../src/integrations/openlifu/export-types.ts", import.meta.url),
    "utf8",
  );
// These19 source declarations deliberately use flat Native<{optional fields}> records.
// A new declaration form must update this audit,not silently bypass source parity.
let expectedFields = 0;
for (const m of r.models) {
  const match = new RegExp(
    "export type " + m.type + "\\s*=\\s*Native\\s*<\\s*\\{([^}]*)\\}\\s*>",
  ).exec(source);
  assert.ok(match, m.type + " flat native record");
  const fields = [...match[1].matchAll(/\b([A-Za-z_]\w*)\?\s*:/g)]
    .map((x) => x[1])
    .sort();
  assert.deepEqual(fields, m.fields.slice().sort(), m.type);
  expectedFields += m.fields.length;
}
assert.equal(r.runVectors.length, 256);
for (const v of r.runVectors) {
  const d = parseOpenLifuExport("run", v.raw);
  assert.equal(d.raw, v.raw);
  assert.deepEqual({ ...d.native }, v.expected);
}
const report = {
  sourceCommit: r.sourceCommit,
  modelFieldSets: r.models.length,
  expectedFields,
  runVectors: r.runVectors.length,
  pureUpstreamRunClassExecuted: r.pureUpstreamRunClassExecuted,
  stdlibEncoderSubstituted: r.stdlibEncoderSubstituted,
  planningRuntimeImported: false,
  physicalHardware: false,
};
if (process.argv[3])
  await writeFile(process.argv[3], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
