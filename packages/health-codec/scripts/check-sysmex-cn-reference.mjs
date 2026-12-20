import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import {
  parseSysmexCnMessage,
  sysmexCnResults,
  sysmexCnComments,
} from "../dist/clinical/sysmex-cn.js";
const input = JSON.parse(await readFile(process.argv[2], "utf8"));
assert.equal(input.vectors.length, 128);
const octets = new Set();
let bytes = 0;
for (const v of input.vectors) {
  const raw = Uint8Array.from(Buffer.from(v.bytes, "base64")),
    m = parseSysmexCnMessage(raw, { model: v.model }),
    r = sysmexCnResults(m)[0],
    c = sysmexCnComments(m);
  assert.deepEqual(m.original.raw, raw);
  assert.equal(r.native.value.raw, v.value);
  assert.equal(r.native.completedTime.raw, v.time);
  assert.equal(r.test.code, v.code);
  assert.equal(r.sampleKind, v.sampleKind);
  assert.equal(m.records[2].native.instrumentSpecimenId.raw, v.sample);
  assert.equal(c.length, 2);
  assert.equal(c[0].native.text.raw, v.qc);
  assert.equal(c[0].controlLot, c[1].controlLot);
  assert.equal(c[1].repetitionIndex, 1);
  octets.add(raw.find((b) => b >= 128));
  bytes += raw.length;
}
assert.equal(octets.size, 128);
const result = {
  independentPythonVectors: 128,
  highIsoOctets: 128,
  exactBytes: bytes,
  models: 4,
  repeatedControls: 256,
  vendorRuntimeExecuted: false,
  physicalHardware: false,
};
if (process.argv[3])
  await writeFile(process.argv[3], JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result));
