import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { decodeIntersonRf } from "../dist/local/interson.js";
const [base, vectorsFile, output] = process.argv.slice(2),
  vectors = JSON.parse(fs.readFileSync(vectorsFile, "utf8"));
let values = 0;
for (const f of vectors.frames) {
  const r = decodeIntersonRf(fs.readFileSync(path.join(base, f.path)), {
    format: f.format,
  });
  assert.equal(r.samples.length, f.count);
  assert.equal(createHash("sha256").update(r.raw).digest("hex"), f.sha256);
  assert.deepEqual([...r.samples.slice(0, 12)], f.first);
  assert.deepEqual([...r.samples.slice(-12)], f.last);
  let sum = 0,
    min = Infinity,
    max = -Infinity;
  for (let i = 0; i < r.samples.length; i++) {
    const word = (i * 73 + f.seed) & 65535,
      expected = word < 32768 ? word : word - 65536,
      n = r.samples[i];
    assert.equal(n, expected);
    sum += n;
    if (n < min) min = n;
    if (n > max) max = n;
  }
  assert.equal(sum, f.sum);
  assert.equal(min, f.min);
  assert.equal(max, f.max);
  values += r.samples.length;
}
const proof = {
  independentStdlibFixture: true,
  sourceHashesChecked: true,
  frames: vectors.frames.length,
  values,
  allSamplesCompared: true,
  rawHashesMatched: true,
  upstreamCodeExecuted: false,
  vendorSdk: false,
  physicalHardware: false,
};
if (output) fs.writeFileSync(output, JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
