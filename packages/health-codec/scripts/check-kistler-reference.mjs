import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { openKistlerDat, KistlerError } from "../dist/files/kistler.js";
const dir = resolve(process.argv[2] ?? "../../.temp/kistler-reference"),
  path = resolve(dir, "DLL1.dat"),
  reference = resolve(dir, "independent.json");
execFileSync(
  "python",
  [
    fileURLToPath(new URL("./reference-kistler.py", import.meta.url)),
    path,
    reference,
  ],
  { encoding: "utf8" },
);
const expected = JSON.parse(await readFile(reference, "utf8")),
  bytes = new Uint8Array(await readFile(path)),
  sha = (b) => createHash("sha256").update(b).digest("hex");
const c = await openKistlerDat(bytes, {
  profile: "observed-dll1-planar-f32-le",
  source: {
    targetUserId: "authorized-reference",
    connectionId: "reference",
    deviceId: "public-fixture",
    transport: "file",
  },
  batchRows: 127,
});
let rows = 0,
  batches = 0,
  cells = 0;
const reconstructed = new Uint8Array(bytes.length - c.metadata().dataOffset);
try {
  const h = c.metadata(),
    native = (v) =>
      v instanceof Uint8Array
        ? Buffer.from(v).toString("hex")
        : Array.isArray(v)
          ? v.map(native)
          : v && typeof v === "object"
            ? Object.fromEntries(
                Object.entries(v).map(([k, x]) => [k, native(x)]),
              )
            : v;
  assert.deepEqual(native(h), expected.header);
  for (let b; (b = await c.read()) !== null;) {
    assert.equal(b.rowStart, rows);
    assert.equal(b.header, h);
    for (const range of b.ranges) {
      const raw = b.raw.subarray(
        range.batchByteOffset,
        range.batchByteOffset + range.length,
      );
      assert.deepEqual(
        raw,
        bytes.subarray(range.fileOffset, range.fileOffset + range.length),
      );
      reconstructed.set(raw, range.fileOffset - h.dataOffset);
    }
    for (let ch = 0; ch < 8; ch++)
      for (let j = 0; j < b.rows; j++) {
        assert.equal(
          b.values[ch * b.rows + j],
          expected.values[ch * h.sampleCount + rows + j],
        );
        cells++;
      }
    rows += b.rows;
    batches++;
  }
  assert.equal(rows, 500);
  assert.equal(cells, 4000);
  assert.equal(sha(reconstructed), sha(bytes.subarray(h.dataOffset)));
  // Original BTK vectors use negated reaction values. Native output keeps the source sign.
  assert.ok(Math.abs(expected.values[0] - 0.203036) < 1e-5);
  assert.ok(Math.abs(expected.values[7 * 500 + 499] - 68.582993) < 1e-5);
} finally {
  await c.close();
}
const multi = new Uint8Array(await readFile(resolve(dir, "BioWare17.dat")));
assert.equal(
  sha(multi),
  "0400e54a309af49e685ce8e1f02ce244390868a4537459c99b07e6d600c45a25",
);
await assert.rejects(
  openKistlerDat(multi, {
    profile: "observed-dll1-planar-f32-le",
    source: c.source,
  }),
  (e) => e instanceof KistlerError && e.code === "unsupported",
);
const proof = {
  file: "DLL1.dat",
  gitBlob: "5abffc4b8bbdcff93b083a94649a7e5b207af3bb",
  sha256: sha(bytes),
  headerBytes: 701,
  headerSha256: sha(bytes.subarray(0, 701)),
  dataSha256: sha(reconstructed),
  rows,
  cells,
  channels: 8,
  batches,
  everyHeaderFieldCompared: true,
  everyCellCompared: true,
  exactRangeBytesCompared: true,
  originalPolarity: true,
  multiDeviceFileRejected: true,
  independentPythonStdlib: true,
  vendorCodeExecuted: false,
  physicalHardware: false,
};
await writeFile(
  resolve(dir, "reference-evidence.json"),
  JSON.stringify(proof, null, 2) + "\n",
);
console.log(JSON.stringify(proof));
