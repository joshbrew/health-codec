import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { decodeDatexRecord } from "../dist/clinical/datex.js";
const source = new URL(
    "../../../.temp/ge-bedside-reference/headers.py",
    import.meta.url,
  ),
  run = spawnSync(
    process.env.PYTHON ?? "python",
    [
      fileURLToPath(
        new URL("./reference-datex-physiology.py", import.meta.url),
      ),
      fileURLToPath(source),
    ],
    { encoding: "utf8", windowsHide: true, maxBuffer: 8388608 },
  );
assert.equal(run.status, 0, run.stderr);
const ref = JSON.parse(run.stdout),
  pin = JSON.parse(
    await readFile(
      new URL("../evidence/audits/datex-step1-audit.json", import.meta.url),
      "utf8",
    ),
  ).sources.find((s) => s.url.endsWith("/headers.py"));
assert.equal(ref.sourceTextSha256, pin.reviewedTextSha256);
let fieldAssertions = 0,
  rawViewAssertions = 0,
  subrecords = 0;
const hash = createHash("sha256");
for (const v of ref.vectors) {
  const raw = Uint8Array.from(Buffer.from(v.record, "hex")),
    r = decodeDatexRecord(raw, { profile: "datex-dri-40byte" });
  hash.update(raw);
  assert.equal(r.subrecords.length, 4);
  for (let i = 0; i < 4; i++) {
    const p = r.subrecords[i],
      e = v.parts[i];
    assert.equal(p.kind, "physiology");
    assert.equal(p.class, e.cls);
    assert.equal(p.classId, e.class_id);
    assert.equal(p.timeSeconds, e.time);
    subrecords++;
    for (const x of e.expected) {
      const value = x.path.split(".").reduce((v, k) => v[k], p.data);
      if ("value" in x) {
        assert.equal(value, x.value, x.path);
        fieldAssertions++;
      } else {
        assert.ok(value instanceof Uint8Array, x.path);
        assert.equal(Buffer.from(value).toString("hex"), x.hex, x.path);
        assert.equal(value.buffer, r.raw.buffer);
        rawViewAssertions++;
      }
    }
  }
}
const result = {
  independentPackets: ref.vectors.length,
  physiologicalSubrecords: subrecords,
  fieldAssertions,
  rawViewAssertions,
  classes: 4,
  sourceAstOnly: true,
  referenceRuntimeExecuted: false,
  sha256: hash.digest("hex"),
  physicalHardware: false,
  optionalBackends: 0,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result));
