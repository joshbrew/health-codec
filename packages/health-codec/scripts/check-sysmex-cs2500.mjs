import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../", import.meta.url),
  workspace = new URL("../../../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/sysmex-cs2500-audit.json"),
  s = await read("src/integrations/sysmex-cs2500/fields.json"),
  m = await read("src/integrations/sysmex-cs2500/integration.json"),
  p = await read("package.json"),
  b = await read("docs/health-codec-integration-backlog.json", workspace),
  w = b.sysmex_cs2500_work;
assert.equal(a.completedSteps, 1);
assert.equal(a.currentStep, 2);
assert.equal(a.applicationCodecImplemented, true);
assert.equal(a.commonDeviceImplemented, false);
assert.equal(a.liveTransportImplemented, false);
assert.deepEqual(
  a.increments.map((x) => x.status),
  ["implemented", "queued", "queued"],
);
assert.equal(a.contract.namedFieldMappings, 125);
assert.equal(a.contract.distinctTablePositions, 115);
assert.equal(a.contract.recordKinds, 10);
assert.equal(a.contract.reagentLotParent, "order");
assert.equal(a.contract.calibrationParent, "result");
assert.equal(a.contract.automaticFileAccess, false);
assert.equal(Object.keys(s.records).length, 10);
assert.equal(
  Object.values(s.records).reduce((n, r) => n + r.fields.length, 0),
  125,
);
for (const r of Object.values(s.records)) {
  assert.ok(r.fields.length === 0 || r.pages.length);
  for (const f of r.fields) {
    assert.ok(Number.isInteger(f.position) && f.position > 0);
    assert.ok(f.doc.length > 20);
  }
}
assert.equal(
  a.fieldInventorySha256,
  createHash("sha256")
    .update(
      await readFile(
        new URL("src/integrations/sysmex-cs2500/fields.json", root),
      ),
    )
    .digest("hex"),
);
const sources = a.sourceReview.sources;
assert.deepEqual(
  sources.map((x) => x.status),
  [200, 200, 200],
);
assert.deepEqual(
  sources.map((x) => x.pages),
  [62, 74, 171],
);
assert.deepEqual(
  sources.map((x) => x.id),
  [1178774, 777341, 1178778],
);
assert.ok(
  sources.every(
    (x) => /^[a-f0-9]{64}$/.test(x.sha256) && x.redistributed === false,
  ),
);
assert.equal(s.sha256, sources[0].sha256);
assert.equal(a.sourceReview.allThreeManualsFullyAudited, false);
assert.equal(a.validation.totalFocusedTests, 81);
assert.equal(a.validation.newCoreTests, 20);
assert.equal(a.validation.relatedCoreTests, 61);
assert.equal(a.validation.skipped, 0);
assert.equal(a.validation.physicalHardware, false);
assert.equal(a.validation.actualBrowserWorker.actualModuleWorker, true);
assert.equal(a.validation.actualBrowserWorker.deviceOpened, false);
assert.equal(a.validation.selectedBrowserBundle.unusedTransportsRemoved, true);
assert.equal(a.validation.selectedBrowserBundle.otherDeviceProfiles, false);
assert.equal(a.validation.optionalBackendsInstalled, 0);
assert.equal(m.routes[0].kind, "codec");
if (w.completedSteps === 1) {
  assert.equal(m.access.kind, "decoder");
  assert.deepEqual(m.commonHandles, []);
} else {
  assert.equal(w.sourceAudit, "packages/health-codec/evidence/audits/sysmex-cs2500-audit.json");
  assert.equal(m.commonHandles[0].name, "sysmexCs2500Device");
}
assert.ok(p.exports["./clinical/sysmex-cs2500"]);
assert.deepEqual(p.dependencies ?? {}, {});
assert.deepEqual(p.optionalDependencies ?? {}, {});
for (const f of ["docs/clinical/SYSMEX-CS2500.md", "evidence/audits/sysmex-cs2500-audit.json"])
  assert.ok(p.files.includes(f));
for (const f of [
  "dist/clinical/sysmex-cs2500.js",
  "dist/clinical/sysmex-cs2500.d.ts",
  "dist/integrations/sysmex-cs2500/models.d.ts",
])
  await stat(new URL(f, root));
const code = await readFile(
  new URL("dist/clinical/sysmex-cs2500.js", root),
  "utf8",
);
assert.ok(code.includes('from "./astm.js"'));
assert.ok(!code.includes("class AstmError"));
assert.ok(!code.includes("function parseAstmMessage"));
assert.ok(!/from ["'](?:node:|device-decoder|koffi)/.test(code));
if (w.completedSteps === 1) {
  assert.equal(w.scope, a.scope);
  assert.deepEqual(w.validation, a.validation);
  assert.deepEqual(w.increments, a.increments);
}
for (const n of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + n + ".json", workspace)).sysmex_cs2500_work,
    w,
  );
const t = b.priority_plan.priorities
  .find((p) => p.number === 9)
  .targets.find((t) => t.id === "analyzers");
const selected = t.model_groups.find(m => m.id === "sysmex-cs2500-us301");
assert.equal(selected.work_ref, "sysmex_cs2500_work");
assert.deepEqual(w.increments[0], a.increments[0]);
assert.deepEqual(b.analyzer_source_audit.retrievalGates, []);
console.log(
  JSON.stringify({
    profile: a.selectedProfile,
    completedSteps: 1,
    totalSteps: 3,
    namedFieldMappings: 125,
    focusedChecks: 81,
    sharedCanonicalAstm: true,
    actualBrowserWorker: true,
    commonFactory: false,
    optionalBackends: 0,
    physicalAcceptance: false,
  }),
);
