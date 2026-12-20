import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import {
  decodeIntellivueDataExport,
  decodeIntellivueFloat,
} from "../dist/clinical/intellivue.js";
const reference = JSON.parse(
  execFileSync(
    process.env.HEALTH_CODEC_PYTHON ?? "python",
    [fileURLToPath(new URL("./reference-intellivue.py", import.meta.url))],
    { encoding: "utf8", windowsHide: true, maxBuffer: 2 ** 22 },
  ),
);
for (const row of reference.vectors) {
  const a = decodeIntellivueFloat(row.word);
  assert.equal(a.exponent, row.exponent);
  assert.equal(a.mantissa, row.mantissa);
  assert.equal(a.kind, row.kind);
  if (row.kind === "finite")
    assert.ok(
      Math.abs(a.value - row.value) <= Math.abs(row.value) * 1e-15,
      JSON.stringify(row),
    );
  else if (row.kind === "nan") assert.ok(Number.isNaN(a.value));
  else if (row.kind === "positive-infinity") assert.equal(a.value, Infinity);
  else if (row.kind === "negative-infinity") assert.equal(a.value, -Infinity);
  else assert.equal(a.value, null);
}
const bytes = Buffer.from(reference.packet, "base64"),
  r = decodeIntellivueDataExport(bytes, {
    profile: "philips-data-export-2015-08",
    contextId: 2,
  });
assert.equal(
  createHash("sha256").update(r.raw).digest("hex"),
  reference.packetSha256,
);
const p = r.command.poll,
  a = p.contexts[0].observations[0].attributes;
assert.equal(p.pollNumber, 6);
assert.equal(p.sequenceNumber, 65534);
assert.equal(p.relativeTicks125us, 0xffffffff);
assert.equal(p.absoluteTime.invalid, true);
assert.equal(p.contexts[0].contextId, 123);
assert.equal(p.contexts[0].observations[0].handle, 65535);
assert.equal(a[0].value.value.kind, "nres");
assert.equal(a[0].value.state.raw, 0xa003);
assert.equal(a[1].values.length, 2);
assert.equal(a[1].values[1].value.exponent, 127);
assert.deepEqual([...a[2].value.samples], [255, 0, 128, 1]);
assert.equal(a[3].flags, 0x1000);
assert.equal(a[4].kind, "opaque");
assert.deepEqual([...a[4].valueBytes], [7, 6, 5]);
assert.ok(a.every((v) => v.raw.buffer === r.raw.buffer));
const report = {
  decimalVectors: reference.vectors.length,
  all256Exponents: true,
  syntheticPacketBytes: reference.packetBytes,
  packetSha256: reference.packetSha256,
  exactOwnedRawBytes: true,
  typedNestedValues: true,
  pythonStdlibIndependent: true,
  finiteValueRelativeTolerance: 1e-15,
  synthetic: true,
  vendorCodeExecuted: false,
  physicalHardware: false,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
