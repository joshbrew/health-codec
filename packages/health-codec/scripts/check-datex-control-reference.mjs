import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import {
  encodeDatexPhysiologyRequest as ph,
  encodeDatexWaveformRequest as wave,
  decodeDatexRequest,
  createDatexFramer,
} from "../dist/clinical/datex.js";
const run = spawnSync(
  process.env.PYTHON ?? "python",
  [fileURLToPath(new URL("./reference-datex-control.py", import.meta.url))],
  { encoding: "utf8", windowsHide: true, maxBuffer: 2097152 },
);
assert.equal(run.status, 0, run.stderr);
const ref = JSON.parse(run.stdout),
  profile = "datex-dri-40byte",
  digest = createHash("sha256");
let bytes = 0;
const hash = (e) => {
  digest.update(e.record);
  digest.update(e.serial);
  bytes += e.record.length + e.serial.length;
};
for (let i = 0; i < 65536; i++)
  hash(
    ph({
      profile,
      driLevel: i % 256,
      recordType: 1 + (i % 4),
      intervalSeconds: i - 32768,
      classMask: (i * 0x01020304) >>> 0,
    }),
  );
for (let level = 0; level < 256; level++)
  for (let requestType = 0; requestType < 3; requestType++)
    for (let count = 0; count <= 8; count++)
      hash(
        wave({
          profile,
          driLevel: level,
          requestType,
          waveformIds: Array.from(
            { length: count },
            (_, k) => (k * 31 + level) % 255,
          ),
        }),
      );
assert.equal(digest.digest("hex"), ref.sha256);
assert.equal(bytes, ref.recordAndWireBytes);
assert.equal(ref.distinctChecksums, 256);
for (const v of ref.vectors) {
  const e =
    v.kind === "physiology"
      ? ph({
          profile,
          driLevel: v.level,
          recordType: v.recordType,
          intervalSeconds: v.interval,
          classMask: v.mask,
        })
      : wave({
          profile,
          driLevel: v.level,
          requestType: v.requestType,
          waveformIds: v.ids,
        });
  assert.equal(Buffer.from(e.record).toString("hex"), v.record);
  assert.equal(Buffer.from(e.serial).toString("hex"), v.serial);
  const f = createDatexFramer({ profile });
  assert.deepEqual(f.push(e.serial)[0].record.raw, e.record);
  f.finish();
  assert.equal(
    decodeDatexRequest(e.record, { profile }).kind,
    v.kind + "-request",
  );
}
const { vectors, ...result } = ref;
Object.assign(result, {
  checkedIndividualVectors: vectors.length,
  referenceRuntimeExecuted: false,
  physicalHardware: false,
  optionalBackends: 0,
});
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result));
