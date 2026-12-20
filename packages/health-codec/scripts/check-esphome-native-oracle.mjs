import { spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  esphomeNativeSchemas as schemas,
  esphomeNativeEnums as enums,
  encodeEsphomeProtobuf,
  decodeEsphomeProtobuf,
} from "../dist/local/esphome/native.js";
import { nativeSample, nativeEqual } from "../tests/esphome-native-fixture.mjs";
const samples = Object.keys(schemas).map((name) => ({
    name,
    wire: Buffer.from(
      encodeEsphomeProtobuf(name, nativeSample(name, schemas, enums)),
    ).toString("base64"),
  })),
  script = new URL("../tests/esphome-native-oracle.py", import.meta.url),
  result = spawnSync(
    process.env.HEALTH_CODEC_PYTHON ?? "python",
    [fileURLToPath(script)],
    {
      input: JSON.stringify({ schemas, enums, samples }),
      encoding: "utf8",
      maxBuffer: 8 * 1024 ** 2,
    },
  );
if (result.status !== 0)
  throw Error(result.stderr || "Google protobuf reference failed");
const reference = JSON.parse(result.stdout);
assert.equal(reference.implementation, "google.protobuf");
assert.equal(reference.samples.length, 184);
let packedDifferent = 0;
for (let i = 0; i < samples.length; i++) {
  const row = reference.samples[i];
  assert.equal(row.name, samples[i].name);
  assert.ok(
    nativeEqual(
      decodeEsphomeProtobuf(row.name, Buffer.from(row.wire, "base64")).data,
      nativeSample(row.name, schemas, enums),
    ),
    row.name,
  );
  if (row.wire !== samples[i].wire) packedDifferent++;
}
assert.ok(
  packedDifferent > 0,
  "Reference must exercise packed/unpacked differences",
);
const path = new URL("../tests/esphome-native-oracle.json", import.meta.url),
  text = JSON.stringify(reference, null, 2) + "\n";
if (process.argv.includes("--check"))
  assert.deepEqual(JSON.parse(await readFile(path, "utf8")), reference);
else await writeFile(path, text);
console.log(
  JSON.stringify({
    reference: "google.protobuf",
    version: reference.version,
    messages: 184,
    packedDifferent,
    fixtureSha256: createHash("sha256").update(text).digest("hex"),
  }),
);
