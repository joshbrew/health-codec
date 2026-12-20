import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  decodeMoxyConverterFrame,
  createMoxyConverterDecoder,
} from "health-codec/local/moxy";
const b = Uint8Array.of(
  33,
  49,
  65,
  64,
  66,
  64,
  67,
  64,
  68,
  64,
  69,
  72,
  67,
  79,
  78,
  75,
  67,
  74,
  13,
  10,
);
const r = decodeMoxyConverterFrame(b, {
  channels: [{ channel: 1, profile: 1 }],
});
assert.equal(r.muscleOxygen.thb.raw, 901);
assert.equal(r.muscleOxygen.smo2.raw, 654);
const d = createMoxyConverterDecoder();
assert.equal(
  d.feed(b, () => false),
  20,
);
d.finish();
const entry = import.meta.resolve("health-codec/local/moxy");
assert.match(
  await readFile(new URL("../../docs/optical/MOXY.md", entry), "utf8"),
  /selected baseline 1\/3/,
);
assert.equal(
  JSON.parse(
    await readFile(new URL("../../evidence/audits/moxy-step1-audit.json", entry), "utf8"),
  ).completedSteps,
  1,
);
console.log(
  JSON.stringify({
    publicCodec: true,
    rawCounts: true,
    guideAndAuditPackaged: true,
    optionalPackagesInstalled: 0,
    physicalHardware: false,
  }),
);
