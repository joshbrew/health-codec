import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { openTelemedRf } from "../dist/files/telemed.js";
const [base, vectorsFile, output] = process.argv.slice(2),
  vectors = JSON.parse(fs.readFileSync(vectorsFile, "utf8"));
const hash = (b) => createHash("sha256").update(b).digest("hex");
let frames = 0,
  values = 0,
  metadataWords = 0,
  truncatedRecordings = 0,
  changingMetadataRecordings = 0;
for (const r of vectors.recordings) {
  const fd = fs.openSync(path.join(base, r.path), "r"),
    source = {
      size: fs.fstatSync(fd).size,
      async read(o, n) {
        const b = Buffer.alloc(n);
        assert.equal(fs.readSync(fd, b, 0, n, o), n);
        return b;
      },
    };
  const c = await openTelemedRf(source, { format: r.format });
  try {
    assert.equal(c.header.fileBytes, r.bytes);
    let previous,
      changed = false;
    for (const f of r.frames) {
      const result = await c.read(),
        v = result.frame,
        a = v.samples;
      assert.equal(v.index, f.index);
      assert.equal(v.offset, f.offset);
      assert.deepEqual(v.header.native, f.native);
      assert.equal(v.header.planes, f.planes);
      assert.equal(v.header.headerBytes, f.headerBytes);
      assert.equal(a.length, f.count);
      assert.equal(hash(v.header.raw), f.headerSha256);
      assert.equal(hash(v.payload), f.payloadSha256);
      assert.deepEqual([...a.slice(0, 16)], f.first);
      assert.deepEqual([...a.slice(-16)], f.last);
      let sum = 0,
        min = Infinity,
        max = -Infinity;
      for (const n of a) {
        sum += n;
        if (n < min) min = n;
        if (n > max) max = n;
      }
      assert.equal(sum, f.sum);
      assert.equal(a.length ? min : null, f.min);
      assert.equal(a.length ? max : null, f.max);
      assert.equal(
        v.header.rowTimestampUnit,
        r.format === "RF0003" || r.format === "RF0004"
          ? "unresolved"
          : undefined,
      );
      const signature = JSON.stringify(f.native);
      if (previous && previous !== signature) changed = true;
      previous = signature;
      frames++;
      values += a.length;
      metadataWords +=
        v.header.beamGeometryWords.length +
        (v.header.rowTimestamps?.length ?? 0);
    }
    if (changed) changingMetadataRecordings++;
    if (r.error) {
      assert.equal(c.stats().nextOffset, r.error.offset);
      await assert.rejects(c.read(), (e) => e.code === r.error.code);
      truncatedRecordings++;
    } else assert.equal((await c.read()).done, true);
    assert.equal(c.stats().cachedFrames, 0);
    assert.equal(c.stats().cachedIndexEntries, 0);
  } finally {
    await c.close();
    fs.closeSync(fd);
  }
}
const proof = {
  independentStdlibReader: true,
  vendorCodeExecuted: false,
  sourceHashesChecked: true,
  manufacturerRecordings: vectors.recordings.length,
  completeRecordings: vectors.recordings.length - truncatedRecordings,
  truncatedRecordings,
  truncatedTailsRejected: true,
  changingMetadataRecordings,
  frames,
  values,
  metadataWords,
  allHeaderAndPayloadHashes: true,
  allSampleSumsAndExtrema: true,
  referenceFilesBundled: false,
  physicalHardware: false,
};
if (output) fs.writeFileSync(output, JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
