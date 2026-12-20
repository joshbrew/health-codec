import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { decodeMendiMessage, mendiProtocol } from "health-codec/local/mendi";
const p = decodeMendiMessage(
  "frame",
  new Uint8Array([64, 255, 255, 255, 255, 7]),
);
assert.equal(p.value.ir_l, 2147483647);
assert.deepEqual(p.present, ["ir_l"]);
assert.equal(
  mendiProtocol.characteristics.frame,
  "fc3eabb1-c6c4-49e6-922a-6e551c455af5",
);
for (const k of ["adc", "sensor", "imu", "diagnostics", "calibration"])
  assert.equal(decodeMendiMessage(k, new Uint8Array()).kind, k);
const entry = import.meta.resolve("health-codec/local/mendi");
assert.match(
  await readFile(
    new URL("../../src/integrations/mendi/NOTICE.md", entry),
    "utf8",
  ),
  /MIT License/,
);
assert.match(
  await readFile(new URL("../../docs/optical/MENDI.md", entry), "utf8"),
  /six-message codec/,
);
assert.equal(
  JSON.parse(
    await readFile(new URL("../../evidence/audits/mendi-step1-audit.json", entry), "utf8"),
  ).contract.fieldDeclarations,
  33,
);
console.log(
  JSON.stringify({
    nativeCounts: true,
    allSixMessageKinds: true,
    sourceNoticePackaged: true,
    guideAndAuditPackaged: true,
    radioOpened: false,
    optionalPackagesInstalled: 0,
    physicalHardware: false,
  }),
);
