import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import { decodeMendiMessage } from "../dist/local/mendi.js";
const python = process.env.HEALTH_CODEC_PYTHON_PATH;
if (!python)
  throw Error(
    "Set HEALTH_CODEC_PYTHON_PATH to a host Python3; only its standard library is used.",
  );
const vectors = JSON.parse(
  execFileSync(
    python,
    [
      fileURLToPath(
        new URL("../tests/fixtures/mendi-reference.py", import.meta.url),
      ),
    ],
    { encoding: "utf8", timeout: 10000, maxBuffer: 1048576 },
  ),
);
let values = 0;
for (const v of vectors) {
  const packet = decodeMendiMessage(
    v.kind,
    Uint8Array.from(Buffer.from(v.hex, "hex")),
  );
  for (const [key, value] of Object.entries(v.expected)) {
    assert.deepEqual(
      packet.value[key] instanceof Uint8Array
        ? [...packet.value[key]]
        : packet.value[key],
      value,
    );
    values++;
  }
  assert.equal(Buffer.from(packet.raw).toString("hex"), v.hex);
}
const result = {
  independentPythonStruct: true,
  syntheticVectors: vectors.length,
  comparedFields: values,
  messageKinds: [...new Set(vectors.map((v) => v.kind))],
  vendorCodeExecuted: false,
  physicalHardware: false,
};
if (process.argv[2])
  await writeFile(
    process.argv[2],
    JSON.stringify(result, null, 2) + "\n",
    "utf8",
  );
console.log(JSON.stringify(result));
