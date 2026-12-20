import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import { mindrayAseriesCatalog } from "../dist/clinical/mindray-a-series.js";
assert.ok(
  process.argv[2],
  "Supply the pinned manufacturer PDF path;the manual is not bundled.",
);
const r = spawnSync(
  process.env.HEALTH_CODEC_REFERENCE_PYTHON ?? "python",
  [
    fileURLToPath(new URL("./reference-a-series-catalog.py", import.meta.url)),
    process.argv[2],
  ],
  { encoding: "utf8", windowsHide: true, timeout: 30000, maxBuffer: 1048576 },
);
assert.equal(r.status, 0, r.error?.message ?? r.stderr);
const source = JSON.parse(r.stdout);
assert.deepEqual(mindrayAseriesCatalog, source.terms);
const report = {
  sourceSha256: source.sourceSha256,
  sourceRows: source.sourceRows,
  functionalTerms: source.terms.length,
  kinds: source.kinds,
  independentPdfExtraction: true,
  vendorRuntimeExecuted: false,
  optionalRuntimeBackends: 0,
  physicalHardware: false,
};
if (process.argv[3])
  await writeFile(process.argv[3], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
