import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import {
  mindrayAseriesCrc,
  encodeMindrayAseriesSerial,
  decodeMindrayAseriesSerial,
  createMindrayAseriesSerialDecoder,
} from "../dist/clinical/mindray-a-series.js";
const run = spawnSync(
  process.env.PYTHON ?? "python",
  [fileURLToPath(new URL("reference-mindray-a-series.py", import.meta.url))],
  { encoding: "utf8", windowsHide: true, maxBuffer: 2097152 },
);
assert.equal(run.status, 0, run.stderr);
const ref = JSON.parse(run.stdout),
  words = Buffer.from(ref.crcWords, "hex"),
  input = new Uint8Array(2),
  hash = createHash("sha256");
for (let n = 0; n < 65536; n++) {
  input[0] = n & 255;
  input[1] = n >>> 8;
  const crc = mindrayAseriesCrc(input);
  assert.equal(crc, words.readUInt16LE(n * 2));
  hash.update(input);
  hash.update(words.subarray(n * 2, n * 2 + 2));
}
assert.equal(hash.digest("hex"), ref.crcSha256);
const options = { profile: "a-series-dsp-03.03.00" };
let wireBytes = 0;
for (const v of ref.vectors) {
  const payload = Uint8Array.from(Buffer.from(v.payload, "hex")),
    wire = Uint8Array.from(Buffer.from(v.wire, "hex")),
    encoded = encodeMindrayAseriesSerial(payload, options),
    d = createMindrayAseriesSerialDecoder(options),
    frames = [];
  assert.deepEqual(encoded.raw, wire);
  assert.equal(encoded.checksum, v.checksum);
  assert.deepEqual(decodeMindrayAseriesSerial(wire, options).payload, payload);
  for (let i = 0; i < wire.length; i += 3)
    frames.push(...d.push(wire.subarray(i, i + 3)).frames);
  assert.equal(frames.length, 1);
  assert.deepEqual(frames[0].payload, payload);
  assert.equal(d.finish().status, "ok");
  wireBytes += wire.length;
}
const result = {
  twoByteInputs: ref.twoByteInputs,
  wireVectors: ref.wireVectors,
  wireBytes,
  crcSha256: ref.crcSha256,
  independentAlgorithm: "Python crc_hqx plus bit reversal",
  vendorRuntimeExecuted: false,
  physicalHardware: false,
  optionalBackends: 0,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result));
