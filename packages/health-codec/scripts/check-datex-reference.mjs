import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import {
  decodeDatexRecord,
  createDatexFramer,
} from "../dist/clinical/datex.js";
const r = spawnSync(
  process.env.PYTHON ?? "python",
  [fileURLToPath(new URL("./reference-datex.py", import.meta.url))],
  { encoding: "utf8", maxBuffer: 2097152, windowsHide: true },
);
assert.equal(r.status, 0, r.stderr);
const vectors = JSON.parse(r.stdout).vectors,
  hash = createHash("sha256");
let words = 0,
  bytes = 0;
for (const v of vectors) {
  const raw = Uint8Array.from(Buffer.from(v.record, "hex")),
    wire = Uint8Array.from(Buffer.from(v.wire, "hex")),
    o = { profile: "datex-dri-40byte" },
    d = decodeDatexRecord(raw, o),
    f = createDatexFramer(o);
  const chunks = [];
  for (let i = 0; i < wire.length; i += 7)
    chunks.push(...f.push(wire.subarray(i, i + 7)));
  f.finish();
  assert.equal(chunks.length, 1);
  assert.equal(chunks[0].checksum, v.checksum);
  assert.deepEqual(chunks[0].record.raw, raw);
  assert.equal(d.header.recordNumber, v.checksum);
  const w = d.subrecords[0];
  assert.equal(w.kind, "waveform");
  assert.equal(w.descriptor.type, v.type);
  assert.equal(w.samples.length, 256);
  for (let i = 0; i < 256; i++) assert.equal(w.samples[i], v.first + i);
  words += w.samples.length;
  bytes += raw.length + wire.length;
  hash.update(raw);
  hash.update(wire);
}
assert.equal(words, 65536);
const result = {
  independentRecords: vectors.length,
  signedWords: words,
  checksumOctets: 256,
  recordAndWireBytes: bytes,
  sha256: hash.digest("hex"),
  synthetic: true,
  physicalHardware: false,
  optionalBackends: 0,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result));
