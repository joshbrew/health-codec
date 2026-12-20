import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { artinisDevice, artinisConfig } from "health-codec/local/artinis";
import { createHealthApi } from "health-codec/api";
import { config, fixture } from "./artinis.mjs";
const f = fixture(),
  d = createHealthApi({
    head: artinisDevice(config(), { connect: () => f.connection }),
  }).device("head");
assert.equal(artinisConfig(config()).vendor, "Artinis");
await d.start({});
assert.equal(f.reads(), 0);
const r = await d.getNirs();
assert.equal(r.status, "ok");
assert.equal(r.data.nirs.channels[0].values[1], -1.25);
assert.ok(r.raw.channels[0].values instanceof Float64Array);
assert.equal(r.raw.channels.length, 2);
await d.disconnect();
assert.equal(f.closes(), 1);
const entry = import.meta.resolve("health-codec/local/artinis");
assert.match(
  await readFile(new URL("../../docs/optical/ARTINIS.md", entry), "utf8"),
  /selected baseline 1\/3/,
);
assert.equal(
  JSON.parse(
    await readFile(new URL("../../evidence/audits/artinis-step1-audit.json", entry), "utf8"),
  ).completedSteps,
  1,
);
console.log(
  JSON.stringify({
    installedNativeCommonProfile: true,
    rawPrecision: true,
    guideAndAuditPackaged: true,
    noReadOnSetup: true,
    cleanClose: true,
    physicalHardware: false,
  }),
);
