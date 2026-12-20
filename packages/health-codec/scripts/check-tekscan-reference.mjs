import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { openTekscanMovie } from "../dist/files/tekscan.js";
const root = resolve(process.argv[2] ?? "../../.temp/tekscan-reference");
const reference = JSON.parse(
  execFileSync(
    "python",
    [fileURLToPath(new URL("./reference-tekscan.py", import.meta.url)), root],
    { encoding: "utf8" },
  ),
);
const proofs = [];
for (const expected of reference) {
  const bytes = await readFile(resolve(root, expected.file)),
    text = bytes.toString("utf8"),
    lines = text.split("\n"),
    stop = lines.indexOf("ASCII_DATA @@");
  const value = (key) =>
    lines
      .slice(0, stop)
      .find((l) => l.startsWith(key + " "))
      .slice(key.length + 1);
  const c = await openTekscanMovie(new Uint8Array(bytes), {
    source: {
      targetUserId: "public-research-fixture",
      connectionId: "independent-reference",
      deviceId: "explicit-fixture",
      transport: "file",
    },
    expected: {
      version: value("VERSION"),
      hardware: value("HARDWARE"),
      sensorType: value("SENSOR_TYPE"),
    },
  });
  let frames = 0,
    numericCells = 0,
    statusCells = 0;
  const digest = createHash("sha256");
  try {
    while (true) {
      const r = await c.read();
      if (r === null) break;
      digest.update(r.frame.rawHeader + "\n");
      for (const line of r.frame.rawRows) digest.update(line + "\n");
      // Compare every cell against an independently tokenized original row; no native transforms.
      const tokens = r.frame.rawRows.flatMap((row) => row.split(","));
      assert.equal(tokens.length, r.frame.cells.length);
      for (let i = 0; i < tokens.length; i++) {
        const v = r.frame.cells[i],
          raw = tokens[i];
        if (typeof v === "number") {
          assert.equal(v, Number(raw));
          numericCells++;
        } else if (typeof v === "bigint") {
          assert.equal(v, BigInt(raw));
          numericCells++;
        } else {
          assert.equal(v, raw);
          statusCells++;
        }
      }
      assert.equal(r.header.unit, value("UNITS"));
      assert.deepEqual(r.frame.shape, [expected.rows, expected.columns]);
      frames++;
    }
  } finally {
    await c.close();
  }
  assert.equal(frames, expected.frames);
  assert.equal(numericCells, expected.numericCells);
  assert.equal(statusCells, expected.statusCells);
  assert.equal(digest.digest("hex"), expected.nativeRowsSha256);
  proofs.push({
    ...expected,
    everyCellCompared: true,
    nativeUnitsPreserved: true,
    transformations: 0,
  });
}
if (process.env.HEALTH_CODEC_TEKSCAN_REFERENCE_EVIDENCE)
  await writeFile(
    process.env.HEALTH_CODEC_TEKSCAN_REFERENCE_EVIDENCE,
    JSON.stringify(proofs, null, 2) + "\n",
  );
console.log(
  JSON.stringify({
    files: proofs.length,
    frames: proofs.reduce((n, p) => n + p.frames, 0),
    cells: proofs.reduce((n, p) => n + p.cells, 0),
    everyCellCompared: true,
    independentPythonStdlib: true,
    vendorSdkExecuted: false,
    physicalHardware: false,
  }),
);
