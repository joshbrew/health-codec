import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { openAmtiBsf } from "../dist/files/amti.js";
const root = resolve(process.argv[2] ?? "../../.temp/amti-reference"),
  path = resolve(root, "AMTIdata.bsf"),
  reference = resolve(root, "independent.json");
execFileSync(
  "python",
  [
    fileURLToPath(new URL("./reference-amti.py", import.meta.url)),
    path,
    reference,
  ],
  { encoding: "utf8" },
);
const ref = JSON.parse(await readFile(reference, "utf8")),
  bytes = new Uint8Array(await readFile(path));
const c = await openAmtiBsf(bytes, {
  profile: "bsf105-968-948-le",
  source: {
    targetUserId: "authorized-reference",
    connectionId: "reference",
    deviceId: "public-fixture",
    transport: "file",
  },
  batchRows: 127,
});
const norm = (n) =>
  typeof n !== "number"
    ? n
    : Number.isNaN(n)
      ? "NaN"
      : n === Infinity
        ? "Infinity"
        : n === -Infinity
          ? "-Infinity"
          : Object.is(n, -0)
            ? "-0"
            : n;
const native = (v) =>
  Object.fromEntries(
    Object.entries(v)
      .filter(([k]) => k !== "raw")
      .map(([k, v]) => [k, Array.isArray(v) ? v.map(norm) : norm(v)]),
  );
let cells = 0,
  rows = 0,
  batches = 0;
try {
  const h = c.metadata();
  assert.deepEqual(native(h.main), ref.main);
  assert.deepEqual(h.instruments.map(native), ref.instruments);
  assert.equal(h.channels, ref.channels);
  assert.equal(h.sampleCount, ref.rows);
  assert.equal(
    createHash("sha256").update(h.raw).digest("hex"),
    ref.headerSha256,
  );
  const data = createHash("sha256");
  for (let r; (r = await c.read()) !== null;) {
    assert.equal(r.rowStart, rows);
    rows += r.rows;
    batches++;
    data.update(r.raw);
    for (const n of r.values) assert.equal(norm(n), ref.values[cells++]);
  }
  assert.equal(rows, ref.rows);
  assert.equal(cells, ref.cells);
  assert.equal(data.digest("hex"), ref.dataSha256);
} finally {
  await c.close();
}
const evidence = {
  file: "AMTIdata.bsf",
  gitBlob: ref.gitBlob,
  sha256: ref.sha256,
  headerSha256: ref.headerSha256,
  dataSha256: ref.dataSha256,
  headerBytes: ref.headerBytes,
  rows,
  channels: ref.channels,
  cells,
  batches,
  everyNativeHeaderFieldCompared: true,
  everyCellCompared: true,
  rawBytesCompared: true,
  independentPythonStdlib: true,
  transformations: 0,
  vendorCodeExecuted: false,
  physicalHardware: false,
};
await writeFile(
  resolve(root, "reference-evidence.json"),
  JSON.stringify(evidence, null, 2) + "\n",
);
console.log(JSON.stringify(evidence));
