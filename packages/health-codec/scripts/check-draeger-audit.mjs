import { assertPriorityReached } from './assert-priority-reached.mjs';
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/draeger-source-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json"),
  w = b.draeger_bedside_work,
  m = await read("src/integrations/draeger-infinity/integration.json", core),
  pkg = await read("package.json", core);
assert.equal(a.status, "partial_gated");
assert.equal(a.completedSteps, 1);
assert.equal(a.totalSteps, 3);
assert.equal(a.currentStep, 2);
assert.equal(a.sourceAuditImplemented, true);
assert.equal(a.commonDeviceImplemented, false);
assert.equal(a.liveTransportImplemented, false);
assert.equal(a.selectedBaselineComplete, false);
assert.deepEqual(
  a.increments.map((i) => i.status),
  ["implemented", "access_gated", "queued"],
);
assert.equal(a.requirements.length, 6);
assert.ok(
  a.requirements.every(
    (r) => r.status === "access_gated" && r.needs.length >= 2,
  ),
);
assert.ok(
  a.indexedManufacturerSources.every(
    (s) => s.fullRetrieved === false && s.fullRead === false,
  ),
);
assert.equal(a.validation.fullManufacturerGuidesObtained, 0);
assert.equal(a.validation.nativeSdkOrHeaderObtained, false);
assert.equal(a.validation.vendorBindingsImplemented, false);
assert.equal(a.validation.publicDeviceFactoryImplemented, false);
assert.equal(a.validation.newRuntimeDependencies, 0);
assert.equal(a.validation.newPublicImports, 0);
assert.equal(a.validation.physicalHardware, false);
assert.equal(a.validation.knownGuideDirectHttp404, 2);
assert.equal(a.validation.primaryPublicPages.length, 2);
assert.ok(
  a.validation.primaryPublicPages.every(
    (p) => p.status === 200 && /^[a-f0-9]{64}$/.test(p.sha256),
  ),
);
assert.equal(m.access.kind, "access-gated");
assert.equal(m.routes.length, 6);
assert.ok(m.routes.every((r) => r.entrypoints.length === 0));
assert.deepEqual(m.commonHandles, []);
assert.ok(!Object.keys(pkg.exports).some((k) => /draeger/i.test(k)));
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
assert.equal(w.scope, a.scope);
assert.deepEqual(w.validation, a.validation);
assert.deepEqual(w.remaining, a.remaining);
assert.deepEqual(w.increments, a.increments);
assert.equal(w.next, a.next);
for (const n of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual((await read("docs/" + n + ".json")).draeger_bedside_work, w);
const p = b.priority_plan.priorities.find((p) => p.number === 9),
  target = p.targets.find((t) => t.id === "bedside-monitors"),
  d = target.other_model_audits.find((t) => t.id === "draeger-bedside-models");
assertPriorityReached(b.priority_plan, 9);
assert.equal(
  target.active_model_audit,
  b.mindray_bedside_work ? null : "mindray-bedside-models",
);
assert.equal(
  target.status,
  b.mindray_bedside_work ? "partial_gated" : "in_progress",
);
assert.equal(d.status, "partial_gated");
assert.deepEqual(d.increments, a.increments);
assert.equal(
  target.other_model_audits.find((t) => t.id === "mindray-bedside-models")
    .status,
  b.mindray_bedside_work?.status ?? "in_progress",
);
assert.equal(b.ge_bedside_work.completedSteps, 3);
assert.equal(b.bedside_monitor_work.completedSteps, 3);
assert.equal(
  b.current_coverage.integrationFolders,
  (await read("packages/health-codec/integration-catalog.json")).integrations
    .length,
);
assert.equal(
  b.current_coverage.publicImports,
  Object.values(pkg.exports).filter(
    (e) => e.import?.endsWith(".js") && !e.import.startsWith("./dist/workers/"),
  ).length,
);
for (const f of ["docs/clinical/DRAEGER.md", "evidence/audits/draeger-source-audit.json"])
  assert.ok(pkg.files.includes(f));
for (const p of a.implementationRefs) await stat(new URL(p, root));
console.log(
  JSON.stringify({
    priority: 9,
    reviewedFamily: "Dräger Infinity bedside interfaces",
    sourceAudit: "1/3",
    gatedRoutes: 6,
    vendorImplementation: false,
    newRuntimeDependencies: 0,
    activeFamily: p.targets.find((t) => t.id === b.priority_plan.active_target)
      ?.name,
    physicalHardware: false,
  }),
);
