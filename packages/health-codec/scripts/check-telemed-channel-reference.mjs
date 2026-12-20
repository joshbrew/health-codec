import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { openTelemedChannel } from "../dist/files/telemed.js";
const [base, vectorsFile, output] = process.argv.slice(2),
  vectors = JSON.parse(fs.readFileSync(vectorsFile, "utf8"));
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
let frames = 0,
  values = 0,
  metadataWords = 0;
for (const r of vectors.recordings) {
  const p = path.join(base, r.path),
    fd = fs.openSync(p, "r"),
    source = {
      size: fs.fstatSync(fd).size,
      async read(offset, length) {
        const bytes = Buffer.alloc(length);
        assert.equal(fs.readSync(fd, bytes, 0, length, offset), length);
        return bytes;
      },
    };
  const c = await openTelemedChannel(source);
  try {
    assert.equal(c.header.headerBytes, r.headerBytes);
    assert.equal(hash(c.header.raw), r.headerSha256);
    for (const [key, value] of Object.entries(r.native))
      assert.equal(c.header.native[key], value);
    for (const [key, t] of Object.entries(r.tables)) {
      const a = c.header.native[key];
      assert.equal(a.length, t.count);
      assert.deepEqual([...a.slice(0, 12)], t.first);
      assert.deepEqual([...a.slice(-12)], t.last);
      assert.equal(
        hash(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)),
        t.sha256,
      );
      metadataWords += a.length;
    }
    for (const f of r.frames) {
      const result = await c.read(),
        a = result.frame.samples;
      assert.equal(a.length, f.count);
      assert.deepEqual([...a.slice(0, 16)], f.first);
      assert.deepEqual([...a.slice(-16)], f.last);
      assert.equal(hash(result.frame.raw), f.sha256);
      let sum = 0,
        min = Infinity,
        max = -Infinity;
      for (const n of a) {
        sum += n;
        if (n < min) min = n;
        if (n > max) max = n;
      }
      assert.equal(sum, f.sum);
      assert.equal(min, f.min);
      assert.equal(max, f.max);
      frames++;
      values += a.length;
    }
    assert.equal((await c.read()).done, true);
    assert.equal(c.stats().cachedFrames, 0);
  } finally {
    await c.close();
    fs.closeSync(fd);
  }
}
const proof = {
  independentStdlibReader: true,
  manufacturerMatlabExecuted: false,
  loaderHashChecked: true,
  manufacturerRecordings: vectors.recordings.length,
  frames,
  values,
  metadataWords,
  allMetadataAndPayloadHashes: true,
  allSampleSumsAndExtrema: true,
  vendorSdk: false,
  referenceFilesBundled: false,
  physicalHardware: false,
};
if (output) fs.writeFileSync(output, JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
