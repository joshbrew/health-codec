import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import {
  openEmWaveSession,
  emWaveBlobFields,
} from "../dist/files/heartmath-emdb.js";
if (!process.env.HEALTH_CODEC_PYTHON_PATH)
  throw Error(
    "Set HEALTH_CODEC_PYTHON_PATH to an installed Python3 executable",
  );
const vectors = JSON.parse(
  execFileSync(
    process.env.HEALTH_CODEC_PYTHON_PATH,
    [fileURLToPath(new URL("./reference-heartmath-emdb.py", import.meta.url))],
    { encoding: "utf8", windowsHide: true },
  ),
);
for (const vector of vectors) {
  for (const field of emWaveBlobFields)
    if (Array.isArray(vector.input.row[field]))
      vector.input.row[field] = Uint8Array.from(vector.input.row[field]);
  const file = openEmWaveSession(vector.input, {
      expected: { testRecId: 3, clientRecId: 7 },
      blockElements: 2,
    }),
    values = {};
  for (;;) {
    const b = await file.read();
    for (const field of Object.keys(vector.expected))
      (values[field] ??= []).push(...b.tracks[field].values);
    if (b.done) break;
  }
  assert.deepEqual(values, vector.expected);
  assert.equal(file.metadata.native.Title, "Zoë 東京");
}
const report = {
  independentPythonStruct: true,
  byteOrders: vectors.length,
  numericTracksPerOrder: Object.keys(vectors[0].expected).length,
  comparedNativeWords: vectors.reduce(
    (n, v) =>
      n + Object.values(v.expected).reduce((sum, a) => sum + a.length, 0),
    0,
  ),
  originalSyntheticVectors: true,
  vendorCodeExecuted: false,
  physicalHardware: false,
};
if (process.argv[2])
  await writeFile(
    process.argv[2],
    JSON.stringify(report, null, 2) + "\n",
    "utf8",
  );
console.log(JSON.stringify(report));
