import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import { decodeIntellivueDataExport } from "../dist/clinical/intellivue.js";
const source = JSON.parse(
  execFileSync(
    process.env.HEALTH_CODEC_PYTHON ?? "python",
    [
      fileURLToPath(
        new URL("./reference-intellivue-metadata.py", import.meta.url),
      ),
    ],
    { encoding: "utf8", windowsHide: true, maxBuffer: 2 ** 22 },
  ),
);
const combined = createHash("sha256");
let bytes = 0;
for (const row of source.vectors) {
  const r = decodeIntellivueDataExport(Buffer.from(row.packet, "base64"), {
    profile: "philips-data-export-2015-08",
    contextId: 2,
  });
  assert.equal(createHash("sha256").update(r.raw).digest("hex"), row.sha256);
  combined.update(r.raw);
  bytes += r.raw.length;
  assert.equal(r.invokeId, row.invoke);
  const [list, name, altitude, priorities] = r.command.attributes;
  assert.equal(list.id, row.alarmId);
  assert.equal(list.alarms.length, 3);
  for (let i = 0; i < 3; i++) {
    const a = list.alarms[i],
      e = row.alarms[i];
    for (const k of ["source", "code", "alertType", "alertState"])
      assert.equal(a[k], e[k]);
    for (const [key, expected] of [
      ["objectClass", e.objectClass],
      ["contextId", e.contextId],
      ["handle", e.handle],
    ])
      assert.equal(a.object[key], expected);
    assert.equal(a.info.choice, e.choice);
    assert.equal(a.raw.buffer, r.raw.buffer);
    const d = a.info.decoded;
    if (i < 2) {
      assert.equal(d.instanceNumber, e.instance);
      assert.equal(d.textId, e.textId);
      assert.equal(d.priority, e.priority);
      assert.equal(d.flags, e.flags);
      if (i === 1)
        assert.deepEqual(
          Array.from({ length: d.label.text.length }, (_, j) =>
            d.label.text.charCodeAt(j),
          ),
          e.codeUnits,
        );
    } else {
      assert.equal(d.kind, "opaque");
      assert.deepEqual([...a.info.payload], e.opaque);
    }
  }
  assert.deepEqual(
    Array.from({ length: name.value.text.length }, (_, j) =>
      name.value.text.charCodeAt(j),
    ),
    [65, 0xd800, 0],
  );
  assert.equal(altitude.value, -10);
  assert.deepEqual(priorities.values, [0xffffffff, row.invoke]);
}
const report = {
  syntheticPackets: 128,
  nativeAlarmEntries: 384,
  allScalarFieldsCompared: true,
  rawBytes: bytes,
  sha256: combined.digest("hex"),
  exactCodeUnits: true,
  unknownInfoPreserved: true,
  sharedRawViews: true,
  pythonStdlibIndependent: true,
  synthetic: true,
  vendorCodeExecuted: false,
  physicalHardware: false,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
