import { assertPriorityReached } from './assert-priority-reached.mjs';
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/mindray-source-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json"),
  w = b.mindray_bedside_work,
  pkg = await read("package.json", core),
  m = await read("src/integrations/mindray/integration.json", core),
  v = a.validation,
  c = a.encodingContract;
assert.equal(a.status, "partial_gated");
assert.equal(a.completedSteps, 1);
assert.equal(a.currentStep, 2);
assert.equal(a.sourceAuditImplemented, true);
assert.equal(a.sharedEncodingImplemented, true);
assert.equal(a.commonDeviceImplemented, false);
assert.equal(a.liveVendorTransportImplemented, false);
assert.deepEqual(
  a.increments.map((i) => i.status),
  ["implemented", "access_gated", "queued"],
);
assert.equal(a.requirements.length, 5);
assert.ok(
  a.requirements.every(
    (r) => r.status === "access_gated" && r.needs.length === 2,
  ),
);
assert.equal(c.canonicalEncoding, "iso-8859-1");
assert.deepEqual(c.acceptedNativeDeclarations, ["", "8859/1", "ISO8859_1"]);
assert.equal(c.nativeDeclarationRewritten, false);
assert.equal(c.windows1252Substitution, false);
assert.equal(c.autoDetectOrRetry, false);
assert.equal(c.maxTextChunkBytes, 8192);
assert.deepEqual(c.supportedGeneralAckVersions, ["2.5.1", "2.6"]);
assert.equal(c.legacy231AckImplemented, false);
assert.equal(a.sourceReview.primaryManufacturerManuals.length, 4);
assert.ok(
  a.sourceReview.primaryManufacturerManuals.every(
    (s) =>
      s.status === 200 &&
      /^[a-f0-9]{64}$/.test(s.sha256) &&
      s.fullRead === false &&
      s.redistributed === false,
  ),
);
assert.equal(a.sourceReview.legacyPds.currentDeviceCompatibilityClaimed, false);
assert.equal(v.coreTests, 105);
assert.equal(v.nodeTests, 32);
assert.equal(v.totalFocusedTests, 137);
assert.equal(v.skippedTests, 0);
assert.equal(v.strictPublicCoreAndNodeHints, true);
assert.equal(v.exactHighOctets, 128);
assert.equal(v.mutualTlsWithFreshTestFixture, true);
assert.equal(v.vendorBindingsImplemented, false);
assert.equal(v.publicDeviceFactoryImplemented, false);
assert.equal(v.physicalHardware, false);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
assert.equal(v.actualBrowserWorker.c1Preserved, true);
assert.equal(v.actualBrowserWorker.sameEncodingAck, true);
const install = v.isolatedCoreNodeInstall;
assert.equal(install.offlineTarballInstall, "passed");
assert.deepEqual(install.installedPackages, [
  "health-codec",
  "health-codec-node",
]);
assert.equal(install.workspaceLinks, false);
assert.equal(install.optionalBackendsInstalled, false);
assert.equal(install.proof.realTcpMllp, true);
assert.equal(install.proof.c1Preserved, true);
assert.equal(install.proof.sameEncodingAck, true);
assert.equal(install.proof.vendorProfileCompatibility, false);
assert.equal(m.access.kind, "access-gated");
assert.deepEqual(m.commonHandles, []);
assert.ok(m.routes.every((r) => r.entrypoints.length === 0));
assert.equal(pkg.exports["./clinical/mindray"], undefined);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
assert.equal(a.newPublicImports, 0);
assert.equal(a.newRuntimeDependencies, 0);
assert.equal(w.scope, a.scope);
assert.deepEqual(w.validation, v);
assert.deepEqual(w.remaining, a.remaining);
assert.deepEqual(w.increments, a.increments);
for (const n of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
]) {
  const j = await read("docs/" + n + ".json");
  assert.deepEqual(j.mindray_bedside_work, w);
  assert.deepEqual(j.ventilator_work, b.ventilator_work);
}
const priority = b.priority_plan.priorities.find((p) => p.number === 9),
  bed = priority.targets.find((t) => t.id === "bedside-monitors");
assertPriorityReached(b.priority_plan, 9);
if (!b.ventilator_work.selectedBaselineComplete)
  assert.equal(b.priority_plan.active_target, "ventilators");
assert.equal(bed.status, "partial_gated");
assert.equal(bed.active_model_audit, null);
assert.deepEqual(
  bed.other_model_audits.map((m) => m.status),
  ["implemented", "partial_gated", "partial_gated"],
);
assert.equal(
  priority.targets.find((t) => t.id === "ventilators").status,
  b.ventilator_work.selectedBaselineComplete ? "implemented" : "in_progress",
);
assert.equal(
  b.ventilator_work.commonDeviceImplemented,
  b.ventilator_work.ethernetFeedImplemented === true,
);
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
for (const f of ["docs/clinical/MINDRAY.md", "evidence/audits/mindray-source-audit.json"])
  assert.ok(pkg.files.includes(f));
for (const p of a.implementationRefs) await stat(new URL(p, root));
console.log(
  JSON.stringify({
    priority: 9,
    mindraySourceAudit: "1/3",
    gatedVendorRoutes: 5,
    sharedExactLatin1: "implemented",
    focusedChecks: 137,
    browserAndOfflinePackage: "passed",
    bedsideGroup: "partial_gated",
    activeTarget: "ventilators/anesthesia source review",
    physicalHardware: false,
    newOptionalBackends: 0,
  }),
);
