import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { nirxDevice, nirxConfig } from "health-codec/local/nirx";
import { createHealthApi } from "health-codec/api";
import { config, fixture } from "./nirx.mjs";
const f = fixture(),
  d = createHealthApi({
    head: nirxDevice(config(), { connect: () => f.connection }),
  }).device("head");
assert.equal(nirxConfig(config()).vendor, "NIRx");
await d.start({});
assert.equal(f.reads(), 0);
const r = await d.getNirs();
assert.equal(r.status, "ok");
assert.equal(r.raw.channels.length, 4);
assert.equal(r.data.nirs.channels[0].values[1], -1.25);
assert.ok(r.raw.channels[0].values instanceof Float64Array);
assert.equal(r.raw.channels[1].values[1], Infinity);
await d.disconnect();
assert.equal(f.closes(), 1);
const entry = import.meta.resolve("health-codec/local/nirx");
assert.match(
  await readFile(new URL("../../docs/optical/NIRX.md", entry), "utf8"),
  /selected baseline 1\/3/,
);
assert.equal(
  JSON.parse(
    await readFile(new URL("../../evidence/audits/nirx-step1-audit.json", entry), "utf8"),
  ).completedSteps,
  1,
);
console.log(
  JSON.stringify({
    installedObservedProfile: true,
    rawAuxiliaryAndPrecision: true,
    guideAndAuditPackaged: true,
    noSetupRead: true,
    cleanClose: true,
    optionalBackendsInstalled: 0,
    physicalHardware: false,
  }),
);
