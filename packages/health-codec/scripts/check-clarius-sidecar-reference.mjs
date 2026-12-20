import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import {
  parseClariusMetadata,
  openClariusSidecar,
} from "../dist/files/clarius.js";
const r = JSON.parse(await readFile(process.argv[2], "utf8")),
  plain = (v) =>
    Array.isArray(v)
      ? v.map(plain)
      : v && typeof v === "object"
        ? Object.fromEntries(Object.entries(v).map(([k, v]) => [k, plain(v)]))
        : v;
let metadata = 0,
  imu = 0,
  tgc = 0,
  geometryLines = 0;
for (const v of r.vectors) {
  if (v.kind === "metadata") {
    const parsed = parseClariusMetadata(v.raw);
    assert.equal(parsed.raw, v.raw);
    assert.deepEqual(plain(parsed.native), v.native);
    metadata++;
    geometryLines += parsed.native.lines?.length ?? 0;
  } else {
    const c = await openClariusSidecar(v.kind, new Blob([v.raw]), {
      chunkBytes: 7,
    });
    let index = 0;
    for (;;) {
      const x = await c.read();
      if (x.record) {
        if (v.kind === "imu") {
          assert.deepEqual(plain(x.record.native), v.native[index]);
          imu++;
        } else {
          assert.equal(
            x.record.timestampNs,
            BigInt(v.records[index].timestamp),
          );
          assert.deepEqual(
            x.record.curve.map((p) => ({
              depth: p.depth.value,
              depthUnit: p.depth.unit,
              gain: p.gain.value,
              gainUnit: p.gain.unit,
            })),
            v.records[index].points,
          );
          tgc++;
        }
        index++;
      }
      if (x.done) break;
    }
    if (v.kind === "tgc")
      assert.deepEqual(plain(c.api.header().native), v.header);
    await c.close();
  }
}
const report = {
  sourceCommit: r.sourceCommit,
  manufacturerSidecars: r.manufacturerSidecars,
  metadataDocuments: metadata,
  imuRecords: imu,
  tgcRecords: tgc,
  geometryLines,
  independentYamlParser: true,
  pyyamlVersion: r.pyyamlVersion,
  onlyTgcScalarQuoted: true,
  referenceFilesBundled: false,
  hardwareSdkImported: false,
};
if (process.argv[3])
  await writeFile(process.argv[3], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
