import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { openClariusRaw } from "../dist/files/clarius.js";
const reference = JSON.parse(await readFile(process.argv[2], "utf8"));
assert.equal(reference.vectors.length, 96);
let frames = 0,
  samples = 0,
  bytes = 0;
for (const v of reference.vectors) {
  const raw = Uint8Array.from(Buffer.from(v.raw, "base64")),
    c = await openClariusRaw(raw, { kind: v.kind });
  assert.deepEqual(c.header, {
    id: v.header.id,
    numFrames: v.header.frames,
    numScanLines: v.header.lines,
    numSamplesPerLine: v.header.samples,
    sampleSizeInBytes: v.header.samplesize,
  });
  for (const expected of v.frames) {
    const r = await c.read();
    assert.equal(r.frame.timestampNs, BigInt(expected.timestamp));
    assert.deepEqual([...r.frame.samples], expected.values);
    frames++;
    samples += expected.values.length;
  }
  assert.equal((await c.read()).frame, null);
  await c.close();
  bytes += raw.length;
}
const result = {
  sourceCommit: reference.sourceCommit,
  numpyVersion: reference.numpyVersion,
  manufacturerReaderExecuted: true,
  recordings: 96,
  frames,
  samples,
  exactBytes: bytes,
  hardwareSdkImported: false,
  physicalHardware: false,
};
if (process.argv[3])
  await writeFile(process.argv[3], JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result));
